(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});
  const U = ED.Utils;

  function traceEggPath(ctx, rx, ry) {
    // Classic organic bird/dragon egg ovoid centered at (0, 0)
    // Top is narrower (-ry), bottom is fuller (+ry)
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(
      rx * 0.72, -ry,
      rx * 1.06, -ry * 0.12,
      rx * 0.96, ry * 0.48
    );
    ctx.bezierCurveTo(
      rx * 0.86, ry * 0.94,
      rx * 0.42, ry,
      0, ry
    );
    ctx.bezierCurveTo(
      -rx * 0.42, ry,
      -rx * 0.86, ry * 0.94,
      -rx * 0.96, ry * 0.48
    );
    ctx.bezierCurveTo(
      -rx * 1.06, -ry * 0.12,
      -rx * 0.72, -ry,
      0, -ry
    );
    ctx.closePath();
  }

  class DragonEgg {
    constructor(slotIndex, x, y, rx, ry, tilt, spec, arrivalMode) {
      this.id = 'egg_' + Math.random().toString(36).slice(2, 9);
      this.slotIndex = slotIndex;
      this.homeX = x;
      this.homeY = y;
      this.x = x;
      this.y = y;
      this.rx = rx * spec.scaleX;
      this.ry = ry * spec.scaleY;
      this.baseTilt = tilt;
      this.spec = spec;
      this.seed = spec.seed;

      // Arrival animation ('instant' | 'parachute' | 'nudge')
      this.arrivalMode = arrivalMode || 'instant';
      this.arrivalT = arrivalMode && arrivalMode !== 'instant' ? 0 : 1;
      if (this.arrivalMode === 'parachute') {
        this.y = -180;
        this.x = x - 60;
      } else if (this.arrivalMode === 'nudge') {
        this.x = x + 150;
        this.y = y - 28;
      }

      // Physical spring wobble
      this.wobbleAngle = 0;
      this.wobbleVel = 0;
      this.squashX = 1;
      this.squashY = 1;
      this.squashVel = 0;
      this.idleTimer = 1.8 + Math.random() * 4.5;
      this.heartbeatPhase = Math.random() * Math.PI * 2;
      this.babyShiftX = 0;
      this.babyShiftY = 0;
      this.babyShiftTargetX = 0;
      this.babyShiftTargetY = 0;

      // Warmth & persistent 2D surface heat field (7 cols x 9 rows)
      this.warmth = 0.04; // 0..1
      this.frost = 0; // 0..1 chilly breeze frost-dew coating
      this.gridW = 7;
      this.gridH = 9;
      this.heatGrid = new Float32Array(this.gridW * this.gridH);
      this.wetness = 0; // sheen from rain/melting dew

      // Player interaction history for combinatorial dragon DNA
      this.tapCount = 0;
      this.rubTotal = 0;
      this.history = {
        rubTop: 0,
        rubMid: 0,
        rubBottom: 0,
        rubStrokes: 0,
        tapCount: 0,
        breezeExposure: 0,
        sunPollenExposure: 0,
        rainExposure: 0,
        tuckedFeather: 'none',
      };

      // Tucked feather blanket
      this.tuckedFeather = null; // { palette, swayPhase }

      // Surface liquid droplets (sliding down egg contour)
      this.droplets = [];

      // Organic crack network (grows progressively as warmth increases)
      this.crackStage = 0; // 0..4
      this.cracks = [];

      // Hatching state
      this.state = 'incubating'; // 'incubating' | 'hatching' | 'hatched'
      this.hatchTimer = 0;
      this.capPopProgress = 0;
      this.hatchedEmitted = false;
      this.pollenGlow = 0;
      this.cuddleBoost = 0; // when a baby dragon cuddles next to this egg

      // Pre-render offscreen watercolor shell texture
      this.textureCanvas = this._buildShellTexture();
    }

    _buildShellTexture() {
      const pad = 16;
      const w = Math.ceil(this.rx * 2 + pad * 2);
      const h = Math.ceil(this.ry * 2 + pad * 2);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      const cx = w / 2;
      const cy = h / 2;
      const pal = this.spec.palette;
      const rng = U.createRng(this.seed);

      ctx.save();
      ctx.translate(cx, cy);
      traceEggPath(ctx, this.rx, this.ry);
      ctx.save();
      ctx.clip();

      // 1. Soft luminous 3D watercolor shading (sunlight upper-right like m05.jpg!)
      const g = ctx.createRadialGradient(
        this.rx * 0.28, -this.ry * 0.34, this.rx * 0.12,
        -this.rx * 0.12, this.ry * 0.1, this.ry * 1.38
      );
      g.addColorStop(0, pal.rim);
      g.addColorStop(0.26, pal.light);
      g.addColorStop(0.68, pal.mid);
      g.addColorStop(1, pal.shadow);
      ctx.fillStyle = g;
      ctx.fillRect(-this.rx - 10, -this.ry - 10, this.rx * 2 + 20, this.ry * 2 + 20);

      // 2. Ultra-soft organic watercolor pigment mottling washes (no hard circles!)
      for (let i = 0; i < 10; i++) {
        const bx = U.randRange(-this.rx * 0.75, this.rx * 0.75, rng);
        const by = U.randRange(-this.ry * 0.75, this.ry * 0.75, rng);
        const br = U.randRange(this.rx * 0.42, this.rx * 0.75, rng);
        const col = i % 3 === 0 ? pal.light : pal.shadow;
        const mg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        mg.addColorStop(0, U.hexAlpha(col, 0.085));
        mg.addColorStop(0.6, U.hexAlpha(col, 0.04));
        mg.addColorStop(1, U.hexAlpha(col, 0));
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Unique subtle pattern style layer (delicate storybook motifs)
      const pStyle = this.spec.patternStyle;
      if (pStyle === 'rings') {
        ctx.strokeStyle = U.hexAlpha(pal.speckles[0], 0.13);
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 10; i++) {
          const sx = U.randRange(-this.rx * 0.72, this.rx * 0.72, rng);
          const sy = U.randRange(-this.ry * 0.72, this.ry * 0.72, rng);
          const sr = U.randRange(4, 9.5, rng);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (pStyle === 'swirl') {
        ctx.strokeStyle = U.hexAlpha(pal.speckles[1], 0.12);
        ctx.lineWidth = 2.0;
        for (let i = 0; i < 4; i++) {
          const sy = -this.ry * 0.48 + i * this.ry * 0.3;
          ctx.beginPath();
          ctx.moveTo(-this.rx, sy);
          ctx.bezierCurveTo(
            -this.rx * 0.3, sy - 14,
            this.rx * 0.3, sy + 14,
            this.rx, sy - 4
          );
          ctx.stroke();
        }
      } else if (pStyle === 'constellation') {
        for (let i = 0; i < 9; i++) {
          const sx = U.randRange(-this.rx * 0.7, this.rx * 0.7, rng);
          const sy = U.randRange(-this.ry * 0.7, this.ry * 0.7, rng);
          U.drawSparkleStar(ctx, sx, sy, 3.0 + rng() * 2.5, pal.rim, 0.34, rng() * 0.5);
        }
      } else if (pStyle === 'blossom') {
        for (let i = 0; i < 7; i++) {
          const sx = U.randRange(-this.rx * 0.72, this.rx * 0.72, rng);
          const sy = U.randRange(-this.ry * 0.7, this.ry * 0.7, rng);
          ctx.fillStyle = U.hexAlpha(pal.speckles[2], 0.16);
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. Fine, dense painterly eggshell speckles (closely matching assets/m05.jpg!)
      const speckCount = 260;
      for (let i = 0; i < speckCount; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const sx = Math.cos(ang) * this.rx * 0.95 * rad;
        const sy = Math.sin(ang) * this.ry * 0.95 * rad;
        const col = U.pick(pal.speckles, rng);
        const size = rng() < 0.76
          ? U.randRange(0.7, 1.9, rng)
          : rng() < 0.94
            ? U.randRange(2.0, 3.4, rng)
            : U.randRange(3.5, 4.8, rng);
        const alpha = U.randRange(0.2, 0.64, rng);
        ctx.fillStyle = U.hexAlpha(col, alpha);
        ctx.beginPath();
        ctx.ellipse(
          sx, sy,
          size * (0.68 + rng() * 0.55),
          size * (0.62 + rng() * 0.5),
          rng() * Math.PI,
          0, Math.PI * 2
        );
        ctx.fill();
      }

      // 5. Warm golden rim highlight from sun (upper right) + nest bounce bottom
      const rimGrad = ctx.createRadialGradient(
        this.rx * 0.45, -this.ry * 0.42, 2,
        this.rx * 0.35, -this.ry * 0.35, this.rx * 0.85
      );
      rimGrad.addColorStop(0, 'rgba(255, 250, 234, 0.48)');
      rimGrad.addColorStop(0.55, 'rgba(255, 245, 218, 0.14)');
      rimGrad.addColorStop(1, 'rgba(255, 245, 218, 0)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(-this.rx - 10, -this.ry - 10, this.rx * 2 + 20, this.ry * 2 + 20);

      // Subtle dark ambient shadow at lower base where tucked into nest
      const baseShadow = ctx.createLinearGradient(0, this.ry * 0.35, 0, this.ry);
      baseShadow.addColorStop(0, 'rgba(54, 42, 32, 0)');
      baseShadow.addColorStop(1, 'rgba(54, 42, 32, 0.32)');
      ctx.fillStyle = baseShadow;
      ctx.fillRect(-this.rx - 10, this.ry * 0.3, this.rx * 2 + 20, this.ry * 0.8);

      ctx.restore(); // unclip

      // 6. Delicate warm-sepia storybook ink outline
      traceEggPath(ctx, this.rx, this.ry);
      ctx.strokeStyle = U.hexAlpha(U.mixHex(pal.shadow, '#4a382c', 0.55), 0.72);
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.restore();
      return c;
    }

    hitTest(wx, wy, margin) {
      if (this.state === 'hatched') return false;
      const m = margin || 16;
      const dx = wx - this.x;
      const dy = wy - this.y;
      const ca = Math.cos(-(this.baseTilt + this.wobbleAngle));
      const sa = Math.sin(-(this.baseTilt + this.wobbleAngle));
      const lx = dx * ca - dy * sa;
      const ly = dx * sa + dy * ca;
      const nx = lx / (this.rx + m);
      const ny = ly / (this.ry + m);
      return nx * nx + ny * ny <= 1.0;
    }

    worldToLocal(wx, wy) {
      const dx = wx - this.x;
      const dy = wy - this.y;
      const a = -(this.baseTilt + this.wobbleAngle);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return {
        x: dx * ca - dy * sa,
        y: dx * sa + dy * ca,
      };
    }

    // Player rubs across egg surface
    applyRub(wx, wy, speed, world) {
      if (this.state !== 'incubating' || this.arrivalT < 0.85) return;
      const local = this.worldToLocal(wx, wy);
      const u = U.clamp((local.x / this.rx + 1) * 0.5, 0, 0.999);
      const v = U.clamp((local.y / this.ry + 1) * 0.5, 0, 0.999);

      // Paint into 2D persistent warmth grid (gaussian kernel)
      const gx = u * (this.gridW - 1);
      const gy = v * (this.gridH - 1);
      const energy = U.clamp(0.22 + speed * 0.015, 0.22, 0.52);
      for (let j = 0; j < this.gridH; j++) {
        for (let i = 0; i < this.gridW; i++) {
          const d2 = (i - gx) * (i - gx) + (j - gy) * (j - gy);
          if (d2 < 4.2) {
            const idx = j * this.gridW + i;
            const add = energy * Math.exp(-d2 * 0.58);
            this.heatGrid[idx] = Math.min(1.0, this.heatGrid[idx] + add);
          }
        }
      }

      // Record zone distribution for dragon genetics!
      if (v < 0.36) this.history.rubTop += energy;
      else if (v < 0.68) this.history.rubMid += energy;
      else this.history.rubBottom += energy;
      this.history.rubStrokes += 0.25;
      this.rubTotal += energy;

      // Melt frost-dew into real dripping liquid water droplets!
      if (this.frost > 0.04) {
        this.frost = Math.max(0, this.frost - energy * 0.5);
        this.wetness = Math.min(1, this.wetness + 0.22);
        if (Math.random() < 0.6) {
          this.spawnDroplet(local.x, local.y, 'melt');
        }
      }

      // Responsive warmth accumulation: ~2-3 seconds of gentle rubbing hatches cleanly!
      const gain = (0.018 + Math.min(0.052, speed * 0.0024)) * (this.tuckedFeather ? 1.25 : 1.0);
      this.addWarmth(gain, world);

      // Bead glowing golden warmth-dew droplets that slide down the egg
      if (Math.random() < 0.18 && this.droplets.length < 14) {
        this.spawnDroplet(local.x, local.y, 'warmth');
      }

      // Gentle joyful wobble toward rub side
      this.wobbleVel += (local.x / this.rx) * 0.42;
      this.babyShiftTargetX = U.clamp(local.x * 0.2, -16, 16);
      this.babyShiftTargetY = U.clamp(local.y * 0.16, -16, 16);

      ED.Audio.playRubWarm(this.warmth, speed);
    }

    // Pressing & holding a warm hand still on an egg also gently warms it!
    applyHoldWarm(wx, wy, dt, world) {
      if (this.state !== 'incubating' || this.arrivalT < 0.85) return;
      const local = this.worldToLocal(wx, wy);
      const u = U.clamp((local.x / this.rx + 1) * 0.5, 0, 0.999);
      const v = U.clamp((local.y / this.ry + 1) * 0.5, 0, 0.999);
      const gx = u * (this.gridW - 1);
      const gy = v * (this.gridH - 1);
      for (let j = 0; j < this.gridH; j++) {
        for (let i = 0; i < this.gridW; i++) {
          const d2 = (i - gx) * (i - gx) + (j - gy) * (j - gy);
          if (d2 < 4.0) {
            const idx = j * this.gridW + i;
            this.heatGrid[idx] = Math.min(1.0, this.heatGrid[idx] + dt * 1.4 * Math.exp(-d2 * 0.6));
          }
        }
      }
      if (v < 0.36) this.history.rubTop += dt * 0.6;
      else if (v < 0.68) this.history.rubMid += dt * 0.6;
      else this.history.rubBottom += dt * 0.6;
      this.rubTotal += dt * 0.6;
      this.addWarmth(dt * 0.26, world);
    }

    // Player taps egg to encourage baby inside
    applyTap(wx, wy, world) {
      if (this.state !== 'incubating' || this.arrivalT < 0.85) return;
      const local = this.worldToLocal(wx, wy);
      this.tapCount += 1;
      this.history.tapCount += 1;

      // Immediate knock impulse + baby knocks back!
      const side = local.x >= 0 ? -1 : 1;
      this.wobbleVel += side * 2.8;
      this.squashVel += 1.85;
      this.babyShiftTargetX = -side * 14;
      this.babyShiftTargetY = -9;

      // Localized warm tap bloom in heat grid
      const u = U.clamp((local.x / this.rx + 1) * 0.5, 0, 0.999);
      const v = U.clamp((local.y / this.ry + 1) * 0.5, 0, 0.999);
      const gx = u * (this.gridW - 1);
      const gy = v * (this.gridH - 1);
      for (let j = 0; j < this.gridH; j++) {
        for (let i = 0; i < this.gridW; i++) {
          const d2 = (i - gx) * (i - gx) + (j - gy) * (j - gy);
          if (d2 < 3.8) {
            const idx = j * this.gridW + i;
            this.heatGrid[idx] = Math.min(1.0, this.heatGrid[idx] + 0.52 * Math.exp(-d2 * 0.62));
          }
        }
      }

      // Generous warmth step: ~6 taps progress cleanly through all 4 crack stages and hatch!
      this.addWarmth(0.175, world);

      // If already cracked, tapping pops off painted shell shards!
      if (this.crackStage >= 1 && world) {
        this._emitShards(world, 3 + Math.floor(Math.random() * 2), wx, wy);
        ED.Audio.playCrack(this.crackStage * 0.25);
      }

      ED.Audio.playEggTap(this.warmth);

      if (world) {
        for (let i = 0; i < 10; i++) {
          world.spawnSparkle(
            wx + U.randRange(-28, 28),
            wy + U.randRange(-28, 24),
            this.spec.palette.rim,
            U.randRange(4.5, 10)
          );
        }
      }
    }

    tuckFeather(palette, world) {
      this.tuckedFeather = {
        palette: palette || 'blush',
        swayPhase: Math.random() * Math.PI * 2,
      };
      this.history.tuckedFeather = palette || 'blush';
      this.frost = Math.max(0, this.frost - 0.5);
      this.addWarmth(0.06, world);
      this.wobbleVel += 1.4;
      ED.Audio.playFeatherTuck();
    }

    spawnDroplet(localX, localY, kind) {
      if (this.droplets.length >= 16) return;
      this.droplets.push({
        lx: U.clamp(localX, -this.rx * 0.78, this.rx * 0.78),
        ly: U.clamp(localY, -this.ry * 0.75, this.ry * 0.65),
        vy: kind === 'warmth' ? 14 : 26,
        r: kind === 'warmth' ? U.randRange(3.2, 5.2) : U.randRange(3.6, 5.8),
        kind: kind || 'rain', // 'rain' | 'melt' | 'warmth'
        trail: [],
      });
    }

    addWarmth(amount, world) {
      if (this.state !== 'incubating') return;
      this.warmth = U.clamp(this.warmth + amount, 0, 1);

      // Clear, unmistakable progressive cracking thresholds!
      const thresholds = [0.20, 0.42, 0.64, 0.84];
      while (this.crackStage < thresholds.length && this.warmth >= thresholds[this.crackStage]) {
        this.crackStage += 1;
        this._addCrackBranch(this.crackStage);
        this.wobbleVel += (Math.random() < 0.5 ? -1 : 1) * 3.6;
        this.squashVel += 2.2;
        ED.Audio.playCrack(this.crackStage * 0.28);
        if (world) {
          this._emitShards(world, 4 + this.crackStage, this.x, this.y - this.ry * 0.18);
          for (let i = 0; i < 12; i++) {
            world.spawnSparkle(
              this.x + U.randRange(-this.rx * 0.85, this.rx * 0.85),
              this.y + U.randRange(-this.ry * 0.75, this.ry * 0.45),
              '#fff0c8',
              U.randRange(5, 12)
            );
          }
          if (world.onEggCrack) {
            world.onEggCrack(this, this.crackStage);
          }
        }
      }

      if (this.warmth >= 0.99 && this.state === 'incubating') {
        this.beginHatching(world);
      }
    }

    _addCrackBranch(stage) {
      const rng = U.createRng(this.seed + stage * 997);
      // Place cracks clearly in the visible upper-to-mid face of the egg (never hidden in moss!)
      const anchors = [
        [-0.22, -0.26],
        [0.24, -0.14],
        [-0.08, 0.04],
        [0.14, -0.44],
      ];
      const [ax, ay] = anchors[(stage - 1) % anchors.length];
      const startX = ax * this.rx + U.randRange(-12, 12, rng);
      const startY = ay * this.ry + U.randRange(-10, 10, rng);
      const segments = 5 + stage;
      let cx = startX;
      let cy = startY;
      let ang = U.randRange(-0.8, 0.8, rng) + (stage % 2 === 0 ? Math.PI : 0);
      const pts = [{ x: cx, y: cy }];
      for (let i = 0; i < segments; i++) {
        const len = U.randRange(20, 34, rng);
        ang += U.randRange(-0.95, 0.95, rng);
        cx = U.clamp(cx + Math.cos(ang) * len, -this.rx * 0.86, this.rx * 0.86);
        cy = U.clamp(cy + Math.sin(ang) * len, -this.ry * 0.78, this.ry * 0.45);
        pts.push({ x: cx, y: cy });
      }
      // Two clear branching side forks
      const forks = [];
      for (let f = 0; f < 2; f++) {
        const idx = Math.min(pts.length - 1, 1 + f * 2);
        const pivot = pts[idx];
        const fang = ang + (f === 0 ? 1.15 : -1.15);
        const fmidX = U.clamp(pivot.x + Math.cos(fang) * 16, -this.rx * 0.85, this.rx * 0.85);
        const fmidY = U.clamp(pivot.y + Math.sin(fang) * 16, -this.ry * 0.78, this.ry * 0.48);
        const fendX = U.clamp(fmidX + Math.cos(fang + (f === 0 ? 0.5 : -0.5)) * 16, -this.rx * 0.86, this.rx * 0.86);
        const fendY = U.clamp(fmidY + Math.sin(fang + (f === 0 ? 0.5 : -0.5)) * 16, -this.ry * 0.78, this.ry * 0.5);
        forks.push([
          { x: pivot.x, y: pivot.y },
          { x: fmidX, y: fmidY },
          { x: fendX, y: fendY },
        ]);
      }
      this.cracks.push({
        pts,
        forks,
        stage,
        growth: 0.35, // immediately visible and finishes growing fast!
      });
    }

    _emitShards(world, count, wx, wy) {
      if (!world || !world.spawnShellShard) return;
      for (let i = 0; i < count; i++) {
        world.spawnShellShard(
          wx + U.randRange(-this.rx * 0.45, this.rx * 0.45),
          wy + U.randRange(-this.ry * 0.35, this.ry * 0.2),
          this.spec.palette
        );
      }
    }

    beginHatching(world) {
      if (this.state !== 'incubating') return;
      this.state = 'hatching';
      this.hatchTimer = 0;
      this.capPopProgress = 0;
      ED.Audio.playCrack(1.0);
      if (world) {
        world.onEggStartHatching(this);
      }
    }

    update(dt, time, world) {
      // Arrival animation
      if (this.arrivalT < 1) {
        this.arrivalT = Math.min(1, this.arrivalT + dt * (this.arrivalMode === 'parachute' ? 0.34 : 0.72));
        const ease = U.smoothstep(0, 1, this.arrivalT);
        if (this.arrivalMode === 'parachute') {
          this.x = U.lerp(this.homeX - 60, this.homeX, ease) + Math.sin(time * 2.5) * (1 - ease) * 32;
          this.y = U.lerp(-180, this.homeY, ease);
          this.wobbleAngle = Math.sin(time * 2.5) * (1 - ease) * 0.16;
        } else {
          this.x = U.lerp(this.homeX + 150, this.homeY ? this.homeX : this.homeX, ease);
          this.y = U.lerp(this.homeY - 28, this.homeY, ease) - Math.sin(ease * Math.PI) * 26;
          this.wobbleAngle = (1 - ease) * 0.45;
        }
        return;
      }

      this.x = this.homeX;
      this.y = this.homeY;

      // Heartbeat faster as warmth climbs
      this.heartbeatPhase += dt * (2.6 + this.warmth * 3.8);
      this.babyShiftX = U.lerp(this.babyShiftX, this.babyShiftTargetX, dt * 3.2);
      this.babyShiftY = U.lerp(this.babyShiftY, this.babyShiftTargetY, dt * 3.2);

      // Spring wobble physics
      const k = 36;
      const damp = 5.4;
      this.wobbleVel += (-k * this.wobbleAngle - damp * this.wobbleVel) * dt;
      this.wobbleAngle += this.wobbleVel * dt;

      const sk = 42;
      const sd = 6.2;
      this.squashVel += (-sk * (this.squashY - 1) - sd * this.squashVel) * dt;
      this.squashY += this.squashVel * dt;
      this.squashX = 1 / Math.max(0.84, Math.min(1.18, this.squashY));

      // Heat grid diffusion (slow liquid spreading + very gradual cooling so glow lasts >10s!)
      const next = new Float32Array(this.heatGrid.length);
      for (let j = 0; j < this.gridH; j++) {
        for (let i = 0; i < this.gridW; i++) {
          const idx = j * this.gridW + i;
          const self = this.heatGrid[idx];
          let sum = 0;
          let cnt = 0;
          if (i > 0) { sum += this.heatGrid[idx - 1]; cnt++; }
          if (i < this.gridW - 1) { sum += this.heatGrid[idx + 1]; cnt++; }
          if (j > 0) { sum += this.heatGrid[idx - this.gridW]; cnt++; }
          if (j < this.gridH - 1) { sum += this.heatGrid[idx + this.gridW]; cnt++; }
          const avg = sum / cnt;
          // Diffuses gently across surface & persists ~14 seconds
          const diffused = self + (avg - self) * Math.min(0.4, dt * 1.15);
          next[idx] = Math.max(0, diffused - dt * 0.052);
        }
      }
      this.heatGrid = next;

      // Passive warmth from tucked feather, cuddling baby dragon, or sunbeam
      if (this.state === 'incubating') {
        if (this.tuckedFeather) {
          this.addWarmth(dt * 0.011, world);
        }
        if (this.cuddleBoost > 0) {
          this.addWarmth(dt * 0.016 * this.cuddleBoost, world);
          this.cuddleBoost = Math.max(0, this.cuddleBoost - dt * 0.6);
        }
        if (this.pollenGlow > 0) {
          this.pollenGlow = Math.max(0, this.pollenGlow - dt * 0.12);
        }

        // Autonomous idle baby movement inside egg (keeps eggs alive during 35s+ idle!)
        this.idleTimer -= dt;
        if (this.idleTimer <= 0) {
          this.idleTimer = 2.4 + Math.random() * 4.2 - this.warmth * 1.2;
          const kick = (Math.random() < 0.5 ? -1 : 1) * (0.9 + this.warmth * 1.6);
          this.wobbleVel += kick;
          this.squashVel += 0.45 + this.warmth * 0.5;
          this.babyShiftTargetX = U.randRange(-11, 11);
          this.babyShiftTargetY = U.randRange(-9, 9);
          // Warm eggs gently emit occasional sparkles on idle wiggle
          if (this.warmth > 0.25 && world) {
            world.spawnSparkle(
              this.x + U.randRange(-this.rx * 0.7, this.rx * 0.7),
              this.y + U.randRange(-this.ry * 0.7, this.ry * 0.3),
              this.spec.palette.rim,
              U.randRange(3.5, 7)
            );
          }
        }
      }

      // Grow cracks organically
      for (let i = 0; i < this.cracks.length; i++) {
        if (this.cracks[i].growth < 1) {
          this.cracks[i].growth = Math.min(1, this.cracks[i].growth + dt * 2.1);
        }
      }

      // Update surface liquid droplets sliding down curved shell
      this.wetness = Math.max(0, this.wetness - dt * 0.08);
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const d = this.droplets[i];
        d.trail.push({ x: d.lx, y: d.ly });
        if (d.trail.length > 7) d.trail.shift();
        d.vy += (d.kind === 'warmth' ? 12 : 34) * dt;
        d.ly += d.vy * dt;
        // Follow egg ovoid contour slightly outward then inward near base
        const normY = U.clamp(d.ly / this.ry, -0.95, 0.95);
        const contourHalfW = this.rx * Math.sqrt(Math.max(0.05, 1 - normY * normY));
        d.lx = U.clamp(d.lx * 0.996, -contourHalfW * 0.88, contourHalfW * 0.88);

        if (d.ly > this.ry * 0.86) {
          // Drip off bottom into nest/moss!
          if (world && world.onEggDropletFall) {
            const wx = this.x + d.lx;
            const wy = this.y + this.ry * 0.88;
            world.onEggDropletFall(wx, wy, d.kind, this.spec.palette.flowerColor);
          }
          this.droplets.splice(i, 1);
        }
      }

      // Hatching progression (punchy & joyful!)
      if (this.state === 'hatching') {
        this.hatchTimer += dt;
        if (this.hatchTimer < 0.65) {
          // Rapid joyful pulsing wobble before shell pops
          this.wobbleAngle = Math.sin(this.hatchTimer * 30) * (0.09 + this.hatchTimer * 0.14);
          if (Math.random() < 0.55 && world) {
            world.spawnSparkle(
              this.x + U.randRange(-this.rx, this.rx),
              this.y + U.randRange(-this.ry, this.ry * 0.6),
              '#fff2cc',
              U.randRange(6, 13)
            );
          }
        } else {
          this.capPopProgress = Math.min(1, (this.hatchTimer - 0.65) / 0.55);
          if (!this.hatchedEmitted && this.capPopProgress >= 0.18) {
            this.hatchedEmitted = true;
            ED.Audio.playHatch();
            if (world) {
              this._emitShards(world, 12, this.x, this.y - this.ry * 0.25);
              world.onEggHatched(this);
            }
          }
          if (this.capPopProgress >= 1) {
            this.state = 'hatched';
          }
        }
      }
    }

    draw(ctx, time) {
      if (this.state === 'hatched') return;
      ctx.save();
      ctx.translate(this.x, this.y);

      // Draw parachute if arriving from sky!
      if (this.arrivalT < 1 && this.arrivalMode === 'parachute') {
        this._drawParachute(ctx, time, 1 - this.arrivalT);
      }

      // Shiver slightly when chilly frost is high
      const shiver = this.frost > 0.15 ? Math.sin(time * 38 + this.seed) * this.frost * 0.045 : 0;
      ctx.rotate(this.baseTilt + this.wobbleAngle + shiver);
      ctx.scale(this.squashX, this.squashY);

      // Soft warm ground contact shadow inside nest
      ctx.fillStyle = 'rgba(44, 30, 18, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, this.ry * 0.88, this.rx * 0.88, this.ry * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm outer aura when heated
      if (this.warmth > 0.12) {
        const pulse = 0.88 + Math.sin(this.heartbeatPhase) * 0.12;
        const auraR = this.ry * (1.2 + this.warmth * 0.35);
        const aura = ctx.createRadialGradient(0, 0, this.rx * 0.5, 0, 0, auraR);
        const auraAlpha = (this.warmth - 0.12) * 0.42 * pulse;
        aura.addColorStop(0, `rgba(255, 228, 152, ${auraAlpha})`);
        aura.addColorStop(0.55, `rgba(255, 206, 158, ${auraAlpha * 0.45})`);
        aura.addColorStop(1, 'rgba(255, 210, 160, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.state === 'hatching' && this.capPopProgress > 0) {
        this._drawSplittingEgg(ctx, time);
      } else {
        this._drawWholeEgg(ctx, time);
      }

      // Draw tucked feather blanket draped across lower egg
      if (this.tuckedFeather && this.capPopProgress < 0.3) {
        const sway = Math.sin(time * 2.2 + this.tuckedFeather.swayPhase) * 0.05;
        U.drawFeather(
          ctx,
          -this.rx * 0.92,
          this.ry * 0.56,
          this.rx * 1.95,
          this.rx * 0.54,
          -0.28 + sway,
          this.tuckedFeather.palette,
          -0.22,
          0.95
        );
      }

      ctx.restore();
    }

    _drawWholeEgg(ctx, time) {
      // 1. Pre-rendered watercolor speckled shell
      ctx.drawImage(
        this.textureCanvas,
        -this.textureCanvas.width / 2,
        -this.textureCanvas.height / 2
      );

      ctx.save();
      traceEggPath(ctx, this.rx, this.ry);
      ctx.clip();

      // 2. Subsurface translucency + curled baby dragon shadow inside!
      if (this.warmth > 0.14) {
        const glowAmt = U.smoothstep(0.14, 0.95, this.warmth);
        const beat = 0.85 + Math.pow(Math.max(0, Math.sin(this.heartbeatPhase)), 4) * 0.35;
        const inner = ctx.createRadialGradient(
          this.babyShiftX * 0.4,
          this.ry * 0.08 + this.babyShiftY * 0.4,
          this.rx * 0.08,
          0,
          this.ry * 0.05,
          this.ry * 0.95
        );
        inner.addColorStop(0, `rgba(255, 240, 176, ${0.52 * glowAmt * beat})`);
        inner.addColorStop(0.55, `rgba(255, 212, 132, ${0.28 * glowAmt})`);
        inner.addColorStop(1, 'rgba(255, 198, 120, 0)');
        ctx.fillStyle = inner;
        ctx.fillRect(-this.rx, -this.ry, this.rx * 2, this.ry * 2);

        // Curled baby silhouette visible through warm translucent shell!
        const silAlpha = U.smoothstep(0.22, 0.78, this.warmth) * 0.32 * beat;
        if (silAlpha > 0.02) {
          this._drawInternalBabyShadow(ctx, silAlpha, time);
        }
      }

      // 3. Persistent 2D rubbed warmth heat-map glow on surface
      for (let j = 0; j < this.gridH; j++) {
        for (let i = 0; i < this.gridW; i++) {
          const val = this.heatGrid[j * this.gridW + i];
          if (val > 0.03) {
            const px = ((i / (this.gridW - 1)) * 2 - 1) * this.rx;
            const py = ((j / (this.gridH - 1)) * 2 - 1) * this.ry;
            const rad = this.rx * 0.48;
            const hg = ctx.createRadialGradient(px, py, 0, px, py, rad);
            hg.addColorStop(0, `rgba(255, 236, 168, ${val * 0.56})`);
            hg.addColorStop(0.55, `rgba(255, 204, 140, ${val * 0.24})`);
            hg.addColorStop(1, 'rgba(255, 196, 130, 0)');
            ctx.fillStyle = hg;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. Frost-dew shimmer when chilly breeze hits
      if (this.frost > 0.02) {
        const fg = ctx.createLinearGradient(-this.rx, -this.ry, this.rx, this.ry * 0.5);
        fg.addColorStop(0, `rgba(210, 238, 255, ${this.frost * 0.52})`);
        fg.addColorStop(0.6, `rgba(176, 214, 242, ${this.frost * 0.28})`);
        fg.addColorStop(1, 'rgba(176, 214, 242, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(-this.rx, -this.ry, this.rx * 2, this.ry * 2);
      }

      // 5. Golden pollen glow from butterfly visits
      if (this.pollenGlow > 0.02) {
        const pg = ctx.createRadialGradient(0, -this.ry * 0.35, 2, 0, -this.ry * 0.35, this.rx * 0.9);
        pg.addColorStop(0, `rgba(255, 242, 180, ${this.pollenGlow * 0.45})`);
        pg.addColorStop(1, 'rgba(255, 230, 160, 0)');
        ctx.fillStyle = pg;
        ctx.fillRect(-this.rx, -this.ry, this.rx * 2, this.ry * 2);
      }

      // 6. Surface liquid droplets & glistening trails
      for (let i = 0; i < this.droplets.length; i++) {
        const d = this.droplets[i];
        // Wet trail behind droplet
        if (d.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(d.trail[0].x, d.trail[0].y);
          for (let t = 1; t < d.trail.length; t++) {
            ctx.lineTo(d.trail[t].x, d.trail[t].y);
          }
          ctx.strokeStyle =
            d.kind === 'warmth'
              ? 'rgba(255, 244, 194, 0.45)'
              : 'rgba(225, 244, 255, 0.5)';
          ctx.lineWidth = d.r * 0.72;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        // Teardrop bead
        ctx.beginPath();
        ctx.ellipse(d.lx, d.ly, d.r * 0.82, d.r * 1.15, 0, 0, Math.PI * 2);
        ctx.fillStyle =
          d.kind === 'warmth'
            ? 'rgba(255, 236, 168, 0.75)'
            : 'rgba(218, 242, 255, 0.78)';
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(d.lx - d.r * 0.25, d.ly - d.r * 0.3, d.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Organic growing crack network with golden light peeking through!
      if (this.cracks.length > 0) {
        this._drawCracks(ctx);
      }

      ctx.restore();
    }

    _drawInternalBabyShadow(ctx, alpha, time) {
      ctx.save();
      const breathe = 1 + Math.sin(time * 3.1 + this.seed) * 0.04;
      ctx.translate(this.babyShiftX, this.ry * 0.08 + this.babyShiftY);
      ctx.scale(breathe, breathe);
      ctx.fillStyle = `rgba(116, 74, 48, ${alpha})`;

      // Curled dragon head
      ctx.beginPath();
      ctx.ellipse(-this.rx * 0.06, -this.ry * 0.14, this.rx * 0.26, this.ry * 0.18, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Tiny snout
      ctx.beginPath();
      ctx.ellipse(this.rx * 0.16, -this.ry * 0.1, this.rx * 0.13, this.ry * 0.09, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Curled body & tail
      ctx.beginPath();
      ctx.ellipse(-this.rx * 0.04, this.ry * 0.18, this.rx * 0.34, this.ry * 0.24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Tiny folded wing silhouette
      ctx.beginPath();
      ctx.moveTo(-this.rx * 0.16, 0);
      ctx.quadraticCurveTo(-this.rx * 0.48, -this.ry * 0.06, -this.rx * 0.38, this.ry * 0.22);
      ctx.closePath();
      ctx.fill();

      // Tiny warm heartbeat spark in chest
      const heartPulse = 0.5 + 0.5 * Math.pow(Math.max(0, Math.sin(this.heartbeatPhase)), 3);
      ctx.fillStyle = `rgba(255, 244, 198, ${alpha * 1.45 * heartPulse})`;
      ctx.beginPath();
      ctx.arc(this.rx * 0.02, this.ry * 0.12, 7 + heartPulse * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawCracks(ctx) {
      const glowExtra = this.state === 'hatching' ? 1.0 : this.warmth;
      for (let c = 0; c < this.cracks.length; c++) {
        const crack = this.cracks[c];
        const pts = crack.pts;
        const maxSeg = Math.max(1, Math.floor((pts.length - 1) * crack.growth));

        // Bright golden light spilling through fissure!
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i <= maxSeg; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.strokeStyle = `rgba(255, 242, 174, ${0.55 + glowExtra * 0.45})`;
        ctx.lineWidth = 6.2 + glowExtra * 4.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Bold warm-umber fracture line clearly readable at a glance!
        ctx.strokeStyle = 'rgba(64, 42, 28, 0.92)';
        ctx.lineWidth = 2.5 + (crack.stage >= 3 ? 0.6 : 0);
        ctx.stroke();

        // Branching side forks
        if (crack.forks && crack.growth > 0.45) {
          for (let f = 0; f < crack.forks.length; f++) {
            const fk = crack.forks[f];
            ctx.beginPath();
            ctx.moveTo(fk[0].x, fk[0].y);
            for (let k = 1; k < fk.length; k++) {
              ctx.lineTo(fk[k].x, fk[k].y);
            }
            ctx.strokeStyle = `rgba(255, 240, 170, ${0.46 + glowExtra * 0.45})`;
            ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(64, 42, 28, 0.86)';
            ctx.lineWidth = 1.9;
            ctx.stroke();
          }
        }

        // At stage 3+, show a small chipped peek-hole with warm glowing inner spark!
        if (crack.stage >= 3 && pts.length > 2) {
          const hp = pts[2];
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(hp.x - 9, hp.y - 4);
          ctx.lineTo(hp.x + 8, hp.y - 8);
          ctx.lineTo(hp.x + 5, hp.y + 9);
          ctx.lineTo(hp.x - 7, hp.y + 6);
          ctx.closePath();
          ctx.fillStyle = '#4a3222';
          ctx.fill();
          ctx.fillStyle = `rgba(255, 242, 184, ${0.65 + glowExtra * 0.35})`;
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    _drawSplittingEgg(ctx, _time) {
      const p = this.capPopProgress;
      const alpha = 1 - U.smoothstep(0.6, 1.0, p);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Golden burst light from center
      const bg = ctx.createRadialGradient(0, -10, 4, 0, -10, this.ry * (1.2 + p * 0.9));
      bg.addColorStop(0, `rgba(255, 252, 224, ${0.9 * (1 - p)})`);
      bg.addColorStop(0.5, `rgba(255, 226, 164, ${0.45 * (1 - p)})`);
      bg.addColorStop(1, 'rgba(255, 220, 160, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, -10, this.ry * (1.2 + p * 0.9), 0, Math.PI * 2);
      ctx.fill();

      // Bottom half shell
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-this.rx * 1.2, -4);
      ctx.lineTo(-this.rx * 0.5, 10);
      ctx.lineTo(0, -6);
      ctx.lineTo(this.rx * 0.45, 12);
      ctx.lineTo(this.rx * 1.2, -4);
      ctx.lineTo(this.rx * 1.2, this.ry * 1.3);
      ctx.lineTo(-this.rx * 1.2, this.ry * 1.3);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(this.textureCanvas, -this.textureCanvas.width / 2, -this.textureCanvas.height / 2);
      ctx.restore();

      // Top cap flying upward & tilting like a little hat!
      ctx.save();
      ctx.translate(-p * 34, -p * 115);
      ctx.rotate(-p * 0.85);
      ctx.beginPath();
      ctx.moveTo(-this.rx * 1.2, -this.ry * 1.3);
      ctx.lineTo(this.rx * 1.2, -this.ry * 1.3);
      ctx.lineTo(this.rx * 1.2, -4);
      ctx.lineTo(this.rx * 0.45, 12);
      ctx.lineTo(0, -6);
      ctx.lineTo(-this.rx * 0.5, 10);
      ctx.lineTo(-this.rx * 1.2, -4);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(this.textureCanvas, -this.textureCanvas.width / 2, -this.textureCanvas.height / 2);
      ctx.restore();

      ctx.restore();
    }

    _drawParachute(ctx, time, fade) {
      ctx.save();
      ctx.globalAlpha = U.clamp(fade * 1.4, 0, 1);
      // Gossamer glowing dandelion threads
      ctx.strokeStyle = 'rgba(255, 246, 218, 0.72)';
      ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10, -this.ry * 0.85);
        ctx.quadraticCurveTo(i * 22, -this.ry - 48, i * 28, -this.ry - 90);
        ctx.stroke();
      }
      // Fluffy luminous dandelion crown + floating feathers
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(time * 3 + i) * 0.08;
        U.drawFeather(
          ctx,
          i * 12,
          -this.ry - 88,
          56,
          20,
          -Math.PI / 2 + i * 0.34 + sway,
          i % 2 === 0 ? 'cream' : 'blush',
          0.12,
          0.92
        );
      }
      ctx.restore();
    }
  }

  ED.DragonEgg = DragonEgg;
  ED.traceEggPath = traceEggPath;
})(window);

(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});

  // Represents both the active workbench dorodango AND any placed shelf dorodango.
  // Maintains a procedural pigment/pattern texture canvas so mixed clays, marbled swirls,
  // golden fine sand coats, slip glazes, mica sparkles, and pressed flower petals persist!
  class Dorodango {
    constructor(opts) {
      opts = opts || {};
      this.seed = opts.seed !== undefined ? opts.seed : Math.random() * 1000;
      this.radius = opts.radius !== undefined ? opts.radius : 48;
      this.targetRadius = this.radius;

      // Primary mixed pigment color
      const base = opts.color || { ...M02.PIGMENTS.cocoa.color };
      this.color = { r: base.r, g: base.g, b: base.b };
      this.glossBoost = opts.glossBoost !== undefined ? opts.glossBoost : 1.08;
      this.drySpeed = opts.drySpeed !== undefined ? opts.drySpeed : 1.0;

      // Material state (continuous 0..1)
      this.roundness = opts.roundness !== undefined ? opts.roundness : 0.35; // 0 lumpy -> 1 spherical
      this.polish = opts.polish !== undefined ? opts.polish : 0.06; // 0 rough -> 0.35 smooth -> 0.70 glossy -> 1.0 mirror
      this.moisture = opts.moisture !== undefined ? opts.moisture : 0.52; // 0 bone-dry -> 0.45 ideal -> 1.0 soupy
      this.slump = opts.slump !== undefined ? opts.slump : 0.0; // 0 firm -> 1 melted/flattened
      this.mica = opts.mica !== undefined ? opts.mica : 0.0; // iridescent sparkle dust 0..1
      this.kintsugi = opts.kintsugi !== undefined ? opts.kintsugi : 0.0; // repaired golden vein beauty
      this.age = opts.age || 0;
      this.rubCount = 0;
      this.rubEnergy = 0;

      // Dynamic wobble animation (squish/bounce)
      this.wobblePhase = 0;
      this.wobbleAmp = 0;
      this.spinAngle = 0;

      // Cracks: array of branching fissure paths in normalized sphere coords (-1..1)
      this.cracks = opts.cracks ? opts.cracks.slice() : [];
      this.repairedVeins = opts.repairedVeins ? opts.repairedVeins.slice() : [];

      // Specular twinkling sparkles
      this.sparkles = [];
      for (let i = 0; i < 4; i++) {
        this.sparkles.push({
          angle: M02.rand(0, Math.PI * 2),
          dist: M02.rand(0.18, 0.72),
          phase: M02.rand(0, Math.PI * 2),
          speed: M02.rand(1.6, 3.2),
        });
      }

      // Offscreen pigment texture canvas (160x160) for watercolor marbling, speckles & petals
      this.texSize = 160;
      this.texCanvas = document.createElement('canvas');
      this.texCanvas.width = this.texSize;
      this.texCanvas.height = this.texSize;
      this.texCtx = this.texCanvas.getContext('2d');

      this._initBaseTexture(opts.swirlColor, opts.speckleColor, opts.petals);
    }

    _initBaseTexture(swirlColor, speckleColor, petals) {
      const ctx = this.texCtx;
      const s = this.texSize;
      const rng = M02.makeRng(Math.floor(this.seed * 9973) + 17);

      ctx.clearRect(0, 0, s, s);
      ctx.fillStyle = M02.rgb(this.color);
      ctx.fillRect(0, 0, s, s);

      // Subtle hand-painted clay mottling so even a single soil feels organic like gouache
      for (let i = 0; i < 36; i++) {
        const x = rng() * s;
        const y = rng() * s;
        const r = 10 + rng() * 28;
        const delta = (rng() - 0.5) * 0.24;
        const col = M02.shadeColor(this.color, delta);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, M02.rgb(col, 0.34));
        g.addColorStop(1, M02.rgb(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (swirlColor) {
        this.paintSwirl(swirlColor, 0.55);
      }
      if (speckleColor) {
        this.paintSpeckles(speckleColor, 48);
      }
      if (petals) {
        for (let i = 0; i < petals.length; i++) {
          this.paintPetalFleck(petals[i]);
        }
      }
    }

      // Mix another soil/pigment into the dorodango: boldly transforms the ENTIRE surface base color!
    addPigment(pigment, amount, mode) {
      const amt = M02.clamp(amount || 0.68, 0.35, 0.88);
      this.color = M02.mixColor(this.color, pigment.color, amt);
      this.glossBoost = M02.lerp(this.glossBoost, pigment.glossBoost || 1.1, amt);
      this.drySpeed = M02.lerp(this.drySpeed, pigment.drySpeed || 1.0, amt);

      // Re-coat the entire surface texture with the new rich mixed base color so the whole ball
      // unmistakably turns red / gold / white / green / purple / blue — not just specks on brown!
      const ctx = this.texCtx;
      const s = this.texSize;
      ctx.save();
      ctx.fillStyle = M02.rgb(this.color, 0.88);
      ctx.fillRect(0, 0, s, s);
      ctx.restore();

      // Subtle hand-painted watercolor variation in the new pigment's tones
      this.paintSwirl(pigment.light || M02.shadeColor(this.color, 0.2), 0.42);
      this.paintSwirl(pigment.color, 0.55);

      // Adding earth visibly grows the ball and firms up excess sogginess
      this.targetRadius = M02.clamp(this.targetRadius + (mode === 'dust' ? 2.4 : 4.2), 38, 66);
      this.moisture = M02.clamp(this.moisture - (mode === 'dust' ? 0.06 : 0.09), 0.18, 1.0);
      this.slump = Math.max(0, this.slump - 0.48);
      this.wobbleAmp = Math.min(0.24, this.wobbleAmp + 0.14);

      if (mode === 'dust' || pigment.isFineSand) {
        // Golden fine sand adds rich gold base + sparkling golden flecks & boosts smoothness!
        this.paintSpeckles(pigment.light || pigment.color, 44);
        this.roundness = Math.min(1, this.roundness + 0.08);
        this.polish = Math.min(1, this.polish + 0.05);
      } else if (mode === 'slip') {
        // Smooth creamy mud slip coats, rounds & heals cracks!
        this.moisture = M02.clamp(this.moisture + 0.14, 0.22, 0.78);
        this.roundness = Math.min(1, this.roundness + 0.16);
        this.polish = Math.min(1, this.polish + 0.08);
        this.healCracks(0.9, pigment.light || pigment.color);
      } else {
        // Regular earth clump: preserves hard-earned shine while shifting color dramatically!
        this.paintSpeckles(pigment.deep || M02.shadeColor(this.color, -0.2), 18);
        this.polish = Math.max(0.05, this.polish - 0.02);
      }
    }

    paintSwirl(col, alpha) {
      const ctx = this.texCtx;
      const s = this.texSize;
      ctx.save();
      ctx.globalAlpha = M02.clamp(alpha || 0.4, 0.08, 0.75);
      for (let i = 0; i < 6; i++) {
        const cx = M02.rand(s * 0.12, s * 0.88);
        const cy = M02.rand(s * 0.12, s * 0.88);
        const rx = M02.rand(18, 52);
        const ry = M02.rand(8, 22);
        const rot = M02.rand(0, Math.PI);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
        g.addColorStop(0, M02.rgb(col, 0.85));
        g.addColorStop(0.65, M02.rgb(col, 0.32));
        g.addColorStop(1, M02.rgb(col, 0));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    paintSpeckles(col, count) {
      const ctx = this.texCtx;
      const s = this.texSize;
      ctx.save();
      for (let i = 0; i < count; i++) {
        const x = M02.rand(8, s - 8);
        const y = M02.rand(8, s - 8);
        const r = M02.rand(1.1, 3.2);
        ctx.fillStyle = M02.rgb(col, M02.rand(0.45, 0.88));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    paintPetalFleck(petalColor) {
      const ctx = this.texCtx;
      const s = this.texSize;
      ctx.save();
      const x = M02.rand(24, s - 24);
      const y = M02.rand(24, s - 24);
      const rot = M02.rand(0, Math.PI * 2);
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = petalColor;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, M02.rand(5, 9), M02.rand(3, 5.5), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    addMica(amount) {
      this.mica = M02.clamp(this.mica + (amount || 0.35), 0, 1);
      this.paintSpeckles({ r: 255, g: 248, b: 222 }, 22);
      this.paintSpeckles({ r: 215, g: 238, b: 255 }, 14);
    }

    addWater(amount) {
      const amt = M02.clamp(amount || 0.16, 0.05, 0.35);
      this.moisture = M02.clamp(this.moisture + amt, 0, 1);
      this.wobbleAmp = Math.min(0.26, this.wobbleAmp + 0.13);

      // Moderate water helps bind & smooth rough clay!
      if (this.moisture <= 0.82) {
        this.roundness = Math.min(1, this.roundness + 0.1);
        if (this.polish < 0.48) {
          this.polish = Math.min(0.52, this.polish + 0.07);
        }
      }

      let healed = false;
      if (this.cracks.length > 0) {
        healed = this.healCracks(amt * 3.4);
      }

      // Only heavy drenching (>0.84) noticeably softens & starts slumping
      if (this.moisture > 0.84) {
        this.slump = Math.min(1, this.slump + 0.22);
        this.polish = Math.max(0.14, this.polish - amt * 0.15);
      }
      return healed;
    }

    healCracks(amount, veinColor) {
      if (this.cracks.length === 0) return false;
      let anyHealed = false;
      for (let i = this.cracks.length - 1; i >= 0; i--) {
        const cr = this.cracks[i];
        cr.wet = M02.clamp(cr.wet + amount * 1.4, 0, 1);
        cr.heal = M02.clamp(cr.heal + amount, 0, 1);
        if (cr.heal >= 1) {
          // Keep a subtle delicate repaired mineral vein!
          this.repairedVeins.push({
            pts: cr.pts,
            color: veinColor || (this.mica > 0.2 ? { r: 244, g: 215, b: 132 } : M02.shadeColor(this.color, 0.16)),
            alpha: 0.42,
          });
          if (this.repairedVeins.length > 6) this.repairedVeins.shift();
          this.cracks.splice(i, 1);
          this.kintsugi = Math.min(1, this.kintsugi + 0.35);
          anyHealed = true;
        }
      }
      return anyHealed;
    }

    spawnCrack() {
      if (this.cracks.length >= 4) return false;
      const a0 = M02.rand(0, Math.PI * 2);
      const r0 = M02.rand(0.05, 0.42);
      let x = Math.cos(a0) * r0;
      let y = Math.sin(a0) * r0;
      const dir = M02.rand(0, Math.PI * 2);
      const pts = [{ x, y }];
      const segs = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < segs; i++) {
        const a = dir + M02.rand(-0.55, 0.55);
        const step = M02.rand(0.11, 0.19);
        x = M02.clamp(x + Math.cos(a) * step, -0.78, 0.78);
        y = M02.clamp(y + Math.sin(a) * step, -0.78, 0.78);
        pts.push({ x, y });
      }
      // Small side branch
      const branch = [];
      if (pts.length > 2) {
        const mid = pts[Math.floor(pts.length / 2)];
        branch.push({ x: mid.x, y: mid.y });
        const ba = dir + (Math.random() < 0.5 ? 1.05 : -1.05);
        branch.push({
          x: M02.clamp(mid.x + Math.cos(ba) * 0.16, -0.78, 0.78),
          y: M02.clamp(mid.y + Math.sin(ba) * 0.16, -0.78, 0.78),
        });
      }
      this.cracks.push({ pts, branch, depth: 0.25, wet: 0, heal: 0 });
      this.polish = Math.max(0.15, this.polish - 0.1);
      return true;
    }

    // Core tactile interaction: rubbing/rolling the dorodango!
    // speedPx: pointer speed in logical px/sec
    // tool: 'hand' | 'cloth' | 'brush'
    // distPx: actual pointer travel distance this event (guarantees responsive progress at any drag speed!)
    applyRub(speedPx, dt, tool, distPx) {
      const normSpeed = M02.clamp(speedPx / 320, 0.35, 2.6);
      const travel = distPx !== undefined ? distPx : speedPx * dt;
      this.rubCount += dt * normSpeed;
      this.rubEnergy = M02.clamp(this.rubEnergy + dt * normSpeed * 1.8, 0, 1);
      this.spinAngle += dt * normSpeed * 2.4;
      this.wobbleAmp = Math.min(0.15, this.wobbleAmp + dt * 0.22);

      const result = {
        stageCrossed: -1,
        completed: false,
        cracked: false,
        tooWet: false,
        healed: false,
        dustAmount: 0,
      };

      const prevStage = this.getPolishStage();
      const wasComplete = this.polish >= 0.985;

      // If heavily drenched (>0.86), rubbing squishes & squeezes excess water out onto the table
      // while STILL visibly rounding & shining so the player is never stuck!
      if (this.moisture > 0.86) {
        this.wobbleAmp = Math.min(0.24, this.wobbleAmp + dt * 0.32);
        this.slump = Math.min(0.75, this.slump + dt * 0.06 * normSpeed);
        this.moisture = Math.max(0.66, this.moisture - dt * 0.32 * normSpeed);
        this.roundness = Math.min(1, this.roundness + dt * 0.24 * normSpeed + travel * 0.0005);
        this.polish = Math.min(1, this.polish + dt * 0.14 * normSpeed + travel * 0.00035);
        result.tooWet = true;
      } else {
        // Gently recover any slump as you roll & shape the ball!
        if (this.slump > 0) {
          this.slump = Math.max(0, this.slump - dt * 0.6 * normSpeed);
        }

        // Step 1: Visibly round out lumpiness within a couple strokes!
        if (this.roundness < 1) {
          const rRate = (tool === 'cloth' ? 0.65 : tool === 'brush' ? 0.72 : 0.82) * normSpeed;
          this.roundness = Math.min(1, this.roundness + dt * rRate + travel * 0.0014);
        }

        // Step 2: Dramatic, super-rewarding polish progression for ALL tools (hand, cloth, brush)!
        const crackPenalty = this.cracks.length > 0 ? 0.72 : 1.0;
        const toolMult = tool === 'cloth' ? 1.55 : tool === 'brush' ? 1.32 : 1.15;
        const timeGain = dt * 0.36 * normSpeed * toolMult * this.glossBoost * crackPenalty;
        const distGain = travel * 0.00072 * toolMult * crackPenalty;
        this.polish = M02.clamp(this.polish + Math.max(timeGain, distGain), 0, 1.0);

        // Friction gently dries moisture
        const dryFriction = dt * 0.015 * this.drySpeed;
        this.moisture = Math.max(0.1, this.moisture - dryFriction);

        // Occasional realistic dry crack only if very dry & rubbing fast (and easy to heal with water!)
        if (
          this.moisture < 0.14 &&
          this.polish > 0.38 &&
          this.polish < 0.85 &&
          normSpeed > 1.65 &&
          this.cracks.length < 2 &&
          Math.random() < dt * 0.28
        ) {
          if (this.spawnCrack()) {
            result.cracked = true;
          }
        }
      }

      // Fine dust puffs while rough/smoothing
      result.dustAmount = this.polish < 0.65 ? normSpeed * (1 - this.polish * 0.7) : 0.15;

      const newStage = this.getPolishStage();
      if (newStage > prevStage) {
        result.stageCrossed = newStage;
      }
      if (!wasComplete && this.polish >= 0.985) {
        this.polish = 1.0;
        this.roundness = 1.0;
        result.completed = true;
      }
      return result;
    }

    // 0: ざらざら, 1: さらさら, 2: つやつや, 3: ぴかぴか
    getPolishStage() {
      if (this.polish < 0.2) return 0;
      if (this.polish < 0.46) return 1;
      if (this.polish < 0.74) return 2;
      return 3;
    }

    update(dt, onShelf, weather) {
      this.age += dt;
      this.radius = M02.lerp(this.radius, this.targetRadius, Math.min(1, dt * 6));
      this.rubEnergy = Math.max(0, this.rubEnergy - dt * 1.6);

      // Elastic wobble decay
      if (this.wobbleAmp > 0.001) {
        this.wobblePhase += dt * 14;
        this.wobbleAmp *= Math.exp(-dt * 4.5);
      } else {
        this.wobbleAmp = 0;
      }

      // Crack growth animation
      for (let i = 0; i < this.cracks.length; i++) {
        this.cracks[i].depth = Math.min(1, this.cracks[i].depth + dt * 1.4);
      }

      // Gentle ambient evaporation & curing
      const sunDry = weather ? weather.sunStrength : 1;
      const rainWet = weather ? weather.rainStrength : 0;

      if (onShelf) {
        // Shelf balls slowly cure and subtly evolve their luster over idle minutes!
        if (this.moisture > 0.12) {
          this.moisture = Math.max(0.12, this.moisture - dt * 0.004 * sunDry);
          // Slight gentle curing sheen boost as fresh balls dry evenly
          if (this.polish > 0.45 && this.polish < 0.96) {
            this.polish = Math.min(0.96, this.polish + dt * 0.0014);
          }
        } else {
          // Very slight organic patina breathing over long idle stretches
          this.polish = M02.clamp(this.polish - dt * 0.00035, 0.2, 1.0);
        }
        this.slump = Math.max(0, this.slump - dt * 0.08);
      } else {
        // Active workbench ball
        if (rainWet > 0.1) {
          this.moisture = Math.min(0.88, this.moisture + dt * 0.012 * rainWet);
        } else {
          this.moisture = Math.max(0.06, this.moisture - dt * 0.0032 * sunDry * this.drySpeed);
        }

        // If soggy (>0.74), gravity slowly slumps/melts the ball!
        if (this.moisture > 0.74) {
          this.slump = Math.min(1, this.slump + dt * 0.095 * (this.moisture - 0.72) * 3.5);
        } else if (this.slump > 0) {
          // Recovers slowly when dried
          this.slump = Math.max(0, this.slump - dt * 0.03);
        }
      }
    }

    // Master painterly renderer matching the rich jewel-like dorodango in assets/m02.jpg!
    draw(ctx, cx, cy, time, opts) {
      opts = opts || {};
      const scale = opts.scale !== undefined ? opts.scale : 1;
      const sunAngle = opts.sunAngle !== undefined ? opts.sunAngle : -0.78; // top-left warm light
      const sunWarmth = opts.sunWarmth !== undefined ? opts.sunWarmth : 0.35;
      const shadowAlpha = opts.shadowAlpha !== undefined ? opts.shadowAlpha : 0.34;
      const isShelf = !!opts.isShelf;

      const R = this.radius * scale;
      const slumpSq = this.slump * 0.26;
      const wobX = 1 + Math.sin(this.wobblePhase) * this.wobbleAmp + slumpSq;
      const wobY = 1 - Math.sin(this.wobblePhase) * this.wobbleAmp * 0.85 - slumpSq * 0.82;
      const rx = R * wobX;
      const ry = R * wobY;
      // Keep bottom grounded when slumping
      const drawY = cy + (R - ry) * 0.92;

      ctx.save();

      // 1. Grounded contact shadow (soft oval under the ball, slightly shifted away from sun)
      const shOffX = -Math.cos(sunAngle) * R * 0.22;
      const shGrad = ctx.createRadialGradient(
        cx + shOffX,
        drawY + ry * 0.86,
        R * 0.12,
        cx + shOffX,
        drawY + ry * 0.88,
        rx * 1.18
      );
      shGrad.addColorStop(0, `rgba(38, 22, 12, ${shadowAlpha + 0.14})`);
      shGrad.addColorStop(0.55, `rgba(48, 28, 16, ${shadowAlpha * 0.55})`);
      shGrad.addColorStop(1, 'rgba(48, 28, 16, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(cx + shOffX, drawY + ry * 0.86, rx * 1.16, ry * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Clip to organic silhouette (dramatically lumpy when rough -> crisp sphere when polished!)
      const contourWobble = (1 - this.roundness) * 0.21 + (this.slump > 0.2 ? this.slump * 0.055 : 0);
      ctx.save();
      M02.traceOrganicBlob(ctx, cx, drawY, rx, ry, this.seed, contourWobble, 36);
      ctx.clip();

      // 3. Draw baked pigment / marble / speckle texture
      ctx.save();
      ctx.translate(cx, drawY);
      ctx.rotate(this.spinAngle * 0.12);
      ctx.drawImage(this.texCanvas, -rx * 1.08, -ry * 1.08, rx * 2.16, ry * 2.16);
      ctx.restore();

      // Moisture modulation (gentle rich deepening without turning white/gold muddy brown!)
      if (this.moisture > 0.64) {
        const wetDark = (this.moisture - 0.64) * 0.24;
        const wetCol = M02.shadeColor(this.color, -0.45);
        ctx.fillStyle = M02.rgb(wetCol, wetDark);
        ctx.fillRect(cx - rx - 4, drawY - ry - 4, rx * 2 + 8, ry * 2 + 8);
      }

      // 4. Granular soil surface texture (bold coarse grains when ざらざら -> dissolves cleanly!)
      const gritAlpha = M02.clamp(1 - this.polish * 2.1, 0, 1);
      if (gritAlpha > 0.03) {
        const rng = M02.makeRng(Math.floor(this.seed * 4129) + 91);
        const dots = Math.floor((isShelf ? 40 : 95) * gritAlpha);
        for (let i = 0; i < dots; i++) {
          const a = rng() * Math.PI * 2;
          const d = Math.sqrt(rng()) * 0.92;
          const gx = cx + Math.cos(a) * rx * d;
          const gy = drawY + Math.sin(a) * ry * d;
          const gr = (1.3 + rng() * 3.1) * scale;
          const isLight = rng() > 0.5;
          ctx.fillStyle = isLight
            ? `rgba(252, 238, 210, ${gritAlpha * 0.52})`
            : `rgba(38, 20, 10, ${gritAlpha * 0.56})`;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Repaired delicate mineral / kintsugi veins
      if (this.repairedVeins.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < this.repairedVeins.length; i++) {
          const v = this.repairedVeins[i];
          ctx.strokeStyle = M02.rgb(v.color, v.alpha * (0.6 + this.polish * 0.5));
          ctx.lineWidth = Math.max(1.2, 2.0 * scale);
          ctx.beginPath();
          for (let j = 0; j < v.pts.length; j++) {
            const px = cx + v.pts[j].x * rx;
            const py = drawY + v.pts[j].y * ry;
            if (j === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Active cracks (branching dark fissures + wet shimmer when healing)
      if (this.cracks.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 0; i < this.cracks.length; i++) {
          const cr = this.cracks[i];
          const vis = (1 - cr.heal * 0.85) * cr.depth;
          const drawChain = (pts, w) => {
            if (pts.length < 2) return;
            // Light edge lip
            ctx.strokeStyle = `rgba(245, 226, 198, ${0.35 * vis})`;
            ctx.lineWidth = w + 1.5;
            ctx.beginPath();
            pts.forEach((p, idx) => {
              const px = cx + p.x * rx + 1;
              const py = drawY + p.y * ry + 1;
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // Deep dark crack fissure
            ctx.strokeStyle = `rgba(38, 22, 12, ${0.88 * vis})`;
            ctx.lineWidth = w;
            ctx.beginPath();
            pts.forEach((p, idx) => {
              const px = cx + p.x * rx;
              const py = drawY + p.y * ry;
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();

            // Seeping water glint inside crack while healing!
            if (cr.wet > 0.05) {
              ctx.strokeStyle = `rgba(185, 228, 245, ${0.75 * cr.wet})`;
              ctx.lineWidth = Math.max(1.2, w * 0.75);
              ctx.stroke();
            }
          };
          drawChain(cr.pts, Math.max(1.6, 2.8 * scale * vis));
          if (cr.branch && cr.branch.length > 1) {
            drawChain(cr.branch, Math.max(1.1, 1.8 * scale * vis));
          }
        }
        ctx.restore();
      }

      // 7. 3D Painterly Volume Shading (harmonious hue-matched shadows so white stays bright ivory & gold stays vivid!)
      const lx = cx + Math.cos(sunAngle) * rx * 0.36;
      const ly = drawY + Math.sin(sunAngle) * ry * 0.4;
      const volGrad = ctx.createRadialGradient(lx, ly, R * 0.08, cx, drawY, R * 1.1);
      const hiAlpha = M02.lerp(0.16, 0.36, this.polish);
      const darkAlpha = M02.lerp(0.38, 0.54, this.polish);
      const shadowCol = M02.shadeColor(this.color, -0.62);
      const deepShadowCol = M02.shadeColor(this.color, -0.78);
      volGrad.addColorStop(0, `rgba(255, 252, 240, ${hiAlpha})`);
      volGrad.addColorStop(0.45, 'rgba(255, 248, 230, 0)');
      volGrad.addColorStop(0.78, M02.rgb(shadowCol, darkAlpha * 0.58));
      volGrad.addColorStop(1, M02.rgb(deepShadowCol, darkAlpha));
      ctx.fillStyle = volGrad;
      ctx.fillRect(cx - rx - 4, drawY - ry - 4, rx * 2 + 8, ry * 2 + 8);

      // Warm reflected bounce light from the wooden shelf/table underneath!
      const bounceGrad = ctx.createRadialGradient(
        cx + Math.cos(sunAngle) * rx * 0.1,
        drawY + ry * 0.92,
        R * 0.05,
        cx,
        drawY + ry * 0.75,
        R * 0.85
      );
      const bounceStr = M02.lerp(0.14, 0.38, this.polish) + sunWarmth * 0.1;
      bounceGrad.addColorStop(0, `rgba(255, 224, 166, ${bounceStr})`);
      bounceGrad.addColorStop(1, 'rgba(255, 224, 166, 0)');
      ctx.fillStyle = bounceGrad;
      ctx.fillRect(cx - rx - 4, drawY - ry - 4, rx * 2 + 8, ry * 2 + 8);

      // 8. Satin -> Glossy -> Mirror Specular Reflections (HUGE crisp white highlights matching m02.jpg!)
      const effectiveGloss = M02.clamp(
        this.polish + (this.moisture > 0.62 ? (this.moisture - 0.62) * 0.35 : 0),
        0,
        1
      );

      // Soft satin broad sheen (starts right at Stage 1 ~0.14!)
      if (effectiveGloss > 0.12) {
        const satin = M02.smoothstep(0.12, 0.52, effectiveGloss);
        const sx = cx + Math.cos(sunAngle) * rx * 0.32;
        const sy = drawY + Math.sin(sunAngle) * ry * 0.32;
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 0.66);
        sg.addColorStop(0, `rgba(255, 254, 246, ${0.55 * satin})`);
        sg.addColorStop(0.55, `rgba(255, 250, 232, ${0.22 * satin})`);
        sg.addColorStop(1, 'rgba(255, 250, 232, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, R * 0.66, 0, Math.PI * 2);
        ctx.fill();
      }

      // BIG crisp curved white window glossy reflection (bold from Stage 2 ~0.34 -> dazzling mirror at 1.0!)
      if (effectiveGloss > 0.32) {
        const gloss = M02.smoothstep(0.32, 0.85, effectiveGloss);
        ctx.save();
        ctx.translate(cx, drawY);
        ctx.rotate(sunAngle + Math.PI * 0.5);

        // Large curved primary white mirror window reflection (just like the jewel balls on m02.jpg's shelf!)
        ctx.fillStyle = `rgba(255, 255, 252, ${0.86 * gloss})`;
        ctx.beginPath();
        ctx.ellipse(0, -ry * 0.44, rx * (0.26 + 0.14 * gloss), ry * (0.14 + 0.08 * gloss), 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp secondary bright white reflection oval beside it
        ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * gloss})`;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.28, -ry * 0.24, rx * (0.09 + 0.04 * gloss), ry * (0.065 + 0.03 * gloss), -0.45, 0, Math.PI * 2);
        ctx.fill();

        // Curved glass-like rim sky crescent across the upper dome
        if (gloss > 0.25) {
          ctx.strokeStyle = `rgba(242, 250, 255, ${0.56 * gloss})`;
          ctx.lineWidth = Math.max(2.2, R * 0.105);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, R * 0.83, -Math.PI * 0.78, -Math.PI * 0.22);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Mirror-polish dazzling pure-white diamond glint + subtle inner specular arc (ぴかぴか > 0.62!)
      if (effectiveGloss > 0.6) {
        const mirror = M02.smoothstep(0.6, 0.94, effectiveGloss);
        const hx = cx + Math.cos(sunAngle) * rx * 0.36;
        const hy = drawY + Math.sin(sunAngle) * ry * 0.36;

        ctx.fillStyle = `rgba(255, 255, 255, ${1.0 * mirror})`;
        ctx.beginPath();
        ctx.ellipse(hx, hy, R * 0.21, R * 0.13, sunAngle + Math.PI * 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Opposing soft lower-left glass bounce crescent
        ctx.strokeStyle = `rgba(255, 248, 224, ${0.42 * mirror})`;
        ctx.lineWidth = Math.max(1.8, R * 0.065);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, drawY, R * 0.84, Math.PI * 0.22, Math.PI * 0.74);
        ctx.stroke();
      }

      // Glistening wet water-sheen droplets when freshly watered!
      if (this.moisture > 0.66 && !isShelf) {
        const wetStr = M02.smoothstep(0.66, 0.92, this.moisture);
        ctx.fillStyle = `rgba(218, 244, 255, ${0.68 * wetStr})`;
        for (let i = 0; i < 4; i++) {
          const wx = cx + (i - 1.5) * rx * 0.34;
          const wy = drawY + ((time * 24 + i * 23) % (ry * 1.1)) - ry * 0.45;
          ctx.beginPath();
          ctx.ellipse(wx, wy, 2.6 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Iridescent mica / crystal starlight micro-glints
      if (this.mica > 0.05) {
        const rng = M02.makeRng(Math.floor(this.seed * 733) + 5);
        const count = Math.floor(8 + this.mica * 18);
        for (let i = 0; i < count; i++) {
          const a = rng() * Math.PI * 2;
          const d = Math.sqrt(rng()) * 0.82;
          const mx = cx + Math.cos(a) * rx * d;
          const my = drawY + Math.sin(a) * ry * d;
          const tw = 0.3 + 0.7 * Math.max(0, Math.sin(time * (2.5 + rng() * 2.5) + i * 1.9));
          if (tw > 0.55) {
            const hueCol = i % 3 === 0 ? 'rgba(255,248,200,0.9)' : i % 3 === 1 ? 'rgba(215,242,255,0.9)' : 'rgba(255,222,240,0.9)';
            ctx.fillStyle = hueCol;
            ctx.beginPath();
            ctx.arc(mx, my, (1.1 + tw * 1.2) * scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore(); // end clip

      // 9. Hand-drawn storybook sepia ink outline
      M02.traceOrganicBlob(ctx, cx, drawY, rx, ry, this.seed, contourWobble, 36);
      ctx.strokeStyle = 'rgba(56, 36, 22, 0.82)';
      ctx.lineWidth = Math.max(1.5, 2.2 * scale);
      ctx.stroke();

      // 10. Twinkling 4-point star sparkles around glossy/mirror dorodango (starts at 0.56!)
      if (this.polish > 0.54) {
        const starStr = M02.smoothstep(0.54, 0.9, this.polish);
        for (let i = 0; i < this.sparkles.length; i++) {
          const sp = this.sparkles[i];
          const pulse = Math.sin(time * sp.speed + sp.phase);
          if (pulse > 0.1) {
            const a = ((pulse - 0.1) / 0.9) * starStr;
            const sx = cx + Math.cos(sp.angle + sunAngle * 0.2) * rx * sp.dist;
            const sy = drawY + Math.sin(sp.angle + sunAngle * 0.2) * ry * sp.dist - ry * 0.15;
            M02.drawSparkle(ctx, sx, sy, (6 + a * 10) * scale, a * 0.98);
          }
        }
      }

      ctx.restore();
    }
  }

  M02.Dorodango = Dorodango;
})();

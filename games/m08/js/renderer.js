window.HoshiBeach = window.HoshiBeach || {};

(function (HB) {
  'use strict';

  function Renderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.w = 1280;
    this.h = 800;
    this.dpr = 1;
    this.bgCanvas = null;
    this.paperPattern = null;
  }

  Renderer.prototype.resize = function (w, h, dpr) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bgCanvas = HB.bakeBackground(w, h);
    this.paperPattern = HB.createPaperPattern(this.ctx);
  };

  Renderer.prototype.render = function (world) {
    const g = this.ctx;
    const w = this.w;
    const h = this.h;
    const t = world.time;

    // 1. Pre-baked watercolor sky, clouds, distant sea, left hills & dry beach
    if (this.bgCanvas) {
      g.drawImage(this.bgCanvas, 0, 0, w, h);
    }

    // 2. Soft Nocturnal Aurora Veils (grow brighter as bottles fill the beach)
    this._drawAurora(g, world, w, h, t);

    // 3. Twinkling Night Stars & Shooting Stars
    this._drawSkyStars(g, world, w, h, t);
    this._drawShootingStars(g, world, w, h);

    // 4. Full Watercolor Moon & Shimmering Ocean Reflection Path
    this._drawMoonAndReflections(g, world, w, h, t);

    // 5. Distant Moonlit Whale & Silver Spout
    if (world.whale.active) {
      this._drawWhale(g, world, w, h);
    }

    // 6. Dynamic Wet Sand Moisture Sheen (recedes & dries smoothly after every wave)
    this._drawWetSand(g, world, w, h);

    // 7. Eroding Hand-Drawn Sand Patterns (grooves with raised sunlit ridges that melt in surf)
    this._drawSandStrokes(g, world, w, h);

    // 8. Foreground Watercolor Surf Waves, Lacy Seafoam & Swimming Sea Life
    this._drawOceanWaves(g, world, w, h, t);

    // 9. Abundant Iridescent Star-Sand Mist & Glowing 5-Point Star Pieces
    this._drawStarSandField(g, world, w, h, t);

    // 10. Rear Coastal Grass Tufts & Open Bottle Hollows
    this._drawGrassLayer(g, world, w, h, t, true);
    this._drawEmptySlotHollows(g, world, w, h, t);

    // 11. Driftwood Log & Bottle Basket (right corner)
    this._drawDriftwoodAndBasket(g, world, w, h, t);

    // 12. Depth-Sorted Midground: Bottles, Treasures, Kani Crab & Yado Hermit Crab
    this._drawMidgroundEntities(g, world, w, h, t);

    // 13. Foreground Swaying Sea Oats & White Coastal Flowers
    this._drawGrassLayer(g, world, w, h, t, false);
    this._drawFlowers(g, world, w, h, t);

    // 14. Magical Floating Fireflies (iconic yellow-green halos with tiny ink wings)
    this._drawFireflies(g, world, w, h, t);

    // 14b. Glowing Collected Star-Comets arcing visibly from the beach into matching bottles!
    this._drawFlyingStars(g, world, w, h, t);

    // 15. Active Finger Dragging Visuals (swirling scooped star-sand OR carried treasure)
    this._drawScoopOverlay(g, world, w, h, t);

    // 16. Ambient Celebration & Sparkle Bursts
    this._drawAmbientParticles(g, world, w, h);

    // 17. Cold-Press Watercolor Paper Grain Overlay (subtle picture-book finish)
    if (this.paperPattern) {
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.11;
      g.fillStyle = this.paperPattern;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  };

  Renderer.prototype._drawAurora = function (g, world, w, h, t) {
    const amp = world.auroraIntensity;
    if (amp <= 0.02) return;
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let r = 0; r < 2; r++) {
      g.beginPath();
      const baseY = h * (0.11 + r * 0.075);
      for (let i = 0; i <= 24; i++) {
        const nx = i / 24;
        const x = nx * w;
        const y = baseY + Math.sin(nx * 5.2 + t * 0.35 + r * 2.1) * h * 0.032 + Math.cos(nx * 2.8 - t * 0.22) * h * 0.018;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.lineTo(w, baseY - h * 0.08);
      g.lineTo(0, baseY - h * 0.08);
      g.closePath();

      const grad = g.createLinearGradient(0, baseY - h * 0.08, 0, baseY + h * 0.06);
      if (r === 0) {
        grad.addColorStop(0, 'rgba(98, 224, 212, 0)');
        grad.addColorStop(0.55, 'rgba(116, 232, 206, ' + (amp * 0.24).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(162, 134, 245, 0)');
      } else {
        grad.addColorStop(0, 'rgba(196, 148, 255, 0)');
        grad.addColorStop(0.55, 'rgba(210, 152, 248, ' + (amp * 0.19).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(110, 210, 255, 0)');
      }
      g.fillStyle = grad;
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawSkyStars = function (g, world, w, h, t) {
    g.save();
    for (let i = 0; i < world.twinkleStars.length; i++) {
      const s = world.twinkleStars[i];
      const tw = 0.48 + 0.52 * Math.sin(t * s.speed + s.phase);
      const x = s.nx * w;
      const y = s.ny * h;
      const r = s.size * (0.75 + tw * 0.45);
      const col = s.warm ? 'rgba(255, 246, 204, ' : 'rgba(222, 242, 255, ';

      if (s.fourPoint) {
        // 4-point storybook starburst like assets/m08.jpg
        const len = r * (3.1 + tw * 2.2);
        g.strokeStyle = col + (0.45 + tw * 0.5).toFixed(2) + ')';
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(x - len, y);
        g.lineTo(x + len, y);
        g.moveTo(x, y - len);
        g.lineTo(x, y + len);
        g.stroke();

        const glow = g.createRadialGradient(x, y, 0, x, y, r * 3.0);
        glow.addColorStop(0, col + (0.75 * tw).toFixed(2) + ')');
        glow.addColorStop(1, col + '0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(x, y, r * 3.0, 0, Math.PI * 2);
        g.fill();
      }

      g.fillStyle = col + (0.4 + tw * 0.6).toFixed(2) + ')';
      g.beginPath();
      g.arc(x, y, r * 0.72, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawShootingStars = function (g, world, w, h) {
    if (!world.shootingStars.length) return;
    g.save();
    for (let i = 0; i < world.shootingStars.length; i++) {
      const ss = world.shootingStars[i];
      if (ss.progress < 0 || ss.progress > 1.1) continue;
      const p = HB.clamp(ss.progress, 0, 1);
      const tailP = HB.clamp(p - 0.24, 0, 1);
      const hx = HB.lerp(ss.startNx, ss.endNx, p) * w;
      const hy = HB.lerp(ss.startNy, ss.endNy, p) * h;
      const tx = HB.lerp(ss.startNx, ss.endNx, tailP) * w;
      const ty = HB.lerp(ss.startNy, ss.endNy, tailP) * h;
      const alpha = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;

      const grad = g.createLinearGradient(tx, ty, hx, hy);
      grad.addColorStop(0, 'rgba(255, 250, 224, 0)');
      grad.addColorStop(0.7, 'rgba(180, 238, 255, ' + (0.55 * alpha).toFixed(2) + ')');
      grad.addColorStop(1, 'rgba(255, 252, 230, ' + (0.95 * alpha).toFixed(2) + ')');
      g.strokeStyle = grad;
      g.lineWidth = 3.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(hx, hy);
      g.stroke();

      // Head starburst
      const glow = g.createRadialGradient(hx, hy, 0, hx, hy, 14);
      glow.addColorStop(0, 'rgba(255, 255, 240, ' + alpha.toFixed(2) + ')');
      glow.addColorStop(1, 'rgba(160, 235, 255, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(hx, hy, 14, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawMoonAndReflections = function (g, world, w, h, t) {
    const mx = w * 0.785;
    const my = h * 0.128;
    const mr = Math.min(w, h) * 0.058 * (1 + world.moonPulse * 0.08);

    g.save();
    // Soft luminous outer moon halo
    const haloR = mr * (3.3 + Math.sin(t * 0.7) * 0.15 + world.moonPulse * 1.1);
    const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, haloR);
    halo.addColorStop(0, 'rgba(255, 248, 212, ' + (0.42 + world.moonPulse * 0.25).toFixed(2) + ')');
    halo.addColorStop(0.45, 'rgba(220, 232, 250, 0.14)');
    halo.addColorStop(1, 'rgba(140, 175, 224, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(mx, my, haloR, 0, Math.PI * 2);
    g.fill();

    // Hand-painted moon disc
    const disc = g.createRadialGradient(mx - mr * 0.28, my - mr * 0.25, mr * 0.12, mx, my, mr);
    disc.addColorStop(0, '#fffdf0');
    disc.addColorStop(0.62, '#f9e6b4');
    disc.addColorStop(1, '#dfc085');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(mx, my, mr, 0, Math.PI * 2);
    g.fill();

    // Natural organic watercolor moon maria (soft overlapping painterly blotches, like assets/m08.jpg!)
    g.save();
    g.beginPath();
    g.arc(mx, my, mr * 0.97, 0, Math.PI * 2);
    g.clip();
    const maria = [
      { dx: -0.32, dy: -0.18, rx: 0.36, ry: 0.24, rot: -0.4, a: 0.24 },
      { dx: -0.12, dy: -0.38, rx: 0.26, ry: 0.18, rot: 0.3, a: 0.20 },
      { dx: 0.26, dy: -0.12, rx: 0.34, ry: 0.22, rot: 0.5, a: 0.22 },
      { dx: 0.14, dy: 0.28, rx: 0.40, ry: 0.24, rot: -0.25, a: 0.25 },
      { dx: -0.38, dy: 0.32, rx: 0.28, ry: 0.20, rot: 0.2, a: 0.19 },
      { dx: 0.44, dy: 0.16, rx: 0.24, ry: 0.30, rot: -0.3, a: 0.17 }
    ];
    for (let i = 0; i < maria.length; i++) {
      const cr = maria[i];
      g.save();
      g.translate(mx + cr.dx * mr, my + cr.dy * mr);
      g.rotate(cr.rot);
      g.scale(1, cr.ry / cr.rx);
      const mg = g.createRadialGradient(0, 0, 0, 0, 0, cr.rx * mr);
      mg.addColorStop(0, 'rgba(176, 144, 92, ' + cr.a + ')');
      mg.addColorStop(0.68, 'rgba(186, 154, 102, ' + (cr.a * 0.55).toFixed(2) + ')');
      mg.addColorStop(1, 'rgba(186, 154, 102, 0)');
      g.fillStyle = mg;
      g.beginPath();
      g.arc(0, 0, cr.rx * mr, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.restore();

    // Delicate storybook ink rim around moon
    g.strokeStyle = 'rgba(140, 122, 92, 0.36)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(mx, my, mr, 0, Math.PI * 2);
    g.stroke();

    // Animated moonlit shimmer path on distant ocean (directly below the moon)
    const seaTop = h * 0.388;
    for (let i = 0; i < 14; i++) {
      const frac = i / 13;
      const ry = seaTop + frac * h * 0.105;
      const sway = Math.sin(t * 1.4 + i * 0.9) * (6 + frac * 14);
      const rw = (18 + frac * 44) * (0.75 + 0.25 * Math.sin(t * 2.1 + i * 1.7));
      const alpha = (0.16 + 0.24 * (1 - frac * 0.4)) * (0.7 + 0.3 * Math.sin(t * 1.8 + i) + world.moonPulse * 0.4);
      g.fillStyle = 'rgba(255, 248, 218, ' + Math.min(0.65, alpha).toFixed(2) + ')';
      g.beginPath();
      g.ellipse(mx + sway, ry, rw * 0.5, 1.5 + frac * 1.2, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawWhale = function (g, world, w, h) {
    const wh = world.whale;
    const wx = wh.nx * w;
    const wy = wh.ny * h;
    // Smooth arch emergence out of the distant ocean
    const arch = Math.sin(wh.progress * Math.PI);
    const scale = Math.min(w, h) * 0.0012;

    g.save();
    g.translate(wx, wy);

    // Moonlit water ripple rings around the whale
    g.strokeStyle = 'rgba(214, 242, 255, ' + (0.45 * arch).toFixed(2) + ')';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, 4, (34 + wh.progress * 32) * scale * 0.9, 5.5 * scale, 0, 0, Math.PI * 2);
    g.stroke();

    // Whale back & fluke silhouette rising smoothly
    const rise = arch * 22 * scale;
    g.save();
    g.beginPath();
    g.rect(-90 * scale, -80 * scale, 180 * scale, 84 * scale);
    g.clip();

    g.fillStyle = '#183354';
    g.strokeStyle = 'rgba(195, 232, 255, 0.55)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-46 * scale, 14 * scale);
    g.quadraticCurveTo(-18 * scale, -rise * 1.35, 26 * scale, -rise * 0.65);
    g.quadraticCurveTo(44 * scale, -rise * 0.15, 52 * scale, 14 * scale);
    g.closePath();
    g.fill();
    g.stroke();

    // Graceful tail fluke dipping up toward end of breach
    if (wh.progress > 0.56) {
      const tailArch = Math.sin(((wh.progress - 0.56) / 0.44) * Math.PI);
      const tx = 44 * scale;
      const ty = 4 * scale - tailArch * 26 * scale;
      g.beginPath();
      g.moveTo(tx - 6 * scale, 12 * scale);
      g.quadraticCurveTo(tx, ty, tx - 18 * scale, ty - 7 * scale);
      g.quadraticCurveTo(tx - 2 * scale, ty + 3 * scale, tx + 2 * scale, ty + 2 * scale);
      g.quadraticCurveTo(tx + 16 * scale, ty - 8 * scale, tx + 18 * scale, ty - 3 * scale);
      g.quadraticCurveTo(tx + 8 * scale, ty + 6 * scale, tx + 6 * scale, 12 * scale);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();

    // Glistening moonlit spout mist!
    for (let i = 0; i < wh.spoutParticles.length; i++) {
      const sp = wh.spoutParticles[i];
      const px = sp.dx * w;
      const py = sp.dy * h - rise * 0.85;
      g.fillStyle = 'rgba(225, 248, 255, ' + (sp.life * 0.82).toFixed(2) + ')';
      g.beginPath();
      g.arc(px, py, sp.size, 0, Math.PI * 2);
      g.fill();
    }

    // Soft resonant song halo if tapped
    if (wh.singPulse > 0.02) {
      g.strokeStyle = 'rgba(255, 246, 200, ' + (wh.singPulse * 0.55).toFixed(2) + ')';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, -14 * scale, (18 + (1 - wh.singPulse) * 48) * scale, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    }

    g.restore();
  };

  Renderer.prototype._drawWetSand = function (g, world, w, h) {
    const n = world.wetness.length;
    g.save();
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const nx = i / (n - 1);
      const base = HB.shoreBaseY(nx);
      const reachY = (base - world.wetReach[i] - 0.025) * h;
      if (i === 0) g.moveTo(nx * w, reachY);
      else g.lineTo(nx * w, reachY);
    }
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();

    // Cool darker glossy wet sand wash (contrasts richly against dry warm sand!)
    let avgWet = 0;
    for (let i = 0; i < n; i++) avgWet += world.wetness[i];
    avgWet /= n;

    const grad = g.createLinearGradient(w * 0.35, h * 0.55, w * 0.15, h * 0.95);
    grad.addColorStop(0, 'rgba(66, 72, 86, ' + (0.28 + avgWet * 0.24).toFixed(2) + ')');
    grad.addColorStop(0.55, 'rgba(54, 68, 88, ' + (0.38 + avgWet * 0.26).toFixed(2) + ')');
    grad.addColorStop(1, 'rgba(32, 54, 80, 0.52)');
    g.fillStyle = grad;
    g.fill();

    // Subtle moonlit wet-edge specular rim
    g.strokeStyle = 'rgba(218, 236, 250, ' + (0.12 + avgWet * 0.18).toFixed(2) + ')';
    g.lineWidth = 2.4;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const nx = i / (n - 1);
      const reachY = (HB.shoreBaseY(nx) - world.wetReach[i] - 0.025) * h;
      if (i === 0) g.moveTo(nx * w, reachY);
      else g.lineTo(nx * w, reachY);
    }
    g.stroke();
    g.restore();
  };

  Renderer.prototype._drawSandStrokes = function (g, world, w, h) {
    if (!world.sandStrokes.length) return;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';

    for (let s = 0; s < world.sandStrokes.length; s++) {
      const pts = world.sandStrokes[s].points;
      if (pts.length < 2) continue;

      // Compute smooth stroke-wide depth & blur so path renders seamlessly without overlapping cap joints
      let sumD = 0, sumB = 0, sumW = 0, valid = 0;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].depth > 0.04) {
          sumD += pts[i].depth;
          sumB += pts[i].blur;
          sumW += pts[i].width;
          valid++;
        }
      }
      if (valid < 2) continue;
      const depth = sumD / valid;
      const blur = sumB / valid;
      const width = (11 + blur * 11) * (sumW / valid) * (w / 1200);

      // Helper to trace smooth quadratic spline through visible points
      const tracePath = function (ox, oy) {
        g.beginPath();
        let started = false;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (p.depth <= 0.04) { started = false; continue; }
          const px = p.nx * w + ox;
          const py = p.ny * h + oy;
          if (!started) {
            g.moveTo(px, py);
            started = true;
          } else if (i < pts.length - 1 && pts[i + 1].depth > 0.04) {
            const nx = (px + pts[i + 1].nx * w + ox) * 0.5;
            const ny = (py + pts[i + 1].ny * h + oy) * 0.5;
            g.quadraticCurveTo(px, py, nx, ny);
          } else {
            g.lineTo(px, py);
          }
        }
      };

      // Warm sunlit raised sand ridge
      tracePath(2.4, 2.6);
      g.strokeStyle = 'rgba(244, 226, 194, ' + (depth * (0.44 - blur * 0.22)).toFixed(2) + ')';
      g.lineWidth = width * 1.18;
      g.stroke();

      // Carved shadowed damp groove interior
      tracePath(0, 0);
      g.strokeStyle = 'rgba(82, 68, 58, ' + (depth * (0.36 - blur * 0.14)).toFixed(2) + ')';
      g.lineWidth = width * 0.76;
      g.stroke();

      // Soft starlight sheen inside freshly drawn groove
      if (depth > 0.35) {
        tracePath(0, 0);
        g.strokeStyle = 'rgba(182, 242, 255, ' + (depth * 0.16).toFixed(2) + ')';
        g.lineWidth = width * 0.26;
        g.stroke();
      }
    }
    g.restore();
  };

  Renderer.prototype._drawOceanWaves = function (g, world, w, h, t) {
    g.save();
    const steps = 44;

    // 1. Leading translucent shallow surf sheet (reaches highest onto the wet sand)
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const nx = i / steps;
      const sy = world.getCurrentShoreY(nx) * h;
      if (i === 0) g.moveTo(nx * w, sy);
      else g.lineTo(nx * w, sy);
    }
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();

    const waterGrad = g.createLinearGradient(w * 0.45, h * 0.62, w * 0.08, h * 0.98);
    waterGrad.addColorStop(0.0, 'rgba(92, 162, 192, 0.56)');
    waterGrad.addColorStop(0.24, 'rgba(42, 102, 142, 0.84)');
    waterGrad.addColorStop(0.62, 'rgba(24, 64, 104, 0.94)');
    waterGrad.addColorStop(1.0, 'rgba(14, 38, 72, 0.98)');
    g.fillStyle = waterGrad;
    g.fill();

    // 2. Bioluminescent Moon Jellyfish & Baby Sea Turtle softly inside the translucent surf
    this._drawJellyfishAndTurtle(g, world, w, h, t);

    // 3. Painterly Curling Watercolor Surf Swells & Continuous Frothy Foam Lace (matching assets/m08.jpg!)
    for (let layer = 0; layer < 3; layer++) {
      const offsetY = (0.045 + layer * 0.088) * h;
      const phaseShift = layer * 1.85;
      const crestLift = Math.sin(t * 1.12 - phaseShift) * 7.5;

      // Filled organic deep-blue wave trough with undulating upper curl
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const base = world.getCurrentShoreY(nx) * h + offsetY + crestLift;
        const curl = Math.sin(nx * 11 + t * 1.15 + layer * 2.1) * (8 + layer * 3.0)
                   + Math.cos(nx * 25 - t * 0.85 + layer) * 3.8;
        if (i === 0) g.moveTo(nx * w, base + curl);
        else g.lineTo(nx * w, base + curl);
      }
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.closePath();
      g.fillStyle = layer === 0
        ? 'rgba(18, 56, 92, 0.38)'
        : layer === 1
          ? 'rgba(13, 42, 76, 0.44)'
          : 'rgba(9, 28, 58, 0.50)';
      g.fill();

      // Continuous painterly watercolor seafoam crest ribbon (soft glowing cyan backwash + bright curling white crest!)
      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // Backwash lacy cyan shimmer
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const base = world.getCurrentShoreY(nx) * h + offsetY + crestLift + 2;
        const curl = Math.sin(nx * 11 + t * 1.15 + layer * 2.1) * (8 + layer * 3.0)
                   + Math.cos(nx * 25 - t * 0.85 + layer) * 3.8;
        if (i === 0) g.moveTo(nx * w, base + curl);
        else g.lineTo(nx * w, base + curl);
      }
      g.strokeStyle = layer === 0
        ? 'rgba(148, 224, 246, 0.34)'
        : 'rgba(128, 204, 232, ' + (0.24 - layer * 0.05).toFixed(2) + ')';
      g.lineWidth = (layer === 0 ? 12 : 8.5) * (w / 1200);
      g.stroke();

      // Continuous variable-intensity breaking white foam edge (natural watercolor brushstrokes, zero beaded dots!)
      g.beginPath();
      for (let i = 0; i <= steps * 2; i++) {
        const nx = i / (steps * 2);
        const base = world.getCurrentShoreY(nx) * h + offsetY + crestLift - 1;
        const curl = Math.sin(nx * 11 + t * 1.15 + layer * 2.1) * (8 + layer * 3.0)
                   + Math.cos(nx * 25 - t * 0.85 + layer) * 3.8
                   + Math.sin(nx * 48 + t * 1.9 + layer) * 1.8;
        if (i === 0) g.moveTo(nx * w, base + curl);
        else g.lineTo(nx * w, base + curl);
      }
      g.strokeStyle = layer === 0
        ? 'rgba(238, 251, 255, 0.72)'
        : 'rgba(218, 242, 252, ' + (0.48 - layer * 0.11).toFixed(2) + ')';
      g.lineWidth = (layer === 0 ? 3.2 : 2.1) * (w / 1200);
      g.stroke();
      g.restore();
    }

    // 4. Organic Lacy Scalloped Shoreline Foam Lip (soft feathery foam edge where wave meets wet sand!)
    g.beginPath();
    for (let i = 0; i <= steps * 2; i++) {
      const nx = i / (steps * 2);
      const sy = world.getCurrentShoreY(nx) * h
               + Math.sin(nx * 32 + t * 1.7) * 3.4
               + Math.cos(nx * 64 - t * 1.2) * 1.6;
      if (i === 0) g.moveTo(nx * w, sy);
      else g.lineTo(nx * w, sy);
    }
    g.strokeStyle = 'rgba(164, 232, 252, 0.42)';
    g.lineWidth = 10.5;
    g.stroke();
    g.strokeStyle = 'rgba(246, 253, 255, 0.90)';
    g.lineWidth = 3.0;
    g.stroke();

    // Soft lacy trailing foam tendrils right behind the breaking shoreline lip
    g.beginPath();
    for (let i = 0; i <= steps * 2; i++) {
      const nx = i / (steps * 2);
      const sy = world.getCurrentShoreY(nx) * h + 7
               + Math.sin(nx * 26 - t * 1.4) * 4.2
               + Math.cos(nx * 54 + t * 1.8) * 1.8;
      if (i === 0) g.moveTo(nx * w, sy);
      else g.lineTo(nx * w, sy);
    }
    g.strokeStyle = 'rgba(224, 248, 255, 0.36)';
    g.lineWidth = 2.0;
    g.stroke();

    // 5. Clinging & popping seafoam bubbles left on wet sand as the wave recedes!
    for (let i = 0; i < world.foamBubbles.length; i++) {
      const fb = world.foamBubbles[i];
      const bx = fb.nx * w;
      const by = fb.ny * h;
      const a = HB.clamp(fb.life, 0, 1);
      g.fillStyle = 'rgba(242, 252, 255, ' + (a * 0.44).toFixed(2) + ')';
      g.strokeStyle = 'rgba(205, 238, 252, ' + (a * 0.62).toFixed(2) + ')';
      g.lineWidth = 0.9;
      g.beginPath();
      g.ellipse(bx, by, fb.r * (0.7 + a * 0.3), fb.r * 0.55 * (0.7 + a * 0.3), 0.25, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    g.restore();
  };

  Renderer.prototype._drawJellyfishAndTurtle = function (g, world, w, h, t) {
    // Bioluminescent moon jellyfish gently pulsing in foreground ocean
    for (let i = 0; i < world.jellyfish.length; i++) {
      const jf = world.jellyfish[i];
      const x = jf.nx * w;
      const y = jf.ny * h;
      const col = HB.SAND_BY_ID[jf.colorId] || HB.SAND_COLORS[1];
      const r = 13 * jf.size * (w / 1200);
      const squish = 1 + Math.sin(jf.phase) * 0.14 + jf.pulse * 0.22;

      g.save();
      g.translate(x, y);

      // Soft bioluminescent aura
      const aura = g.createRadialGradient(0, 0, 0, 0, 0, r * (2.6 + jf.pulse * 1.4));
      aura.addColorStop(0, col.glow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, r * (2.6 + jf.pulse * 1.4), 0, Math.PI * 2);
      g.fill();

      // Trailing translucent tentacles
      g.strokeStyle = col.light;
      g.lineWidth = 1.4;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(k * r * 0.24, r * 0.2);
        const sway = Math.sin(t * 3.0 + jf.phase + k) * r * 0.45;
        g.quadraticCurveTo(k * r * 0.26 + sway, r * 0.95, k * r * 0.3 - sway * 0.6, r * 1.65);
        g.stroke();
      }

      // Translucent dome bell
      g.fillStyle = col.light;
      g.globalAlpha = 0.72;
      g.beginPath();
      g.ellipse(0, 0, r * squish, r * 0.68 / squish, 0, Math.PI, Math.PI * 2);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1.1;
      g.stroke();

      g.restore();
    }

    // Cute Baby Sea Turtle gliding along the shallow water edge
    if (world.turtle.active) {
      const tu = world.turtle;
      const tx = tu.nx * w;
      const ty = tu.ny * h;
      const s = 15 * (w / 1200);
      const flap = Math.sin(tu.waveBob * 1.5) * 0.45;

      g.save();
      g.translate(tx, ty);
      g.scale(tu.dir, 1);

      // Gentle wake ripple
      g.strokeStyle = 'rgba(218, 246, 255, 0.42)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(-s * 0.4, 0, s * 1.4, Math.PI * 0.65, Math.PI * 1.35);
      g.stroke();

      // Flippers
      g.fillStyle = '#5da88c';
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = 1.2;
      g.save();
      g.translate(s * 0.25, -s * 0.45);
      g.rotate(-0.5 + flap);
      g.beginPath();
      g.ellipse(0, -s * 0.38, s * 0.26, s * 0.52, 0.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();

      g.save();
      g.translate(s * 0.25, s * 0.45);
      g.rotate(0.5 - flap);
      g.beginPath();
      g.ellipse(0, s * 0.38, s * 0.26, s * 0.52, -0.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();

      // Little head
      g.beginPath();
      g.ellipse(s * 1.05, 0, s * 0.36, s * 0.28, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Cute dark eye
      g.fillStyle = '#1b2230';
      g.beginPath();
      g.arc(s * 1.18, -s * 0.08, s * 0.09, 0, Math.PI * 2);
      g.fill();

      // Painted watercolor shell
      g.fillStyle = '#3d806e';
      g.beginPath();
      g.ellipse(0, 0, s * 0.85, s * 0.65, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = 'rgba(182, 238, 212, 0.58)';
      g.beginPath();
      g.ellipse(0, 0, s * 0.52, s * 0.38, 0, 0, Math.PI * 2);
      g.stroke();

      g.restore();
    }
  };

  Renderer.prototype._drawStarSandField = function (g, world, w, h, t) {
    g.save();

    // 1. Iridescent micro-sparkle sand mist along the diagonal beach
    for (let i = 0; i < world.microSparkles.length; i++) {
      const ms = world.microSparkles[i];
      const tw = 0.32 + 0.68 * Math.sin(t * ms.speed + ms.phase);
      const col = HB.SAND_BY_ID[ms.colorId] || HB.SAND_COLORS[1];
      const x = ms.nx * w;
      const y = ms.ny * h;
      const r = ms.size * (0.7 + tw * 0.55) * (w / 1200);

      g.fillStyle = tw > 0.78 ? col.spark : col.light;
      g.globalAlpha = 0.38 + tw * 0.58;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();

      // Occasional tiny 4-point glint on brightest sand grains (signature sparkle of assets/m08.jpg!)
      if (tw > 0.90 && i % 5 === 0) {
        g.strokeStyle = '#fff9d8';
        g.lineWidth = 0.95;
        const gl = r * 4.4;
        g.beginPath();
        g.moveTo(x - gl, y);
        g.lineTo(x + gl, y);
        g.moveTo(x, y - gl);
        g.lineTo(x, y + gl);
        g.stroke();
      }
    }
    g.globalAlpha = 1;

    // 2. Iconic Glowing 5-Point Star-Sand Pieces scattered along the beach!
    for (let i = 0; i < world.starPieces.length; i++) {
      const sp = world.starPieces[i];
      const col = HB.SAND_BY_ID[sp.colorId] || HB.SAND_COLORS[1];
      const x = sp.nx * w;
      const y = sp.ny * h;
      const pulse = 0.78 + 0.22 * Math.sin(sp.phase);
      const r = sp.size * (w / 1200) * (1 + sp.fresh * 0.35);

      // Soft colored moonlight halo on sand
      const halo = g.createRadialGradient(x, y, 0, x, y, r * 2.5);
      halo.addColorStop(0, col.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(x, y, r * 2.5, 0, Math.PI * 2);
      g.fill();

      // Glowing 5-point star silhouette with crisp storybook outline
      HB.drawStarSandShape(g, x, y, r * (0.94 + pulse * 0.1), sp.rot);
      const sGrad = g.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.1, x, y, r);
      sGrad.addColorStop(0, '#ffffff');
      sGrad.addColorStop(0.5, col.starFill);
      sGrad.addColorStop(1, col.mid);
      g.fillStyle = sGrad;
      g.fill();
      g.strokeStyle = 'rgba(28, 48, 72, 0.58)';
      g.lineWidth = 1.05;
      g.stroke();
    }

    g.restore();
  };

  Renderer.prototype._drawEmptySlotHollows = function (g, world, w, h, t) {
    g.save();
    for (let i = 0; i < world.slots.length; i++) {
      const slot = world.slots[i];
      if (slot.extra && !world.extraUnlocked) continue;
      if (slot.bottle) continue;

      const pos = world.getSlotScreenPos(slot);
      const pulse = 0.5 + 0.5 * Math.sin(slot.pulse);

      // Subtle pressed sand hollow ring
      g.fillStyle = 'rgba(72, 62, 54, 0.24)';
      g.beginPath();
      g.ellipse(pos.x, pos.y + 2, pos.bw * 0.54, pos.bw * 0.19, 0, 0, Math.PI * 2);
      g.fill();

      // Gentle inviting moonlit shimmer ring (purely visual — zero text!)
      g.strokeStyle = 'rgba(232, 248, 255, ' + (0.24 + pulse * 0.26).toFixed(2) + ')';
      g.lineWidth = 1.5;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.ellipse(pos.x, pos.y + 1, pos.bw * 0.56, pos.bw * 0.20, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);

      // Tiny inviting star twinkle in the center of the hollow
      const r = 3.5 + pulse * 2.5;
      g.strokeStyle = 'rgba(255, 250, 214, ' + (0.30 + pulse * 0.35).toFixed(2) + ')';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(pos.x - r, pos.y);
      g.lineTo(pos.x + r, pos.y);
      g.moveTo(pos.x, pos.y - r * 0.7);
      g.lineTo(pos.x, pos.y + r * 0.7);
      g.stroke();
    }
    g.restore();
  };

  Renderer.prototype._drawDriftwoodAndBasket = function (g, world, w, h, t) {
    g.save();
    // 1. Weathered driftwood log behind the right foreground bottle (matching assets/m08.jpg!)
    const dx = w * 0.895;
    const dy = h * 0.708;
    const dw = w * 0.12;
    const dh = h * 0.036;

    g.save();
    g.translate(dx, dy);
    g.rotate(-0.18);
    // Contact shadow
    g.fillStyle = 'rgba(28, 32, 46, 0.28)';
    g.beginPath();
    g.ellipse(4, dh * 0.45, dw * 0.52, dh * 0.38, 0, 0, Math.PI * 2);
    g.fill();
    // Driftwood body
    g.beginPath();
    g.moveTo(-dw * 0.52, dh * 0.22);
    g.quadraticCurveTo(-dw * 0.15, -dh * 0.42, dw * 0.48, -dh * 0.25);
    g.lineTo(dw * 0.54, dh * 0.08);
    g.quadraticCurveTo(dw * 0.05, dh * 0.38, -dw * 0.46, dh * 0.42);
    g.closePath();
    const woodGrad = g.createLinearGradient(0, -dh * 0.4, 0, dh * 0.4);
    woodGrad.addColorStop(0, HB.PALETTE.driftwoodLight);
    woodGrad.addColorStop(1, HB.PALETTE.driftwoodDark);
    g.fillStyle = woodGrad;
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = 1.5;
    g.stroke();
    // Wood grain ink lines
    g.strokeStyle = 'rgba(42, 34, 28, 0.52)';
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(-dw * 0.36, dh * 0.10);
    g.quadraticCurveTo(0, -dh * 0.10, dw * 0.34, -dh * 0.06);
    g.moveTo(-dw * 0.25, dh * 0.25);
    g.quadraticCurveTo(dw * 0.08, dh * 0.12, dw * 0.40, dh * 0.05);
    g.stroke();
    g.restore();

    // 2. Cozy Woven Sand Basket with Empty Glass Bottle (Tap to place a new bottle!)
    const bp = world.getBasketPos();
    const hasEmptySlot = !!world.findNextEmptySlot() || !world.extraUnlocked;
    const bounce = Math.sin(world.basketBounce * Math.PI) * 9;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);

    g.save();
    g.translate(bp.x, bp.y - bounce);

    // Inviting soft moonlight halo around basket
    const halo = g.createRadialGradient(0, -bp.r * 0.2, bp.r * 0.2, 0, -bp.r * 0.2, bp.r * 1.55);
    halo.addColorStop(0, 'rgba(218, 246, 255, ' + (0.28 + pulse * 0.22).toFixed(2) + ')');
    halo.addColorStop(1, 'rgba(218, 246, 255, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, -bp.r * 0.2, bp.r * 1.55, 0, Math.PI * 2);
    g.fill();

    // Ground shadow
    g.fillStyle = 'rgba(22, 28, 44, 0.32)';
    g.beginPath();
    g.ellipse(0, bp.r * 0.55, bp.r * 0.84, bp.r * 0.24, 0, 0, Math.PI * 2);
    g.fill();

    // Woven reed basket base
    g.beginPath();
    g.moveTo(-bp.r * 0.74, bp.r * 0.08);
    g.quadraticCurveTo(-bp.r * 0.65, bp.r * 0.58, 0, bp.r * 0.62);
    g.quadraticCurveTo(bp.r * 0.65, bp.r * 0.58, bp.r * 0.74, bp.r * 0.08);
    g.quadraticCurveTo(0, bp.r * 0.24, -bp.r * 0.74, bp.r * 0.08);
    g.closePath();
    const bGrad = g.createLinearGradient(0, 0, 0, bp.r * 0.65);
    bGrad.addColorStop(0, '#c69e6b');
    bGrad.addColorStop(1, '#7a5632');
    g.fillStyle = bGrad;
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = 1.6;
    g.stroke();

    // Mini clear glass bottle peeking out of the basket (shows next bottle shape!)
    const nextShape = HB.BOTTLE_SHAPES[world.selectedShapeIdx % HB.BOTTLE_SHAPES.length];
    const mbw = bp.r * 0.72 * nextShape.widthMul;
    const mbh = bp.r * 1.48 * nextShape.heightMul;
    g.save();
    g.translate(0, bp.r * 0.32 - (hasEmptySlot ? pulse * 3.5 : 0));
    HB.traceBottleBodyPath(g, mbw, mbh, nextShape);
    const glGrad = g.createLinearGradient(-mbw * 0.5, 0, mbw * 0.5, 0);
    glGrad.addColorStop(0, 'rgba(210, 240, 255, 0.58)');
    glGrad.addColorStop(0.5, 'rgba(235, 248, 255, 0.20)');
    glGrad.addColorStop(1, 'rgba(210, 240, 255, 0.55)');
    g.fillStyle = glGrad;
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = 1.6;
    g.stroke();
    // Bright glass specular streak
    g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-mbw * 0.30, -mbh * 0.58);
    g.lineTo(-mbw * 0.30, -mbh * 0.16);
    g.stroke();
    g.restore();

    // Basket front rim weave overlapping bottle bottom
    g.beginPath();
    g.ellipse(0, bp.r * 0.14, bp.r * 0.74, bp.r * 0.14, 0, 0, Math.PI);
    g.strokeStyle = '#e4c28f';
    g.lineWidth = 4.2;
    g.stroke();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = 1.4;
    g.stroke();

    g.restore();
    g.restore();
  };

  Renderer.prototype._drawMidgroundEntities = function (g, world, w, h, t) {
    const items = [];

    // Add all placed bottles
    for (let i = 0; i < world.slots.length; i++) {
      const slot = world.slots[i];
      if (!slot.bottle) continue;
      if (slot.extra && !world.extraUnlocked) continue;
      items.push({ sortY: slot.ny, kind: 'bottle', slot: slot });
    }

    // Add beach treasures (excluding currently dragged one)
    for (let i = 0; i < world.treasures.length; i++) {
      const tr = world.treasures[i];
      if (world.scoop.draggingTreasure && world.scoop.draggingTreasure.id === tr.id) continue;
      items.push({ sortY: tr.ny, kind: 'treasure', tr: tr });
    }

    // Add living characters: Kani (Crab) & Yado (Hermit Crab)
    items.push({ sortY: world.crab.ny, kind: 'crab' });
    items.push({ sortY: world.hermit.ny, kind: 'hermit' });

    items.sort(function (a, b) { return a.sortY - b.sortY; });

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === 'bottle') {
        this._drawBottle(g, world, it.slot, w, h, t);
      } else if (it.kind === 'treasure') {
        this._drawBeachTreasure(g, it.tr, w, h);
      } else if (it.kind === 'crab') {
        this._drawCrab(g, world, w, h, t);
      } else if (it.kind === 'hermit') {
        this._drawHermit(g, world, w, h, t);
      }
    }
  };

  Renderer.prototype._drawBeachTreasure = function (g, tr, w, h) {
    const x = tr.nx * w;
    const y = tr.ny * h;
    const pop = Math.sin(Math.min(1, tr.popAnim) * Math.PI * 0.5);
    const r = 13.5 * tr.scale * pop * (w / 1200);
    if (r < 1) return;

    g.save();
    // Soft ground shadow
    g.fillStyle = 'rgba(30, 34, 48, 0.25)';
    g.beginPath();
    g.ellipse(x + 2, y + r * 0.45, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    g.fill();

    // Gentle inviting moonlit glint
    const glint = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(tr.pulse));
    if (glint > 0.7) {
      g.fillStyle = 'rgba(255, 250, 224, ' + ((glint - 0.7) * 1.1).toFixed(2) + ')';
      g.beginPath();
      g.arc(x, y, r * 1.35, 0, Math.PI * 2);
      g.fill();
    }

    HB.drawTreasure(g, tr.type, x, y, r, tr.rot);
    g.restore();
  };

  // Hero Prop: Hand-Painted Translucent Glass Apothecary Bottle with Wavy Layered Star-Sand!
  Renderer.prototype._drawBottle = function (g, world, slot, w, h, t) {
    const b = slot.bottle;
    const shape = HB.BOTTLE_SHAPES[b.shapeIndex] || HB.BOTTLE_SHAPES[0];
    const pos = world.getSlotScreenPos(slot);
    const bw = pos.bw * shape.widthMul;
    const bh = pos.bh * shape.heightMul;

    // Gentle pop-in scale, juicy bounce when star splashes in, & tap wobble tilt
    const pop = b.placeAnim < 1 ? (0.45 + 0.55 * Math.sin(b.placeAnim * Math.PI * 0.62) / Math.sin(Math.PI * 0.62)) : 1;
    const bounceSquish = b.bounceTimer > 0 ? Math.sin(b.bounceTimer * Math.PI * 2.2) * 0.08 * b.bounceTimer : 0;
    const tilt = b.shakeTimer > 0 ? Math.sin(b.shakeTimer * 28) * 0.13 * (b.shakeTimer / 0.65) * b.shakeDir : 0;
    const isActiveOpen = !b.corked && world.activeBottleId === b.id;

    g.save();
    g.translate(pos.x, pos.y);
    g.rotate(tilt);
    g.scale(pop * (1 + bounceSquish), pop * (1 - bounceSquish * 0.85));

    // 1. Colored moonlight glow pool cast onto the surrounding sand (radiant permanent lantern light when corked!)
    if (b.layers.length > 0) {
      const domColor = HB.SAND_BY_ID[b.layers[b.layers.length - 1].colorId] || HB.SAND_COLORS[0];
      let glowBoost = 0.28 + (b.layers.length / HB.MAX_LAYERS) * 0.42;
      if (b.corked) {
        glowBoost += 0.22; // Completed bottles shine brightly and permanently on the beach!
        if (b.glowMode === 1) glowBoost *= 0.85 + 0.45 * Math.sin(b.shimmerPhase * 1.5);
        else if (b.glowMode === 2) glowBoost *= 1.18;
        else if (b.glowMode === 3) glowBoost *= 0.9 + 0.35 * Math.sin(t * 2.5 + slot.index);
      }
      if (b.innerSwirl > 0) glowBoost += b.innerSwirl * 0.35;
      if (b.splashTimer > 0) glowBoost += b.splashTimer * 0.32;

      const aura = g.createRadialGradient(0, -bh * 0.36, bw * 0.12, 0, -bh * 0.25, bw * (b.corked ? 2.15 : 1.78));
      aura.addColorStop(0, domColor.glow);
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.save();
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = HB.clamp(glowBoost, 0.18, 0.88);
      g.fillStyle = aura;
      g.beginPath();
      g.ellipse(0, -bh * 0.24, bw * (b.corked ? 1.95 : 1.65), bh * (b.corked ? 0.84 : 0.72), 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Active uncorked target bottle gentle warm ring on sand
    if (isActiveOpen && !b.readyToCork) {
      const ringPulse = 0.5 + 0.5 * Math.sin(t * 3.2);
      g.strokeStyle = 'rgba(255, 246, 198, ' + (0.35 + ringPulse * 0.40).toFixed(2) + ')';
      g.lineWidth = 2.0;
      g.beginPath();
      g.ellipse(0, bh * 0.02, bw * 0.66, bw * 0.22, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // 2. Soft ground contact shadow on sand
    g.fillStyle = 'rgba(22, 26, 40, 0.36)';
    g.beginPath();
    g.ellipse(bw * 0.06, bh * 0.02, bw * 0.56, bw * 0.17, 0, 0, Math.PI * 2);
    g.fill();

    // 3. Back translucent glass tint
    HB.traceBottleBodyPath(g, bw, bh, shape);
    const backGlass = g.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    backGlass.addColorStop(0, 'rgba(175, 212, 240, 0.34)');
    backGlass.addColorStop(0.32, 'rgba(225, 244, 255, 0.14)');
    backGlass.addColorStop(0.70, 'rgba(190, 224, 248, 0.18)');
    backGlass.addColorStop(1, 'rgba(155, 196, 232, 0.38)');
    g.fillStyle = backGlass;
    g.fill();

    // 4. Clipped Inner Chamber: Organic Hand-Painted Wavy Sand Strata + Embedded Shells + Pouring Stream
    g.save();
    HB.traceBottleInnerPath(g, bw, bh, shape);
    g.clip();

    const chamberBot = -bh * 0.02;
    const chamberTop = -bh * 0.70;
    const layerH = (chamberBot - chamberTop) / HB.MAX_LAYERS;

    // Draw poured liquid/star-sand layers from bottom (index 0) to top in exact order!
    // Each of the 5 layers raises the surface by a bold, unmistakable +20% with a sloshing luminous meniscus!
    let curY = chamberBot;
    for (let li = 0; li < b.layers.length; li++) {
      const layer = b.layers[li];
      const col = HB.SAND_BY_ID[layer.colorId] || HB.SAND_COLORS[0];
      const isTopLayer = li === b.layers.length - 1;
      const hThis = layerH * HB.smoothstep(0, 1, layer.fill);
      const nextY = curY - hThis;
      const waveAmp = bw * 0.068;
      const slosh = isTopLayer ? b.sloshAmp * bw * 0.085 : 0;
      const seed = layer.seed;

      const evalTopY = function (u) {
        return nextY
          + Math.sin(u * Math.PI * 2.1 + seed) * waveAmp
          + Math.cos(u * Math.PI * 4.2 + seed * 0.7) * waveAmp * 0.32
          + Math.sin(u * Math.PI * 2.0 + b.sloshPhase) * slosh;
      };

      // Wavy hand-painted horizontal sand/liquid band
      g.beginPath();
      g.moveTo(-bw * 0.6, curY + waveAmp * 1.4);
      g.lineTo(-bw * 0.6, evalTopY(0));
      const segs = 14;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const px = (-0.55 + u * 1.1) * bw;
        g.lineTo(px, evalTopY(u));
      }
      g.lineTo(bw * 0.6, curY + waveAmp * 1.4);
      g.closePath();

      // Cylindrical 3D watercolor shading (darker curved sides, luminous glowing center!)
      const lGrad = g.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
      lGrad.addColorStop(0.0, col.dark);
      lGrad.addColorStop(0.22, col.mid);
      lGrad.addColorStop(0.50, col.light);
      lGrad.addColorStop(0.78, col.mid);
      lGrad.addColorStop(1.0, col.dark);
      g.fillStyle = lGrad;
      g.fill();

      // Subtle inner tonal watercolor brush ribbon across mid-layer (matches assets/m08.jpg organic strata!)
      g.save();
      g.globalAlpha = 0.24;
      g.strokeStyle = col.dark;
      g.lineWidth = Math.max(2.2, hThis * 0.22);
      g.beginPath();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const px = (-0.55 + u * 1.1) * bw;
        const my = HB.lerp(evalTopY(u), curY, 0.56) + Math.sin(u * 5 + seed) * 1.8;
        if (s === 0) g.moveTo(px, my);
        else g.lineTo(px, my);
      }
      g.stroke();
      g.restore();

      // Crisp luminous liquid meniscus highlight on the TOP surface so fill height is crystal-clear!
      g.beginPath();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const px = (-0.55 + u * 1.1) * bw;
        const wy = evalTopY(u);
        if (s === 0) g.moveTo(px, wy);
        else g.lineTo(px, wy);
      }
      if (isTopLayer) {
        g.strokeStyle = col.meniscus || '#ffffff';
        g.lineWidth = Math.max(2.6, bw * 0.055);
        g.stroke();
        // Secondary luminous sheen right beneath the meniscus
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = Math.max(1.2, bw * 0.025);
        g.stroke();
      } else {
        g.strokeStyle = 'rgba(34, 28, 48, 0.24)';
        g.lineWidth = 1.15;
        g.stroke();
      }

      // Fine sparkling star-sand mineral grains trapped inside this layer
      const pr = HB.mulberry32(seed + 17);
      const swirlBoost = b.innerSwirl > 0.05 ? b.innerSwirl : 0;
      for (let k = 0; k < 12; k++) {
        const gx = (pr() - 0.5) * bw * 0.78;
        const gy = HB.lerp(nextY + 2, curY - 2, pr()) - swirlBoost * Math.sin(t * 7 + k) * 5;
        const tw = 0.4 + 0.6 * Math.sin(b.shimmerPhase * 1.8 + k * 1.9 + li);
        g.fillStyle = col.spark;
        g.globalAlpha = 0.40 + tw * 0.55;
        g.beginPath();
        g.arc(gx, gy, (1.0 + pr() * 1.4) * (w / 1200), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;

      // Embedded shell / pearl / star-gem nestled right inside the sand layer!
      if (layer.embed) {
        const ex = ((seed % 3) - 1) * bw * 0.16;
        const ey = nextY + hThis * 0.34;
        HB.drawTreasure(g, layer.embed, ex, ey, bw * 0.17, ((seed % 7) - 3) * 0.15);
      }

      curY = nextY;
    }

    // Rising luminous champagne star-bubbles inside freshly poured liquid/sand!
    if (b.bubbles && b.bubbles.length > 0 && b.layers.length > 0) {
      for (let bi = 0; bi < b.bubbles.length; bi++) {
        const bb = b.bubbles[bi];
        const bx = bb.xFrac * bw;
        const by = HB.lerp(chamberBot - 4, curY + 2, bb.yFrac);
        g.fillStyle = 'rgba(255, 255, 255, ' + (bb.life * 0.72).toFixed(2) + ')';
        g.beginPath();
        g.arc(bx, by, bb.r * (w / 1200), 0, Math.PI * 2);
        g.fill();
      }
    }

    // Swirling floating stardust inside bottle when tapped/shaken or in rainbow glow mode!
    if (b.layers.length > 0 && (b.innerSwirl > 0.04 || (b.corked && b.glowMode >= 1))) {
      const cnt = b.innerSwirl > 0.04 ? 14 : 6;
      for (let k = 0; k < cnt; k++) {
        const ang = b.shimmerPhase * 1.4 + k * 1.3;
        const sx = Math.cos(ang) * bw * 0.32;
        const sy = -bh * (0.15 + ((k * 0.17 + t * 0.18) % 0.60));
        g.fillStyle = b.glowMode === 2 ? HB.SAND_COLORS[k % 7].spark : '#fff9dc';
        g.globalAlpha = Math.min(0.9, 0.35 + b.innerSwirl * 0.65);
        g.beginPath();
        g.arc(sx, sy, (1.4 + (k % 3) * 0.6) * (w / 1200), 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    // Active falling sand stream pouring down through the bottle neck!
    for (let p = 0; p < b.pourStreams.length; p++) {
      const ps = b.pourStreams[p];
      if (ps.progress < 0) continue;
      const col = HB.SAND_BY_ID[ps.colorId] || HB.SAND_COLORS[1];
      const py = HB.lerp(-bh * 0.92, curY, ps.progress);
      const spread = ps.progress * ps.progress * bw * 0.28;
      const px = ps.jitterX * (bw * 0.45 + spread);
      g.fillStyle = p % 2 === 0 ? col.spark : col.light;
      g.beginPath();
      g.arc(px, py, ps.size * (w / 1200), 0, Math.PI * 2);
      g.fill();
    }

    g.restore(); // End inner chamber clip

    // 5. Front Glass Translucency, Reflections, Thick Base & Crisp Ink Contour
    HB.traceBottleBodyPath(g, bw, bh, shape);
    const frontSheen = g.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    frontSheen.addColorStop(0.0, 'rgba(235, 248, 255, 0.34)');
    frontSheen.addColorStop(0.16, 'rgba(255, 255, 255, 0.12)');
    frontSheen.addColorStop(0.50, 'rgba(255, 255, 255, 0.0)');
    frontSheen.addColorStop(0.84, 'rgba(215, 238, 255, 0.12)');
    frontSheen.addColorStop(1.0, 'rgba(232, 246, 255, 0.36)');
    g.fillStyle = frontSheen;
    g.fill();

    // Thick glass bottom reflection arc
    g.strokeStyle = 'rgba(230, 246, 255, 0.62)';
    g.lineWidth = Math.max(1.8, bw * 0.045);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-bw * 0.34, -bh * 0.025);
    g.quadraticCurveTo(0, bh * 0.022, bw * 0.34, -bh * 0.025);
    g.stroke();

    // Bright curved specular reflection ribbon along left shoulder & wall (authentic glass feel!)
    g.strokeStyle = 'rgba(255, 255, 255, 0.76)';
    g.lineWidth = Math.max(2.0, bw * 0.055);
    g.beginPath();
    g.moveTo(-bw * 0.24, -bh * 0.76);
    g.quadraticCurveTo(-bw * 0.38, -bh * 0.66, -bw * 0.36, -bh * 0.16);
    g.stroke();

    // Fine right rim highlight
    g.strokeStyle = 'rgba(225, 245, 255, 0.45)';
    g.lineWidth = Math.max(1.1, bw * 0.024);
    g.beginPath();
    g.moveTo(bw * 0.36, -bh * 0.60);
    g.lineTo(bw * 0.36, -bh * 0.18);
    g.stroke();

    // Hand-drawn storybook sepia-navy ink contour around entire bottle
    HB.traceBottleBodyPath(g, bw, bh, shape);
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = Math.max(1.5, bw * 0.032);
    g.stroke();

    // Glass rim oval at mouth
    const neckHw = bw * shape.neckW * 0.5;
    g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(0, -bh * 0.985, neckHw * 1.15, bh * 0.016, 0, 0, Math.PI * 2);
    g.stroke();

    // 6. Natural Porous Cork Stopper (popped in when corked, or floating gently above when ready!)
    if (b.corked || b.readyToCork) {
      const floatY = b.corked
        ? (1 - HB.smoothstep(0, 1, b.corkAnim)) * -bh * 0.16
        : -bh * 0.15 + Math.sin(t * 5.2) * 5;
      const cwTop = neckHw * 1.16;
      const cwBot = neckHw * 0.86;
      const cTopY = -bh * 1.11 + floatY;
      const cBotY = -bh * 0.93 + floatY;

      // Inviting golden halo on floating ready cork
      if (b.readyToCork && !b.corked) {
        const cg = g.createRadialGradient(0, (cTopY + cBotY) * 0.5, 2, 0, (cTopY + cBotY) * 0.5, bw * 0.42);
        cg.addColorStop(0, 'rgba(255, 238, 156, 0.65)');
        cg.addColorStop(1, 'rgba(255, 238, 156, 0)');
        g.fillStyle = cg;
        g.beginPath();
        g.arc(0, (cTopY + cBotY) * 0.5, bw * 0.42, 0, Math.PI * 2);
        g.fill();
      }

      g.beginPath();
      g.moveTo(-cwTop, cTopY);
      g.quadraticCurveTo(0, cTopY - bh * 0.025, cwTop, cTopY);
      g.lineTo(cwBot, cBotY);
      g.quadraticCurveTo(0, cBotY + bh * 0.018, -cwBot, cBotY);
      g.closePath();

      const corkGrad = g.createLinearGradient(-cwTop, 0, cwTop, 0);
      corkGrad.addColorStop(0, HB.PALETTE.corkDark);
      corkGrad.addColorStop(0.38, HB.PALETTE.corkLight);
      corkGrad.addColorStop(0.76, HB.PALETTE.corkMid);
      corkGrad.addColorStop(1, HB.PALETTE.corkDark);
      g.fillStyle = corkGrad;
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.3, bw * 0.028);
      g.stroke();

      // Cork top oval & porous specks
      g.fillStyle = '#e5b87f';
      g.beginPath();
      g.ellipse(0, cTopY, cwTop * 0.92, bh * 0.016, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(72, 42, 18, 0.5)';
      g.lineWidth = 0.9;
      g.stroke();

      g.fillStyle = 'rgba(82, 48, 22, 0.45)';
      g.fillRect(-cwBot * 0.45, cTopY + bh * 0.05, 1.8, 1.8);
      g.fillRect(cwBot * 0.2, cTopY + bh * 0.08, 1.8, 1.8);
      g.fillRect(-cwBot * 0.1, cTopY + bh * 0.11, 1.6, 1.6);
    }

    // 7. Optional Shell Neck Charm tied onto finished bottle!
    if (b.neckCharm) {
      // Delicate twine wrap around bottle neck
      g.strokeStyle = '#d8bc8e';
      g.lineWidth = Math.max(1.8, bw * 0.036);
      g.beginPath();
      g.moveTo(-neckHw * 1.06, -bh * 0.87);
      g.quadraticCurveTo(0, -bh * 0.84, neckHw * 1.06, -bh * 0.87);
      g.stroke();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = 0.8;
      g.stroke();

      // Hanging charm swinging gently
      const swing = Math.sin(t * 2.2 + slot.index) * 0.12 + tilt * 1.4;
      HB.drawTreasure(g, b.neckCharm, Math.sin(swing) * 4, -bh * 0.78, bw * 0.19, swing);
    }

    // 8. Bright Mouth Splash Crown when a collected star pours into the bottle!
    if (b.splashTimer > 0.02 && b.layers.length > 0) {
      const topCol = HB.SAND_BY_ID[b.layers[b.layers.length - 1].colorId] || HB.SAND_COLORS[1];
      const spR = bw * (0.35 + (1 - b.splashTimer) * 0.65);
      g.save();
      g.globalCompositeOperation = 'screen';
      const sg = g.createRadialGradient(0, -bh * 0.96, 1, 0, -bh * 0.96, spR);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.45, topCol.glow);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = b.splashTimer * 0.9;
      g.fillStyle = sg;
      g.beginPath();
      g.arc(0, -bh * 0.96, spR, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // 9. Gently rising starlight motes around completed corked bottles (signals permanent radiant treasure!)
    if (b.corked && b.layers.length > 0) {
      const topCol = HB.SAND_BY_ID[b.layers[b.layers.length - 1].colorId] || HB.SAND_COLORS[0];
      g.save();
      for (let m = 0; m < 4; m++) {
        const phase = (t * 0.42 + m * 0.25 + slot.index * 0.19) % 1;
        const mx = Math.sin(phase * Math.PI * 2.5 + m * 2.1 + slot.index) * bw * 0.56;
        const my = -bh * (0.18 + phase * 0.92);
        const ma = Math.sin(phase * Math.PI) * 0.78;
        g.globalAlpha = ma;
        g.fillStyle = topCol.spark;
        g.beginPath();
        g.arc(mx, my, (1.5 + (m % 2) * 0.9) * (w / 1200), 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    g.restore();
  };

  // Resident Character 1: Kani-chan (Expressive Coral Beach Crab)
  Renderer.prototype._drawCrab = function (g, world, w, h, t) {
    const c = world.crab;
    const x = c.nx * w;
    const y = c.ny * h - c.hopY;
    const s = 18.5 * (w / 1200);
    const hideScale = 1 - c.hideBlend * 0.22;

    g.save();
    g.translate(x, y);
    g.scale(hideScale, hideScale);

    // Soft ground shadow
    g.fillStyle = 'rgba(24, 28, 42, 0.28)';
    g.beginPath();
    g.ellipse(0, c.hopY + s * 0.55, s * 1.15, s * 0.34, 0, 0, Math.PI * 2);
    g.fill();

    // Animated little crab legs (3 pairs)
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = Math.max(1.8, s * 0.13);
    g.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 3; k++) {
        const legSwing = Math.sin(c.walkPhase + k * 1.8 + side) * 0.26;
        const bx = side * s * (0.55 + k * 0.16);
        const by = s * (0.14 + k * 0.12);
        const ex = bx + side * s * (0.48 + Math.cos(legSwing) * 0.15);
        const ey = by + s * (0.36 + Math.sin(legSwing) * 0.18);
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx + side * s * 0.34, by - s * 0.08, ex, ey);
        g.stroke();
      }
    }

    // Expressive waving pincers (raised in joy/surprise, snapping when grumpy!)
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      const armLift = c.emotion === 'happy' ? -0.95 : c.emotion === 'scared' ? -0.75 : c.emotion === 'grumpy' ? -0.45 : -0.15;
      g.translate(side * s * 0.72, -s * 0.08);
      g.rotate(side * (armLift + c.clawWave * 0.65));

      // Arm stem
      g.strokeStyle = '#e06c55';
      g.lineWidth = s * 0.22;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(side * s * 0.42, -s * 0.34);
      g.stroke();

      // Rounded pincer claw
      g.translate(side * s * 0.48, -s * 0.44);
      g.fillStyle = '#f2846b';
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.3, s * 0.09);
      const snip = c.emotion === 'grumpy' ? Math.abs(Math.sin(t * 20)) * 0.45 : 0.28;
      g.beginPath();
      g.arc(0, 0, s * 0.34, side > 0 ? -Math.PI * 0.25 + snip : Math.PI * 0.75 + snip, side > 0 ? Math.PI * 1.45 - snip : Math.PI * 2.45 - snip);
      g.lineTo(0, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }

    // Cozy rounded coral crab shell body
    const puff = c.emotion === 'grumpy' ? 1.09 : 1.0;
    const bodyGrad = g.createRadialGradient(-s * 0.2, -s * 0.3, s * 0.1, 0, 0, s * 1.05);
    bodyGrad.addColorStop(0, '#ffa98e');
    bodyGrad.addColorStop(0.6, '#ec765c');
    bodyGrad.addColorStop(1, '#c44f3b');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.ellipse(0, 0, s * 0.92 * puff, s * 0.66 * puff, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = Math.max(1.5, s * 0.095);
    g.stroke();

    // Cute cream belly highlight
    g.fillStyle = 'rgba(255, 238, 212, 0.48)';
    g.beginPath();
    g.ellipse(0, s * 0.24, s * 0.52, s * 0.22, 0, 0, Math.PI * 2);
    g.fill();

    // Rosy watercolor blush cheeks
    g.fillStyle = c.emotion === 'grumpy' ? 'rgba(220, 62, 72, 0.55)' : 'rgba(255, 166, 178, 0.58)';
    g.beginPath();
    g.ellipse(-s * 0.46, s * 0.06, s * 0.18, s * 0.11, 0, 0, Math.PI * 2);
    g.ellipse(s * 0.46, s * 0.06, s * 0.18, s * 0.11, 0, 0, Math.PI * 2);
    g.fill();

    // Expressive Eye Stalks & Eyes!
    for (let side = -1; side <= 1; side += 2) {
      const ex = side * s * 0.34;
      const ey = -s * 0.68;
      // Stalk
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.6, s * 0.11);
      g.beginPath();
      g.moveTo(side * s * 0.26, -s * 0.48);
      g.lineTo(ex, ey + s * 0.12);
      g.stroke();

      // White eyeball
      const er = c.emotion === 'scared' ? s * 0.27 : s * 0.22;
      g.fillStyle = '#fffdf8';
      g.beginPath();
      g.arc(ex, ey, er, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.2, s * 0.08);
      g.stroke();

      if (c.emotion === 'happy') {
        // Joyful crescent ^ ^ eyes!
        g.strokeStyle = '#1f2536';
        g.lineWidth = Math.max(1.8, s * 0.10);
        g.beginPath();
        g.arc(ex, ey + s * 0.05, er * 0.56, Math.PI * 1.15, Math.PI * 1.85);
        g.stroke();
      } else if (c.blinking) {
        g.strokeStyle = '#1f2536';
        g.lineWidth = Math.max(1.5, s * 0.09);
        g.beginPath();
        g.moveTo(ex - er * 0.55, ey);
        g.lineTo(ex + er * 0.55, ey);
        g.stroke();
      } else {
        // Expressive pupil + white catchlight
        const pr = c.emotion === 'scared' ? er * 0.36 : er * 0.56;
        g.fillStyle = '#1b2030';
        g.beginPath();
        g.arc(ex + c.facing * s * 0.04, ey, pr, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(ex + c.facing * s * 0.04 - pr * 0.35, ey - pr * 0.35, pr * 0.34, 0, Math.PI * 2);
        g.fill();
      }

      // Furrowed grumpy eyebrows!
      if (c.emotion === 'grumpy') {
        g.strokeStyle = '#1f2536';
        g.lineWidth = Math.max(1.8, s * 0.11);
        g.beginPath();
        g.moveTo(ex - side * er * 0.7, ey - er * 1.05);
        g.lineTo(ex + side * er * 0.7, ey - er * 0.45);
        g.stroke();
      }
    }

    // Expressive cute mouth
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = Math.max(1.3, s * 0.085);
    g.beginPath();
    if (c.emotion === 'happy') {
      g.arc(0, s * 0.04, s * 0.22, 0.15, Math.PI - 0.15);
    } else if (c.emotion === 'scared') {
      g.ellipse(0, s * 0.12, s * 0.11, s * 0.14, 0, 0, Math.PI * 2);
    } else if (c.emotion === 'grumpy') {
      g.moveTo(-s * 0.20, s * 0.16);
      g.quadraticCurveTo(0, s * 0.02, s * 0.20, s * 0.16);
    } else {
      g.arc(0, s * 0.05, s * 0.14, 0.25, Math.PI - 0.25);
    }
    g.stroke();

    // Pure Pictorial Emotion Bubble (zero text, zero numbers!)
    if (c.bubbleIcon && c.bubbleTimer > 0) {
      this._drawEmotionIcon(g, c.bubbleIcon, 0, -s * 1.48, s * 0.62, Math.min(1, c.bubbleTimer * 1.5));
    }

    g.restore();
  };

  // Resident Character 2: Yado-kun (Cute Striped-Shell Hermit Crab)
  Renderer.prototype._drawHermit = function (g, world, w, h, t) {
    const hm = world.hermit;
    const x = hm.nx * w;
    const y = hm.ny * h;
    const s = 17.5 * (w / 1200);
    const bob = hm.tuckBlend > 0.5 ? Math.sin(t * 9) * 0.06 : Math.sin(hm.walkPhase) * 0.05;

    g.save();
    g.translate(x, y);
    g.scale(hm.facing, 1);
    g.rotate(bob);

    // Ground shadow
    g.fillStyle = 'rgba(24, 28, 42, 0.26)';
    g.beginPath();
    g.ellipse(0, s * 0.52, s * 1.02, s * 0.30, 0, 0, Math.PI * 2);
    g.fill();

    // Little coral legs & face emerging from the spiral shell (hidden when shyly tucked in!)
    const outAmt = 1 - hm.tuckBlend;
    if (outAmt > 0.08) {
      g.save();
      g.translate(s * 0.52 * outAmt, s * 0.12);
      g.scale(outAmt, outAmt);

      // Tiny walking legs
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.6, s * 0.11);
      g.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        const sw = Math.sin(hm.walkPhase + k * 2.1) * 0.25;
        g.beginPath();
        g.moveTo(k * s * 0.20, s * 0.14);
        g.lineTo(k * s * 0.28 + Math.sin(sw) * s * 0.18, s * 0.46);
        g.stroke();
      }

      // Soft peach-coral head peeking out
      g.fillStyle = '#f5a582';
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.3, s * 0.09);
      g.beginPath();
      g.ellipse(s * 0.14, 0, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Cute blush cheek
      g.fillStyle = 'rgba(255, 148, 168, 0.58)';
      g.beginPath();
      g.ellipse(s * 0.26, s * 0.10, s * 0.12, s * 0.08, 0, 0, Math.PI * 2);
      g.fill();

      // Expressive eyes
      for (let e = 0; e < 2; e++) {
        const ex = s * (0.14 + e * 0.24);
        const ey = -s * 0.14;
        if (hm.emotion === 'happy' || hm.emotion === 'admiring') {
          g.strokeStyle = '#1f2536';
          g.lineWidth = Math.max(1.6, s * 0.10);
          g.beginPath();
          g.arc(ex, ey + s * 0.04, s * 0.11, Math.PI * 1.1, Math.PI * 1.9);
          g.stroke();
        } else if (hm.emotion === 'sleepy' || hm.blinking) {
          g.strokeStyle = '#1f2536';
          g.lineWidth = Math.max(1.4, s * 0.09);
          g.beginPath();
          g.moveTo(ex - s * 0.10, ey);
          g.lineTo(ex + s * 0.10, ey);
          g.stroke();
        } else {
          g.fillStyle = '#1d2232';
          g.beginPath();
          g.arc(ex, ey, s * 0.105, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(ex - s * 0.03, ey - s * 0.04, s * 0.04, 0, Math.PI * 2);
          g.fill();
        }
      }

      // Tiny happy antennae
      g.strokeStyle = '#c4644a';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(s * 0.34, -s * 0.24);
      g.quadraticCurveTo(s * 0.55, -s * 0.45, s * 0.65, -s * 0.38);
      g.stroke();

      g.restore();
    }

    // Cozy hand-painted striped spiral hermit shell!
    const shGrad = g.createRadialGradient(-s * 0.15, -s * 0.25, s * 0.12, -s * 0.1, 0, s * 1.05);
    shGrad.addColorStop(0, '#f8e9d6');
    shGrad.addColorStop(0.55, '#d2b2d8');
    shGrad.addColorStop(1, '#8c6fa8');
    g.fillStyle = shGrad;
    g.beginPath();
    g.ellipse(-s * 0.08, -s * 0.04, s * 0.88, s * 0.66, -0.18, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = Math.max(1.5, s * 0.095);
    g.stroke();

    // Pointed spiral tip on back
    g.beginPath();
    g.moveTo(-s * 0.72, -s * 0.38);
    g.quadraticCurveTo(-s * 1.24, -s * 0.18, -s * 0.88, s * 0.22);
    g.closePath();
    g.fillStyle = '#9a7eb5';
    g.fill();
    g.stroke();

    // Watercolor stripes & spiral swirl on shell
    g.strokeStyle = 'rgba(72, 52, 98, 0.52)';
    g.lineWidth = Math.max(1.3, s * 0.09);
    g.beginPath();
    g.arc(-s * 0.35, -s * 0.06, s * 0.36, 0.4, Math.PI * 1.85);
    g.stroke();
    g.beginPath();
    g.arc(-s * 0.02, -s * 0.06, s * 0.44, -1.1, 1.3);
    g.stroke();

    // Tiny glowing star-sand crystal stuck on top of Yado's shell!
    HB.drawStarSandShape(g, -s * 0.08, -s * 0.64, s * 0.26, 0.3);
    g.fillStyle = '#aef8ff';
    g.fill();
    g.strokeStyle = HB.PALETTE.ink;
    g.lineWidth = 0.8;
    g.stroke();

    // Shy eyes peeking slightly from shell rim right before emerging!
    if (hm.tuckBlend > 0.5 && hm.peekBlend > 0.1) {
      g.fillStyle = '#fffdf8';
      g.beginPath();
      g.arc(s * 0.52, s * 0.10, s * 0.13 * hm.peekBlend, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1b2030';
      g.beginPath();
      g.arc(s * 0.56, s * 0.10, s * 0.07 * hm.peekBlend, 0, Math.PI * 2);
      g.fill();
    }

    // Emotion icon bubble (undo facing flip so icon isn't mirrored)
    if (hm.bubbleIcon && hm.bubbleTimer > 0) {
      g.scale(hm.facing, 1);
      this._drawEmotionIcon(g, hm.bubbleIcon, 0, -s * 1.45, s * 0.58, Math.min(1, hm.bubbleTimer * 1.5));
    }

    g.restore();
  };

  // Pure pictorial emotion cues (drawn shapes only — ZERO text/characters/digits!)
  Renderer.prototype._drawEmotionIcon = function (g, kind, x, y, r, alpha) {
    g.save();
    g.translate(x, y);
    g.globalAlpha = HB.clamp(alpha, 0, 1);

    // Soft translucent cloud badge behind icon
    g.fillStyle = 'rgba(255, 252, 240, 0.86)';
    g.strokeStyle = 'rgba(36, 41, 56, 0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    if (kind === 'heart') {
      g.fillStyle = '#f26d99';
      g.beginPath();
      g.moveTo(0, r * 0.52);
      g.bezierCurveTo(-r * 0.72, r * 0.08, -r * 0.65, -r * 0.58, 0, -r * 0.18);
      g.bezierCurveTo(r * 0.65, -r * 0.58, r * 0.72, r * 0.08, 0, r * 0.52);
      g.fill();
    } else if (kind === 'note') {
      // Drawn eighth-note picture
      g.fillStyle = '#5c7ce0';
      g.strokeStyle = '#5c7ce0';
      g.lineWidth = 2.0;
      g.beginPath();
      g.ellipse(-r * 0.18, r * 0.34, r * 0.28, r * 0.20, -0.35, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(r * 0.05, r * 0.28);
      g.lineTo(r * 0.05, -r * 0.48);
      g.quadraticCurveTo(r * 0.45, -r * 0.38, r * 0.38, -r * 0.04);
      g.stroke();
    } else if (kind === 'shock') {
      // Drawn water-drop + comic burst rays (zero punctuation characters!)
      g.fillStyle = '#4bb8eb';
      g.beginPath();
      g.moveTo(0, -r * 0.56);
      g.quadraticCurveTo(r * 0.44, r * 0.12, 0, r * 0.52);
      g.quadraticCurveTo(-r * 0.44, r * 0.12, 0, -r * 0.56);
      g.fill();
    } else if (kind === 'grumpy') {
      // Drawn little stormy puff cloud
      g.fillStyle = '#e8685c';
      g.beginPath();
      g.arc(-r * 0.24, r * 0.08, r * 0.28, 0, Math.PI * 2);
      g.arc(r * 0.24, r * 0.08, r * 0.26, 0, Math.PI * 2);
      g.arc(0, -r * 0.16, r * 0.32, 0, Math.PI * 2);
      g.fill();
    } else if (kind === 'sleep') {
      // Drawn little crescent moon + soft bubble
      g.fillStyle = '#7b8ed9';
      g.beginPath();
      g.arc(0, 0, r * 0.44, 0.4, Math.PI * 1.75);
      g.arc(r * 0.18, -r * 0.08, r * 0.34, Math.PI * 1.65, 0.55, true);
      g.closePath();
      g.fill();
    } else {
      // Sparkle star icon
      HB.drawStarSandShape(g, 0, 0, r * 0.60, 0);
      g.fillStyle = '#f5be3b';
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawGrassLayer = function (g, world, w, h, t, isBack) {
    g.save();
    g.lineCap = 'round';
    for (let i = 0; i < world.grassTufts.length; i++) {
      const tuft = world.grassTufts[i];
      const tuftIsBack = tuft.ny < 0.66;
      if (tuftIsBack !== isBack) continue;

      for (let b = 0; b < tuft.blades.length; b++) {
        const bl = tuft.blades[b];
        // Fan blades organically outward from the root clump instead of parallel comb lines!
        const fan = ((b / Math.max(1, tuft.blades.length - 1)) - 0.5) * 0.92;
        const bx = (tuft.nx + bl.dx * 0.45) * w;
        const by = (tuft.ny + bl.dy) * h;
        const sway = Math.sin(t * 1.35 + bl.phase + tuft.nx * 5) * (4.5 + bl.len * 42);
        const lenPx = bl.len * h;
        const arch = bl.curve + fan;
        const tipX = bx + arch * lenPx * 0.82 + sway;
        const tipY = by - lenPx * (1 - Math.min(0.28, Math.abs(fan) * 0.32));
        const ctrlX = bx + arch * lenPx * 0.32 + sway * 0.38;
        const ctrlY = by - lenPx * 0.62;

        g.strokeStyle = bl.hueShift < 0.4
          ? '#264440'
          : bl.hueShift < 0.75
            ? '#425e48'
            : '#6d7b54';
        g.lineWidth = Math.max(1.4, lenPx * 0.032);
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        g.stroke();

        // Sea-oat wheat seed plume on select tall blades (signature detail of assets/m08.jpg!)
        if (bl.wheat) {
          g.fillStyle = '#d4b484';
          g.strokeStyle = 'rgba(42, 36, 30, 0.55)';
          g.lineWidth = 0.8;
          for (let k = 0; k < 5; k++) {
            const u = 0.72 + k * 0.065;
            const sx = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * ctrlX + u * u * tipX;
            const sy = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * ctrlY + u * u * tipY;
            g.beginPath();
            g.ellipse(sx, sy, 3.6, 2.0, arch * 0.7 + 0.4, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
        }
      }
    }
    g.restore();
  };

  Renderer.prototype._drawFlowers = function (g, world, w, h, t) {
    g.save();
    for (let i = 0; i < world.flowerClusters.length; i++) {
      const f = world.flowerClusters[i];
      const sway = Math.sin(t * 1.5 + f.phase) * 3.5;
      const fx = f.nx * w + sway;
      const fy = f.ny * h;
      const r = f.r * (w / 1200);

      // Tiny white 5-petal coastal blossom
      g.fillStyle = '#f8f5ea';
      g.strokeStyle = 'rgba(38, 42, 56, 0.55)';
      g.lineWidth = 0.9;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5 + f.phase;
        g.beginPath();
        g.ellipse(fx + Math.cos(a) * r * 0.72, fy + Math.sin(a) * r * 0.72, r * 0.55, r * 0.36, a, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#f2c852';
      g.beginPath();
      g.arc(fx, fy, r * 0.34, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawFireflies = function (g, world, w, h, t) {
    g.save();
    for (let i = 0; i < world.fireflies.length; i++) {
      const ff = world.fireflies[i];
      const x = ff.nx * w;
      const y = ff.ny * h;
      const glowPulse = 0.52 + 0.48 * Math.sin(ff.phase);
      const r = ff.size * (w / 1200) * (1 + (ff.excitedTimer > 0 ? 0.35 : 0));

      // Iconic warm chartreuse-yellow firefly halo (matching assets/m08.jpg!)
      const haloR = r * (6.2 + glowPulse * 3.2);
      const grad = g.createRadialGradient(x, y, 0, x, y, haloR);
      grad.addColorStop(0.0, 'rgba(255, 255, 198, ' + (0.85 * glowPulse + 0.15).toFixed(2) + ')');
      grad.addColorStop(0.32, 'rgba(198, 245, 96, ' + (0.48 * glowPulse).toFixed(2) + ')');
      grad.addColorStop(0.7, 'rgba(116, 206, 98, ' + (0.16 * glowPulse).toFixed(2) + ')');
      grad.addColorStop(1.0, 'rgba(116, 206, 98, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, haloR, 0, Math.PI * 2);
      g.fill();

      // Tiny delicate ink firefly silhouette & fluttering wings on top of the glow!
      const wingFlap = Math.sin(ff.wingPhase) * 0.5;
      g.strokeStyle = 'rgba(28, 34, 48, 0.72)';
      g.lineWidth = 1.0;
      g.beginPath();
      g.ellipse(x - r * 0.75, y - r * 0.75, r * 0.85, r * 0.36, -0.6 + wingFlap, 0, Math.PI * 2);
      g.ellipse(x + r * 0.75, y - r * 0.75, r * 0.85, r * 0.36, 0.6 - wingFlap, 0, Math.PI * 2);
      g.stroke();

      g.fillStyle = '#252b3b';
      g.beginPath();
      g.arc(x, y - r * 0.35, r * 0.45, 0, Math.PI * 2);
      g.fill();

      // Luminous glowing tail lantern
      g.fillStyle = '#ffffd6';
      g.beginPath();
      g.arc(x, y + r * 0.25, r * (0.72 + glowPulse * 0.3), 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  };

  Renderer.prototype._drawFlyingStars = function (g, world, w, h, t) {
    if (!world.flyingStars || !world.flyingStars.length) return;
    g.save();
    for (let i = 0; i < world.flyingStars.length; i++) {
      const fs = world.flyingStars[i];
      const col = HB.SAND_BY_ID[fs.colorId] || HB.SAND_COLORS[1];

      // Luminous comet trail ribbon
      if (fs.trail.length >= 2) {
        for (let k = 1; k < fs.trail.length; k++) {
          const a = fs.trail[k - 1];
          const b = fs.trail[k];
          const frac = k / fs.trail.length;
          g.strokeStyle = col.light;
          g.globalAlpha = frac * 0.75;
          g.lineWidth = (2.5 + frac * 7.5) * (w / 1200);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(a.nx * w, a.ny * h);
          g.lineTo(b.nx * w, b.ny * h);
          g.stroke();
        }
      }
      g.globalAlpha = 1;

      const x = (fs.curNx !== undefined ? fs.curNx : fs.startNx) * w;
      const y = (fs.curNy !== undefined ? fs.curNy : fs.startNy) * h;
      const r = 10.5 * (w / 1200);

      // Radiant glowing halo around flying star
      const halo = g.createRadialGradient(x, y, 0, x, y, r * 3.0);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.35, col.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(x, y, r * 3.0, 0, Math.PI * 2);
      g.fill();

      // Spinning bright 5-point star-sand crystal
      HB.drawStarSandShape(g, x, y, r * 1.15, t * 7.5 + i);
      g.fillStyle = '#ffffff';
      g.fill();
      g.strokeStyle = col.mid;
      g.lineWidth = 1.6;
      g.stroke();
    }
    g.restore();
  };

  Renderer.prototype._drawScoopOverlay = function (g, world, w, h, t) {
    const sc = world.scoop;
    if (!sc.active) return;

    g.save();
    // 1. Carrying a picked-up beach treasure (shell / pearl / star-gem)
    if (sc.draggingTreasure) {
      const glow = g.createRadialGradient(sc.x, sc.y, 4, sc.x, sc.y, 38);
      glow.addColorStop(0, 'rgba(255, 250, 214, 0.65)');
      glow.addColorStop(1, 'rgba(255, 250, 214, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(sc.x, sc.y, 38, 0, Math.PI * 2);
      g.fill();
      HB.drawTreasure(g, sc.draggingTreasure.type, sc.x, sc.y, 20 * (w / 1200), Math.sin(t * 6) * 0.14);
      g.restore();
      return;
    }

    // 2. Carrying a swirling glowing cloud of scooped star-sand!
    if (sc.charge > 0.05 && sc.colorId) {
      const col = HB.SAND_BY_ID[sc.colorId] || HB.SAND_COLORS[1];
      const r = 18 + sc.charge * 24;

      const cloud = g.createRadialGradient(sc.x, sc.y, 2, sc.x, sc.y, r * 1.6);
      cloud.addColorStop(0, col.spark);
      cloud.addColorStop(0.45, col.glow);
      cloud.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = cloud;
      g.beginPath();
      g.arc(sc.x, sc.y, r * 1.6, 0, Math.PI * 2);
      g.fill();

      for (let i = 0; i < sc.swirlParticles.length; i++) {
        const sp = sc.swirlParticles[i];
        const px = sc.x + Math.cos(sp.angle) * sp.radius * (0.65 + sc.charge * 0.45);
        const py = sc.y + Math.sin(sp.angle) * sp.radius * 0.72;
        if (sp.star) {
          HB.drawStarSandShape(g, px, py, sp.size * 1.7, sp.angle);
          g.fillStyle = sp.color;
          g.fill();
        } else {
          g.fillStyle = sp.color;
          g.beginPath();
          g.arc(px, py, sp.size, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    g.restore();
  };

  Renderer.prototype._drawAmbientParticles = function (g, world, w, h) {
    if (!world.ambientParticles.length) return;
    g.save();
    for (let i = 0; i < world.ambientParticles.length; i++) {
      const ap = world.ambientParticles[i];
      const a = HB.clamp(ap.life / ap.maxLife, 0, 1);
      const x = ap.nx * w;
      const y = ap.ny * h;
      g.globalAlpha = a;
      g.fillStyle = ap.color;
      if (ap.star) {
        HB.drawStarSandShape(g, x, y, ap.size * (0.7 + a * 0.6), ap.life * 4);
        g.fill();
      } else {
        g.beginPath();
        g.arc(x, y, ap.size * (0.6 + a * 0.5), 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  };

  HB.Renderer = Renderer;
})(window.HoshiBeach);

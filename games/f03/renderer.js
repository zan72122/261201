// Painterly Realistic 2D Canvas Renderer — Sunlit Home Kitchen (あさ の だいどころ)
// Grounded materials (wood grain, ceramic tile, enamel, brushed steel, clear glass, water),
// consistent upper-left window sunlight, directional shadows, real physics, and zero text.

(function () {
  const { VOICES } = window.World;

  function createWoodTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#C99663';
    g.fillRect(0, 0, 256, 128);
    // Subtle natural oak grain streaks
    for (let y = 0; y < 128; y += 3) {
      g.strokeStyle = y % 9 === 0 ? 'rgba(110, 65, 28, 0.14)' : 'rgba(255, 232, 198, 0.08)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        g.lineTo(x, y + Math.sin(x * 0.03 + y * 0.12) * 2.2);
      }
      g.stroke();
    }
    return c;
  }

  function createSubtleGrain() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 235 + Math.floor(Math.random() * 20);
      d[i] = v;
      d[i + 1] = v - 3;
      d[i + 2] = v - 8;
      d[i + 3] = 9;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.woodCanvas = createWoodTexture();
      this.woodPattern = null;
      this.grainCanvas = createSubtleGrain();
      this.grainPattern = null;
    }

    render(world) {
      const ctx = this.ctx;
      const w = world.width;
      const h = world.height;

      if (!this.woodPattern) this.woodPattern = ctx.createPattern(this.woodCanvas, 'repeat');
      if (!this.grainPattern) this.grainPattern = ctx.createPattern(this.grainCanvas, 'repeat');

      ctx.save();

      // 1. Kitchen Room Architecture (tiled wall, window + outside trees, wall shelf, wooden counter, stove, sink)
      this._drawKitchenRoom(ctx, world, w, h);

      // 2. Real Wall Fixtures (Analog Clock, Brass Mix Bell, Hanging Blue Kitchen Cloth)
      this._drawWallFixtures(ctx, world);

      // 3. Acoustic & Water Ripples
      this._drawRipples(ctx, world);

      // 4. Clean Steam Puffs (ONLY when kettle is tapped!)
      this._drawSteam(ctx, world);

      // 5. The 6 Real Kitchen Objects
      this._drawKitchenObjects(ctx, world);

      // 6. Front Wooden Island Counter & 3 Real Acoustic Resonators
      this._drawForegroundCounterAndResonators(ctx, world, w, h);

      // 7. Physical Gravity Water Droplets
      this._drawDroplets(ctx, world);

      // 8. Clean Poppable Dish-Soap Bubbles (ONLY when faucet is tapped!)
      this._drawSoapBubbles(ctx, world);

      // 9. Crisp Dawn Shadow Veil (BEFORE) vs Bright Diagonal Window-Pane Sunlight Shafts (AFTER) across the whole room!
      this._drawDawnAndSunlight(ctx, world, w, h);

      // 10. Visible Single Sweeping Breeze Ribbon (when window opens or is tapped!)
      this._drawBreezeWave(ctx, world, w, h);

      // 11. Translucent Acoustic Sound-Bubbles (carried & single quiet demo) + Drag Tether
      this._drawDragTethers(ctx, world);
      this._drawAutoDrifts(ctx, world);
      this._drawSoundOrbs(ctx, world);

      // 12. Subtle Sunlit Dust Motes (appear cleanly once morning sunlight floods in!)
      this._drawDustMotes(ctx, world, w, h);

      // 13. Subtle Non-Verbal Drag Guide (only if player hasn't dragged yet)
      this._drawIdleHint(ctx, world);

      // 14. Subtle Warm Tactile Grain
      if (this.grainPattern) {
        ctx.fillStyle = this.grainPattern;
        ctx.fillRect(0, 0, w, h);
      }

      // 15. Opening Morning Glass Wind-Chime Veil (zero text!)
      if (world.openProgress < 1) {
        this._drawOpeningOverlay(ctx, world, w, h);
      }

      ctx.restore();
    }

    _drawKitchenRoom(ctx, world, w, h) {
      const counterTopY = h * 0.56;
      const islandTopY = h * 0.765;

      // --- Upper Wall: Warm Sunlit Cream Plaster ---
      const wallGrad = ctx.createLinearGradient(0, 0, w, counterTopY);
      wallGrad.addColorStop(0, '#FBF4E4');
      wallGrad.addColorStop(0.55, '#F2E7D3');
      wallGrad.addColorStop(1, '#E4D5BC');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, w, counterTopY);

      // --- Cream Ceramic Subway Tile Backsplash (lower half of upper wall) ---
      const tileTop = h * 0.36;
      ctx.save();
      ctx.fillStyle = '#F7F2E7';
      ctx.fillRect(0, tileTop, w, counterTopY - tileTop);
      const tileW = Math.max(46, w * 0.055);
      const tileH = Math.max(24, h * 0.036);
      ctx.strokeStyle = 'rgba(182, 168, 146, 0.42)';
      ctx.lineWidth = 1.4;
      for (let row = 0; tileTop + row * tileH < counterTopY; row++) {
        const y = tileTop + row * tileH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        const offset = (row % 2) * (tileW * 0.5);
        for (let x = -offset; x < w; x += tileW) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, Math.min(counterTopY, y + tileH));
          ctx.stroke();
        }
      }
      // Subtle glossy sheen across tiles from upper-left window
      const tileGlow = ctx.createLinearGradient(w * 0.05, tileTop, w * 0.75, counterTopY);
      tileGlow.addColorStop(0, `rgba(255, 250, 224, ${0.1 + world.kitchen.sunlight * 0.35})`);
      tileGlow.addColorStop(1, 'rgba(255, 240, 210, 0)');
      ctx.fillStyle = tileGlow;
      ctx.fillRect(0, tileTop, w, counterTopY - tileTop);
      ctx.restore();

      // --- Sunlit Kitchen Window (Upper Left) ---
      this._drawKitchenWindow(ctx, world);

      // --- Warm Oak Wall Shelf (Upper Right, holding the 3 Water Glasses) ---
      const shelfX = w * 0.64;
      const shelfY = h * 0.345;
      const shelfW = w * 0.27;
      const shelfH = Math.max(13, h * 0.019);
      // Directional shadow cast down-right under shelf
      ctx.fillStyle = 'rgba(78, 54, 30, 0.18)';
      ctx.beginPath();
      ctx.moveTo(shelfX + 6, shelfY + shelfH);
      ctx.lineTo(shelfX + shelfW + 14, shelfY + shelfH + 14);
      ctx.lineTo(shelfX + shelfW + 14, shelfY + shelfH + 34);
      ctx.lineTo(shelfX + 12, shelfY + shelfH + 18);
      ctx.closePath();
      ctx.fill();
      // Wooden brackets
      ctx.fillStyle = '#8F6038';
      [shelfX + shelfW * 0.16, shelfX + shelfW * 0.84].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx - 6, shelfY + shelfH);
        ctx.lineTo(bx + 6, shelfY + shelfH);
        ctx.lineTo(bx + 2, shelfY + shelfH + 22);
        ctx.lineTo(bx - 6, shelfY + shelfH + 12);
        ctx.closePath();
        ctx.fill();
      });
      // Shelf plank
      ctx.fillStyle = '#BA8654';
      ctx.fillRect(shelfX, shelfY, shelfW, shelfH);
      ctx.fillStyle = '#DFB180';
      ctx.fillRect(shelfX, shelfY, shelfW, shelfH * 0.35);
      ctx.strokeStyle = '#7A4E28';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(shelfX, shelfY, shelfW, shelfH);

      // --- Main Kitchen Wooden Countertop ---
      ctx.save();
      ctx.fillStyle = this.woodPattern || '#C99663';
      ctx.fillRect(0, counterTopY, w, islandTopY - counterTopY);
      // Warm sunlit wash on left & gentle depth shadow toward back wall
      const cGrad = ctx.createLinearGradient(0, counterTopY, 0, islandTopY);
      cGrad.addColorStop(0, 'rgba(92, 58, 28, 0.16)');
      cGrad.addColorStop(0.18, 'rgba(255, 245, 220, 0.16)');
      cGrad.addColorStop(1, 'rgba(85, 50, 22, 0.18)');
      ctx.fillStyle = cGrad;
      ctx.fillRect(0, counterTopY, w, islandTopY - counterTopY);
      // Countertop bevel edge
      ctx.fillStyle = '#8F5F35';
      ctx.fillRect(0, counterTopY - 3, w, 4);
      ctx.restore();

      // --- Gas Stove Built into Left Counter (directly under the Red Enamel Kettle!) ---
      const kettle = world.objects.find((o) => o.id === 'kettle');
      if (kettle) {
        const sx = kettle.x;
        const sy = kettle.y + kettle.radius * 0.52;
        const sw = kettle.radius * 2.45;
        const sh = kettle.radius * 1.12;

        // Recessed brushed steel stove plate
        ctx.save();
        ctx.fillStyle = '#4B5057';
        ctx.strokeStyle = '#2E3238';
        ctx.lineWidth = 2.2;
        this._roundRect(ctx, sx - sw * 0.5, sy - sh * 0.5, sw, sh, 12);
        ctx.fill();
        ctx.stroke();

        // Inner glossy dark enamel stove pan
        ctx.fillStyle = '#2A2E33';
        this._roundRect(ctx, sx - sw * 0.44, sy - sh * 0.41, sw * 0.88, sh * 0.82, 8);
        ctx.fill();

        // Dark cast-iron burner ring & grate prongs
        ctx.strokeStyle = '#181A1D';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sw * 0.34, sh * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(a) * sw * 0.18, sy + Math.sin(a) * sh * 0.16);
          ctx.lineTo(sx + Math.cos(a) * sw * 0.37, sy + Math.sin(a) * sh * 0.33);
          ctx.stroke();
        }

        // REAL BLUE GAS FLAME ONLY flickers cleanly when the kettle is actually triggered (no idle visual clutter!)
        if (kettle.activeTimer > 0) {
          const flIntensity = Math.min(1, kettle.activeTimer / kettle.activeDur * 1.4);
          const flameCount = 12;
          const flameSize = 9 * flIntensity;
          const fGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, sw * 0.34);
          fGlow.addColorStop(0, `rgba(70, 175, 255, ${0.48 * flIntensity})`);
          fGlow.addColorStop(1, 'rgba(70, 175, 255, 0)');
          ctx.fillStyle = fGlow;
          ctx.beginPath();
          ctx.ellipse(sx, sy, sw * 0.38, sh * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();

          for (let i = 0; i < flameCount; i++) {
            const a = (i / flameCount) * Math.PI * 2;
            const fx = sx + Math.cos(a) * sw * 0.22;
            const fy = sy + Math.sin(a) * sh * 0.18;
            const flicker = 0.84 + Math.sin(world.time * 24 + i * 1.9) * 0.16;
            ctx.fillStyle = i % 3 === 0 ? 'rgba(145, 230, 255, 0.92)' : 'rgba(48, 152, 255, 0.88)';
            ctx.beginPath();
            ctx.ellipse(fx, fy - flameSize * 0.3 * flicker, 3.6, flameSize * 0.56 * flicker, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // --- Recessed Brushed Stainless Kitchen Sink (under the Faucet!) ---
      const faucet = world.objects.find((o) => o.id === 'faucet');
      if (faucet) {
        const fx = faucet.x;
        const fy = counterTopY + (islandTopY - counterTopY) * 0.50;
        const fw = faucet.radius * 2.55;
        const fh = faucet.radius * 1.18;

        ctx.save();
        // Brushed stainless steel rim
        const rimGrad = ctx.createLinearGradient(fx - fw * 0.5, fy - fh * 0.5, fx + fw * 0.5, fy + fh * 0.5);
        rimGrad.addColorStop(0, '#E2E7EC');
        rimGrad.addColorStop(0.5, '#B7C0C8');
        rimGrad.addColorStop(1, '#8E99A3');
        ctx.fillStyle = rimGrad;
        ctx.strokeStyle = '#6E7882';
        ctx.lineWidth = 2.2;
        this._roundRect(ctx, fx - fw * 0.5, fy - fh * 0.5, fw, fh, 18);
        ctx.fill();
        ctx.stroke();

        // Recessed sink basin interior
        const basinGrad = ctx.createLinearGradient(fx, fy - fh * 0.4, fx, fy + fh * 0.4);
        basinGrad.addColorStop(0, '#788692');
        basinGrad.addColorStop(0.35, '#9FB0BC');
        basinGrad.addColorStop(1, '#B8DCEB');
        ctx.fillStyle = basinGrad;
        this._roundRect(ctx, fx - fw * 0.43, fy - fh * 0.39, fw * 0.86, fh * 0.78, 13);
        ctx.fill();

        // Shimmering water surface inside sink
        ctx.fillStyle = 'rgba(135, 206, 235, 0.52)';
        this._roundRect(ctx, fx - fw * 0.41, fy - fh * 0.22, fw * 0.82, fh * 0.58, 10);
        ctx.fill();

        // Concentric water ripples inside sink when faucet splashes!
        if (faucet.ripple > 0.02) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${faucet.ripple * 0.8})`;
          ctx.lineWidth = 2;
          const rr = (1 - faucet.ripple) * fw * 0.36;
          ctx.beginPath();
          ctx.ellipse(fx, fy + fh * 0.05, rr + 10, (rr + 10) * 0.38, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Calm, tidy corner suds inside the clear stainless sink (only ripples actively when faucet runs!)
        for (let i = 0; i < 6; i++) {
          const bx = fx - fw * 0.28 + i * fw * 0.11;
          const by = fy + fh * 0.12 + Math.sin(i * 2.4) * 5;
          const br = 6 + (i % 3) * 2.5;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawKitchenWindow(ctx, world) {
      const wr = world.windowRect;
      const open = world.kitchen.windowOpen;
      const dawn = world.kitchen.dawnProgress;
      const sun = world.kitchen.sunlight;
      const wind = world.kitchen.wind;
      const t = world.time;

      ctx.save();
      // Soft exterior frame shadow down-right on wall
      ctx.fillStyle = 'rgba(92, 68, 42, 0.15)';
      ctx.fillRect(wr.x + 8, wr.y + 8, wr.w, wr.h);

      // Clip inside window opening
      ctx.save();
      ctx.beginPath();
      ctx.rect(wr.x, wr.y, wr.w, wr.h);
      ctx.clip();

      // Outside sky: visibly transitions from quiet cool Dawn -> warm rising Sunrise -> vivid Clear Morning Blue!
      const skyG = ctx.createLinearGradient(wr.x, wr.y, wr.x, wr.y + wr.h);
      if (sun > 0.3) {
        skyG.addColorStop(0, '#58B5EA');
        skyG.addColorStop(0.65, '#B2E4FA');
        skyG.addColorStop(1, '#EFF9FF');
      } else {
        skyG.addColorStop(0, dawn > 0.5 ? '#7E9FD0' : '#536A99');
        skyG.addColorStop(0.55, dawn > 0.5 ? '#F5C49E' : '#8FA3C4');
        skyG.addColorStop(1, dawn > 0.5 ? '#FFE9BA' : '#D5C7C0');
      }
      ctx.fillStyle = skyG;
      ctx.fillRect(wr.x, wr.y, wr.w, wr.h);

      // Rising Morning Sun disc clearly climbing behind the window glass!
      const sunY = wr.y + wr.h * (0.78 - dawn * 0.54 - sun * 0.08);
      const sunX = wr.x + wr.w * 0.24;
      const sunR = wr.w * (0.36 + dawn * 0.28 + sun * 0.25);
      const sunG = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, sunR);
      sunG.addColorStop(0, `rgba(255, 253, 224, ${0.45 + dawn * 0.45 + sun * 0.1})`);
      sunG.addColorStop(0.38, `rgba(255, 232, 165, ${0.25 + dawn * 0.35})`);
      sunG.addColorStop(1, 'rgba(255, 232, 165, 0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(wr.x, wr.y, wr.w, wr.h);

      // Real Lush Garden Tree Canopy & Distant Sunlit Green outside (still before open, swaying cleanly in breeze!)
      const swayBase = wind > 0.02 ? Math.sin(t * (2.2 + wind * 3.5)) * (wind * 13) : 0;
      ctx.fillStyle = sun > 0.3 ? '#88C978' : '#5B7C64';
      ctx.beginPath();
      ctx.moveTo(wr.x, wr.y + wr.h);
      ctx.quadraticCurveTo(wr.x + wr.w * 0.35, wr.y + wr.h * 0.72, wr.x + wr.w, wr.y + wr.h * 0.84);
      ctx.lineTo(wr.x + wr.w, wr.y + wr.h);
      ctx.closePath();
      ctx.fill();

      // Tree branch peeking from upper right outside
      ctx.strokeStyle = sun > 0.3 ? '#6E5034' : '#4A3D34';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wr.x + wr.w + 6, wr.y + wr.h * 0.52);
      ctx.quadraticCurveTo(wr.x + wr.w * 0.72 + swayBase * 0.3, wr.y + wr.h * 0.46, wr.x + wr.w * 0.46 + swayBase * 0.6, wr.y + wr.h * 0.35);
      ctx.stroke();

      const leafColors = sun > 0.3 ? ['#5B9B52', '#74B866', '#488240'] : ['#41664B', '#547A5E', '#35543E'];
      world.outsideLeaves.forEach((lf, idx) => {
        const sway = wind > 0.02 ? Math.sin(t * (2.0 + wind * 3.8) + lf.phase) * (wind * 15) : 0;
        const lx = wr.x + wr.w * (0.25 + lf.ox * 0.85) + sway;
        const ly = wr.y + wr.h * (0.12 + lf.oy * 0.72);
        ctx.fillStyle = leafColors[lf.shade];
        ctx.globalAlpha = idx % 2 === 0 ? 0.92 : 0.78;
        ctx.beginPath();
        ctx.ellipse(lx, ly, lf.r * 1.35, lf.r * 0.92, Math.sin(lf.phase) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Sliding Right Glass Window Sash (CLOSED at x+0.5w -> slides WIDE OPEN left to x+0.04w!)
      const sashX = wr.x + wr.w * 0.5 - open * wr.w * 0.46;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(sashX, wr.y, wr.w * 0.5, wr.h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(sashX + 12, wr.y);
      ctx.lineTo(sashX + 46, wr.y);
      ctx.lineTo(sashX + 14, wr.y + wr.h);
      ctx.lineTo(sashX - 18, wr.y + wr.h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8F623B';
      ctx.lineWidth = 6;
      ctx.strokeRect(sashX + 3, wr.y + 3, wr.w * 0.5 - 6, wr.h - 6);

      ctx.restore(); // end window clip

      // Outer natural wood window casing & sill
      ctx.strokeStyle = '#8A5D36';
      ctx.lineWidth = 9;
      ctx.strokeRect(wr.x, wr.y, wr.w, wr.h);
      ctx.strokeStyle = '#C99B6B';
      ctx.lineWidth = 2;
      ctx.strokeRect(wr.x + 3, wr.y + 3, wr.w - 6, wr.h - 6);

      // Deep wooden windowsill
      ctx.fillStyle = '#B58150';
      ctx.fillRect(wr.x - 10, wr.y + wr.h - 2, wr.w + 20, 12);
      ctx.fillStyle = '#E0B584';
      ctx.fillRect(wr.x - 10, wr.y + wr.h - 2, wr.w + 20, 4);
      ctx.strokeStyle = '#754B27';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(wr.x - 10, wr.y + wr.h - 2, wr.w + 20, 12);

      // Wooden Curtain Rod & Sheer White Lace Curtains:
      // BEFORE: hanging straight & completely still!
      // AFTER: billowing gracefully OUT into the sunlit kitchen!
      ctx.strokeStyle = '#7A502C';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wr.x - 16, wr.y - 6);
      ctx.lineTo(wr.x + wr.w + 16, wr.y - 6);
      ctx.stroke();

      const billow = open * (26 + wind * 82);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 253, 247, 0.80)';
      ctx.strokeStyle = 'rgba(218, 210, 196, 0.85)';
      ctx.lineWidth = 1.5;

      // Right sheer curtain (hangs straight down at dawn -> billows gracefully out into room when window opens!)
      ctx.beginPath();
      ctx.moveTo(wr.x + wr.w + 6, wr.y - 4);
      ctx.lineTo(wr.x + wr.w * 0.78, wr.y - 4);
      const cSteps = 12;
      for (let i = 1; i <= cSteps; i++) {
        const f = i / cSteps;
        const flutter = open > 0.05 ? Math.sin(t * (2.6 + wind * 5.2) - f * 3.4) * (3 + billow * 0.28) * f : 0;
        const cx = wr.x + wr.w * 0.78 + billow * 0.95 * Math.pow(f, 0.85) + flutter;
        const cy = wr.y + wr.h * 1.04 * f - billow * 0.14 * f;
        ctx.lineTo(cx, cy);
      }
      for (let i = cSteps; i >= 1; i--) {
        const f = i / cSteps;
        const flutter = open > 0.05 ? Math.sin(t * (2.6 + wind * 5.2) - f * 3.4 + 0.5) * (3 + billow * 0.28) * f : 0;
        const cx = wr.x + wr.w + 6 + billow * 1.15 * Math.pow(f, 0.85) + flutter;
        const cy = wr.y + wr.h * 1.02 * f - billow * 0.18 * f;
        ctx.lineTo(cx, cy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left sheer curtain
      ctx.beginPath();
      ctx.moveTo(wr.x - 6, wr.y - 4);
      ctx.lineTo(wr.x + wr.w * 0.16, wr.y - 4);
      for (let i = 1; i <= cSteps; i++) {
        const f = i / cSteps;
        const flutter = open > 0.05 ? Math.sin(t * (2.4 + wind * 4.8) - f * 3.0 + 1.1) * (2 + billow * 0.2) * f : 0;
        const cx = wr.x + wr.w * 0.16 + billow * 0.58 * Math.pow(f, 0.9) + flutter;
        const cy = wr.y + wr.h * 1.03 * f - billow * 0.07 * f;
        ctx.lineTo(cx, cy);
      }
      ctx.lineTo(wr.x - 6 + billow * 0.22, wr.y + wr.h * 1.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    // RAZOR-SHARP BEFORE vs AFTER LIGHTING CONTRAST:
    // BEFORE (sunlight=0): quiet cool shaded early-dawn kitchen!
    // AFTER (sunlight=1): dawn shade lifts completely + crisp golden morning window-pane sunlight patches flood the room!
    _drawDawnAndSunlight(ctx, world, w, h) {
      const wr = world.windowRect;
      const sun = world.kitchen.sunlight;

      ctx.save();
      // 1. Calm shaded early-dawn veil over the room (disappears cleanly when window opens!)
      const shadeAlpha = Math.max(0, (1 - sun) * 0.26);
      if (shadeAlpha > 0.005) {
        ctx.fillStyle = `rgba(34, 46, 76, ${shadeAlpha})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Crisp diagonal golden morning sunbeam & distinct sunlit patches on tiles & counter when window is open!
      if (sun > 0.02) {
        // Volumetric diagonal shaft from open window
        const beamG = ctx.createLinearGradient(wr.x, wr.y, w * 0.92, h * 0.86);
        beamG.addColorStop(0, `rgba(255, 250, 214, ${sun * 0.34})`);
        beamG.addColorStop(0.55, `rgba(255, 244, 194, ${sun * 0.16})`);
        beamG.addColorStop(1, 'rgba(255, 244, 194, 0)');
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(wr.x + wr.w * 0.06, wr.y + wr.h * 0.04);
        ctx.lineTo(wr.x + wr.w, wr.y + wr.h * 0.04);
        ctx.lineTo(w * 0.98, h * 0.86);
        ctx.lineTo(w * 0.16, h * 0.86);
        ctx.closePath();
        ctx.fill();

        // Sharp sunlit window-pane light rectangle cast onto the tile wall & wooden counter (instantly readable!)
        ctx.fillStyle = `rgba(255, 252, 226, ${sun * 0.24})`;
        // Upper pane patch across tiles & clock/shelf area
        ctx.beginPath();
        ctx.moveTo(w * 0.38, h * 0.36);
        ctx.lineTo(w * 0.72, h * 0.36);
        ctx.lineTo(w * 0.84, h * 0.56);
        ctx.lineTo(w * 0.46, h * 0.56);
        ctx.closePath();
        ctx.fill();

        // Warm golden sunlight pool across the wooden counter right up to the waking tabby cat!
        ctx.fillStyle = `rgba(255, 248, 205, ${sun * 0.26})`;
        ctx.beginPath();
        ctx.moveTo(w * 0.28, h * 0.56);
        ctx.lineTo(w * 0.96, h * 0.56);
        ctx.lineTo(w * 1.0, h * 0.765);
        ctx.lineTo(w * 0.42, h * 0.765);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // ONE clean, silky translucent morning breeze ribbon gliding left-to-right across the kitchen!
    _drawBreezeWave(ctx, world, w, h) {
      const bx = world.kitchen.breezeWaveX;
      if (bx < 0 || bx > 1.25) return;
      const headX = bx * w;
      const alpha = Math.sin(Math.min(1, bx / 1.15) * Math.PI) * 0.65;
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const yBase = h * (0.26 + i * 0.16);
        const len = w * (0.20 + (i % 2) * 0.06);
        ctx.lineWidth = i === 1 ? 4.2 : 2.8;
        ctx.beginPath();
        ctx.moveTo(headX - len, yBase + Math.sin(bx * 8 + i) * 14);
        ctx.bezierCurveTo(
          headX - len * 0.65,
          yBase - 24 + Math.cos(bx * 7 + i) * 10,
          headX - len * 0.25,
          yBase + 22,
          headX,
          yBase - 6
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawWallFixtures(ctx, world) {
      const t = world.time;

      // 1. Real Wooden Analog Kitchen Clock (Center Top — tap to play/pause Kitchen Ensemble!)
      const clk = world.clock;
      ctx.save();
      ctx.translate(clk.x, clk.y);
      const cScale = 1 + clk.bounce * 0.12;
      ctx.scale(cScale, cScale);

      // Cast wall shadow down-right
      ctx.fillStyle = 'rgba(72, 50, 28, 0.2)';
      ctx.beginPath();
      ctx.arc(5, 6, clk.radius * 1.04, 0, Math.PI * 2);
      ctx.fill();

      // Swinging brass pendulum beneath clock when ensemble is playing
      ctx.save();
      ctx.rotate(clk.pendulumAngle);
      ctx.strokeStyle = '#A8823A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, clk.radius * 0.78);
      ctx.lineTo(0, clk.radius * 1.48);
      ctx.stroke();
      ctx.fillStyle = '#E0B85A';
      ctx.strokeStyle = '#8A6320';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, clk.radius * 1.5, clk.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Warm oak clock bezel
      const bezelG = ctx.createLinearGradient(-clk.radius, -clk.radius, clk.radius, clk.radius);
      bezelG.addColorStop(0, '#D49E6A');
      bezelG.addColorStop(1, '#85562E');
      ctx.fillStyle = bezelG;
      ctx.beginPath();
      ctx.arc(0, 0, clk.radius, 0, Math.PI * 2);
      ctx.fill();

      // Cream enamel clock dial
      ctx.fillStyle = world.ensemblePlaying ? '#FFFBF0' : '#FAF5E8';
      ctx.beginPath();
      ctx.arc(0, 0, clk.radius * 0.84, 0, Math.PI * 2);
      ctx.fill();

      // 12 clean minimalist hour ticks (zero numbers/text!)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const inner = i % 3 === 0 ? clk.radius * 0.6 : clk.radius * 0.68;
        const outer = clk.radius * 0.77;
        ctx.strokeStyle = i % 3 === 0 ? '#5C432C' : '#A69076';
        ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }

      // Clock hands
      ctx.strokeStyle = '#3D2B1F';
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(-Math.PI * 0.72) * clk.radius * 0.42, Math.sin(-Math.PI * 0.72) * clk.radius * 0.42);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      const minA = -Math.PI * 0.5 + (world.ensemblePlaying ? t * 1.1 : t * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(minA) * clk.radius * 0.6, Math.sin(minA) * clk.radius * 0.6);
      ctx.stroke();

      // Brass center pin
      ctx.fillStyle = world.ensemblePlaying ? '#D64C3B' : '#C99640';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Small Brass Hanging Kitchen Bell (right of clock — tap to playfully shuffle sounds!)
      const bell = world.mixBell;
      ctx.save();
      ctx.translate(bell.x, bell.y);
      ctx.scale(1 + bell.bounce * 0.14, 1 + bell.bounce * 0.14);
      // Wall wooden peg
      ctx.fillStyle = '#8F5F35';
      ctx.beginPath();
      ctx.arc(0, -bell.radius * 0.72, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(bell.swing);
      // Cast shadow
      ctx.fillStyle = 'rgba(70, 50, 28, 0.16)';
      ctx.beginPath();
      ctx.arc(4, 5, bell.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
      // Polished brass hand-bell dome
      const bGrad = ctx.createLinearGradient(-bell.radius * 0.7, -bell.radius * 0.5, bell.radius * 0.7, bell.radius * 0.6);
      bGrad.addColorStop(0, '#FFF1B5');
      bGrad.addColorStop(0.45, '#DFAC4C');
      bGrad.addColorStop(1, '#9E6E1E');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#7A5114';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-bell.radius * 0.72, bell.radius * 0.52);
      ctx.quadraticCurveTo(-bell.radius * 0.55, -bell.radius * 0.45, 0, -bell.radius * 0.55);
      ctx.quadraticCurveTo(bell.radius * 0.55, -bell.radius * 0.45, bell.radius * 0.72, bell.radius * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B8842E';
      ctx.beginPath();
      ctx.arc(0, bell.radius * 0.58, bell.radius * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Folded Blue-Checkered Kitchen Towel on wooden hook (top-right — calm reset!)
      const cloth = world.resetCloth;
      ctx.save();
      ctx.translate(cloth.x, cloth.y);
      ctx.scale(1 + cloth.bounce * 0.12, 1 + cloth.bounce * 0.12);
      // Wooden wall peg
      ctx.fillStyle = '#8F5F35';
      ctx.beginPath();
      ctx.arc(0, -cloth.radius * 0.78, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(cloth.sway + Math.sin(t * 1.8) * 0.02 * (1 + world.kitchen.wind * 2.5));
      const cw = cloth.radius * 1.35;
      const ch = cloth.radius * 1.65;
      // Soft shadow
      ctx.fillStyle = 'rgba(72, 52, 32, 0.18)';
      this._roundRect(ctx, -cw * 0.5 + 4, -ch * 0.4 + 5, cw, ch, 6);
      ctx.fill();
      // Linen towel body
      ctx.fillStyle = '#F7F5EE';
      ctx.strokeStyle = '#8FA6BA';
      ctx.lineWidth = 1.8;
      this._roundRect(ctx, -cw * 0.5, -ch * 0.4, cw, ch, 6);
      ctx.fill();
      // Crisp blue gingham stripes
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(90, 146, 194, 0.32)';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(i * cw * 0.24 - 3, -ch * 0.4, 6, ch);
        ctx.fillRect(-cw * 0.5, -ch * 0.4 + (i + 2) * ch * 0.22, cw, 6);
      }
      ctx.restore();
      ctx.stroke();
      ctx.restore();
    }

    _drawKitchenObjects(ctx, world) {
      const sorted = [...world.objects].sort((a, b) => a.y - b.y);
      sorted.forEach((obj) => this._drawKitchenObject(ctx, world, obj));
    }

    _drawKitchenObject(ctx, world, obj) {
      const r = obj.radius;
      const t = world.time;
      const isActive = obj.activeTimer > 0;
      const vibX = obj.vibrate > 0.01 ? Math.sin(t * 52 + obj.phase) * obj.vibrate * 3.5 : 0;

      ctx.save();
      ctx.translate(obj.x + vibX, obj.y);

      // Subtle warm highlight aura ONLY when carrying a Sound-Bubble near it or playing in ensemble
      const glow = Math.max(obj.hoverGlow, obj.ensembleGlow * 0.7);
      if (glow > 0.02) {
        const vCol = (VOICES[obj.recipe.voices[0]] || VOICES.chime).light;
        ctx.save();
        ctx.globalAlpha = glow * 0.55;
        const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.38);
        g.addColorStop(0, vCol);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      switch (obj.id) {
        case 'chime':
          this._drawGlassWindChime(ctx, obj, r, t, world);
          break;
        case 'kettle':
          this._drawEnamelKettle(ctx, obj, r, t, world);
          break;
        case 'pot':
          this._drawStockpotAndLadle(ctx, obj, r, t);
          break;
        case 'glass':
          this._drawWaterGlasses(ctx, obj, r, t);
          break;
        case 'faucet':
          this._drawFaucet(ctx, obj, r, t, world);
          break;
        case 'meow':
          this._drawTabbyCat(ctx, obj, r, t, isActive, world);
          break;
      }

      // If this real kitchen object currently holds a SWAPPED, MODIFIED, or MERGED sound,
      // show a delicate floating iridescent Sound-Badge gently near its upper-right so a 5yo sees it clearly!
      const isAltered =
        obj.recipe.voices.length > 1 ||
        obj.recipe.voices[0] !== obj.nativeVoice ||
        obj.recipe.size !== 'normal' ||
        obj.recipe.wobble;
      if (isAltered) {
        this._drawAcousticTag(ctx, obj.recipe, r * 0.74, -r * 0.68, Math.max(17, r * 0.30), t);
      }

      ctx.restore();
    }

    // 1. Real Glass Wind Chime (ガラスの風鈴) hanging by the window
    _drawGlassWindChime(ctx, obj, r, t, world) {
      const wind = world.kitchen.wind;
      // Top cord anchored to window rail
      ctx.strokeStyle = '#B84A39';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.65);
      ctx.lineTo(0, -r * 0.65);
      ctx.stroke();

      ctx.save();
      ctx.translate(0, -r * 0.65);
      ctx.rotate(obj.angle);

      // Clear hand-blown glass dome
      const domeG = ctx.createRadialGradient(-r * 0.22, r * 0.22, r * 0.08, 0, r * 0.35, r * 0.78);
      domeG.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      domeG.addColorStop(0.45, 'rgba(170, 224, 248, 0.48)');
      domeG.addColorStop(0.85, 'rgba(85, 168, 214, 0.52)');
      domeG.addColorStop(1, 'rgba(255, 255, 255, 0.78)');
      ctx.fillStyle = domeG;
      ctx.strokeStyle = 'rgba(72, 136, 178, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, r * 0.45, r * 0.56, Math.PI, 0);
      ctx.quadraticCurveTo(r * 0.58, r * 0.78, r * 0.48, r * 0.86);
      ctx.quadraticCurveTo(0, r * 0.96, -r * 0.48, r * 0.86);
      ctx.quadraticCurveTo(-r * 0.58, r * 0.78, -r * 0.56, r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate painted blue wave stripe on glass
      ctx.strokeStyle = 'rgba(54, 132, 186, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const wx = (i / 3) * r * 0.42;
        const wy = r * 0.66 + Math.sin(i * 1.9) * r * 0.05;
        if (i === -3) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // Crisp upper-left window specular reflection on glass
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.24, r * 0.34, r * 0.14, r * 0.24, 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Internal glass clapper bead & hanging cord
      const stripAngle = obj.angle * 0.65 + Math.sin(t * (3.5 + wind * 5)) * (0.08 + wind * 0.32);
      ctx.save();
      ctx.translate(0, r * 0.55);
      ctx.rotate(stripAngle);
      ctx.strokeStyle = '#B84A39';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.25);
      ctx.lineTo(0, r * 0.65);
      ctx.stroke();
      ctx.fillStyle = '#D9F2FF';
      ctx.strokeStyle = '#5395BD';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, r * 0.32, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blank patterned traditional Japanese paper strip (短冊 — zero text!)
      const sw = r * 0.34;
      const sh = r * 0.88;
      ctx.fillStyle = '#F7F0DE';
      ctx.strokeStyle = '#C9986E';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-sw * 0.5, r * 0.62, sw, sh);
      ctx.fillStyle = '#E06458';
      ctx.fillRect(-sw * 0.5, r * 0.62, sw, sh * 0.22);
      ctx.strokeRect(-sw * 0.5, r * 0.62, sw, sh);
      ctx.restore();

      ctx.restore();
    }

    // 2. Real Red Enamel Kettle (ホーローの赤いヤカン) on Gas Stove
    _drawEnamelKettle(ctx, obj, r, t, world) {
      // Soft contact shadow onto stove grate
      ctx.fillStyle = 'rgba(20, 22, 26, 0.34)';
      ctx.beginPath();
      ctx.ellipse(6, r * 0.64, r * 0.86, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Matte black arched handle
      ctx.strokeStyle = '#2A2C30';
      ctx.lineWidth = r * 0.13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.72, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-2, -r * 0.14, r * 0.72, Math.PI * 1.22, Math.PI * 1.52);
      ctx.stroke();

      // Curved enameled spout on right
      const spG = ctx.createLinearGradient(r * 0.4, -r * 0.4, r * 1.0, r * 0.2);
      spG.addColorStop(0, '#E85D4A');
      spG.addColorStop(1, '#9E2A1E');
      ctx.fillStyle = spG;
      ctx.strokeStyle = '#6B1C14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.52, r * 0.28);
      ctx.quadraticCurveTo(r * 0.96, r * 0.12, r * 1.02, -r * 0.34);
      ctx.lineTo(r * 0.82, -r * 0.40);
      ctx.quadraticCurveTo(r * 0.74, -r * 0.04, r * 0.48, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Polished chrome whistle cap on spout tip
      ctx.fillStyle = '#DCE2E8';
      ctx.strokeStyle = '#6A737C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r * 0.93, -r * 0.39, r * 0.14, r * 0.08, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Plump glossy red enamel kettle body (upper-left sun highlight, lower-right shadow)
      const kGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.15, r * 0.08, 0, r * 0.12, r * 0.96);
      kGrad.addColorStop(0, '#F57A66');
      kGrad.addColorStop(0.35, '#D94332');
      kGrad.addColorStop(0.82, '#A3251A');
      kGrad.addColorStop(1, '#751810');
      ctx.fillStyle = kGrad;
      ctx.strokeStyle = '#5E160F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.76, r * 0.52);
      ctx.bezierCurveTo(-r * 0.84, -r * 0.28, -r * 0.46, -r * 0.42, 0, -r * 0.42);
      ctx.bezierCurveTo(r * 0.46, -r * 0.42, r * 0.84, -r * 0.28, r * 0.76, r * 0.52);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.76, r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Stainless bottom rim
      ctx.fillStyle = '#CFD6DC';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.53, r * 0.73, r * 0.12, 0, 0, Math.PI);
      ctx.fill();

      // Crisp curved upper-left sunlit specular window reflection on enamel!
      ctx.fillStyle = 'rgba(255, 250, 240, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.04, r * 0.14, r * 0.28, 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Kettle lid (lifts cleanly ONLY when triggered!)
      const liftY = obj.lidLift;
      ctx.save();
      ctx.translate(0, -liftY);
      ctx.rotate(obj.lidLift * 0.015);
      ctx.fillStyle = '#B82E20';
      ctx.strokeStyle = '#5E160F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.41, r * 0.44, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wooden lid knob
      ctx.fillStyle = '#4A3122';
      ctx.beginPath();
      ctx.arc(0, -r * 0.53, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(-r * 0.04, -r * 0.57, r * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Real Stainless Stockpot & Wooden Ladle (ステンレス両手鍋とおたま)
    _drawStockpotAndLadle(ctx, obj, r, t) {
      // Directional shadow cast down-right on wooden counter
      ctx.fillStyle = 'rgba(65, 42, 20, 0.25)';
      ctx.beginPath();
      ctx.ellipse(10, r * 0.62, r * 0.94, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Side steel handles
      ctx.strokeStyle = '#737D87';
      ctx.lineWidth = 5.5;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.arc(side * r * 0.78, -r * 0.04, r * 0.19, side === 1 ? -Math.PI * 0.45 : Math.PI * 0.55, side === 1 ? Math.PI * 0.45 : Math.PI * 1.45);
        ctx.stroke();
      });

      // Brushed stainless steel cylinder body (vertical metallic gradient)
      const potG = ctx.createLinearGradient(-r * 0.8, 0, r * 0.8, 0);
      potG.addColorStop(0, '#9DA8B2');
      potG.addColorStop(0.22, '#F0F5F9');
      potG.addColorStop(0.45, '#BCC6CF');
      potG.addColorStop(0.76, '#7E8994');
      potG.addColorStop(1, '#AAB5BF');
      ctx.fillStyle = potG;
      ctx.strokeStyle = '#57616B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.76, -r * 0.28);
      ctx.lineTo(-r * 0.72, r * 0.52);
      ctx.quadraticCurveTo(0, r * 0.68, r * 0.72, r * 0.52);
      ctx.lineTo(r * 0.76, -r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top rim highlight
      ctx.fillStyle = '#E6ECF2';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.28, r * 0.76, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lid that physically tilts & bounces when struck by the wooden ladle!
      ctx.save();
      ctx.translate(0, -r * 0.28 - obj.lidLift);
      ctx.rotate(obj.angle * 0.5);
      const lidG = ctx.createLinearGradient(-r * 0.76, 0, r * 0.76, 0);
      lidG.addColorStop(0, '#B0BAC4');
      lidG.addColorStop(0.3, '#F4F8FC');
      lidG.addColorStop(0.75, '#8A95A0');
      lidG.addColorStop(1, '#BDC7D0');
      ctx.fillStyle = lidG;
      ctx.strokeStyle = '#57616B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.78, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Arched metal lid handle
      ctx.strokeStyle = '#5E6872';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, r * 0.22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();

      // Real Wooden Ladle leaning cleanly beside the pot & tapping it when triggered!
      ctx.save();
      ctx.translate(r * 0.62, r * 0.35);
      ctx.rotate(0.28 - obj.lidLift * 0.032 + Math.sin(t * 2) * 0.01);
      ctx.fillStyle = '#C99055';
      ctx.strokeStyle = '#754920';
      ctx.lineWidth = 2;
      // Ladle handle
      this._roundRect(ctx, -r * 0.06, -r * 1.15, r * 0.12, r * 0.98, 5);
      ctx.fill();
      ctx.stroke();
      // Ladle scoop
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.15, r * 0.17, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Real 3 Water-Filled Glass Tumblers (水の入った3つのガラスコップ) on wooden wall shelf
    _drawWaterGlasses(ctx, obj, r, t) {
      const levels = [0.34, 0.58, 0.80]; // Low, mid, high water levels = 3 musical pitches!
      const offsets = [-0.78, 0, 0.78];

      offsets.forEach((ox, idx) => {
        const gx = ox * r;
        const gy = r * 0.42;
        const gw = r * 0.56;
        const gh = r * 0.95;
        const lvl = levels[idx];
        const wave = obj.ripple > 0.01 ? Math.sin(t * 28 + idx * 2) * obj.ripple * 4.5 : 0;

        ctx.save();
        ctx.translate(gx, gy);

        // Cast shadow on shelf down-right
        ctx.fillStyle = 'rgba(72, 48, 24, 0.2)';
        ctx.beginPath();
        ctx.ellipse(5, r * 0.42, gw * 0.56, gw * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle wobble when tapped
        ctx.rotate(Math.sin(t * 36 + idx) * obj.vibrate * 0.035);

        // Water inside glass (clear pale sky-aqua tint)
        const waterH = gh * lvl;
        const waterTop = r * 0.36 - waterH;
        const wGrad = ctx.createLinearGradient(-gw * 0.4, waterTop, gw * 0.4, r * 0.36);
        wGrad.addColorStop(0, 'rgba(130, 214, 232, 0.55)');
        wGrad.addColorStop(0.5, 'rgba(175, 236, 246, 0.45)');
        wGrad.addColorStop(1, 'rgba(92, 184, 206, 0.62)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(-gw * 0.42, waterTop + wave);
        ctx.quadraticCurveTo(0, waterTop - wave, gw * 0.42, waterTop + wave);
        ctx.lineTo(gw * 0.38, r * 0.36);
        ctx.quadraticCurveTo(0, r * 0.43, -gw * 0.38, r * 0.36);
        ctx.closePath();
        ctx.fill();

        // Shimmering water meniscus ellipse
        ctx.fillStyle = 'rgba(235, 252, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(0, waterTop + wave * 0.5, gw * 0.41, gw * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // Clear Glass Tumbler walls
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.strokeStyle = 'rgba(130, 168, 184, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-gw * 0.48, -gh + r * 0.4);
        ctx.lineTo(-gw * 0.4, r * 0.38);
        ctx.quadraticCurveTo(0, r * 0.46, gw * 0.4, r * 0.38);
        ctx.lineTo(gw * 0.48, -gh + r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rim ellipse
        ctx.beginPath();
        ctx.ellipse(0, -gh + r * 0.4, gw * 0.48, gw * 0.11, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp vertical upper-left glass highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.fillRect(-gw * 0.33, -gh + r * 0.46, gw * 0.11, gh * 0.82);

        ctx.restore();
      });
    }

    // 5. Real Brushed Stainless Kitchen Gooseneck Faucet (ステンレス蛇口)
    _drawFaucet(ctx, obj, r, t, world) {
      // Base mount behind sink
      ctx.save();
      ctx.translate(0, -r * 0.18);

      // Faucet shadow onto tiled wall/sink
      ctx.strokeStyle = 'rgba(55, 65, 75, 0.18)';
      ctx.lineWidth = r * 0.20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, r * 0.18);
      ctx.lineTo(8, -r * 0.52);
      ctx.arc(8, -r * 0.52, r * 0.36, Math.PI, 0);
      ctx.lineTo(r * 0.36 + 8, -r * 0.35);
      ctx.stroke();

      // Chrome gooseneck pipe
      const pipeG = ctx.createLinearGradient(-r * 0.4, -r * 0.8, r * 0.4, r * 0.2);
      pipeG.addColorStop(0, '#F4F8FB');
      pipeG.addColorStop(0.45, '#BAC5CE');
      pipeG.addColorStop(1, '#788490');
      ctx.strokeStyle = pipeG;
      ctx.lineWidth = r * 0.19;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, r * 0.16);
      ctx.lineTo(-r * 0.32, -r * 0.52);
      ctx.arc(0, -r * 0.52, r * 0.32, Math.PI, 0);
      ctx.lineTo(r * 0.32, -r * 0.32);
      ctx.stroke();

      // Thin sunlit specular edge along pipe curve
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.37, r * 0.12);
      ctx.lineTo(-r * 0.37, -r * 0.52);
      ctx.arc(0, -r * 0.52, r * 0.37, Math.PI, Math.PI * 1.65);
      ctx.stroke();

      // Faucet base collar & lever handle
      ctx.fillStyle = '#B8C3CC';
      ctx.strokeStyle = '#68737D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, r * 0.16, r * 0.22, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lever handle tilts up ONLY when faucet is actually running!
      ctx.save();
      ctx.translate(-r * 0.46, -r * 0.02);
      ctx.rotate(obj.activeTimer > 0 ? -0.45 : -0.1);
      ctx.strokeStyle = '#DCE3E8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r * 0.28, -r * 0.14);
      ctx.stroke();
      ctx.restore();

      // Running glistening water stream ONLY when faucet is triggered!
      if (obj.activeTimer > 0) {
        const streamAlpha = Math.min(0.8, (obj.activeTimer / obj.activeDur) * 1.2);
        const wobble = Math.sin(t * 28) * 2;
        ctx.strokeStyle = `rgba(175, 232, 252, ${streamAlpha})`;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(r * 0.32, -r * 0.26);
        ctx.quadraticCurveTo(r * 0.32 + wobble, r * 0.34, r * 0.32 - wobble, r * 0.92);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${streamAlpha * 0.9})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Real Sunlit Tabby Housecat (日向ぼっこするキジトラ猫) sitting on the counter corner
    _drawTabbyCat(ctx, obj, r, t, isActive, world) {
      // Soft sunlight pool & directional cast shadow under the cat
      ctx.fillStyle = 'rgba(65, 42, 20, 0.24)';
      ctx.beginPath();
      ctx.ellipse(9, r * 0.64, r * 0.88, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Graceful curling tabby tail swaying naturally behind
      ctx.save();
      const tailSway = Math.sin(t * (isActive ? 5.2 : 1.9) + obj.phase) * 0.22;
      ctx.strokeStyle = '#C98A52';
      ctx.lineWidth = r * 0.18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.42, r * 0.46);
      ctx.bezierCurveTo(r * 0.95, r * (0.48 + tailSway), r * 1.05, r * (0.04 + tailSway), r * 0.78, -r * (0.14 - tailSway));
      ctx.stroke();
      ctx.strokeStyle = '#754822';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Seated feline body (realistic loaf/upright sitting silhouette!)
      const bodyG = ctx.createRadialGradient(-r * 0.28, r * 0.04, r * 0.1, 0, r * 0.2, r * 0.88);
      bodyG.addColorStop(0, '#E8B884');
      bodyG.addColorStop(0.55, '#C98B52');
      bodyG.addColorStop(1, '#8C582B');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = '#633C1B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.58);
      ctx.bezierCurveTo(-r * 0.70, r * 0.05, -r * 0.44, -r * 0.26, 0, -r * 0.24);
      ctx.bezierCurveTo(r * 0.56, -r * 0.22, r * 0.76, r * 0.18, r * 0.56, r * 0.58);
      ctx.quadraticCurveTo(0, r * 0.70, -r * 0.58, r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cream chest bib & neat tucked front paws
      ctx.fillStyle = '#F7EAD8';
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.26, r * 0.28, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7A4F2B';
      ctx.lineWidth = 1.6;
      [-0.24, 0.08].forEach((px) => {
        ctx.fillStyle = '#FAF0E2';
        ctx.beginPath();
        ctx.ellipse(px * r, r * 0.58, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Head with subtle natural tilt when listening or meowing
      ctx.save();
      ctx.translate(-r * 0.06, -r * 0.34);
      ctx.rotate(obj.angle * 0.35);

      // Realistic triangular feline ears (subtle twitch!)
      [-1, 1].forEach((side) => {
        const twitch = side === 1 ? obj.earTwitch * 0.16 : 0;
        ctx.save();
        ctx.rotate(twitch);
        ctx.fillStyle = '#C98A52';
        ctx.strokeStyle = '#633C1B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.42, -r * 0.12);
        ctx.lineTo(side * r * 0.46, -r * 0.62);
        ctx.lineTo(side * r * 0.10, -r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EBB0A4';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.37, -r * 0.18);
        ctx.lineTo(side * r * 0.40, -r * 0.50);
        ctx.lineTo(side * r * 0.18, -r * 0.31);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Round natural tabby head
      const headG = ctx.createRadialGradient(-r * 0.18, -r * 0.15, r * 0.06, 0, 0, r * 0.55);
      headG.addColorStop(0, '#F0C493');
      headG.addColorStop(0.65, '#C98A52');
      headG.addColorStop(1, '#945D2E');
      ctx.fillStyle = headG;
      ctx.strokeStyle = '#633C1B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.48, r * 0.40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Natural tabby forehead stripes ("M" markings)
      ctx.strokeStyle = '#73441D';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      [-0.12, 0, 0.12].forEach((ox) => {
        ctx.beginPath();
        ctx.moveTo(ox * r, -r * 0.36);
        ctx.lineTo(ox * r * 0.85, -r * 0.22);
        ctx.stroke();
      });

      // Cream muzzle pads
      ctx.fillStyle = '#FAF0E2';
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.12, r * 0.13, r * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.08, r * 0.12, r * 0.13, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Realistic amber-green almond cat eyes:
      // BEFORE window opens: peacefully dozing (eyes closed unless actively meowing or watching a dragged bubble!)
      // AFTER window opens: wide awake & bright-eyed in the warm morning sunbeam!
      const isDozing = !world.kitchen.windowOpened && !isActive && Math.abs(obj.lookX) < 0.05 && Math.abs(obj.lookY) < 0.05;
      const blinking = obj.blinking > 0 || isDozing;
      [-1, 1].forEach((side) => {
        const ex = side * r * 0.18;
        const ey = -r * 0.04;
        if (blinking) {
          ctx.strokeStyle = '#4A2D14';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(ex, ey + 2, r * 0.09, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#9BB85C';
          ctx.strokeStyle = '#4A2D14';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(ex, ey, r * 0.10, r * 0.085, side * -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Vertical feline pupil tracking dragged bubble
          ctx.fillStyle = '#23180E';
          ctx.beginPath();
          ctx.ellipse(ex + obj.lookX * 3, ey + obj.lookY * 2.5, r * 0.036, r * 0.068, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex - r * 0.03, ey - r * 0.03, r * 0.024, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Tiny pink nose & natural feline mouth (opens gently when meowing!)
      ctx.fillStyle = '#D98A82';
      ctx.beginPath();
      ctx.moveTo(-r * 0.05, r * 0.05);
      ctx.lineTo(r * 0.05, r * 0.05);
      ctx.lineTo(0, r * 0.10);
      ctx.closePath();
      ctx.fill();

      const mouth = Math.max(obj.mouthOpen, obj.activeTimer > 0 ? Math.sin((obj.activeTimer / obj.activeDur) * Math.PI) : 0);
      if (mouth > 0.12) {
        ctx.fillStyle = '#B8545E';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.17, r * (0.06 + mouth * 0.06), r * (0.04 + mouth * 0.08), 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#633C1B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.10);
        ctx.quadraticCurveTo(-r * 0.06, r * 0.18, -r * 0.12, r * 0.14);
        ctx.moveTo(0, r * 0.10);
        ctx.quadraticCurveTo(r * 0.06, r * 0.18, r * 0.12, r * 0.14);
        ctx.stroke();
      }

      // Delicate fine cat whiskers
      ctx.strokeStyle = 'rgba(255, 250, 242, 0.85)';
      ctx.lineWidth = 1.4;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.24, r * 0.08);
        ctx.lineTo(side * r * 0.66, r * 0.04);
        ctx.moveTo(side * r * 0.24, r * 0.14);
        ctx.lineTo(side * r * 0.64, r * 0.17);
        ctx.stroke();
      });

      ctx.restore();
    }

    _drawForegroundCounterAndResonators(ctx, world, w, h) {
      const islandTopY = h * 0.765;

      // Foreground Warm Oak Kitchen Island Surface
      ctx.save();
      ctx.fillStyle = this.woodPattern || '#B88450';
      ctx.fillRect(0, islandTopY, w, h - islandTopY);
      const fgGrad = ctx.createLinearGradient(0, islandTopY, 0, h);
      fgGrad.addColorStop(0, 'rgba(255, 240, 212, 0.22)');
      fgGrad.addColorStop(0.12, 'rgba(130, 82, 38, 0.08)');
      fgGrad.addColorStop(1, 'rgba(62, 36, 14, 0.28)');
      ctx.fillStyle = fgGrad;
      ctx.fillRect(0, islandTopY, w, h - islandTopY);
      // Crisp wooden front edge lip
      ctx.fillStyle = '#E5BE8F';
      ctx.fillRect(0, islandTopY, w, 4);
      ctx.fillStyle = '#6E4622';
      ctx.fillRect(0, islandTopY - 2, w, 2.5);
      ctx.restore();

      // 3 Real Acoustic Resonators resting on the foreground counter!
      world.resonators.forEach((res) => {
        const r = res.radius;
        const vibX = res.vibrate > 0.01 ? Math.sin(world.time * 45) * res.vibrate * 3.5 : 0;
        ctx.save();
        ctx.translate(res.x + vibX, res.y);

        // Directional cast shadow down-right on wood
        ctx.fillStyle = 'rgba(55, 34, 14, 0.28)';
        ctx.beginPath();
        ctx.ellipse(9, r * 0.56, r * 0.98, r * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle acoustic glow when carrying a Sound-Bubble near this resonator
        const glow = Math.max(res.hoverGlow, res.activeFlash);
        if (glow > 0.02) {
          ctx.save();
          ctx.globalAlpha = glow * 0.5;
          ctx.fillStyle = res.id === 'big' ? '#FFE2A8' : res.id === 'wobble' ? '#B8EEFF' : '#FFFDF2';
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (res.id === 'big') {
          this._drawBigMetalBowl(ctx, r);
        } else if (res.id === 'wobble') {
          this._drawGlassWaterBowl(ctx, r, world.time, res.ripple);
        } else if (res.id === 'tiny') {
          this._drawTinyPorcelainCup(ctx, r);
        }

        ctx.restore();
      });
    }

    // Resonator 1: Big Deep Hollow Brushed Stainless Mixing Bowl (deep resonant boom!)
    _drawBigMetalBowl(ctx, r) {
      const bGrad = ctx.createLinearGradient(-r * 1.05, 0, r * 1.05, 0);
      bGrad.addColorStop(0, '#8A95A0');
      bGrad.addColorStop(0.24, '#EDF3F7');
      bGrad.addColorStop(0.55, '#B2BDC7');
      bGrad.addColorStop(0.84, '#6E7985');
      bGrad.addColorStop(1, '#9BA6B0');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#4B545E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.06, -r * 0.36);
      ctx.bezierCurveTo(-r * 0.98, r * 0.68, r * 0.98, r * 0.68, r * 1.06, -r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep hollow dark interior rim
      const inG = ctx.createLinearGradient(0, -r * 0.62, 0, -r * 0.12);
      inG.addColorStop(0, '#4E5863');
      inG.addColorStop(1, '#8A96A3');
      ctx.fillStyle = inG;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.36, r * 1.06, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rolled stainless lip highlight
      ctx.strokeStyle = '#F5F9FC';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.36, r * 1.04, r * 0.26, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
    }

    // Resonator 2: Clear Glass Bowl filled with rippling water (watery echo!)
    _drawGlassWaterBowl(ctx, r, t, ripple) {
      // Clear water body inside bowl
      const wG = ctx.createRadialGradient(-r * 0.25, -r * 0.15, r * 0.1, 0, r * 0.1, r * 0.95);
      wG.addColorStop(0, 'rgba(205, 245, 255, 0.72)');
      wG.addColorStop(0.6, 'rgba(116, 206, 232, 0.56)');
      wG.addColorStop(1, 'rgba(64, 152, 186, 0.68)');
      ctx.fillStyle = wG;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.20);
      ctx.bezierCurveTo(-r * 0.78, r * 0.62, r * 0.78, r * 0.62, r * 0.88, -r * 0.20);
      ctx.closePath();
      ctx.fill();

      // Shimmering water surface & active concentric ripples!
      ctx.fillStyle = 'rgba(210, 248, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.20, r * 0.87, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 2; i++) {
        const p = (((t * (0.55 + ripple * 1.8) + i * 0.5) % 1) + 1) % 1;
        ctx.globalAlpha = (1 - p) * (0.5 + ripple * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.20, Math.max(1, r * 0.76 * p), Math.max(1, r * 0.18 * p), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Clear thick glass bowl exterior
      ctx.strokeStyle = 'rgba(130, 178, 198, 0.9)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.96, -r * 0.30);
      ctx.bezierCurveTo(-r * 0.88, r * 0.68, r * 0.88, r * 0.68, r * 0.96, -r * 0.30);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.30, r * 0.96, r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Curved glass specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.48, r * 0.06, r * 0.12, r * 0.24, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Resonator 3: Tiny White Porcelain Espresso Cup & Saucer (crisp high pitch!)
    _drawTinyPorcelainCup(ctx, r) {
      // Delicate white porcelain saucer
      const sG = ctx.createLinearGradient(-r * 0.72, r * 0.32, r * 0.72, r * 0.56);
      sG.addColorStop(0, '#FFFFFF');
      sG.addColorStop(1, '#CFD5DC');
      ctx.fillStyle = sG;
      ctx.strokeStyle = '#9AA3AD';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.42, r * 0.74, r * 0.20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Petite cup handle
      ctx.strokeStyle = '#D8DEE6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r * 0.46, r * 0.04, r * 0.19, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#9AA3AD';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glossy small white porcelain cup body
      const cG = ctx.createLinearGradient(-r * 0.48, -r * 0.25, r * 0.48, r * 0.38);
      cG.addColorStop(0, '#FFFFFF');
      cG.addColorStop(0.55, '#F2F5F8');
      cG.addColorStop(1, '#C5CDD6');
      ctx.fillStyle = cG;
      ctx.strokeStyle = '#8F99A3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.24);
      ctx.quadraticCurveTo(-r * 0.44, r * 0.42, 0, r * 0.42);
      ctx.quadraticCurveTo(r * 0.44, r * 0.42, r * 0.48, -r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold rim accent & cup interior
      ctx.fillStyle = '#E4E9EF';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.24, r * 0.48, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#CFA148';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Minimal clean acoustic icon inside Sound-Bubbles & Sound-Tags (ZERO cartoon eyes!)
    _drawVoiceEmblem(ctx, voiceId, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      const v = VOICES[voiceId] || VOICES.chime;
      ctx.fillStyle = v.dark;
      ctx.strokeStyle = v.dark;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (voiceId === 'chime') {
        // Mini glass wind chime silhouette
        ctx.beginPath();
        ctx.arc(0, -s * 0.15, s * 0.5, Math.PI, 0);
        ctx.lineTo(s * 0.45, s * 0.2);
        ctx.lineTo(-s * 0.45, s * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-s * 0.14, s * 0.34, s * 0.28, s * 0.42);
      } else if (voiceId === 'kettle') {
        // Mini kettle silhouette
        ctx.beginPath();
        ctx.arc(0, s * 0.1, s * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -s * 0.15, s * 0.46, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(s * 0.35, s * 0.15);
        ctx.lineTo(s * 0.72, -s * 0.25);
        ctx.stroke();
      } else if (voiceId === 'pot') {
        // Mini pot silhouette
        ctx.fillRect(-s * 0.52, -s * 0.25, s * 1.04, s * 0.72);
        ctx.beginPath();
        ctx.moveTo(-s * 0.64, -s * 0.28);
        ctx.lineTo(s * 0.64, -s * 0.28);
        ctx.stroke();
      } else if (voiceId === 'glass') {
        // Mini 3 water glasses silhouette
        [-0.48, 0, 0.48].forEach((ox, i) => {
          ctx.strokeRect(ox * s - s * 0.15, -s * 0.42, s * 0.30, s * 0.82);
          ctx.fillRect(ox * s - s * 0.13, s * (0.14 - i * 0.16), s * 0.26, s * (0.24 + i * 0.16));
        });
      } else if (voiceId === 'faucet') {
        // Clean water droplet silhouette
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.68);
        ctx.quadraticCurveTo(s * 0.56, s * 0.15, 0, s * 0.62);
        ctx.quadraticCurveTo(-s * 0.56, s * 0.15, 0, -s * 0.68);
        ctx.fill();
      } else if (voiceId === 'meow') {
        // Clean minimal cat-head silhouette
        ctx.beginPath();
        ctx.arc(0, s * 0.12, s * 0.46, 0, Math.PI * 2);
        ctx.fill();
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.moveTo(side * s * 0.40, -s * 0.08);
          ctx.lineTo(side * s * 0.46, -s * 0.62);
          ctx.lineTo(side * s * 0.08, -s * 0.30);
          ctx.closePath();
          ctx.fill();
        });
      }
      ctx.restore();
    }

    // Translucent iridescent acoustic Sound-Bubble (real soap-bubble optics + concentric acoustic ring + object silhouette!)
    _drawAcousticTag(ctx, recipe, x, y, r, t) {
      const v1 = VOICES[recipe.voices[0]] || VOICES.chime;
      const v2 = recipe.voices[1] ? VOICES[recipe.voices[1]] : null;
      const sc = recipe.size === 'big' ? 1.24 : recipe.size === 'tiny' ? 0.78 : 1.0;
      const rad = r * sc;

      ctx.save();
      ctx.translate(x, y + Math.sin(t * 3.4 + x) * 3);

      // Glossy translucent iridescent bubble sphere
      const g = ctx.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.1, 0, 0, rad);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      g.addColorStop(0.55, v1.light);
      g.addColorStop(0.92, v2 ? v2.color : v1.color);
      g.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      if (recipe.wobble) {
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const dr = rad + Math.sin(a * 5 + t * 11) * rad * 0.09;
          const px = Math.cos(a) * dr;
          const py = Math.sin(a) * dr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
      }
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Inner emblem(s)
      if (v2) {
        this._drawVoiceEmblem(ctx, recipe.voices[0], -rad * 0.30, 0, rad * 0.44);
        this._drawVoiceEmblem(ctx, recipe.voices[1], rad * 0.30, 0, rad * 0.44);
      } else {
        this._drawVoiceEmblem(ctx, recipe.voices[0], 0, 0, rad * 0.62);
      }

      // Specular crescent reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-rad * 0.34, -rad * 0.36, rad * 0.24, rad * 0.11, -0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawSoundOrbs(ctx, world) {
      world.orbs.forEach((orb) => {
        const sizeMult = orb.recipe.size === 'big' ? 1.32 : orb.recipe.size === 'tiny' ? 0.76 : 1.0;
        const r = orb.radius * sizeMult * (orb.dragging ? 1.12 : 1.0) * orb.spawnScale;

        // Soft trail while dragging
        if (orb.trail && orb.trail.length > 1) {
          ctx.save();
          orb.trail.forEach((pt, idx) => {
            const f = idx / orb.trail.length;
            ctx.globalAlpha = f * 0.35;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r * 0.28 * f, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        // Subtle vibrating acoustic wave halo around Sound-Bubble
        const v1 = VOICES[orb.recipe.voices[0]] || VOICES.chime;
        ctx.save();
        const pulse = (world.time * 1.4 + orb.phase) % 1;
        ctx.globalAlpha = (1 - pulse) * 0.42;
        ctx.strokeStyle = v1.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, r * (1.02 + pulse * 0.45), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        this._drawAcousticTag(ctx, orb.recipe, orb.x, orb.y, r, world.time);
      });
    }

    _drawDragTethers(ctx, world) {
      world.orbs.forEach((orb) => {
        if (!orb.dragging || !orb.snapTarget) return;
        const target = orb.snapTarget;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 8]);
        ctx.lineDashOffset = -world.time * 34;
        ctx.beginPath();
        ctx.moveTo(orb.x, orb.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });
    }

    _drawAutoDrifts(ctx, world) {
      world.autoDrifts.forEach((ad) => {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(ad.sx, ad.sy);
        ctx.quadraticCurveTo(ad.mx, ad.my, ad.tx, ad.ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        this._drawAcousticTag(ctx, ad.recipe, ad.x, ad.y, 26, world.time);
      });
    }

    _drawSteam(ctx, world) {
      world.steam.forEach((s) => {
        const frac = s.life / s.maxLife;
        const alpha = Math.sin(frac * Math.PI) * s.opacity;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        const g = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        g.addColorStop(0.6, 'rgba(248, 250, 255, 0.35)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _drawDroplets(ctx, world) {
      world.droplets.forEach((d) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, d.life * 2.5);
        ctx.fillStyle = 'rgba(180, 232, 252, 0.88)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    _drawSoapBubbles(ctx, world) {
      world.bubbles.forEach((b) => {
        const wob = Math.sin(world.time * 3.4 + b.phase) * 0.06;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(1 + wob, 1 - wob);
        ctx.globalAlpha = Math.min(0.92, b.life * 1.4);

        const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        g.addColorStop(0.55, 'rgba(185, 238, 255, 0.18)');
        g.addColorStop(0.84, 'rgba(255, 200, 238, 0.38)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0.86)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Crisp curved window reflection on soap bubble
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.ellipse(-b.r * 0.34, -b.r * 0.34, b.r * 0.22, b.r * 0.11, -0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _drawRipples(ctx, world) {
      world.ripples.forEach((rp) => {
        ctx.save();
        ctx.globalAlpha = rp.life * 0.55;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 3 * rp.life;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    _drawDustMotes(ctx, world, w, h) {
      const sun = world.kitchen.sunlight;
      if (sun < 0.1) return;
      const wind = world.kitchen.wind;
      ctx.save();
      world.dustMotes.forEach((m) => {
        const mx = ((m.nx + world.time * 0.01 * (0.4 + wind * 2.0) * m.speed) % 1) * w;
        const my = (m.ny + Math.sin(world.time * m.speed + m.phase) * 0.018) * h;
        const tw = 0.35 + 0.65 * Math.sin(world.time * 2.0 + m.phase);
        ctx.globalAlpha = tw * 0.42 * sun;
        ctx.fillStyle = '#FFFCE0';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawIdleHint(ctx, world) {
      if (!world.started || world.hasDraggedOnce || world.orbs.length === 0 || world.idleHintTimer < 3.6) return;
      const orb = world.orbs[0];
      if (orb.dragging) return;
      const target = world.objects.find((o) => o.id !== orb.sourceId) || world.objects[0];
      if (!target) return;

      const prog = (world.time * 0.5) % 1;
      const midX = (orb.x + target.x) * 0.5;
      const midY = Math.min(orb.y, target.y) - world.unit * 0.12;
      const inv = 1 - prog;
      const hx = inv * inv * orb.x + 2 * inv * prog * midX + prog * prog * target.x;
      const hy = inv * inv * orb.y + 2 * inv * prog * midY + prog * prog * target.y;

      ctx.save();
      const fade = Math.min(1, (world.idleHintTimer - 3.6) * 0.7);
      ctx.globalAlpha = fade * 0.65;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(orb.x, orb.y);
      ctx.quadraticCurveTo(midX, midY, target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalAlpha = fade * Math.sin(prog * Math.PI);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(hx, hy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Zero-text welcoming morning overlay: real glistening Glass Wind Chime inviting one tap!
    _drawOpeningOverlay(ctx, world, w, h) {
      const alpha = Math.max(0, 1 - world.openProgress);
      const wc = world.wakeChime;
      const r = wc.radius * (1 + world.openProgress * 0.35);
      const t = world.time;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(42, 34, 26, 0.42)';
      ctx.fillRect(0, 0, w, h);

      ctx.translate(wc.x, wc.y);

      // Gentle sunlit acoustic ripple rings
      for (let i = 0; i < 3; i++) {
        const ring = (t * 0.5 + i / 3) % 1;
        ctx.strokeStyle = `rgba(255, 248, 224, ${(1 - ring) * 0.72})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.9 + ring * 1.2), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft morning light halo
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.4);
      g.addColorStop(0, 'rgba(255, 250, 228, 0.75)');
      g.addColorStop(1, 'rgba(255, 250, 228, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Swaying real glass wind chime centerpiece
      ctx.rotate(Math.sin(t * 2.4) * 0.14);
      const fakeObj = { angle: Math.sin(t * 2.4) * 0.12 };
      this._drawGlassWindChime(ctx, fakeObj, r * 0.95, t, world);
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, rad) {
      const rr = Math.min(rad, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  window.Renderer = Renderer;
})();

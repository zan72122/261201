// Painterly Storybook Canvas Renderer for Magic Soup Cauldron
// Inspired by warm watercolor & sepia-ink picture-book art; zero text/numbers on screen.
(function (global) {
  'use strict';

  const INK = '#2d2118';

  function rgb(c, a = 1) {
    return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${a})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    return {
      r: lerp(c1.r, c2.r, t),
      g: lerp(c1.g, c2.g, t),
      b: lerp(c1.b, c2.b, t)
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  class MagicSoupRenderer {
    constructor(canvas, sim) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.sim = sim;

      // Viewport transform (world 1200x800 mapped seamlessly with full-bleed forest extension)
      this.view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1, vw: 1200, vh: 800, minX: 0, maxX: 1200, minY: 0, maxY: 800 };

      // Pre-rendered painterly offscreen caches for 60fps on iPad Pro
      this.paperPattern = this._buildPaperTexture();
      this.cauldronBodyCache = this._buildCauldronBodyCache();
      this.bgTreeSeeds = this._generateTreeSeeds();
    }

    _generateTreeSeeds() {
      const far = [];
      for (let i = 0; i < 16; i++) {
        far.push({
          x: -220 + i * 105 + Math.sin(i * 3.1) * 28,
          w: 38 + (i % 4) * 14,
          lean: Math.sin(i * 1.9) * 12,
          shade: (i % 3) * 0.14
        });
      }
      const mid = [];
      for (let i = 0; i < 11; i++) {
        mid.push({
          x: -180 + i * 150 + Math.cos(i * 2.7) * 35,
          w: 58 + (i % 3) * 18,
          lean: Math.cos(i * 2.2) * 14,
          mossSide: i % 2 === 0 ? 1 : -1
        });
      }
      return { far, mid };
    }

    _buildPaperTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      const img = g.createImageData(256, 256);
      const d = img.data;
      let seed = 1337;
      const nextRand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < d.length; i += 4) {
        const n = 225 + (nextRand() - 0.5) * 44;
        d[i] = n;
        d[i + 1] = n - 4;
        d[i + 2] = n - 12;
        d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      return this.ctx.createPattern(c, 'repeat');
    }

    // Pre-render the detailed hand-painted ancient iron/stone cauldron belly & engraved runes
    _buildCauldronBodyCache() {
      const c = document.createElement('canvas');
      c.width = 860;
      c.height = 490;
      const g = c.getContext('2d');
      const cx = 430;
      const rimY = 128;
      const rx = 328;
      const ry = 122;

      g.save();
      g.lineCap = 'round';
      g.lineJoin = 'round';

      // Side iron handles (left & right ears of the cauldron)
      const drawHandle = (side) => {
        const hx = cx + side * (rx - 6);
        const hy = rimY + 28;
        g.save();
        g.strokeStyle = INK;
        g.lineWidth = 22;
        g.beginPath();
        g.moveTo(hx, hy - 22);
        g.bezierCurveTo(hx + side * 60, hy - 34, hx + side * 66, hy + 46, hx - side * 8, hy + 52);
        g.stroke();

        g.strokeStyle = '#554942';
        g.lineWidth = 15;
        g.stroke();

        g.strokeStyle = '#8b7b6c';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(hx + side * 12, hy - 22);
        g.bezierCurveTo(hx + side * 48, hy - 22, hx + side * 52, hy + 18, hx + side * 24, hy + 38);
        g.stroke();
        g.restore();
      };
      drawHandle(-1);
      drawHandle(1);

      // Main bulbous cauldron belly path (slightly lifted bottom so crackling campfire flames lick visibly underneath!)
      const bodyPath = new Path2D();
      bodyPath.moveTo(cx - rx + 6, rimY + 12);
      bodyPath.bezierCurveTo(
        cx - rx - 6, rimY + 206,
        cx - 186, rimY + 296,
        cx, rimY + 296
      );
      bodyPath.bezierCurveTo(
        cx + 186, rimY + 296,
        cx + rx + 6, rimY + 206,
        cx + rx - 6, rimY + 12
      );
      bodyPath.closePath();

      // Base metallic-stone gradient
      const bg = g.createRadialGradient(cx, rimY + 250, 35, cx, rimY + 150, 345);
      bg.addColorStop(0, '#966d46');   // warm bronze fire-bounce center
      bg.addColorStop(0.42, '#5a4f46'); // weathered iron
      bg.addColorStop(0.80, '#3c3836'); // deep slate shadow
      bg.addColorStop(1, '#2b2829');
      g.fillStyle = bg;
      g.fill(bodyPath);

      // Clip inside belly for watercolor speckles, engraved band, and botanical motifs
      g.save();
      g.clip(bodyPath);

      // Mottled painterly iron & stone patina washes
      let s = 42;
      const rnd = () => {
        s = (s * 48271) % 2147483647;
        return (s - 1) / 2147483646;
      };
      for (let i = 0; i < 160; i++) {
        const px = cx + (rnd() - 0.5) * 650;
        const py = rimY + 20 + rnd() * 310;
        const pr = 6 + rnd() * 26;
        g.fillStyle = rnd() < 0.5 ? 'rgba(255,222,168,0.045)' : 'rgba(20,16,14,0.09)';
        g.beginPath();
        g.arc(px, py, pr, 0, Math.PI * 2);
        g.fill();
      }

      // Upper engraved ornamental collar band curving along cauldron geometry
      g.strokeStyle = 'rgba(24, 18, 14, 0.72)';
      g.lineWidth = 2.6;
      for (const dy of [118, 162]) {
        g.beginPath();
        g.ellipse(cx, rimY + dy - 118, rx - 8, ry + 8, 0, 0.14, Math.PI - 0.14);
        g.stroke();
      }
      // Subtle highlight below collar lines
      g.strokeStyle = 'rgba(218, 198, 165, 0.22)';
      g.lineWidth = 1.6;
      for (const dy of [121, 165]) {
        g.beginPath();
        g.ellipse(cx, rimY + dy - 118, rx - 8, ry + 8, 0, 0.16, Math.PI - 0.16);
        g.stroke();
      }

      // Engraved leaves, swirls, & stars inside collar band
      const motifs = 11;
      for (let i = 0; i < motifs; i++) {
        const a = 0.28 + (i / (motifs - 1)) * (Math.PI - 0.56);
        const mx = cx + Math.cos(a) * (rx - 14);
        const my = rimY + 23 + Math.sin(a) * (ry + 6);
        g.save();
        g.translate(mx, my);
        g.rotate((a - Math.PI / 2) * 0.45);
        g.strokeStyle = 'rgba(26, 20, 16, 0.72)';
        g.lineWidth = 2;
        if (i % 3 === 0) {
          // Carved leaf
          g.beginPath();
          g.moveTo(-12, 2);
          g.quadraticCurveTo(0, -11, 12, 2);
          g.quadraticCurveTo(0, 12, -12, 2);
          g.stroke();
          g.beginPath();
          g.moveTo(-9, 2);
          g.lineTo(9, 2);
          g.stroke();
        } else if (i % 3 === 1) {
          // Carved swirl wave
          g.beginPath();
          g.arc(-4, 2, 7, Math.PI, 0);
          g.arc(5, 2, 5, Math.PI, 0, true);
          g.stroke();
        } else {
          // Carved 5-point star
          this._strokeStar(g, 0, 0, 8, 3.6);
        }
        g.restore();
      }

      // Lower carved celestial & forest motifs (mushrooms, crescent moon, stars matching concept art!)
      const drawCarvedMushroom = (x, y, sc) => {
        g.save();
        g.translate(x, y);
        g.scale(sc, sc);
        g.fillStyle = '#d9cfb8';
        g.strokeStyle = INK;
        g.lineWidth = 2.2;
        g.beginPath();
        g.roundRect(-6, 0, 12, 16, 4);
        g.fill();
        g.stroke();
        g.fillStyle = '#b45334';
        g.beginPath();
        g.arc(0, 2, 16, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#f2e6cf';
        g.beginPath();
        g.arc(-6, -4, 2.8, 0, Math.PI * 2);
        g.arc(5, -6, 2.2, 0, Math.PI * 2);
        g.arc(1, -1, 1.8, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      drawCarvedMushroom(cx - 210, rimY + 186, 1.05);
      drawCarvedMushroom(cx + 216, rimY + 190, 0.96);

      // Engraved crescent moon & stars across front belly
      g.save();
      g.strokeStyle = 'rgba(26,20,16,0.72)';
      g.fillStyle = 'rgba(222,202,162,0.28)';
      g.lineWidth = 2.1;
      // Crescent moon right-center
      g.beginPath();
      g.arc(cx + 154, rimY + 210, 13, 0.4, Math.PI * 1.72);
      g.quadraticCurveTo(cx + 148, rimY + 210, cx + 166, rimY + 215);
      g.fill();
      g.stroke();
      // Carved stars
      [
        [cx - 118, rimY + 206, 10],
        [cx - 62, rimY + 240, 8],
        [cx + 68, rimY + 236, 9],
        [cx + 114, rimY + 258, 7],
        [cx - 165, rimY + 245, 7]
      ].forEach(([sx, sy, sr]) => {
        g.save();
        g.translate(sx, sy);
        this._strokeStar(g, 0, 0, sr, sr * 0.45);
        g.restore();
      });
      g.restore();

      // Climbing mossy leafy vines hugging the lower cauldron sides
      const drawVine = (side) => {
        g.save();
        g.strokeStyle = '#3c542b';
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(cx + side * 120, rimY + 286);
        g.bezierCurveTo(
          cx + side * 198, rimY + 260,
          cx + side * 260, rimY + 195,
          cx + side * 286, rimY + 126
        );
        g.stroke();

        // Small painterly leaves along vine
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const lx = lerp(cx + side * 130, cx + side * 282, t) + Math.sin(i * 2.1) * 9;
          const ly = lerp(rimY + 280, rimY + 130, t);
          g.save();
          g.translate(lx, ly);
          g.rotate(side * (-0.6 + (i % 2 === 0 ? 0.5 : -0.45)));
          g.fillStyle = i % 2 === 0 ? '#6e9445' : '#8cb356';
          g.strokeStyle = INK;
          g.lineWidth = 1.6;
          g.beginPath();
          g.ellipse(8, 0, 10, 5.5, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
        g.restore();
      };
      drawVine(-1);
      drawVine(1);

      // Rim shadow underneath outer lip
      g.strokeStyle = 'rgba(18, 12, 8, 0.58)';
      g.lineWidth = 16;
      g.beginPath();
      g.ellipse(cx, rimY + 12, rx, ry, 0, 0.05, Math.PI - 0.05);
      g.stroke();

      g.restore(); // end belly clip

      // Crisp warm ink outline around cauldron body
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.stroke(bodyPath);

      // Thick rustic upper cauldron rim ring
      const rimGrad = g.createLinearGradient(cx, rimY - ry, cx, rimY + ry);
      rimGrad.addColorStop(0, '#8d7e70');
      rimGrad.addColorStop(0.5, '#665b53');
      rimGrad.addColorStop(1, '#4c433e');
      g.fillStyle = rimGrad;
      g.beginPath();
      g.ellipse(cx, rimY, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.stroke();

      // Inner dark basin cavity
      const innerGrad = g.createLinearGradient(cx, rimY - 98, cx, rimY + 98);
      innerGrad.addColorStop(0, '#2b241f');
      innerGrad.addColorStop(0.5, '#3b3027');
      innerGrad.addColorStop(1, '#261e19');
      g.fillStyle = innerGrad;
      g.beginPath();
      g.ellipse(cx, rimY + 2, 294, 102, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.stroke();

      // Glossy rim specular highlight arc on back-top edge
      g.strokeStyle = 'rgba(244, 232, 206, 0.34)';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(cx, rimY - 2, rx - 10, ry - 8, 0, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();

      // Cute mossy tufts growing on the cauldron lip (exact detail from concept art!)
      const drawMossTuft = (x, y, w, h) => {
        g.save();
        g.translate(x, y);
        g.fillStyle = '#6d9444';
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-w, 4);
        g.quadraticCurveTo(-w * 0.5, -h, 0, -h * 0.65);
        g.quadraticCurveTo(w * 0.5, -h * 1.1, w, 4);
        g.quadraticCurveTo(0, 12, -w, 4);
        g.fill();
        g.stroke();
        g.fillStyle = '#9ec466';
        g.beginPath();
        g.arc(-w * 0.3, -h * 0.25, 4, 0, Math.PI * 2);
        g.arc(w * 0.28, -h * 0.35, 3.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      drawMossTuft(cx - 216, rimY + 92, 26, 16);
      drawMossTuft(cx + 214, rimY + 94, 22, 14);
      drawMossTuft(cx + 124, rimY + 114, 16, 10);

      g.restore();
      return c;
    }

    _strokeStar(g, x, y, outerR, innerR) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }

    resize(cssW, cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.round(cssW * dpr));
      this.canvas.height = Math.max(1, Math.round(cssH * dpr));
      const scale = Math.min(cssW / WORLD.W, cssH / WORLD.H);
      const offsetX = (cssW - WORLD.W * scale) * 0.5;
      const offsetY = (cssH - WORLD.H * scale) * 0.5;
      this.view = {
        scale,
        offsetX,
        offsetY,
        dpr,
        vw: cssW,
        vh: cssH,
        minX: -offsetX / scale,
        maxX: (cssW - offsetX) / scale,
        minY: -offsetY / scale,
        maxY: (cssH - offsetY) / scale
      };
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.view.offsetX) / this.view.scale,
        y: (sy - this.view.offsetY) / this.view.scale
      };
    }

    // Compute atmospheric time-of-day colors
    _getAtmosphere() {
      const t = this.sim.timeOfDay; // 0..1
      // Keyframes: 0.0 Morning -> 0.22 Golden Enchanted (m01.jpg!) -> 0.48 Sunset -> 0.74 Twilight -> 0.92 Dawn
      const keys = [
        { t: 0.0, top: { r: 88, g: 132, b: 118 }, mid: { r: 158, g: 194, b: 154 }, glow: { r: 255, g: 242, b: 190 }, night: 0.12 },
        { t: 0.22, top: { r: 72, g: 108, b: 96 }, mid: { r: 162, g: 184, b: 138 }, glow: { r: 255, g: 230, b: 158 }, night: 0.24 },
        { t: 0.48, top: { r: 94, g: 76, b: 92 }, mid: { r: 212, g: 146, b: 102 }, glow: { r: 255, g: 188, b: 112 }, night: 0.45 },
        { t: 0.72, top: { r: 30, g: 46, b: 74 }, mid: { r: 58, g: 88, b: 108 }, glow: { r: 175, g: 214, b: 245 }, night: 0.85 },
        { t: 1.0, top: { r: 88, g: 132, b: 118 }, mid: { r: 158, g: 194, b: 154 }, glow: { r: 255, g: 242, b: 190 }, night: 0.12 }
      ];
      let k0 = keys[0];
      let k1 = keys[1];
      for (let i = 0; i < keys.length - 1; i++) {
        if (t >= keys[i].t && t <= keys[i + 1].t) {
          k0 = keys[i];
          k1 = keys[i + 1];
          break;
        }
      }
      const f = (t - k0.t) / Math.max(0.001, k1.t - k0.t);
      return {
        top: lerpColor(k0.top, k1.top, f),
        mid: lerpColor(k0.mid, k1.mid, f),
        glow: lerpColor(k0.glow, k1.glow, f),
        night: lerp(k0.night, k1.night, f)
      };
    }

    render() {
      const ctx = this.ctx;
      const v = this.view;
      const sim = this.sim;
      const atmo = this._getAtmosphere();

      ctx.save();
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      ctx.translate(v.offsetX, v.offsetY);
      ctx.scale(v.scale, v.scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Enchanted forest background & volumetric light shafts
      this._drawBackgroundForest(ctx, atmo);

      // 2. Mossy meadow clearing, fallen logs, toadstools, & foraging floor
      this._drawForestFloor(ctx, atmo);

      // 3. Hanging vines & swaying glowing lanterns (behind steam/foreground)
      this._drawFramingTreesAndLanterns(ctx, atmo);

      // 4. Campfire stone ring (back stones) + glowing firewood + flickering flames
      this._drawCampfireBackAndFlames(ctx);

      // 5. Giant Hero Cauldron + Inner Simmer Rings + Living Swirling Soup!
      this._drawCauldronAndSoup(ctx, atmo);

      // 6. Front campfire stones & rising embers
      this._drawCampfireFront(ctx);

      // 7. Billowing watercolor steam plumes & giant floating bubbles
      this._drawSteamAndFloatingBubbles(ctx);

      // 8. Natural Ingredient Piles on the left & right mossy logs
      this._drawIngredientStations(ctx);

      // 9. Folded gingham cloth & persistent served souvenir bowls row
      this._drawClothAndServedBowls(ctx);

      // 10. Expressive Resident Animal Guests & their held bowls
      this._drawGuests(ctx);

      // 11. Carved Wooden Ladle, stretchy melted cheese strand, & pouring stream
      this._drawLadleAndPour(ctx);

      // 12. Flying/dragged ingredients, butterflies, leaves, fireflies & sparkles
      this._drawFlyingAndDraggedItems(ctx);
      this._drawButterflies(ctx);
      this._drawLeaves(ctx);
      this._drawFirefliesAndSparkles(ctx, atmo);

      // 13. Subtle storybook watercolor paper grain & warm cozy vignette
      this._drawStorybookFinish(ctx, atmo);

      ctx.restore();
    }

    _drawBackgroundForest(ctx, atmo) {
      const v = this.view;
      // Sky / forest mist gradient
      const bg = ctx.createLinearGradient(0, v.minY, 0, 520);
      bg.addColorStop(0, rgb(atmo.top));
      bg.addColorStop(0.55, rgb(atmo.mid));
      bg.addColorStop(1, rgb(lerpColor(atmo.mid, { r: 72, g: 94, b: 64 }, 0.6)));
      ctx.fillStyle = bg;
      ctx.fillRect(v.minX - 10, v.minY - 10, v.maxX - v.minX + 20, 560 - v.minY);

      // Warm central canopy light glow behind the rising steam (like concept art!)
      const sunGlow = ctx.createRadialGradient(600, 120, 20, 600, 180, 460);
      sunGlow.addColorStop(0, rgb(atmo.glow, 0.56 - atmo.night * 0.25));
      sunGlow.addColorStop(0.55, rgb(atmo.glow, 0.22 - atmo.night * 0.1));
      sunGlow.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(v.minX, v.minY, v.maxX - v.minX, 520 - v.minY);

      // Soft twinkling stars when twilight/night deepens
      if (atmo.night > 0.42) {
        const starAlpha = clamp((atmo.night - 0.42) * 1.6, 0, 0.8);
        ctx.fillStyle = `rgba(255, 250, 224, ${starAlpha})`;
        for (let i = 0; i < 24; i++) {
          const sx = (i * 97 + 43) % 1200;
          const sy = (i * 53 + 18) % 210;
          const tw = 0.5 + 0.5 * Math.sin(this.sim.time * 2.5 + i * 1.7);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.2 + tw * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Far misty woodland trunks
      const farColor = lerpColor({ r: 78, g: 108, b: 96 }, { r: 28, g: 44, b: 64 }, atmo.night);
      for (const tr of this.bgTreeSeeds.far) {
        ctx.fillStyle = rgb(farColor, 0.55 + tr.shade);
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.w * 0.55, 510);
        ctx.quadraticCurveTo(tr.x + tr.lean, 240, tr.x - tr.w * 0.35, v.minY - 20);
        ctx.lineTo(tr.x + tr.w * 0.35, v.minY - 20);
        ctx.quadraticCurveTo(tr.x + tr.lean + tr.w * 0.2, 240, tr.x + tr.w * 0.58, 510);
        ctx.closePath();
        ctx.fill();
      }

      // Volumetric sunbeams filtering diagonally through forest canopy
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayAlpha = 0.14 * (1 - atmo.night * 0.55);
      for (let i = 0; i < 5; i++) {
        const rx = 260 + i * 175 + Math.sin(this.sim.time * 0.2 + i) * 16;
        const rg = ctx.createLinearGradient(rx, 0, rx + 70, 470);
        rg.addColorStop(0, rgb(atmo.glow, rayAlpha));
        rg.addColorStop(1, rgb(atmo.glow, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(rx - 28, v.minY);
        ctx.lineTo(rx + 42, v.minY);
        ctx.lineTo(rx + 125, 480);
        ctx.lineTo(rx + 15, 480);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Midground mossy woodland trunks & distant leafy shrubs
      const midColor = lerpColor({ r: 76, g: 64, b: 48 }, { r: 32, g: 38, b: 46 }, atmo.night);
      for (const tr of this.bgTreeSeeds.mid) {
        const sway = this.sim.wind * 5;
        ctx.fillStyle = rgb(midColor, 0.88);
        ctx.strokeStyle = 'rgba(38, 28, 20, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tr.x - tr.w * 0.62, 515);
        ctx.quadraticCurveTo(tr.x + tr.lean + sway, 260, tr.x - tr.w * 0.36 + sway, v.minY - 20);
        ctx.lineTo(tr.x + tr.w * 0.36 + sway, v.minY - 20);
        ctx.quadraticCurveTo(tr.x + tr.lean + tr.w * 0.25 + sway, 260, tr.x + tr.w * 0.65, 515);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Soft leafy bush bank along the clearing horizon (`y ≈ 430..515`)
      const bushCol = lerpColor({ r: 72, g: 108, b: 58 }, { r: 32, g: 54, b: 48 }, atmo.night);
      const bushHi = lerpColor({ r: 122, g: 158, b: 78 }, { r: 54, g: 86, b: 68 }, atmo.night);
      for (let x = v.minX - 60; x < v.maxX + 80; x += 68) {
        const r = 42 + ((Math.abs(x) * 13) % 28);
        const by = 468 + Math.sin(x * 0.02) * 18;
        ctx.fillStyle = rgb(bushCol);
        ctx.beginPath();
        ctx.arc(x, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgb(bushHi, 0.48);
        ctx.beginPath();
        ctx.arc(x - r * 0.18, by - r * 0.22, r * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawForestFloor(ctx, atmo) {
      const v = this.view;
      // Rich sunlit mossy clearing floor
      const floorGrad = ctx.createRadialGradient(600, 625, 45, 600, 610, 680);
      floorGrad.addColorStop(0, rgb(lerpColor({ r: 212, g: 186, b: 112 }, { r: 178, g: 136, b: 74 }, atmo.night)));
      floorGrad.addColorStop(0.45, rgb(lerpColor({ r: 132, g: 152, b: 78 }, { r: 68, g: 88, b: 54 }, atmo.night)));
      floorGrad.addColorStop(1, rgb(lerpColor({ r: 68, g: 94, b: 52 }, { r: 30, g: 48, b: 38 }, atmo.night)));
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(v.minX - 10, 470);
      ctx.quadraticCurveTo(600, 435, v.maxX + 10, 470);
      ctx.lineTo(v.maxX + 10, v.maxY + 10);
      ctx.lineTo(v.minX - 10, v.maxY + 10);
      ctx.closePath();
      ctx.fill();

      // Warm campfire light pool on the forest floor
      const pulse = 0.9 + Math.sin(this.sim.time * 7.5) * 0.1;
      const fireLight = ctx.createRadialGradient(600, 605, 25, 600, 610, 350 * (0.8 + this.sim.fire.intensity * 0.4));
      fireLight.addColorStop(0, `rgba(255, 198, 92, ${0.42 * this.sim.fire.intensity * pulse})`);
      fireLight.addColorStop(0.55, `rgba(255, 152, 58, ${0.18 * this.sim.fire.intensity * pulse})`);
      fireLight.addColorStop(1, 'rgba(255, 130, 40, 0)');
      ctx.fillStyle = fireLight;
      ctx.fillRect(160, 420, 880, 380);

      // Mossy fallen foraging logs on left & right (natural organic woodland logs!)
      this._drawMossyLog(ctx, 128, 372, -0.18, 1);
      this._drawMossyLog(ctx, 1072, 372, 0.18, -1);

      // Painterly woodland fern fronds & grass tufts framing the clearing (matches m01.jpg density!)
      const ferns = [
        [36, 488, -0.45, 1.05], [78, 535, -0.2, 0.85], [22, 745, -0.5, 1.2], [92, 770, 0.25, 1.0],
        [1160, 495, 0.45, 1.05], [1124, 545, 0.2, 0.9], [1178, 740, 0.5, 1.2], [1106, 772, -0.25, 1.0],
        [248, 518, -0.15, 0.72], [954, 518, 0.15, 0.72]
      ];
      for (const [fx, fy, frot, fsc] of ferns) {
        this._drawFernFrond(ctx, fx, fy, frot, fsc, atmo);
      }

      // Scattered fallen golden-amber autumn leaves & grass blades across clearing
      const floorLeaves = [
        [208, 498, -0.4, '#c97434'], [266, 722, 0.3, '#d9933c'], [462, 760, -0.2, '#c86e32'],
        [744, 686, 0.5, '#d68a38'], [822, 728, -0.45, '#be6430'], [958, 560, 0.25, '#dda044'],
        [312, 608, 0.6, '#cc7c36'], [874, 614, -0.35, '#d48d3a']
      ];
      for (const [lx, ly, lrot, lcol] of floorLeaves) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lrot);
        ctx.fillStyle = lcol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.quadraticCurveTo(0, -8, 13, 0);
        ctx.quadraticCurveTo(0, 8, -12, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Scattered storybook woodland details: red-white toadstools, acorns, wildflowers
      this._drawToadstool(ctx, 42, 608, 1.1);
      this._drawToadstool(ctx, 76, 624, 0.68);
      this._drawToadstool(ctx, 84, 344, 0.58);
      this._drawToadstool(ctx, 1146, 464, 0.86);
      this._drawToadstool(ctx, 1172, 478, 0.58);

      // Little wildflowers & acorns around foreground grass
      const flowers = [
        [68, 494, '#fff8ec', '#f2bd48'],
        [182, 496, '#d9c4f2', '#f2bd48'],
        [48, 704, '#fff8ec', '#e8a642'],
        [305, 766, '#fff8ec', '#f2bd48'],
        [916, 756, '#f6dce4', '#e8a642'],
        [1132, 526, '#fff8ec', '#f2bd48'],
        [1086, 742, '#d8c4f4', '#f2bd48'],
        [846, 692, '#fff8ec', '#e8a642']
      ];
      for (const [fx, fy, petal, center] of flowers) {
        this._drawTinyFlower(ctx, fx, fy, petal, center);
      }

      const acorns = [[142, 748, -0.4], [256, 738, 0.5], [776, 728, -0.3], [1128, 562, 0.3], [692, 694, 0.2]];
      for (const [ax, ay, rot] of acorns) {
        this._drawAcorn(ctx, ax, ay, rot);
      }
    }

    _drawFernFrond(ctx, x, y, rot, sc, atmo) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot + this.sim.wind * 0.08);
      ctx.scale(sc, sc);
      const col = lerpColor({ r: 86, g: 132, b: 56 }, { r: 38, g: 68, b: 48 }, atmo.night);
      const hi = lerpColor({ r: 142, g: 184, b: 78 }, { r: 62, g: 102, b: 64 }, atmo.night);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      // Central arched stem
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(4, -22, 0, -56);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const py = 4 - i * 10;
        const w = 18 - i * 2.2;
        ctx.fillStyle = i % 2 === 0 ? rgb(col) : rgb(hi);
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * (w * 0.55), py, w * 0.62, 4.4, s * -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawMossyLog(ctx, cx, cy, rot, side) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      // Soft dappled shadow on meadow
      ctx.fillStyle = 'rgba(26, 34, 16, 0.34)';
      ctx.beginPath();
      ctx.ellipse(2, 42, 126, 46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Organic tapered gnarled woodland log
      const logGrad = ctx.createLinearGradient(0, -68, 0, 82);
      logGrad.addColorStop(0, '#856343');
      logGrad.addColorStop(0.55, '#644830');
      logGrad.addColorStop(1, '#44301f');
      ctx.fillStyle = logGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-114, -36);
      ctx.bezierCurveTo(-68, -86, 68, -84, 114, -34);
      ctx.bezierCurveTo(126, 16, 114, 70, 86, 86);
      ctx.bezierCurveTo(22, 98, -28, 96, -86, 82);
      ctx.bezierCurveTo(-118, 66, -124, 14, -114, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bark ridge lines
      ctx.strokeStyle = 'rgba(38, 24, 14, 0.42)';
      ctx.lineWidth = 2;
      for (let i = -24; i <= 58; i += 20) {
        ctx.beginPath();
        ctx.moveTo(-90, i);
        ctx.quadraticCurveTo(0, i + 9, 90, i - 4);
        ctx.stroke();
      }

      // Scalloped painterly moss pillows hugging the top of the log
      const mossGrad = ctx.createRadialGradient(0, -24, 12, 0, -14, 108);
      mossGrad.addColorStop(0, '#aacb68');
      mossGrad.addColorStop(0.65, '#769f48');
      mossGrad.addColorStop(1, '#4f7332');
      ctx.fillStyle = mossGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-102, -40);
      ctx.bezierCurveTo(-72, -88, -14, -84, 12, -74);
      ctx.bezierCurveTo(44, -86, 94, -76, 104, -36);
      ctx.bezierCurveTo(114, -4, 92, 22, 74, 24);
      ctx.bezierCurveTo(46, 38, 8, 26, -18, 34);
      ctx.bezierCurveTo(-52, 42, -96, 26, -104, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute cut-log ring end facing outer edge
      ctx.fillStyle = '#d4b483';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(side * -96, 30, 19, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9c784c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(side * -96, 30, 11, 19, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    _drawToadstool(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#f2e8d2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-7, -2, 14, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c84838';
      ctx.beginPath();
      ctx.arc(0, 0, 22, Math.PI, 0);
      ctx.quadraticCurveTo(0, 6, -22, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff6e4';
      ctx.beginPath();
      ctx.arc(-8, -9, 3.6, 0, Math.PI * 2);
      ctx.arc(7, -11, 3.2, 0, Math.PI * 2);
      ctx.arc(1, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawTinyFlower(ctx, x, y, petal, center) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = petal;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 4.2, 3.2, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = center;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawAcorn(ctx, x, y, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = '#a86b3a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6b472b';
      ctx.beginPath();
      ctx.arc(0, -2, 9.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawFramingTreesAndLanterns(ctx, atmo) {
      const sway = this.sim.wind * 7;
      // Left gnarled tree trunk & overhanging leafy boughs
      ctx.save();
      const barkGrad = ctx.createLinearGradient(0, 0, 120, 0);
      barkGrad.addColorStop(0, '#4f3a29');
      barkGrad.addColorStop(0.7, '#75583f');
      barkGrad.addColorStop(1, '#59422e');
      ctx.fillStyle = barkGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;

      // Left trunk
      ctx.beginPath();
      ctx.moveTo(-45, 560);
      ctx.quadraticCurveTo(38, 320, 18, -20);
      ctx.lineTo(86, -20);
      ctx.quadraticCurveTo(72, 185, 96, 360);
      ctx.quadraticCurveTo(54, 470, 88, 565);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left overhanging branch
      ctx.beginPath();
      ctx.moveTo(58, 72);
      ctx.quadraticCurveTo(190, 45, 360 + sway, -12);
      ctx.lineTo(350 + sway, -32);
      ctx.quadraticCurveTo(185, 18, 52, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right trunk & overhanging branch
      ctx.beginPath();
      ctx.moveTo(1245, 560);
      ctx.quadraticCurveTo(1162, 320, 1184, -20);
      ctx.lineTo(1114, -20);
      ctx.quadraticCurveTo(1126, 185, 1104, 360);
      ctx.quadraticCurveTo(1148, 470, 1112, 565);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(1142, 82);
      ctx.quadraticCurveTo(1030, 42, 870 + sway, -14);
      ctx.lineTo(885 + sway, -34);
      ctx.quadraticCurveTo(1035, 14, 1152, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draped lantern vine cords (left & right!)
      ctx.strokeStyle = '#3d2c1e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(4, 116);
      ctx.quadraticCurveTo(135, 128, 250, 74);
      ctx.quadraticCurveTo(300, 62, 355, 84);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(960, 42);
      ctx.quadraticCurveTo(1042, 92, 1140, 80);
      ctx.quadraticCurveTo(1178, 86, 1210, 124);
      ctx.stroke();

      // Hand-painted tapered woodland leaves draping organically along top corner boughs (no geometric balls!)
      const boughLeaves = [
        // Left canopy clusters
        [18, 12, 0.5, 1.25], [46, 44, 0.9, 1.1], [78, 18, 0.3, 1.15], [116, 42, 0.7, 1.0],
        [146, 16, 0.25, 1.1], [186, 36, 0.55, 0.95], [222, 14, 0.2, 1.0], [262, 24, 0.45, 0.88],
        [304, 8, 0.15, 0.85], [344, 6, 0.35, 0.78], [86, 86, 1.2, 0.92], [118, 72, 0.85, 0.84],
        // Right canopy clusters
        [1182, 14, -0.5, 1.25], [1152, 46, -0.9, 1.1], [1118, 18, -0.3, 1.15], [1082, 44, -0.7, 1.0],
        [1050, 16, -0.25, 1.1], [1010, 38, -0.55, 0.95], [974, 14, -0.2, 1.0], [932, 24, -0.45, 0.88],
        [890, 8, -0.15, 0.85], [1114, 92, -1.15, 0.92], [1086, 76, -0.85, 0.84]
      ];
      const leafPalette = [
        lerpColor({ r: 66, g: 104, b: 48 }, { r: 28, g: 52, b: 42 }, atmo.night),
        lerpColor({ r: 108, g: 146, b: 58 }, { r: 46, g: 82, b: 56 }, atmo.night),
        lerpColor({ r: 162, g: 178, b: 74 }, { r: 72, g: 108, b: 70 }, atmo.night)
      ];
      for (let i = 0; i < boughLeaves.length; i++) {
        const [lx, ly, lrot, lsc] = boughLeaves[i];
        ctx.save();
        ctx.translate(lx + sway * 0.65, ly);
        ctx.rotate(lrot + this.sim.wind * 0.12);
        ctx.scale(lsc, lsc);
        // Draw a cozy trio of hand-painted pointed leaves!
        for (const [ox, oy, orot, ci] of [[-12, -4, -0.45, 0], [10, -2, 0.45, 1], [0, 8, 0.05, 2]]) {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(orot);
          ctx.fillStyle = rgb(leafPalette[(ci + i) % 3]);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.quadraticCurveTo(14, -4, 0, 18);
          ctx.quadraticCurveTo(-14, -4, 0, -18);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(45,33,24,0.35)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(0, 13);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();

      // Draw all 7 swaying glowing lanterns!
      for (const l of this.sim.lanterns) {
        this._drawLantern(ctx, l, atmo);
      }
    }

    _drawLantern(ctx, l, atmo) {
      const glowPower = 0.65 + atmo.night * 0.45 + l.glowBoost * 0.4 + Math.sin(this.sim.time * 3.2 + l.index) * 0.06;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.angle);

      // Hanging cord
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, l.len);
      ctx.stroke();

      ctx.translate(0, l.len);
      ctx.scale(l.scale, l.scale);

      // Warm radial golden halo
      const halo = ctx.createRadialGradient(0, 12, 4, 0, 12, 72 * glowPower);
      halo.addColorStop(0, `rgba(255, 224, 128, ${0.58 * glowPower})`);
      halo.addColorStop(0.45, `rgba(255, 178, 72, ${0.24 * glowPower})`);
      halo.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 12, 72 * glowPower, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;

      if (l.kind === 'paper') {
        // Big ribbed warm paper lantern (left side of m01.jpg!)
        const pg = ctx.createRadialGradient(0, 16, 4, 0, 16, 30);
        pg.addColorStop(0, '#fff7cf');
        pg.addColorStop(0.6, '#f8cc74');
        pg.addColorStop(1, '#d99142');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(0, 18, 25, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Paper ribs
        ctx.strokeStyle = 'rgba(130, 74, 28, 0.45)';
        ctx.lineWidth = 1.4;
        for (const ry of [6, 14, 22, 30]) {
          ctx.beginPath();
          ctx.moveTo(-21, ry);
          ctx.quadraticCurveTo(0, ry + 5, 21, ry);
          ctx.stroke();
        }
        // Dark wood caps
        ctx.fillStyle = '#4f3a2c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -10, 20, 6);
        ctx.strokeRect(-10, -10, 20, 6);
        ctx.fillRect(-9, 43, 18, 5);
        ctx.strokeRect(-9, 43, 18, 5);
      } else if (l.kind === 'oil') {
        // Ornate blue-grey iron & glass camping lantern (right side of m01.jpg!)
        // Handle arch
        ctx.strokeStyle = '#4e6370';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 6, 16, Math.PI, 0);
        ctx.stroke();
        // Top cap
        ctx.fillStyle = '#5f7b8a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-16, 8);
        ctx.quadraticCurveTo(0, -6, 16, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing glass globe
        const gg = ctx.createRadialGradient(0, 26, 2, 0, 26, 20);
        gg.addColorStop(0, '#fffbe0');
        gg.addColorStop(0.55, '#ffd470');
        gg.addColorStop(1, '#e89d42');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.ellipse(0, 25, 16, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Flame inside
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.ellipse(0, 27, 4, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Base tank
        ctx.fillStyle = '#5f7b8a';
        ctx.beginPath();
        ctx.roundRect(-18, 41, 36, 12, 5);
        ctx.fill();
        ctx.stroke();
      } else if (l.kind === 'cylinder' || l.kind === 'iron_small') {
        ctx.fillStyle = '#fff0b2';
        ctx.beginPath();
        ctx.roundRect(-13, 4, 26, 30, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c4b3c';
        ctx.beginPath();
        ctx.moveTo(-16, 6);
        ctx.lineTo(0, -4);
        ctx.lineTo(16, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-14, 33, 28, 5);
        ctx.strokeRect(-14, 33, 28, 5);
      } else {
        // Warm glowing fairy bulb
        ctx.fillStyle = '#fff3b8';
        ctx.beginPath();
        ctx.arc(0, 10, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5a4636';
        ctx.fillRect(-5, -2, 10, 5);
      }

      ctx.restore();
    }

    _drawCampfireBackAndFlames(ctx) {
      const f = this.sim.fire;
      const cx = WORLD.FIRE_CX;
      const cy = WORLD.FIRE_CY;

      // Warm coal bed glow
      const coal = ctx.createRadialGradient(cx, cy + 6, 12, cx, cy + 6, 145);
      coal.addColorStop(0, `rgba(255, 175, 58, ${0.85 * f.intensity})`);
      coal.addColorStop(0.55, `rgba(220, 88, 28, ${0.42 * f.intensity})`);
      coal.addColorStop(1, 'rgba(180, 50, 10, 0)');
      ctx.fillStyle = coal;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 148, 54, 0, 0, Math.PI * 2);
      ctx.fill();

      // Criss-crossed firewood logs under cauldron
      const logs = [
        { x: cx - 72, y: cy + 8, rot: -0.26, w: 122 },
        { x: cx + 68, y: cy + 10, rot: 0.28, w: 124 },
        { x: cx - 22, y: cy + 16, rot: 0.08, w: 138 },
        { x: cx + 18, y: cy + 6, rot: -0.14, w: 118 }
      ];
      for (const lg of logs) {
        ctx.save();
        ctx.translate(lg.x, lg.y);
        ctx.rotate(lg.rot);
        ctx.fillStyle = '#6c4930';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-lg.w * 0.5, -11, lg.w, 22, 9);
        ctx.fill();
        ctx.stroke();
        // Glowing ember edge on top of log
        ctx.strokeStyle = `rgba(255, 172, 64, ${0.45 + f.intensity * 0.4})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-lg.w * 0.35, -8);
        ctx.lineTo(lg.w * 0.35, -8);
        ctx.stroke();
        ctx.restore();
      }

      // Continuous multi-layered dancing flames
      for (const fl of f.flames) {
        const wobble = Math.sin(fl.phase) * 9;
        const h = fl.height * (0.65 + f.intensity * 0.72) * (0.86 + 0.14 * Math.sin(fl.phase * 1.4));
        const w = fl.width * (0.8 + f.intensity * 0.35);
        const fx = cx + fl.xOff;
        const fy = cy + 6;

        // Outer orange flame
        ctx.fillStyle = 'rgba(244, 114, 34, 0.85)';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.5, fy);
        ctx.quadraticCurveTo(fx - w * 0.45, fy - h * 0.55, fx + wobble, fy - h);
        ctx.quadraticCurveTo(fx + w * 0.45, fy - h * 0.55, fx + w * 0.5, fy);
        ctx.closePath();
        ctx.fill();

        // Inner bright golden-cream tongue
        ctx.fillStyle = 'rgba(255, 228, 122, 0.9)';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.28, fy);
        ctx.quadraticCurveTo(fx - w * 0.22, fy - h * 0.4, fx + wobble * 0.65, fy - h * 0.68);
        ctx.quadraticCurveTo(fx + w * 0.22, fy - h * 0.4, fx + w * 0.28, fy);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawCampfireFront(ctx) {
      // Front licking golden-orange flames visible right under the cauldron belly & above the logs!
      const f = this.sim.fire;
      for (let i = 0; i < f.flames.length; i += 2) {
        const fl = f.flames[i];
        const wobble = Math.sin(fl.phase + 1.2) * 8;
        const h = fl.height * (0.72 + f.intensity * 0.78) * (0.85 + 0.15 * Math.sin(fl.phase * 1.5));
        const w = fl.width * (0.85 + f.intensity * 0.35);
        const fx = WORLD.FIRE_CX + fl.xOff * 0.92;
        const fy = WORLD.FIRE_CY + 14;

        ctx.fillStyle = 'rgba(246, 126, 36, 0.88)';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.48, fy);
        ctx.quadraticCurveTo(fx - w * 0.4, fy - h * 0.55, fx + wobble, fy - h);
        ctx.quadraticCurveTo(fx + w * 0.4, fy - h * 0.55, fx + w * 0.48, fy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 236, 142, 0.92)';
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.24, fy);
        ctx.quadraticCurveTo(fx - w * 0.2, fy - h * 0.38, fx + wobble * 0.6, fy - h * 0.65);
        ctx.quadraticCurveTo(fx + w * 0.2, fy - h * 0.38, fx + w * 0.24, fy);
        ctx.closePath();
        ctx.fill();
      }

      // Ring of 9 mossy foreground stones encircling the hearth (matching concept art!)
      const stones = [
        [394, 578, 32, 18, -0.18],
        [434, 602, 36, 20, -0.12],
        [490, 622, 38, 22, -0.05],
        [548, 632, 36, 21, 0.04],
        [606, 636, 40, 22, 0.0],
        [664, 630, 36, 21, -0.06],
        [722, 618, 38, 22, 0.08],
        [774, 598, 35, 20, 0.14],
        [812, 574, 32, 18, 0.2]
      ];
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, rx, ry, rot] = stones[i];
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        const sg = ctx.createRadialGradient(-6, -6, 3, 0, 0, rx);
        sg.addColorStop(0, '#c6bfb2');
        sg.addColorStop(0.55, '#928a7e');
        sg.addColorStop(1, '#5e5850');
        ctx.fillStyle = sg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Warm firelight top highlight
        ctx.fillStyle = `rgba(255, 198, 108, ${0.22 * this.sim.fire.intensity})`;
        ctx.beginPath();
        ctx.ellipse(0, -ry * 0.42, rx * 0.65, ry * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        // Moss patch on select stones
        if (i === 1 || i === 5 || i === 7) {
          ctx.fillStyle = '#739a45';
          ctx.beginPath();
          ctx.ellipse(rx * 0.28, -ry * 0.22, rx * 0.34, ry * 0.36, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Rising campfire sparks
      for (const sp of this.sim.fire.sparks) {
        ctx.fillStyle = `rgba(255, 224, 118, ${sp.alpha})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawCauldronAndSoup(ctx, atmo) {
      const sim = this.sim;
      const soup = sim.soup;
      const cx = WORLD.POT_CX;
      const rimY = WORLD.POT_RIM_Y;

      // 1. Draw pre-rendered ornate iron cauldron body & rim
      ctx.drawImage(this.cauldronBodyCache, cx - 430, rimY - 128);

      // 2. Dynamic firelight reflection on cauldron lower belly
      const fireBounce = ctx.createRadialGradient(cx, rimY + 295, 16, cx, rimY + 265, 220);
      fireBounce.addColorStop(0, `rgba(255, 174, 62, ${0.42 * sim.fire.intensity})`);
      fireBounce.addColorStop(0.6, `rgba(255, 128, 36, ${0.14 * sim.fire.intensity})`);
      fireBounce.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = fireBounce;
      ctx.beginPath();
      ctx.ellipse(cx, rimY + 265, 225, 95, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. Glowing carved stars/moon & blooming cauldron vine flowers (growth & accumulation!)
      const runeAlpha = clamp(sim.cauldron.runeGlow * 0.55 + sim.cauldron.runePulse * 0.7 + sim.synergyFlash * 0.5, 0, 1);
      if (runeAlpha > 0.08) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const runeCol = soup.rainbowPower > 0.35
          ? `rgba(232, 198, 255, ${runeAlpha})`
          : `rgba(255, 224, 134, ${runeAlpha})`;
        ctx.fillStyle = runeCol;
        const glowSpots = [
          [cx - 118, rimY + 206, 16], [cx - 62, rimY + 240, 14],
          [cx + 68, rimY + 236, 15], [cx + 154, rimY + 210, 22]
        ];
        for (const [gx, gy, gr] of glowSpots) {
          const rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
          rg.addColorStop(0, runeCol);
          rg.addColorStop(1, 'rgba(255,220,120,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Blooming little flowers on cauldron's mossy vines as player cooks more!
      if (sim.cauldron.mossBloom > 0.25) {
        const bloomCount = Math.floor(sim.cauldron.mossBloom * 8);
        const bloomCoords = [
          [cx - 216, rimY + 86, '#ffd278'], [cx + 214, rimY + 88, '#f6b4c8'],
          [cx - 246, rimY + 188, '#fff4cc'], [cx + 244, rimY + 190, '#c6e6ff'],
          [cx - 190, rimY + 248, '#f6b4c8'], [cx + 188, rimY + 250, '#ffd278'],
          [cx - 142, rimY + 276, '#d9c2ff'], [cx + 140, rimY + 276, '#fff4cc']
        ];
        for (let i = 0; i < Math.min(bloomCount, bloomCoords.length); i++) {
          const [bx, by, bcol] = bloomCoords[i];
          this._drawTinyFlower(ctx, bx, by, bcol, '#f0a830');
        }
      }

      // 4. Exterior patina stain trails & live wet drips running down the cauldron wall!
      for (const st of sim.cauldron.stains) {
        ctx.strokeStyle = rgb(st.color, st.alpha);
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(st.x, st.startY);
        ctx.lineTo(st.x, st.endY);
        ctx.stroke();
      }
      for (const d of sim.cauldron.drips) {
        ctx.strokeStyle = rgb(d.color, d.alpha * 0.55);
        ctx.lineWidth = d.radius * 0.9;
        ctx.beginPath();
        ctx.moveTo(d.x, d.startY);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();

        ctx.fillStyle = rgb(d.color, d.alpha);
        ctx.strokeStyle = 'rgba(45,33,24,0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = `rgba(255,255,255,${d.alpha * 0.65})`;
        ctx.beginPath();
        ctx.arc(d.x - d.radius * 0.3, d.y - d.radius * 0.3, d.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Inner Cauldron Basin: Accumulated Simmer Rings (煮こみの層) + Living Swirling Soup!
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, rimY + 2, 290, 99, 0, 0, Math.PI * 2);
      ctx.clip();

      // Persistent inner glazed simmer-rings on the exposed dark inner cauldron wall
      for (const ring of sim.cauldron.simmerRings) {
        ctx.strokeStyle = rgb(ring.color, ring.alpha);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, rimY + ring.yOffset, 286, 94, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }

      // Soup liquid surface ellipse (rises slightly as fillLevel grows!)
      const soupY = sim.getSoupCenterY();
      const soupRx = WORLD.SOUP_RX;
      const soupRy = WORLD.SOUP_RY;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, soupY, soupRx, soupRy, 0, 0, Math.PI * 2);
      ctx.clip();

      // Base broth gradient (real mixed pigment color!)
      const cBase = soup.color;
      const cCenter = {
        r: clamp(cBase.r + 34, 0, 255),
        g: clamp(cBase.g + 30, 0, 255),
        b: clamp(cBase.b + 24, 0, 255)
      };
      const cEdge = {
        r: clamp(cBase.r * 0.62, 0, 255),
        g: clamp(cBase.g * 0.62, 0, 255),
        b: clamp(cBase.b * 0.62, 0, 255)
      };
      const soupGrad = ctx.createRadialGradient(cx, soupY, 18, cx, soupY, soupRx);
      soupGrad.addColorStop(0, rgb(cCenter));
      soupGrad.addColorStop(0.68, rgb(cBase));
      soupGrad.addColorStop(1, rgb(cEdge));
      ctx.fillStyle = soupGrad;
      ctx.fillRect(cx - soupRx, soupY - soupRy, soupRx * 2, soupRy * 2);

      // Luminous Swirling Vortex Spiral (recreates the iconic painterly spiral of m01.jpg!)
      this._drawSoupVortex(ctx, cx, soupY, soupRx, soupRy);

      // Dynamic pigment ribbons & unmixed streaks
      for (const rb of soup.ribbons) {
        ctx.save();
        ctx.strokeStyle = rgb(rb.color, rb.alpha * clamp(rb.life, 0, 1));
        ctx.lineWidth = rb.width * (0.65 + soup.thickness * 0.5);
        ctx.beginPath();
        const steps = 14;
        for (let s = 0; s <= steps; s++) {
          const frac = s / steps;
          const a = rb.angle + frac * rb.length;
          const rad = clamp(rb.radius * (1 - frac * 0.24), 0.04, 0.92);
          const px = cx + Math.cos(a) * rad * (soupRx - 16);
          const py = soupY + Math.sin(a) * rad * (soupRy - 10);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Glossy melted cheese swirl pools when cheeseMelt > 0.1
      if (soup.cheeseMelt > 0.08) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 224, 98, ${0.42 * soup.cheeseMelt})`;
        ctx.lineWidth = 10 + soup.cheeseMelt * 10;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const f = s / 18;
            const a = soup.swirlPhase * 0.8 + k * 2.1 + f * 2.5;
            const r = 0.22 + f * 0.52;
            const px = cx + Math.cos(a) * r * (soupRx - 20);
            const py = soupY + Math.sin(a) * r * (soupRy - 12);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Expanding surface ripples
      for (const rp of soup.ripples) {
        ctx.strokeStyle = rgb(rp.color, rp.alpha);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Floating, bobbing, & melting ingredients inside the soup!
      const sortedChunks = soup.chunks.slice().sort((a, b) => {
        const ay = Math.sin(a.angle) * a.r;
        const by = Math.sin(b.angle) * b.r;
        return ay - by;
      });
      for (const ch of sortedChunks) {
        this._drawSoupChunk(ctx, ch);
      }

      // Simmering glossy bubbles
      for (const b of soup.bubbles) {
        const rxB = b.r * (1 + Math.sin(b.wobble) * 0.06);
        const ryB = b.r * 0.72 * (1 - Math.sin(b.wobble) * 0.05);
        const bCol = soup.spiceEnergy > 0.3
          ? lerpColor(soup.color, { r: 255, g: 162, b: 112 }, 0.35)
          : soup.color;
        ctx.fillStyle = rgb({
          r: clamp(bCol.r + 36, 0, 255),
          g: clamp(bCol.g + 34, 0, 255),
          b: clamp(bCol.b + 26, 0, 255)
        }, 0.76);
        ctx.strokeStyle = 'rgba(45, 33, 24, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, rxB, ryB, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Specular crescent shine on bubble dome
        ctx.fillStyle = 'rgba(255, 255, 245, 0.78)';
        ctx.beginPath();
        ctx.ellipse(b.x - rxB * 0.28, b.y - ryB * 0.28, rxB * 0.32, ryB * 0.22, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner rim meniscus highlight & subtle shadow edge
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.42)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, soupY, soupRx - 3, soupRy - 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore(); // end soup surface clip
      ctx.restore(); // end inner basin clip
    }

    _drawSoupVortex(ctx, cx, cy, rx, ry) {
      const soup = this.sim.soup;
      const stirVis = clamp(0.28 + soup.stirProgress * 0.72, 0.28, 1);
      const rainbow = soup.rainbowPower;

      // Multi-armed creamy & iridescent pastel spiral ribbons inspired directly by m01.jpg!
      const rainbowColors = [
        { r: 255, g: 244, b: 212 }, // luminous cream
        { r: 255, g: 158, b: 146 }, // soft coral rose
        { r: 255, g: 214, b: 108 }, // buttercup gold
        { r: 142, g: 224, b: 156 }, // fresh mint
        { r: 132, g: 204, b: 246 }, // sky azure
        { r: 196, g: 156, b: 246 }  // soft lavender
      ];

      const arms = rainbow > 0.18 ? 6 : 4;
      for (let arm = 0; arm < arms; arm++) {
        const baseA = soup.swirlPhase + (arm / arms) * Math.PI * 2;
        const rCol = rainbowColors[arm % rainbowColors.length];
        const col = lerpColor(
          {
            r: clamp(soup.color.r + (arm % 2 === 0 ? 45 : -24), 0, 255),
            g: clamp(soup.color.g + (arm % 2 === 0 ? 42 : -18), 0, 255),
            b: clamp(soup.color.b + (arm % 2 === 0 ? 32 : -10), 0, 255)
          },
          rCol,
          clamp(rainbow * 1.15, 0.14, 0.95)
        );

        const alpha = (0.22 + rainbow * 0.52) * stirVis;
        ctx.strokeStyle = rgb(col, alpha);
        ctx.lineWidth = (9 + rainbow * 7) * (0.75 + soup.thickness * 0.35);

        ctx.beginPath();
        const turns = 1.45 + soup.stirProgress * 0.7;
        const steps = 34;
        for (let i = 0; i <= steps; i++) {
          const p = i / steps;
          const rNorm = 0.03 + p * 0.76;
          const theta = baseA + p * Math.PI * 2 * turns;
          const px = cx + Math.cos(theta) * rNorm * (rx - 22);
          const py = cy + Math.sin(theta) * rNorm * (ry - 14);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Delicate bright cream highlight thread along the inner crest
        ctx.strokeStyle = `rgba(255, 252, 236, ${alpha * 0.55})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Soft glowing spiral eye in the center
      const eye = ctx.createRadialGradient(cx, cy, 2, cx, cy, 46);
      eye.addColorStop(0, `rgba(255, 252, 232, ${0.38 + rainbow * 0.35})`);
      eye.addColorStop(1, 'rgba(255, 252, 232, 0)');
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawSoupChunk(ctx, ch) {
      const pos = this.sim.soupPolarToScreen(ch.r, ch.angle);
      const bobY = pos.y - ch.depth * 14;
      const alpha = clamp(1 - ch.dissolve * 0.9, 0.1, 1);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Pigment bleeding halo around recently dropped chunk!
      if (ch.pigmentLeft > 0.05) {
        const pg = ctx.createRadialGradient(pos.x, pos.y + 2, 4, pos.x, pos.y + 2, 34);
        pg.addColorStop(0, rgb(ch.color, 0.48 * ch.pigmentLeft));
        pg.addColorStop(1, rgb(ch.color, 0));
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 2, 36, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Meniscus ring where ingredient meets liquid surface
      ctx.strokeStyle = 'rgba(255, 248, 225, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 5, 21 * ch.scale * (1 + ch.melt * 0.6), 9 * ch.scale * (1 + ch.melt * 0.4), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Draw the ingredient piece (flattens & softens if cheese melts!)
      ctx.translate(pos.x, bobY);
      if (ch.id === 'cheese' && ch.melt > 0.05) {
        ctx.scale(ch.scale * (1.06 + ch.melt * 0.75), ch.scale * (0.95 - ch.melt * 0.5));
      } else {
        ctx.scale(ch.scale * 1.02, ch.scale * 0.86);
      }
      ctx.rotate(ch.rot);
      this._drawIngredientArt(ctx, ch.id, ch.melt);

      ctx.restore();
    }

    // Hand-painted storybook illustrations for all 8 core + 2 bonus ingredients
    _drawIngredientArt(ctx, id, melt = 0) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      if (id === 'carrot') {
        // Sliced round orange carrot with warm concentric core
        const g = ctx.createRadialGradient(-4, -4, 3, 0, 0, 22);
        g.addColorStop(0, '#ffa24c');
        g.addColorStop(0.7, '#ef7726');
        g.addColorStop(1, '#c75218');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Inner core ring
        ctx.fillStyle = '#ffbe6b';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 76, 20, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (id === 'broccoli') {
        // Lush green bumpy broccoli floret
        ctx.fillStyle = '#8abf5a';
        ctx.beginPath();
        ctx.roundRect(-6, 4, 12, 16, 5);
        ctx.fill();
        ctx.stroke();
        const puffs = [[-13, -1, 10], [0, -8, 12], [13, -1, 10], [-6, 4, 9], [7, 4, 9]];
        ctx.fillStyle = '#479444';
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#84c85a';
        for (const [px, py] of [[-11, -3], [-2, -10], [10, -3]]) {
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'potato') {
        // Plump golden star-shaped potato slice!
        const g = ctx.createRadialGradient(-4, -4, 3, 0, 0, 24);
        g.addColorStop(0, '#fff2b6');
        g.addColorStop(0.7, '#f2ca62');
        g.addColorStop(1, '#cf9938');
        ctx.fillStyle = g;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 23 : 12;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Cute specular shine
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(-5, -5, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'sausage') {
        // Rosy 5-petal flower-shaped sausage / blossom slice!
        ctx.fillStyle = '#ea7482';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#f8b2ba';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe2c2';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'cheese') {
        // Melty buttery golden cheese wedge with cute holes!
        const g = ctx.createLinearGradient(-20, -16, 20, 16);
        g.addColorStop(0, '#ffe378');
        g.addColorStop(0.6, '#f6be34');
        g.addColorStop(1, '#d9931c');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-20, 12);
        ctx.lineTo(22, 12);
        ctx.lineTo(14, -15);
        ctx.quadraticCurveTo(-8, -10, -20, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Cheese holes
        ctx.fillStyle = 'rgba(186, 116, 18, 0.55)';
        ctx.beginPath();
        ctx.arc(-2, 4, 4.2, 0, Math.PI * 2);
        ctx.arc(9, -2, 3.2, 0, Math.PI * 2);
        ctx.arc(10, 7, 2.4, 0, Math.PI * 2);
        ctx.fill();
        if (melt > 0.1) {
          ctx.fillStyle = 'rgba(255, 224, 102, 0.6)';
          ctx.beginPath();
          ctx.ellipse(0, 12, 26 * (0.6 + melt), 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'mushroom') {
        // Plump sliced woodland mushroom
        ctx.fillStyle = '#f2e5ce';
        ctx.beginPath();
        ctx.roundRect(-7, 0, 14, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#cfa074';
        ctx.beginPath();
        ctx.arc(0, 2, 20, Math.PI, 0);
        ctx.quadraticCurveTo(0, 8, -20, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8b5e3c';
        ctx.beginPath();
        ctx.ellipse(-6, -6, 4, 2.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(7, -8, 3.5, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'spice') {
        // Glossy twin ruby-amber gentle spice berries with green leaf!
        ctx.fillStyle = '#6da648';
        ctx.beginPath();
        ctx.ellipse(0, -14, 11, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const [bx, by, br] of [[-9, 2, 12], [9, 5, 11]]) {
          const rg = ctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, br);
          rg.addColorStop(0, '#ff9c6e');
          rg.addColorStop(0.55, '#e84846');
          rg.addColorStop(1, '#a3262e');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.beginPath();
          ctx.arc(bx - 3.5, by - 4, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'rainbow') {
        // Luminous pearlescent pastel-rainbow magic fairy berry!
        const rg = ctx.createLinearGradient(-18, -18, 18, 18);
        rg.addColorStop(0, '#ff9eb5');
        rg.addColorStop(0.28, '#ffe27c');
        rg.addColorStop(0.55, '#8ee8b8');
        rg.addColorStop(0.78, '#8ad2ff');
        rg.addColorStop(1, '#c998ff');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 2, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Twinkling white star emblem on the berry
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 10 : 3.5;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, 2 + Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, 2 + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        // Little golden crown leaf on top
        ctx.fillStyle = '#84d482';
        ctx.beginPath();
        ctx.ellipse(-5, -16, 7, 3.5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(5, -16, 7, 3.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id === 'honey') {
        // Sparkling golden honey drop (from butterfly event!)
        const hg = ctx.createRadialGradient(-3, 2, 2, 0, 4, 18);
        hg.addColorStop(0, '#fff7b2');
        hg.addColorStop(0.6, '#f8be34');
        hg.addColorStop(1, '#d68214');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(16, -2, 16, 18, 0, 18);
        ctx.bezierCurveTo(-16, 18, -16, -2, 0, -18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-5, 4, 3, 5.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'moonleaf') {
        // Luminous glowing mint-cyan moonlight herb leaf
        const mg = ctx.createLinearGradient(-16, -12, 16, 12);
        mg.addColorStop(0, '#d8fffb');
        mg.addColorStop(0.55, '#6edcd2');
        mg.addColorStop(1, '#3b9ea6');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(-20, 4);
        ctx.quadraticCurveTo(0, -20, 20, -2);
        ctx.quadraticCurveTo(2, 20, -20, 4);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawIngredientStations(ctx) {
      for (const st of this.sim.stations) {
        const bounceScale = 1 + Math.sin(st.bounce * Math.PI) * 0.22;
        const regrowScale = 0.72 + st.regrow * 0.28;
        const pulse = 1 + Math.sin(this.sim.time * 2.2 + st.x * 0.03) * 0.035;

        ctx.save();
        ctx.translate(st.x, st.y);

        // Cozy natural leaf coaster beneath each ingredient pile
        ctx.fillStyle = 'rgba(54, 78, 36, 0.58)';
        ctx.strokeStyle = 'rgba(45, 33, 24, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 14, 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Gentle magical aura on rainbow berry & subtle highlight on hover
        if (st.id === 'rainbow' || st.hover > 0.1) {
          const hg = ctx.createRadialGradient(0, 0, 6, 0, 0, 40);
          hg.addColorStop(0, st.id === 'rainbow' ? 'rgba(220,185,255,0.45)' : 'rgba(255,244,186,0.38)');
          hg.addColorStop(1, 'rgba(255,240,180,0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(0, 0, 40, 0, Math.PI * 2);
          ctx.fill();
        }

        // Back pile piece (makes it clearly look like an abundant foraging pile!)
        ctx.save();
        ctx.translate(-11, 5);
        ctx.scale(0.76, 0.76);
        ctx.rotate(-0.22);
        this._drawIngredientArt(ctx, st.id);
        ctx.restore();

        ctx.save();
        ctx.translate(12, 6);
        ctx.scale(0.74, 0.74);
        ctx.rotate(0.24);
        this._drawIngredientArt(ctx, st.id);
        ctx.restore();

        // Main hero front piece
        ctx.save();
        ctx.scale(bounceScale * regrowScale * pulse, bounceScale * regrowScale * pulse);
        this._drawIngredientArt(ctx, st.id);
        ctx.restore();

        ctx.restore();
      }
    }

    _drawSteamAndFloatingBubbles(ctx) {
      // Painterly curling ribbon wisps rising above cauldron (iconic silhouette of m01.jpg!)
      const soup = this.sim.soup;
      const heatAlpha = 0.24 + soup.heat * 0.22;
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const baseX = 435 + i * 110;
        const baseY = this.sim.getSoupCenterY() - 52;
        const phase = this.sim.time * 1.15 + i * 1.7;
        const wispH = 145 + soup.heat * 75 + (i === 1 || i === 2 ? 45 : 0);
        const wGrad = ctx.createLinearGradient(baseX, baseY, baseX + this.sim.wind * 50, baseY - wispH);
        wGrad.addColorStop(0, `rgba(255, 250, 236, ${heatAlpha})`);
        wGrad.addColorStop(0.55, `rgba(255, 248, 232, ${heatAlpha * 0.55})`);
        wGrad.addColorStop(1, 'rgba(255, 248, 232, 0)');
        ctx.strokeStyle = wGrad;
        ctx.lineWidth = 22 + soup.heat * 14;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.bezierCurveTo(
          baseX + Math.sin(phase) * 34 + this.sim.wind * 18, baseY - wispH * 0.35,
          baseX - Math.cos(phase * 0.9) * 38 + this.sim.wind * 38, baseY - wispH * 0.72,
          baseX + Math.sin(phase * 0.7) * 26 + this.sim.wind * 56, baseY - wispH
        );
        ctx.stroke();
      }
      ctx.restore();

      // Soft billowing watercolor steam clouds
      for (const st of soup.steam) {
        const g = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, st.r * 1.18);
        g.addColorStop(0, rgb(st.tint, st.alpha * 1.35));
        g.addColorStop(0.55, rgb(st.tint, st.alpha * 0.62));
        g.addColorStop(1, rgb(st.tint, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r * 1.18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Giant iridescent floating bubbles (tappable!)
      for (const fb of this.sim.floatingBubbles) {
        ctx.save();
        ctx.translate(fb.x, fb.y);
        const bg = ctx.createRadialGradient(-fb.r * 0.3, -fb.r * 0.3, 2, 0, 0, fb.r);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
        bg.addColorStop(0.55, rgb(fb.color, 0.28));
        bg.addColorStop(0.85, 'rgba(210, 185, 255, 0.42)');
        bg.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, fb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Glossy window highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(-fb.r * 0.34, -fb.r * 0.34, fb.r * 0.28, fb.r * 0.16, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawClothAndServedBowls(ctx) {
      // Folded gingham cloth napkin right beside Bear (direct visual detail from m01.jpg!)
      ctx.save();
      ctx.translate(514, 738);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(25, 28, 16, 0.25)';
      ctx.beginPath();
      ctx.ellipse(2, 18, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#eee3cc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-48, 8);
      ctx.lineTo(-26, -18);
      ctx.lineTo(48, -10);
      ctx.lineTo(30, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle blue-grey plaid stripes on napkin
      ctx.strokeStyle = 'rgba(110, 138, 152, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, -4);
      ctx.lineTo(38, 4);
      ctx.moveTo(-10, -16);
      ctx.lineTo(-22, 12);
      ctx.moveTo(16, -13);
      ctx.lineTo(4, 15);
      ctx.stroke();
      ctx.restore();

      // Persistent miniature painted soup bowls lined up along the mossy foreground edge!
      for (const sb of this.sim.servedBowls) {
        if (sb.scale <= 0.02) continue;
        ctx.save();
        ctx.translate(sb.x, sb.y);
        ctx.scale(sb.scale * 0.52, sb.scale * 0.52);

        // Shadow
        ctx.fillStyle = 'rgba(28, 30, 16, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 18, 30, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mini painted bowl body
        ctx.fillStyle = sb.bowlColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -4, 30, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rim & preserved soup color inside!
        ctx.fillStyle = sb.bowlTrim;
        ctx.beginPath();
        ctx.ellipse(0, -4, 30, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = rgb(sb.soupColor);
        ctx.beginPath();
        ctx.ellipse(0, -3, 25, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        if (sb.rainbowPower > 0.3) {
          ctx.strokeStyle = 'rgba(255, 240, 255, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, -3, 10, 0, Math.PI * 1.6);
          ctx.stroke();
        }
        // Mini garnish dots
        sb.garnish.forEach((gn, gi) => {
          ctx.fillStyle = rgb(gn.color);
          ctx.beginPath();
          ctx.arc(-7 + gi * 13, -3 + (gi % 2) * 2, 4, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
    }

    _drawGuests(ctx) {
      // Draw sorted slightly by y so depth overlap is crisp
      const ordered = this.sim.guests.slice().sort((a, b) => a.y - b.y);
      for (const g of ordered) {
        this._drawAnimalGuest(ctx, g);
      }
    }

    _drawAnimalGuest(ctx, g) {
      const seat = SEATS[g.seatIndex];
      const t = this.sim.time;
      const breath = Math.sin(g.breathPhase) * 2.2;
      const bounce = g.hopY - Math.sin(g.petBounce * Math.PI) * 10;
      const facing = g.facing;

      ctx.save();
      ctx.translate(g.x, g.y + bounce);
      // Warm prominent picture-book scale matching the foreground animals in m01.jpg!
      const animalScale = g.species === 'bunny' ? 1.24 : g.species === 'fox' ? 1.22 : 1.18;
      ctx.scale(animalScale, animalScale);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(30, 34, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 62 - bounce * 0.35, 58, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flip horizontally by facing (+1 right, -1 left)
      ctx.save();
      ctx.scale(facing, 1);

      const sp = g.species;
      const furMain = {
        bunny: '#d8be9e',
        bear: '#b68356',
        fox: '#e6833c',
        cat: '#f2e4cf',
        hedgehog: '#876347'
      }[sp];
      const furLight = {
        bunny: '#f3e5cf',
        bear: '#e0b88c',
        fox: '#fff2dc',
        cat: '#fff9ef',
        hedgehog: '#e8d4b8'
      }[sp];
      const furDark = {
        bunny: '#a68b6c',
        bear: '#7c5230',
        fox: '#b85620',
        cat: '#d99b68',
        hedgehog: '#593d28'
      }[sp];

      // --- TAIL (behind body) ---
      const tailWagAngle = Math.sin(t * (4 + g.tailWag * 8)) * (0.08 + g.tailWag * 0.25) + (g.emotion === 'surprised' ? 0.25 : 0);
      ctx.save();
      if (sp === 'fox') {
        // Huge fluffy white-tipped fox tail (exact icon from m01.jpg!)
        ctx.translate(-34, 28);
        ctx.rotate(tailWagAngle);
        const tailScale = g.emotion === 'surprised' ? 1.18 : 1.0;
        ctx.scale(tailScale, tailScale);
        ctx.fillStyle = furMain;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.bezierCurveTo(-56, 22, -74, -44, -34, -68);
        ctx.bezierCurveTo(-8, -56, -4, -18, 12, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Creamy white fluffy tail tip
        ctx.fillStyle = '#fff7e8';
        ctx.beginPath();
        ctx.moveTo(-46, -24);
        ctx.bezierCurveTo(-58, -46, -44, -64, -34, -68);
        ctx.bezierCurveTo(-18, -56, -18, -36, -24, -22);
        ctx.quadraticCurveTo(-36, -30, -46, -24);
        ctx.fill();
        ctx.stroke();
      } else if (sp === 'bunny') {
        // Fluffy cotton-puff bunny tail
        ctx.translate(-46, 36);
        ctx.fillStyle = '#f8f0e2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (sp === 'cat') {
        // Graceful curling cat tail
        ctx.translate(-36, 32);
        ctx.rotate(tailWagAngle);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-40, 2, -48, -48, -22, -56);
        ctx.stroke();
        ctx.strokeStyle = furDark;
        ctx.lineWidth = 10;
        ctx.stroke();
      } else if (sp === 'hedgehog') {
        // Cozy scalloped quill cloak behind hedgehog
        ctx.fillStyle = '#6c4d35';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-10, -8, 56, Math.PI * 0.48, Math.PI * 1.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // --- PLUMP SEATED BODY ---
      ctx.save();
      ctx.fillStyle = furMain;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-4, 24 + breath * 0.4, 42, 44, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft warm light tummy patch
      ctx.fillStyle = furLight;
      ctx.beginPath();
      ctx.ellipse(8, 28 + breath * 0.4, 24, 30, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Cute seated feet
      ctx.fillStyle = sp === 'fox' ? '#5c3c28' : furLight;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-18, 58, 17, 10, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(16, 59, 18, 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // --- KNITTED SCARF (exact storybook charm of m01.jpg!) ---
      this._drawKnittedScarf(ctx, g.profile, breath);

      // --- HEAD & ARTICULATED EARS ---
      ctx.save();
      ctx.translate(4, -36 + breath);
      ctx.rotate(g.headTilt + (g.emotion === 'sleepy' ? Math.sin(t * 1.6) * 0.08 : 0));

      const earWig = Math.sin(t * 14) * g.earWiggle * 0.16;

      if (sp === 'bunny') {
        // Long fuzzy bunny ears
        for (const [ex, ey, rot] of [[-24, -26, -0.68 + earWig], [-6, -34, -0.18 - earWig]]) {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(rot);
          ctx.fillStyle = furMain;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, -24, 13, 34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#efc0b6';
          ctx.beginPath();
          ctx.ellipse(1, -24, 6.5, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (sp === 'bear') {
        // Round fuzzy bear ears
        for (const [ex, ey] of [[-28, -32], [18, -34]]) {
          ctx.fillStyle = furMain;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(ex, ey, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = furLight;
          ctx.beginPath();
          ctx.arc(ex + 1, ey + 1, 8.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sp === 'fox' || sp === 'cat') {
        // Pointed woodland fox / cat ears
        for (const [ex, ey, rot] of [[-24, -26, -0.25 + earWig], [16, -28, 0.2 - earWig]]) {
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(rot);
          ctx.fillStyle = furMain;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, 6);
          ctx.lineTo(0, -30);
          ctx.lineTo(14, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Dark ear tip for fox / soft pink inside
          ctx.fillStyle = sp === 'fox' ? '#fff0d8' : '#f2bcc2';
          ctx.beginPath();
          ctx.moveTo(-7, 2);
          ctx.lineTo(0, -17);
          ctx.lineTo(7, 2);
          ctx.closePath();
          ctx.fill();
          if (sp === 'fox') {
            ctx.fillStyle = '#473024';
            ctx.beginPath();
            ctx.moveTo(-5, -18);
            ctx.lineTo(0, -30);
            ctx.lineTo(5, -18);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      } else if (sp === 'hedgehog') {
        for (const [ex, ey] of [[-22, -26], [14, -28]]) {
          ctx.fillStyle = furLight;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(ex, ey, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Main Head shape
      const headGrad = ctx.createRadialGradient(8, -8, 6, 0, 0, 46);
      headGrad.addColorStop(0, furLight);
      headGrad.addColorStop(0.65, furMain);
      headGrad.addColorStop(1, furDark);
      ctx.fillStyle = sp === 'hedgehog' ? furLight : headGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Species-specific cheek/muzzle markings
      if (sp === 'fox') {
        ctx.fillStyle = '#fff5e4';
        ctx.beginPath();
        ctx.moveTo(-14, 8);
        ctx.quadraticCurveTo(10, -4, 42, 2);
        ctx.quadraticCurveTo(32, 34, -8, 30);
        ctx.closePath();
        ctx.fill();
      } else if (sp === 'bear') {
        ctx.fillStyle = '#f0cfa6';
        ctx.beginPath();
        ctx.ellipse(22, 8, 17, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (sp === 'cat') {
        // Cute apricot tabby forehead patch
        ctx.fillStyle = '#dfa06e';
        ctx.beginPath();
        ctx.ellipse(-10, -24, 18, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rosy watercolor cheeks (extra rosy when hot or delighted!)
      const blushAlpha = g.emotion === 'hot' ? 0.68 : g.emotion === 'joy' || g.emotion === 'satisfied' ? 0.48 : 0.28;
      ctx.fillStyle = `rgba(238, 118, 112, ${blushAlpha})`;
      ctx.beginPath();
      ctx.ellipse(8, 13, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // --- EXPRESSIVE EYES (track dragged ingredient/ladle + clear emotions!) ---
      const dxGaze = (this.sim.gaze.x - g.x) * facing;
      const dyGaze = this.sim.gaze.y - (g.y - 36);
      const gazeAngle = Math.atan2(dyGaze, dxGaze);
      const pupilDx = Math.cos(gazeAngle) * 2.2;
      const pupilDy = Math.sin(gazeAngle) * 2.0;
      const isBlinking = g.blinkProgress > 0.3 && g.blinkProgress < Math.PI - 0.3;

      const eyePos = [[8, -4], [28, -4]];
      for (const [ex, ey] of eyePos) {
        if (g.emotion === 'satisfied' || g.emotion === 'joy' || isBlinking) {
          // Happy curved smiling eyes!
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ex, ey + 2, 6.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        } else if (g.emotion === 'sleepy') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(ex, ey, 6, 0.15, Math.PI - 0.15);
          ctx.stroke();
        } else {
          // Glossy storybook eyes
          const eyeR = g.emotion === 'surprised' || g.emotion === 'hot' || g.emotion === 'awe' ? 8.2 : 6.6;
          ctx.fillStyle = '#241812';
          ctx.beginPath();
          ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();

          // Twin bright specular sparkles (or twinkling star in 'awe' / 'eager'!)
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 2 + pupilDx * 0.4, ey - 2.4 + pupilDy * 0.4, eyeR * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ex + 2.4, ey + 2.2, eyeR * 0.18, 0, Math.PI * 2);
          ctx.fill();

          // Shimmering tear-of-joy drop in 'awe'!
          if (g.emotion === 'awe') {
            ctx.fillStyle = 'rgba(176, 232, 255, 0.88)';
            ctx.beginPath();
            ctx.arc(ex - 3, ey + eyeR + 1, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Cute furrowed brows in 'pout' (grumpy!)
          if (g.emotion === 'pout') {
            ctx.strokeStyle = INK;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(ex - 7, ey - 10);
            ctx.lineTo(ex + 6, ey - 6);
            ctx.stroke();
          }
        }
      }

      // Cute nose & expressive mouth
      ctx.fillStyle = sp === 'bunny' ? '#d88284' : '#3a241b';
      ctx.beginPath();
      ctx.ellipse(27, 5, 5.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      if (g.emotion === 'hot') {
        // Little round blowing "o" mouth ("fuh-fuh!")
        ctx.fillStyle = '#e58888';
        ctx.beginPath();
        ctx.arc(24, 15, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (g.emotion === 'pout') {
        // Cute downturned grumpy pout!
        ctx.beginPath();
        ctx.arc(22, 18, 6.5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (g.emotion === 'joy' || g.emotion === 'surprised' || g.emotion === 'eager') {
        // Open happy smile!
        ctx.fillStyle = '#e88b8c';
        ctx.beginPath();
        ctx.arc(22, 13, 6.5, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Gentle warm storybook smile
        ctx.beginPath();
        ctx.moveTo(16, 13);
        ctx.quadraticCurveTo(22, 18, 28, 13);
        ctx.stroke();
      }

      // Delicate whiskers for bunny & cat
      if (sp === 'bunny' || sp === 'cat') {
        ctx.strokeStyle = 'rgba(45, 33, 24, 0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(34, 8);
        ctx.lineTo(48, 5);
        ctx.moveTo(34, 12);
        ctx.lineTo(48, 14);
        ctx.stroke();
      }

      ctx.restore(); // end head

      // --- BOWL HELD BY ANIMAL & CONNECTED COZY ARMS/PAWS ---
      const bxLocal = (seat.bowlDx / animalScale) * facing;
      const byLocal = (seat.bowlDy / animalScale) + breath * 0.5;
      const bowlLift = g.emotion === 'awe' ? -10 : g.emotion === 'eager' ? -6 : 0;

      // Cozy back arm connecting shoulder to bowl!
      if (g.emotion !== 'hot' && g.emotion !== 'pout') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 17;
        ctx.beginPath();
        ctx.moveTo(14, 14);
        ctx.quadraticCurveTo(bxLocal * 0.55, byLocal + bowlLift + 12, bxLocal - 20, byLocal + bowlLift + 4);
        ctx.stroke();
        ctx.strokeStyle = furMain;
        ctx.lineWidth = 11.5;
        ctx.stroke();
      }

      // Draw animal's held ceramic/wooden bowl
      this._drawHeldBowl(ctx, bxLocal, byLocal + bowlLift, g);

      // Animated paws (holding bowl, or fanning mouth if 'hot', or rubbing tummy if 'satisfied', or waving in 'joy'!)
      ctx.fillStyle = sp === 'fox' ? '#5c3c28' : furMain;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      if (g.emotion === 'hot') {
        // Rapidly fanning paws in front of mouth!
        const fan = Math.sin(t * 24) * 14;
        ctx.beginPath();
        ctx.ellipse(38, -8 + fan, 11, 8, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(46, 2 - fan, 11, 8, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (g.emotion === 'satisfied') {
        // One paw lovingly rubbing round tummy!
        const rubX = Math.cos(t * 6) * 7;
        const rubY = Math.sin(t * 6) * 5;
        ctx.beginPath();
        ctx.ellipse(16 + rubX, 26 + rubY, 12, 9, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Other paw steadying bowl
        ctx.beginPath();
        ctx.ellipse(bxLocal - 22, byLocal + 6, 11, 8, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (g.emotion === 'pout') {
        // Crossed little pouty paws!
        ctx.beginPath();
        ctx.ellipse(18, 12, 13, 8, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(26, 16, 13, 8, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Front rounded arm + paw holding bowl warmly
        const joyWave = g.emotion === 'joy' ? Math.sin(t * 14) * 5 : 0;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(4, 22);
        ctx.quadraticCurveTo(bxLocal * 0.48, byLocal + bowlLift + 22, bxLocal - 8, byLocal + bowlLift + 13 + joyWave * 0.4);
        ctx.stroke();
        ctx.strokeStyle = furMain;
        ctx.lineWidth = 10.5;
        ctx.stroke();

        ctx.fillStyle = sp === 'fox' ? '#5c3c28' : furMain;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(bxLocal - 22, byLocal + bowlLift + 4 - joyWave, 10.5, 7.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(bxLocal - 6, byLocal + bowlLift + 13 + joyWave * 0.4, 10.5, 7.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore(); // end facing flip

      // --- EXPRESSIVE EMOTION PARTICLES (stars, hearts, music notes, cool-air puffs, grumpy puff cloud!) ---
      for (const ep of g.emotionParticles) {
        ctx.save();
        ctx.translate(ep.x - g.x, ep.y - (g.y + bounce));
        ctx.globalAlpha = ep.alpha;
        if (ep.kind === 'heart') {
          ctx.fillStyle = '#f27988';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          const s = ep.size * 0.55;
          ctx.beginPath();
          ctx.moveTo(0, s);
          ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.8, -s * 1.4, 0, -s * 0.45);
          ctx.bezierCurveTo(s * 0.8, -s * 1.4, s * 1.4, -s * 0.2, 0, s);
          ctx.fill();
          ctx.stroke();
        } else if (ep.kind === 'star' || ep.kind === 'sparkle') {
          ctx.fillStyle = ep.kind === 'sparkle' ? '#c8f0ff' : '#ffe272';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? ep.size * 0.72 : ep.size * 0.32;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (ep.kind === 'music') {
          ctx.fillStyle = '#ffcf5c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(-3, 5, 5, 4, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(1, 4);
          ctx.lineTo(1, -11);
          ctx.lineTo(10, -8);
          ctx.stroke();
        } else if (ep.kind === 'puff') {
          // Cute white cool-air puff ring ("fuh!")
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, ep.size * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ep.kind === 'pout') {
          // Tiny comic grumpy storm puff!
          ctx.fillStyle = 'rgba(130, 124, 138, 0.88)';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(-6, 0, 7, 0, Math.PI * 2);
          ctx.arc(4, -3, 8, 0, Math.PI * 2);
          ctx.arc(10, 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    _drawKnittedScarf(ctx, profile, breath) {
      const flutter = Math.sin(this.sim.time * 2.8) * 3 + this.sim.wind * 10;
      ctx.save();
      ctx.translate(0, -3 + breath * 0.7);
      ctx.fillStyle = profile.scarfColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;

      // Dangling scarf tail
      ctx.beginPath();
      ctx.moveTo(-24, 6);
      ctx.quadraticCurveTo(-36 - flutter * 0.4, 28, -46 - flutter, 44);
      ctx.lineTo(-26 - flutter * 0.8, 48);
      ctx.quadraticCurveTo(-18 - flutter * 0.3, 28, -10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main cozy collar wrap
      ctx.beginPath();
      ctx.roundRect(-34, -8, 66, 22, 11);
      ctx.fill();
      ctx.stroke();

      // Pattern accents (acorns, ribs, snowflakes, stripes, dots)
      ctx.strokeStyle = profile.scarfAccent;
      ctx.fillStyle = profile.scarfAccent;
      ctx.lineWidth = 2;
      if (profile.scarfPattern === 'rib') {
        for (let sx = -24; sx <= 22; sx += 11) {
          ctx.beginPath();
          ctx.moveTo(sx, -6);
          ctx.lineTo(sx - 2, 12);
          ctx.stroke();
        }
      } else if (profile.scarfPattern === 'snowflake') {
        for (const sx of [-16, 4, 22]) {
          ctx.beginPath();
          ctx.moveTo(sx - 4, 3);
          ctx.lineTo(sx + 4, 3);
          ctx.moveTo(sx, -1);
          ctx.lineTo(sx, 7);
          ctx.stroke();
        }
      } else {
        for (const sx of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.arc(sx, 3, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawHeldBowl(ctx, x, y, g) {
      ctx.save();
      ctx.translate(x, y);

      // Bowl body
      ctx.fillStyle = g.profile.bowlColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -2, 31, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute decorative dots/motifs on ceramic bowl
      ctx.fillStyle = g.profile.bowlTrim;
      ctx.beginPath();
      ctx.arc(-12, 12, 3.2, 0, Math.PI * 2);
      ctx.arc(0, 16, 3.6, 0, Math.PI * 2);
      ctx.arc(12, 12, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Bowl rim & dark interior
      ctx.fillStyle = g.profile.bowlTrim;
      ctx.beginPath();
      ctx.ellipse(0, -2, 31, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4e3c2e';
      ctx.beginPath();
      ctx.ellipse(0, -1, 26, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Live soup filling inside the animal's bowl!
      if (g.bowlFill > 0.02 && g.bowlSoup) {
        const sc = g.bowlSoup;
        const f = clamp(g.bowlFill, 0, 1);
        ctx.fillStyle = rgb(sc.color);
        ctx.beginPath();
        ctx.ellipse(0, 1 - f * 2.5, 25 * (0.55 + f * 0.45), 8 * (0.55 + f * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();

        if (sc.rainbowPower > 0.3) {
          ctx.strokeStyle = 'rgba(255, 245, 255, 0.72)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, -1, 10, 0, Math.PI * 1.5);
          ctx.stroke();
        }
        // Mini floating garnish bits in their bowl!
        sc.garnish.forEach((gn, idx) => {
          ctx.fillStyle = rgb(gn.color);
          ctx.beginPath();
          ctx.arc(-8 + idx * 8, -1 + (idx % 2) * 2, 3.8, 0, Math.PI * 2);
          ctx.fill();
        });

        // Rising mini steam curls when bowl soup is warm!
        if (sc.heat > 0.45) {
          const steamStrength = clamp((sc.heat - 0.35) * 1.3, 0.2, 0.9);
          ctx.strokeStyle = `rgba(255, 250, 236, ${0.48 * steamStrength})`;
          ctx.lineWidth = 2.5;
          for (let s = 0; s < 2; s++) {
            const ox = -7 + s * 14;
            const sy = -10 - ((this.sim.time * 22 + s * 14) % 28);
            ctx.beginPath();
            ctx.moveTo(ox, sy + 12);
            ctx.quadraticCurveTo(ox + Math.sin(this.sim.time * 4 + s) * 6, sy + 5, ox, sy);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }

    _drawLadleAndPour(ctx) {
      const ladle = this.sim.ladle;

      // 1. Stretchy melted golden cheese strand pulling from soup to lifted ladle!
      if (ladle.cheeseStrand.active) {
        const ax = ladle.cheeseStrand.anchorX;
        const ay = ladle.cheeseStrand.anchorY;
        const bx = ladle.x;
        const by = ladle.y + 8;
        const midX = (ax + bx) * 0.5;
        const sag = 24 + ladle.cheeseStrand.stretch * 0.16;
        const midY = (ay + by) * 0.5 + sag;
        const thickness = clamp(12 - ladle.cheeseStrand.stretch * 0.04, 2.5, 11);

        ctx.save();
        ctx.strokeStyle = '#f8c83c';
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(midX, midY, bx, by);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 248, 198, 0.8)';
        ctx.lineWidth = Math.max(1.5, thickness * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Continuous pouring liquid stream droplets!
      if (ladle.pourStreams.length > 0) {
        for (const ps of ladle.pourStreams) {
          const px = lerp(ps.x, ps.targetX, ps.t);
          const py = lerp(ps.y, ps.targetY, ps.t * ps.t);
          ctx.fillStyle = rgb(ps.color, 0.92);
          ctx.beginPath();
          ctx.ellipse(px, py, ps.size * 0.72, ps.size * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 252, 238, 0.55)';
          ctx.beginPath();
          ctx.arc(px - ps.size * 0.22, py - ps.size * 0.25, ps.size * 0.26, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Carved Wooden Ladle
      ctx.save();
      ctx.translate(ladle.x, ladle.y);
      ctx.rotate(ladle.angle);

      // Gentle glowing highlight halo when resting so a 5yo sees it's grabbable!
      if (!ladle.dragging && !ladle.pourTarget) {
        const pulse = 0.22 + 0.14 * Math.sin(this.sim.time * 2.8);
        const lg = ctx.createRadialGradient(0, 0, 8, 0, 0, 44);
        lg.addColorStop(0, `rgba(255, 238, 168, ${pulse})`);
        lg.addColorStop(1, 'rgba(255, 238, 168, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wooden handle extending upward-right
      const handleGrad = ctx.createLinearGradient(0, -10, 128, -96);
      handleGrad.addColorStop(0, '#a86e3e');
      handleGrad.addColorStop(0.55, '#c98c54');
      handleGrad.addColorStop(1, '#8c582e');
      ctx.fillStyle = handleGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(14, -6);
      ctx.quadraticCurveTo(68, -42, 126, -84);
      ctx.quadraticCurveTo(136, -88, 134, -76);
      ctx.quadraticCurveTo(78, -32, 22, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carved wooden spoon bowl
      const cupGrad = ctx.createRadialGradient(-6, 8, 4, 0, 6, 32);
      cupGrad.addColorStop(0, '#c68852');
      cupGrad.addColorStop(0.7, '#965d30');
      cupGrad.addColorStop(1, '#6c3f1e');
      ctx.fillStyle = cupGrad;
      ctx.beginPath();
      ctx.ellipse(0, 6, 28, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner ladle rim
      ctx.fillStyle = '#5c361a';
      ctx.beginPath();
      ctx.ellipse(0, 1, 23, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live scooped soup inside ladle!
      if (ladle.scoop) {
        ctx.fillStyle = rgb(ladle.scoop.color);
        ctx.beginPath();
        ctx.ellipse(0, 2, 21, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        if (ladle.scoop.rainbowPower > 0.3) {
          ctx.strokeStyle = 'rgba(255, 245, 255, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 2, 9, 0, Math.PI * 1.5);
          ctx.stroke();
        }
        if (ladle.scoop.garnish.length > 0) {
          ctx.fillStyle = rgb(ladle.scoop.garnish[0].color);
          ctx.beginPath();
          ctx.arc(-4, 2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawFlyingAndDraggedItems(ctx) {
      // Hopping / arcing ingredients from tap or butterfly
      for (const f of this.sim.flyingItems) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(1.12, 1.12);
        this._drawIngredientArt(ctx, f.spec.id);
        ctx.restore();
      }

      // Actively dragged ingredient under child's finger
      if (this.sim.drag && this.sim.drag.type === 'ingredient') {
        const d = this.sim.drag;
        ctx.save();
        ctx.translate(d.x, d.y);
        // Subtle drop shadow + sparkle ring
        ctx.fillStyle = 'rgba(255, 244, 186, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.scale(1.24, 1.24);
        ctx.rotate(Math.sin(this.sim.time * 8) * 0.12);
        this._drawIngredientArt(ctx, d.spec.id);
        ctx.restore();
      }
    }

    _drawButterflies(ctx) {
      for (const bf of this.sim.butterflies) {
        ctx.save();
        ctx.translate(bf.x, bf.y);
        const flap = 0.35 + Math.abs(Math.sin(bf.wingPhase)) * 0.85;
        // Soft magical glow
        const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        bg.addColorStop(0, 'rgba(255, 246, 184, 0.65)');
        bg.addColorStop(1, 'rgba(255, 246, 184, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();

        // Wings
        ctx.fillStyle = bf.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.save();
        ctx.scale(1, flap);
        ctx.beginPath();
        ctx.ellipse(-10, -8, 13, 9, -0.4, 0, Math.PI * 2);
        ctx.ellipse(10, -8, 13, 9, 0.4, 0, Math.PI * 2);
        ctx.ellipse(-8, 6, 9, 7, 0.3, 0, Math.PI * 2);
        ctx.ellipse(8, 6, 9, 7, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Carried magical honey drop or moonlight leaf!
        if (bf.carrying) {
          ctx.save();
          ctx.translate(0, 18);
          ctx.scale(0.68, 0.68);
          this._drawIngredientArt(ctx, bf.carrying);
          ctx.restore();
        }
        ctx.restore();
      }
    }

    _drawLeaves(ctx) {
      for (const lf of this.sim.leaves) {
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.rot);
        ctx.fillStyle = lf.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.size, lf.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawFirefliesAndSparkles(ctx, atmo) {
      // Glowing golden fireflies drifting everywhere (signature magic of m01.jpg!)
      const ffBoost = 0.72 + atmo.night * 0.45;
      for (const ff of this.sim.fireflies) {
        const pulse = 0.45 + 0.55 * Math.sin(ff.phase);
        const alpha = pulse * ffBoost * clamp(ff.life, 0, 1);
        const r = ff.size * (2.6 + pulse * 1.8);
        const g = ctx.createRadialGradient(ff.x, ff.y, 0.5, ff.x, ff.y, r);
        if (ff.hue === 'mint') {
          g.addColorStop(0, `rgba(235, 255, 245, ${alpha})`);
          g.addColorStop(0.4, `rgba(148, 244, 212, ${alpha * 0.55})`);
          g.addColorStop(1, 'rgba(148, 244, 212, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 252, 214, ${alpha})`);
          g.addColorStop(0.4, `rgba(255, 214, 102, ${alpha * 0.55})`);
          g.addColorStop(1, 'rgba(255, 196, 72, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Splash drops & star sparkles
      for (const sp of this.sim.sparkles) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.globalAlpha = sp.alpha;
        if (sp.isDrop) {
          ctx.fillStyle = rgb(sp.color);
          ctx.beginPath();
          ctx.arc(0, 0, sp.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const tw = 0.65 + 0.35 * Math.sin(sp.twinkle);
          ctx.fillStyle = rgb(sp.color);
          ctx.beginPath();
          const s = sp.size * tw;
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s, 0);
          ctx.quadraticCurveTo(s * 0.2, s * 0.2, 0, s);
          ctx.quadraticCurveTo(-s * 0.2, s * 0.2, -s, 0);
          ctx.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawStorybookFinish(ctx, atmo) {
      const v = this.view;
      // Subtle watercolor paper grain texture across entire scene
      if (this.paperPattern) {
        ctx.save();
        ctx.globalAlpha = 0.055;
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = this.paperPattern;
        ctx.fillRect(v.minX, v.minY, v.maxX - v.minX, v.maxY - v.minY);
        ctx.restore();
      }

      // Soft cozy forest-edge vignette
      const vig = ctx.createRadialGradient(600, 410, 390, 600, 410, 790);
      vig.addColorStop(0, 'rgba(20, 16, 12, 0)');
      vig.addColorStop(1, `rgba(22, 18, 14, ${0.28 + atmo.night * 0.16})`);
      ctx.fillStyle = vig;
      ctx.fillRect(v.minX, v.minY, v.maxX - v.minX, v.maxY - v.minY);
    }
  }

  global.MagicSoupRenderer = MagicSoupRenderer;
})(window);

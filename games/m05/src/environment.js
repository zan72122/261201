(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});
  const U = ED.Utils;

  const WORLD_W = 1440;
  const WORLD_H = 960;

  class Environment {
    constructor() {
      this.w = WORLD_W;
      this.h = WORLD_H;

      // Pre-rendered offscreen watercolor layers for 60fps performance
      this.paperCanvas = U.createPaperCanvas(256);
      this.bgCanvas = this._buildBackgroundLayer();
      this.nestBackCanvas = this._buildNestBackLayer();
      this.nestFrontCanvas = this._buildNestFrontLayer();

      // Atmospheric bokeh orbs (like upper-right glowing orbs in m05.jpg)
      this.bokeh = [];
      const rng = U.createRng(4042);
      for (let i = 0; i < 22; i++) {
        this.bokeh.push({
          x: U.randRange(160, 1380, rng),
          y: U.randRange(40, 520, rng),
          r: U.randRange(8, 34, rng),
          phase: rng() * Math.PI * 2,
          speedX: U.randRange(-6, 6, rng),
          speedY: U.randRange(-4, 4, rng),
          color: i % 3 === 0 ? '#ffe7b3' : i % 3 === 1 ? '#ffd6c2' : '#fff5d6',
          baseAlpha: U.randRange(0.14, 0.42, rng),
        });
      }

      // Drifting sunlit forest pollen motes
      this.motes = [];
      for (let i = 0; i < 38; i++) {
        this.motes.push({
          x: rng() * WORLD_W,
          y: rng() * WORLD_H,
          r: U.randRange(1.4, 3.6, rng),
          vx: U.randRange(-9, 11, rng),
          vy: U.randRange(-12, -3, rng),
          phase: rng() * Math.PI * 2,
        });
      }

      // Interactive loose feathers around the nest rim (draggable onto eggs!)
      this.draggableFeathers = [
        this._makeLooseFeather(970, 795, 128, 38, 0.34, 'blush'),
        this._makeLooseFeather(1110, 765, 112, 34, -0.18, 'cream'),
        this._makeLooseFeather(210, 725, 122, 36, -0.45, 'blue'),
        this._makeLooseFeather(665, 818, 116, 34, 0.22, 'gold'),
      ];

      // Cracked eggshell planter pots (starts with 1 lavender shell beside guardian dragon just like m05.jpg!)
      this.shellPots = [
        {
          x: 1172,
          y: 685,
          scale: 1.0,
          tilt: 0.14,
          palette: ED.Genetics.EGG_PALETTES.lavender,
          bloom: 0.22, // 0..1 flower growth
          moisture: 0.2,
          seed: 101,
        },
      ];

      // Permanent scattered painted shell shards on nest & moss
      this.shellShards = [];

      // Liquid water soak rings & sprouted wildflowers on mossy ground
      this.soakRings = [];
      this.sproutedFlowers = [];

      // Foreground swaying botanical props
      this.fgPlants = this._buildForegroundPlants();

      // Dynamic World Event Director ("次々と新しいことが起きる")
      this.activeEvent = null; // { type, timer, duration, intensity }
      this.eventCooldown = 11; // First lively event starts quickly!
      this.windRibbons = [];
      this.windLeaves = [];
      this.raindrops = [];
      this.butterflies = [];
      this.sunbeamShift = 0;
      this.dayCycle = 0; // gentle sunlit warmth progression

      // Spawn 1 gentle welcoming butterfly early so clearing immediately breathes
      this.spawnButterfly(false);
    }

    _makeLooseFeather(x, y, len, wid, ang, pal) {
      return {
        id: 'fth_' + Math.random().toString(36).slice(2, 8),
        homeX: x,
        homeY: y,
        x,
        y,
        length: len,
        width: wid,
        angle: ang,
        palette: pal,
        dragging: false,
        swayPhase: Math.random() * Math.PI * 2,
        respawnAlpha: 1,
      };
    }

    _buildBackgroundLayer() {
      const c = document.createElement('canvas');
      c.width = WORLD_W;
      c.height = WORLD_H;
      const ctx = c.getContext('2d');
      const rng = U.createRng(202605);

      // 1. Base warm misty sunlit clearing wash
      const sky = ctx.createRadialGradient(905, 130, 25, 860, 220, 1080);
      sky.addColorStop(0, '#fff7dc');
      sky.addColorStop(0.18, '#f5d9a0');
      sky.addColorStop(0.42, '#b9c09c');
      sky.addColorStop(0.72, '#6f8166');
      sky.addColorStop(1, '#3d4c39');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 2. Distant misty woodland tree silhouettes (depth plane 1)
      const farTrees = [
        [95, 68, 0.25], [220, 44, 0.22], [350, 36, 0.19], [485, 28, 0.16],
        [640, 22, 0.12], [1070, 30, 0.16], [1180, 48, 0.22], [1325, 72, 0.28],
      ];
      for (let i = 0; i < farTrees.length; i++) {
        const [tx, tw, al] = farTrees[i];
        ctx.fillStyle = `rgba(82, 92, 70, ${al})`;
        ctx.beginPath();
        ctx.moveTo(tx - tw * 0.5, 0);
        ctx.quadraticCurveTo(tx - tw * 0.35, 340, tx - tw * 0.65, 650);
        ctx.lineTo(tx + tw * 0.65, 650);
        ctx.quadraticCurveTo(tx + tw * 0.35, 340, tx + tw * 0.45, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Soft watercolor forest canopy clouds
      for (let i = 0; i < 42; i++) {
        const cx = rng() * WORLD_W;
        const cy = U.randRange(-20, 460, rng);
        // Keep central sunlit clearing open around (890, 140)
        const dSun = U.dist(cx, cy, 900, 150);
        if (dSun < 210) continue;
        const rx = U.randRange(75, 200, rng);
        const ry = U.randRange(55, 145, rng);
        const col = i % 3 === 0 ? '#5c6f54' : i % 3 === 1 ? '#798b68' : '#4a5a44';
        U.drawWatercolorBlob(ctx, cx, cy, rx, ry, col, 0.28, 500 + i * 17);
      }

      // 4. Midground gnarled storybook tree trunks extending smoothly into misty mossy floor
      this._drawStorybookTree(ctx, 118, 640, 112, '#6e5c4a', '#4a3d30', 1);
      this._drawStorybookTree(ctx, 1345, 640, 92, '#6a5b4a', '#483c30', -1);

      // Soft misty forest floor transition so trunks root organically into woodland mist
      const mistBand = ctx.createLinearGradient(0, 440, 0, 620);
      mistBand.addColorStop(0, 'rgba(142, 158, 126, 0)');
      mistBand.addColorStop(0.55, 'rgba(136, 150, 114, 0.34)');
      mistBand.addColorStop(1, 'rgba(116, 130, 88, 0)');
      ctx.fillStyle = mistBand;
      ctx.fillRect(0, 440, WORLD_W, 180);

      // 5. Lush mossy clearing ground (y = 520..960)
      const ground = ctx.createRadialGradient(780, 740, 60, 720, 750, 840);
      ground.addColorStop(0, '#d2c28b');
      ground.addColorStop(0.32, '#a7a269');
      ground.addColorStop(0.65, '#6d7b46');
      ground.addColorStop(1, '#3d4b2b');
      ctx.fillStyle = ground;
      ctx.beginPath();
      ctx.moveTo(0, 560);
      ctx.bezierCurveTo(380, 515, 1020, 515, WORLD_W, 565);
      ctx.lineTo(WORLD_W, WORLD_H);
      ctx.lineTo(0, WORLD_H);
      ctx.closePath();
      ctx.fill();

      // Sunlit dappled watercolor patches on clearing floor
      for (let i = 0; i < 26; i++) {
        const gx = U.randRange(40, WORLD_W - 40, rng);
        const gy = U.randRange(570, WORLD_H - 20, rng);
        const rx = U.randRange(65, 180, rng);
        const ry = U.randRange(26, 75, rng);
        const isSun = gx > 780 && gx < 1260 && gy > 620 && gy < 880;
        const col = isSun ? '#e2cfa0' : i % 2 === 0 ? '#5c6b39' : '#859254';
        U.drawWatercolorBlob(ctx, gx, gy, rx, ry, col, isSun ? 0.3 : 0.22, 900 + i * 29);
      }

      // 6. Soft warm vignette glow from sun at top right-center
      const sunBloom = ctx.createRadialGradient(905, 130, 10, 905, 130, 440);
      sunBloom.addColorStop(0, 'rgba(255, 250, 224, 0.72)');
      sunBloom.addColorStop(0.35, 'rgba(252, 224, 162, 0.34)');
      sunBloom.addColorStop(1, 'rgba(252, 220, 150, 0)');
      ctx.fillStyle = sunBloom;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 7. Soft watercolor paper texture baked into background
      const pat = ctx.createPattern(this.paperCanvas, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.restore();
      }

      return c;
    }

    _drawStorybookTree(ctx, baseX, baseY, width, midCol, darkCol, dir) {
      ctx.save();
      const grad = ctx.createLinearGradient(baseX - width, 0, baseX + width, 0);
      grad.addColorStop(0, darkCol);
      grad.addColorStop(0.55, midCol);
      grad.addColorStop(1, darkCol);
      ctx.fillStyle = grad;

      // Trunk
      ctx.beginPath();
      ctx.moveTo(baseX - width * 0.7, baseY);
      ctx.quadraticCurveTo(baseX - width * 0.42, baseY * 0.48, baseX - width * 0.35, 0);
      ctx.lineTo(baseX + width * 0.35, 0);
      ctx.quadraticCurveTo(baseX + width * 0.36, baseY * 0.48, baseX + width * 0.75, baseY);
      ctx.closePath();
      ctx.fill();

      // Reaching bough across upper corner
      ctx.strokeStyle = midCol;
      ctx.lineWidth = width * 0.24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, 175);
      ctx.quadraticCurveTo(baseX + dir * 130, 110, baseX + dir * 270, 25);
      ctx.stroke();

      // Secondary wispy twigs
      ctx.lineWidth = width * 0.08;
      ctx.strokeStyle = darkCol;
      ctx.beginPath();
      ctx.moveTo(baseX + dir * 110, 125);
      ctx.quadraticCurveTo(baseX + dir * 165, 150, baseX + dir * 235, 132);
      ctx.stroke();

      // Delicate hanging leaves on bough
      for (let i = 0; i < 8; i++) {
        const lx = baseX + dir * (70 + i * 32);
        const ly = 135 - i * 11 + Math.sin(i * 1.4) * 18;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 112, 76, 0.72)' : 'rgba(122, 140, 92, 0.65)';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 16, 7, dir * 0.4 + i * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _buildNestBackLayer() {
      const c = document.createElement('canvas');
      c.width = WORLD_W;
      c.height = WORLD_H;
      const ctx = c.getContext('2d');
      const rng = U.createRng(7741);

      const cx = 590;
      const cy = 585;

      // Ground drop shadow under huge woven nest
      ctx.fillStyle = 'rgba(34, 30, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx + 10, cy + 165, 455, 128, 0.02, 0, Math.PI * 2);
      ctx.fill();

      // Golden dry seed-stalks & twigs rising behind the nest (matching m05.jpg!)
      const stalks = [
        [240, 440, 145, 295], [320, 400, 290, 225], [440, 390, 425, 165],
        [520, 390, 510, 185], [645, 395, 695, 185], [760, 420, 845, 250],
      ];
      for (let i = 0; i < stalks.length; i++) {
        const [x0, y0, x1, y1] = stalks[i];
        ctx.strokeStyle = '#6f5133';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) * 0.5 + 12, (y0 + y1) * 0.5, x1, y1);
        ctx.stroke();

        // Dry wheat/seed buds along stalk
        for (let s = 0.45; s <= 0.98; s += 0.11) {
          const sx = U.lerp(x0, x1, s);
          const sy = U.lerp(y0, y1, s);
          ctx.fillStyle = s > 0.7 ? '#dfc492' : '#c29f6d';
          ctx.beginPath();
          ctx.ellipse(sx - 5, sy, 6, 3.2, -0.5, 0, Math.PI * 2);
          ctx.ellipse(sx + 5, sy + 2, 6, 3.2, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Iconic upright feathers fanning behind the 3 eggs (matching assets/m05.jpg!)
      U.drawFeather(ctx, 325, 470, 250, 74, -2.26, 'cream', -0.14, 0.98);
      U.drawFeather(ctx, 515, 475, 195, 58, -1.78, 'blue', 0.1, 0.96);
      U.drawFeather(ctx, 608, 455, 240, 72, -1.62, 'blush', -0.1, 0.98);
      U.drawFeather(ctx, 668, 465, 235, 68, -1.06, 'cream', 0.16, 0.98);
      U.drawFeather(ctx, 250, 520, 210, 62, -2.62, 'blue', -0.12, 0.95);

      // Deep cozy nest interior bowl shadow
      const bowl = ctx.createRadialGradient(cx, cy - 10, 40, cx, cy + 10, 420);
      bowl.addColorStop(0, '#46301d');
      bowl.addColorStop(0.58, '#5d4229');
      bowl.addColorStop(1, '#3d2918');
      ctx.fillStyle = bowl;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 415, 195, 0, 0, Math.PI * 2);
      ctx.fill();

      // Back rim woven twigs
      this._drawTwigCluster(ctx, cx, cy - 22, 410, 155, 110, Math.PI * 1.02, Math.PI * 1.98, rng);

      return c;
    }

    _buildNestFrontLayer() {
      const c = document.createElement('canvas');
      c.width = WORLD_W;
      c.height = WORLD_H;
      const ctx = c.getContext('2d');
      const rng = U.createRng(8821);

      const cx = 590;
      const cy = 590;

      // 1. Cozy inner-front nest lining (tucks snugly around egg bases, zero flat empty gap!)
      this._drawTwigCluster(ctx, cx, cy + 4, 395, 112, 115, 0.08, Math.PI - 0.08, rng);
      this._drawMossTuft(ctx, 480, 632, 95, 34, rng);
      this._drawMossTuft(ctx, 685, 626, 98, 34, rng);
      this._drawMossTuft(ctx, 588, 650, 92, 32, rng);

      // 2. Dense interwoven twigs forming the lush outer basket bowl (matching m05.jpg!)
      this._drawTwigCluster(ctx, cx, cy + 28, 446, 186, 230, -0.18, Math.PI + 0.18, rng);

      // 3. Highlighted golden straw strands across front belly & lip of nest
      for (let i = 0; i < 92; i++) {
        const a0 = U.randRange(0.02, Math.PI - 0.02, rng);
        const span = U.randRange(0.26, 0.72, rng);
        const rScale = U.randRange(0.42, 1.04, rng);
        const x0 = cx + Math.cos(a0) * 432 * rScale;
        const y0 = cy + 16 + Math.sin(a0) * 184 * rScale;
        const x1 = cx + Math.cos(a0 + span) * 432 * rScale;
        const y1 = cy + 16 + Math.sin(a0 + span) * 184 * rScale;
        const mx = (x0 + x1) * 0.5 + U.randRange(-25, 25, rng);
        const my = (y0 + y1) * 0.5 + U.randRange(8, 30, rng);

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.strokeStyle = i % 3 === 0 ? '#ead6ab' : i % 3 === 1 ? '#d1ab74' : '#9e764a';
        ctx.lineWidth = U.randRange(2.2, 5.0, rng);
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = 'rgba(66, 44, 26, 0.42)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // 4. Plush velvety olive-moss cushions tucked organically into the front twigs!
      const mossSpots = [
        [248, 585, 62, 26], [392, 646, 76, 30], [584, 676, 72, 28],
        [778, 644, 74, 30], [925, 582, 58, 25], [335, 736, 68, 26],
        [670, 754, 64, 24],
      ];
      for (let m = 0; m < mossSpots.length; m++) {
        const [mx, my, rx, ry] = mossSpots[m];
        this._drawMossTuft(ctx, mx, my, rx, ry, rng);
      }

      // 5. Iconic foreground feathers tucked around nest rim (exact composition of m05.jpg!)
      U.drawFeather(ctx, 310, 540, 215, 64, 2.74, 'blush', 0.14, 0.98);
      U.drawFeather(ctx, 295, 505, 195, 56, -2.92, 'blue', -0.1, 0.97);
      U.drawFeather(ctx, 385, 655, 200, 58, 2.38, 'blue', 0.12, 0.97);
      U.drawFeather(ctx, 412, 668, 215, 64, 0.72, 'cream', -0.16, 0.98);
      U.drawFeather(ctx, 448, 598, 128, 42, -2.28, 'blush', 0.14, 0.94);
      U.drawFeather(ctx, 710, 610, 145, 46, -0.78, 'blush', -0.12, 0.96);
      U.drawFeather(ctx, 845, 625, 205, 62, 0.72, 'cream', -0.14, 0.98);
      U.drawFeather(ctx, 855, 608, 175, 52, -0.18, 'blue', 0.14, 0.96);

      return c;
    }

    _drawTwigCluster(ctx, cx, cy, rx, ry, count, aStart, aEnd, rng) {
      const colors = ['#4e3521', '#69492e', '#86603d', '#a98153', '#c8a36d', '#dec494'];
      for (let i = 0; i < count; i++) {
        const a = U.randRange(aStart, aEnd, rng);
        const span = U.randRange(0.24, 0.68, rng);
        const rad = U.randRange(0.58, 1.08, rng);
        const x0 = cx + Math.cos(a) * rx * rad;
        const y0 = cy + Math.sin(a) * ry * rad;
        const x1 = cx + Math.cos(a + span) * rx * (rad + U.randRange(-0.08, 0.08, rng));
        const y1 = cy + Math.sin(a + span) * ry * (rad + U.randRange(-0.08, 0.08, rng));
        const mx = (x0 + x1) * 0.5 + U.randRange(-28, 28, rng);
        const my = (y0 + y1) * 0.5 + U.randRange(-16, 26, rng);

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.strokeStyle = U.pick(colors, rng);
        ctx.lineWidth = U.randRange(3.2, 8.2, rng);
        ctx.lineCap = 'round';
        ctx.stroke();

        // Warm sepia ink edge for storybook texture
        ctx.strokeStyle = 'rgba(42, 28, 16, 0.44)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }

    _drawMossTuft(ctx, cx, cy, rx, ry, rng) {
      // Velvety layered watercolor moss cushion (no polka-dot circles!)
      ctx.save();
      const baseGrad = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.1, cx, cy + ry * 0.15, rx * 1.1);
      baseGrad.addColorStop(0, 'rgba(130, 146, 72, 0.86)');
      baseGrad.addColorStop(0.6, 'rgba(92, 108, 48, 0.88)');
      baseGrad.addColorStop(1, 'rgba(58, 70, 32, 0)');
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.05, ry * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fine velvety feathery moss stipples
      const mossCols = ['#49582a', '#647638', '#809148', '#9eaa5e', '#bbc276'];
      for (let i = 0; i < 62; i++) {
        const ang = rng() * Math.PI * 2;
        const r = Math.pow(rng(), 0.65);
        const x = cx + Math.cos(ang) * rx * 0.9 * r;
        const y = cy + Math.sin(ang) * ry * 0.8 * r;
        ctx.fillStyle = U.hexAlpha(U.pick(mossCols, rng), 0.76);
        ctx.beginPath();
        ctx.ellipse(x, y, U.randRange(2.0, 5.2, rng), U.randRange(1.6, 4.0, rng), rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _buildForegroundPlants() {
      return {
        mushrooms: [
          { x: 142, y: 315, scale: 1.05, tilt: -0.06 },
          { x: 1365, y: 505, scale: 1.15, tilt: 0.05 },
          { x: 1245, y: 922, scale: 1.65, tilt: -0.04 },
        ],
        forgetMeNots: [
          { x: 35, y: 235, r: 15, col: '#a8c4dc' },
          { x: 76, y: 215, r: 13, col: '#b8d0e4' },
          { x: 155, y: 745, r: 17, col: '#a8c4dc' },
          { x: 170, y: 792, r: 13, col: '#b8d0e4' },
          { x: 82, y: 868, r: 25, col: '#a8c4dc' },
          { x: 124, y: 904, r: 17, col: '#bdd3e7' },
          { x: 42, y: 912, r: 15, col: '#9dbad4' },
          { x: 1228, y: 808, r: 18, col: '#a8c4dc' },
          { x: 1260, y: 828, r: 13, col: '#bfd6ea' },
          { x: 1405, y: 410, r: 18, col: '#b5cde2' },
        ],
        spireas: [
          { x: 52, y: 695, scale: 1.45, col: '#e3abb6' },
          { x: 245, y: 925, scale: 1.75, col: '#e3abb6' },
          { x: 290, y: 938, scale: 1.25, col: '#e8bcc4' },
          { x: 1315, y: 818, scale: 1.5, col: '#e6b2bd' },
          { x: 1385, y: 685, scale: 1.3, col: '#dfa6b1' },
        ],
        sprigs: [
          { x: 82, y: 295, h: 175, a: 0.28, col: '#95a56d' },
          { x: 64, y: 955, h: 195, a: 0.35, col: '#7c9059' },
          { x: 185, y: 958, h: 125, a: 0.2, col: '#8a9c61' },
          { x: 1125, y: 958, h: 135, a: -0.22, col: '#84985e' },
          { x: 1395, y: 952, h: 215, a: -0.32, col: '#839760' },
          { x: 1350, y: 455, h: 145, a: -0.25, col: '#97a772' },
        ],
        clovers: [
          { x: 158, y: 920, r: 16 }, { x: 196, y: 934, r: 13 },
          { x: 356, y: 932, r: 15 }, { x: 472, y: 938, r: 12 },
          { x: 1055, y: 936, r: 14 }, { x: 1152, y: 926, r: 16 },
          { x: 1345, y: 912, r: 15 },
        ],
      };
    }

    // Add a permanent eggshell planter pot when an egg hatches!
    addShellPot(palette, worldBabiesCount) {
      const ringSpots = [
        [1065, 765], [905, 845], [750, 868], [415, 865],
        [270, 815], [160, 685], [1295, 735], [1165, 825],
        [585, 882], [340, 845], [835, 862], [1005, 825],
      ];
      const idx = (worldBabiesCount - 1) % ringSpots.length;
      const [bx, by] = ringSpots[idx];
      const jitterX = (Math.random() - 0.5) * 26;
      const jitterY = (Math.random() - 0.5) * 18;
      this.shellPots.push({
        x: bx + jitterX,
        y: by + jitterY,
        scale: 0.88 + Math.random() * 0.22,
        tilt: (Math.random() - 0.5) * 0.28,
        palette,
        bloom: 0.08,
        moisture: 0.45,
        seed: Math.floor(Math.random() * 10000),
      });
    }

    spawnShellShard(wx, wy, palette) {
      if (this.shellShards.length > 110) {
        this.shellShards.shift();
      }
      this.shellShards.push({
        x: wx,
        y: wy,
        vx: U.randRange(-115, 115),
        vy: U.randRange(-165, -45),
        rot: Math.random() * Math.PI * 2,
        vrot: U.randRange(-7, 7),
        size: U.randRange(6, 13),
        landY: U.randRange(660, 865),
        settled: false,
        color: palette.light,
        shade: palette.mid,
        dot: palette.speckles[0],
      });
    }

    // Liquid droplet splashes into moss -> spreads soak ring & sprouts flowers!
    addLiquidSplash(wx, wy, kind, flowerColor) {
      this.soakRings.push({
        x: wx,
        y: wy,
        r: 4,
        maxR: kind === 'warmth' ? 38 : 48,
        alpha: 0.65,
        color: kind === 'warmth' ? '#ffe8a8' : '#cce8ff',
      });

      // Hydrate nearby shell pots so their flowers bloom taller!
      for (let i = 0; i < this.shellPots.length; i++) {
        const pot = this.shellPots[i];
        if (U.dist(wx, wy, pot.x, pot.y) < 340) {
          pot.moisture = Math.min(1, pot.moisture + 0.32);
        }
      }

      // Permanently sprout a dainty wildflower or mushroom on mossy clearing!
      if (this.sproutedFlowers.length < 46 && Math.random() < 0.62) {
        const fx = U.clamp(wx + U.randRange(-75, 75), 90, WORLD_W - 90);
        const fy = U.clamp(Math.max(690, wy + U.randRange(18, 95)), 690, WORLD_H - 45);
        this.sproutedFlowers.push({
          x: fx,
          y: fy,
          kind: Math.random() < 0.65 ? 'forgetMeNot' : Math.random() < 0.65 ? 'spirea' : 'mushroom',
          color: flowerColor || '#a8c4dc',
          growth: 0.05,
          maxScale: U.randRange(0.75, 1.25),
          phase: Math.random() * Math.PI * 2,
        });
        ED.Audio.playBloom();
      }
    }

    spawnButterfly(isLuna) {
      if (this.butterflies.length >= 4) return;
      const fromLeft = Math.random() < 0.5;
      const palettes = isLuna
        ? [['#d9f7ee', '#b2e4ec', '#fff5cc']]
        : [
            ['#f7d0dc', '#e59fb5', '#fff4e8'],
            ['#cbe3f5', '#8fb6d8', '#f5fbff'],
            ['#fae3a8', '#e2b666', '#fff8e2'],
            ['#dcd0f0', '#b29ad6', '#f7f2ff'],
          ];
      const pal = U.pick(palettes);
      this.butterflies.push({
        x: fromLeft ? -40 : WORLD_W + 40,
        y: U.randRange(130, 420),
        vx: fromLeft ? 75 : -75,
        vy: 0,
        targetX: U.randRange(260, 1180),
        targetY: U.randRange(210, 520),
        wingPhase: Math.random() * Math.PI * 2,
        scale: isLuna ? 1.25 : U.randRange(0.8, 1.05),
        pal,
        isLuna: !!isLuna,
        perchEgg: null,
        perchTimer: 0,
        life: 24 + Math.random() * 14,
      });
    }

    startNextEvent(world) {
      const events = ['butterfly', 'breeze', 'sunshower', 'sunbeam'];
      // Avoid immediate repeat
      const last = this.lastEventType;
      const choices = events.filter((e) => e !== last);
      const type = U.pick(choices);
      this.lastEventType = type;

      const duration = type === 'butterfly' ? 14 : type === 'breeze' ? 10.5 : type === 'sunshower' ? 11.5 : 12;
      this.activeEvent = { type, timer: 0, duration, intensity: 0 };

      if (type === 'butterfly') {
        const isLuna = world && world.babies && world.babies.length >= 4 && Math.random() < 0.5;
        this.spawnButterfly(isLuna);
        if (Math.random() < 0.55) this.spawnButterfly(false);
        ED.Audio.playButterflyChime();
      } else if (type === 'breeze') {
        // Guardian dragon reacts worriedly & protectively!
        if (world && world.guardian) {
          world.guardian.setEmotion('worried', 5.0);
          ED.Audio.playDragonVoice('worried', 0.85);
        }
        // Some babies react shy or curious
        if (world && world.babies) {
          world.babies.forEach((b, idx) => {
            if (idx % 2 === 0) b.setEmotion('shy', 4.5);
            else b.setEmotion('curious', 4.0);
          });
        }
      } else if (type === 'sunshower') {
        // Playful emotional variety in babies: some delight, one cute pout!
        if (world && world.babies && world.babies.length > 0) {
          world.babies.forEach((b, idx) => {
            if (idx === world.babies.length - 1 && b.dna.personality !== 'cheerful') {
              b.setEmotion('pout', 5.5);
              ED.Audio.playDragonVoice('pout', b.dna.voicePitch);
            } else {
              b.setEmotion('joy', 4.0);
            }
          });
        }
      } else if (type === 'sunbeam') {
        if (world && world.guardian) {
          world.guardian.setEmotion('purr', 4.5);
        }
      }
    }

    update(dt, time, world) {
      this.dayCycle += dt * 0.025;
      this.sunbeamShift = Math.sin(time * 0.24) * 65;

      // Update floating bokeh orbs
      for (let i = 0; i < this.bokeh.length; i++) {
        const b = this.bokeh[i];
        b.x += b.speedX * dt;
        b.y += b.speedY * dt;
        if (b.x < 80) b.x = WORLD_W - 80;
        if (b.x > WORLD_W - 80) b.x = 80;
        if (b.y < 30) b.y = 520;
        if (b.y > 540) b.y = 40;
      }

      // Update floating pollen motes
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.x += (m.vx + Math.sin(time * 0.9 + m.phase) * 9) * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = WORLD_H + 10;
          m.x = Math.random() * WORLD_W;
        }
        if (m.x < -10) m.x = WORLD_W + 10;
        if (m.x > WORLD_W + 10) m.x = -10;
      }

      // Update World Event Director
      if (!this.activeEvent) {
        this.eventCooldown -= dt;
        ED.Audio.setBreezeIntensity(0);
        if (this.eventCooldown <= 0) {
          this.startNextEvent(world);
        }
      } else {
        const ev = this.activeEvent;
        ev.timer += dt;
        const fadeIn = U.smoothstep(0, 1.8, ev.timer);
        const fadeOut = 1 - U.smoothstep(ev.duration - 2.2, ev.duration, ev.timer);
        ev.intensity = fadeIn * fadeOut;

        if (ev.type === 'breeze') {
          ED.Audio.setBreezeIntensity(ev.intensity);
          this._updateBreezeEvent(dt, time, ev.intensity, world);
        } else if (ev.type === 'sunshower') {
          this._updateSunshowerEvent(dt, time, ev.intensity, world);
        } else if (ev.type === 'sunbeam') {
          this._updateSunbeamEvent(dt, ev.intensity, world);
        }

        if (ev.timer >= ev.duration) {
          this.activeEvent = null;
          this.eventCooldown = 14 + Math.random() * 9;
          ED.Audio.setBreezeIntensity(0);
        }
      }

      // Update butterflies
      this._updateButterflies(dt, time, world);

      // Update wind ribbons & leaves
      for (let i = this.windRibbons.length - 1; i >= 0; i--) {
        const w = this.windRibbons[i];
        w.x += w.vx * dt;
        w.life -= dt;
        if (w.life <= 0 || w.x > WORLD_W + 240) this.windRibbons.splice(i, 1);
      }
      for (let i = this.windLeaves.length - 1; i >= 0; i--) {
        const l = this.windLeaves[i];
        l.x += l.vx * dt;
        l.y += (l.vy + Math.sin(time * 4 + l.phase) * 35) * dt;
        l.rot += l.vrot * dt;
        if (l.x > WORLD_W + 80 || l.y > WORLD_H + 50) this.windLeaves.splice(i, 1);
      }

      // Update sunshower raindrops
      for (let i = this.raindrops.length - 1; i >= 0; i--) {
        const r = this.raindrops[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Check if droplet lands on an egg!
        let hitEgg = false;
        if (world && world.eggs) {
          for (let e = 0; e < world.eggs.length; e++) {
            const egg = world.eggs[e];
            if (egg.state === 'incubating' && egg.hitTest(r.x, r.y, -8)) {
              const loc = egg.worldToLocal(r.x, r.y);
              egg.spawnDroplet(loc.x, loc.y, 'rain');
              egg.wetness = Math.min(1, egg.wetness + 0.14);
              egg.history.rainExposure += 0.08;
              ED.Audio.playDroplet(1.1);
              hitEgg = true;
              break;
            }
          }
        }
        if (hitEgg) {
          this.raindrops.splice(i, 1);
          continue;
        }
        if (r.y >= r.landY) {
          this.addLiquidSplash(r.x, r.y, 'rain', '#a8c4dc');
          ED.Audio.playDroplet(0.9);
          this.raindrops.splice(i, 1);
        }
      }

      // Update shell shards falling & settling permanently
      for (let i = 0; i < this.shellShards.length; i++) {
        const s = this.shellShards[i];
        if (!s.settled) {
          s.vy += 520 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
          if (s.y >= s.landY) {
            s.y = s.landY;
            if (Math.abs(s.vy) > 90) {
              s.vy = -s.vy * 0.28;
              s.vx *= 0.5;
              s.vrot *= 0.4;
            } else {
              s.settled = true;
            }
          }
        }
      }

      // Update shell pot flowers blooming!
      for (let i = 0; i < this.shellPots.length; i++) {
        const pot = this.shellPots[i];
        const growRate = 0.02 + pot.moisture * 0.09;
        if (pot.bloom < 1) {
          pot.bloom = Math.min(1, pot.bloom + dt * growRate);
        }
        pot.moisture = Math.max(0.15, pot.moisture - dt * 0.04);
      }

      // Update liquid soak rings
      for (let i = this.soakRings.length - 1; i >= 0; i--) {
        const sr = this.soakRings[i];
        sr.r += dt * 36;
        sr.alpha -= dt * 0.42;
        if (sr.alpha <= 0 || sr.r >= sr.maxR) {
          this.soakRings.splice(i, 1);
        }
      }

      // Update sprouted wildflowers
      for (let i = 0; i < this.sproutedFlowers.length; i++) {
        const fl = this.sproutedFlowers[i];
        if (fl.growth < 1) {
          fl.growth = Math.min(1, fl.growth + dt * 0.55);
        }
      }

      // Update loose feathers returning smoothly if dropped elsewhere
      for (let i = 0; i < this.draggableFeathers.length; i++) {
        const f = this.draggableFeathers[i];
        if (f.respawnAlpha < 1) {
          f.respawnAlpha = Math.min(1, f.respawnAlpha + dt * 0.7);
        }
        if (!f.dragging) {
          f.x = U.lerp(f.x, f.homeX, dt * 4.5);
          f.y = U.lerp(f.y, f.homeY, dt * 4.5);
        }
      }
    }

    _updateBreezeEvent(dt, _time, intensity, world) {
      if (Math.random() < dt * 2.6 * intensity) {
        this.windRibbons.push({
          x: -220,
          y: U.randRange(180, 720),
          vx: U.randRange(320, 480),
          len: U.randRange(160, 290),
          amp: U.randRange(14, 28),
          life: 4.5,
        });
      }
      if (Math.random() < dt * 4.2 * intensity) {
        this.windLeaves.push({
          x: -40,
          y: U.randRange(120, 620),
          vx: U.randRange(170, 290),
          vy: U.randRange(15, 55),
          rot: Math.random() * Math.PI * 2,
          vrot: U.randRange(-4, 4),
          phase: Math.random() * Math.PI * 2,
          color: Math.random() < 0.5 ? '#9fb272' : '#d8c494',
        });
      }
      // Chilly breeze frosts unprotected eggs slightly & records breeze DNA!
      if (world && world.eggs) {
        for (let i = 0; i < world.eggs.length; i++) {
          const egg = world.eggs[i];
          if (egg.state === 'incubating' && !egg.tuckedFeather) {
            egg.frost = Math.min(0.85, egg.frost + dt * 0.14 * intensity);
            egg.history.breezeExposure += dt * 0.12 * intensity;
          }
        }
      }
    }

    _updateSunshowerEvent(dt, _time, intensity, _world) {
      if (Math.random() < dt * 15 * intensity && this.raindrops.length < 48) {
        this.raindrops.push({
          x: U.randRange(100, WORLD_W - 60),
          y: -20,
          vx: -35,
          vy: U.randRange(340, 470),
          landY: U.randRange(675, 885),
          len: U.randRange(14, 24),
        });
      }
    }

    _updateSunbeamEvent(dt, intensity, world) {
      if (world && world.eggs) {
        for (let i = 0; i < world.eggs.length; i++) {
          const egg = world.eggs[i];
          if (egg.state === 'incubating') {
            egg.addWarmth(dt * 0.015 * intensity, world);
            egg.history.sunPollenExposure += dt * 0.1 * intensity;
            egg.pollenGlow = Math.min(0.9, egg.pollenGlow + dt * 0.25 * intensity);
          }
        }
      }
    }

    _updateButterflies(dt, time, world) {
      for (let i = this.butterflies.length - 1; i >= 0; i--) {
        const bf = this.butterflies[i];
        bf.life -= dt;
        bf.wingPhase += dt * (bf.perchTimer > 0 ? 4.5 : 13.5);

        if (bf.perchTimer > 0) {
          bf.perchTimer -= dt;
          if (bf.perchEgg && bf.perchEgg.state === 'incubating') {
            bf.x = U.lerp(bf.x, bf.perchEgg.x, dt * 6);
            bf.y = U.lerp(bf.y, bf.perchEgg.y - bf.perchEgg.ry - 8, dt * 6);
            // Shed golden pollen onto egg!
            bf.perchEgg.pollenGlow = Math.min(1, bf.perchEgg.pollenGlow + dt * 0.45);
            bf.perchEgg.history.sunPollenExposure += dt * 0.14;
            bf.perchEgg.addWarmth(dt * 0.014, world);
            if (Math.random() < dt * 3.5 && world) {
              world.spawnSparkle(
                bf.x + U.randRange(-18, 18),
                bf.y + U.randRange(0, 26),
                '#ffe9a8',
                U.randRange(3, 6.5)
              );
            }
          }
          if (bf.perchTimer <= 0) {
            bf.perchEgg = null;
            bf.targetX = U.randRange(200, 1240);
            bf.targetY = U.randRange(140, 460);
          }
          continue;
        }

        // Exit gracefully when life ends
        if (bf.life <= 0) {
          bf.targetX = bf.x < WORLD_W * 0.5 ? -120 : WORLD_W + 120;
          bf.targetY = 120;
        } else if (U.dist(bf.x, bf.y, bf.targetX, bf.targetY) < 42) {
          // Pick an egg to perch on or flutter to a new flower spot
          const eggs = world ? world.eggs.filter((e) => e.state === 'incubating') : [];
          if (eggs.length > 0 && Math.random() < 0.52) {
            const targetEgg = U.pick(eggs);
            bf.perchEgg = targetEgg;
            bf.perchTimer = 3.2 + Math.random() * 2.5;
            bf.targetX = targetEgg.x;
            bf.targetY = targetEgg.y - targetEgg.ry - 8;
          } else {
            bf.targetX = U.randRange(180, 1260);
            bf.targetY = U.randRange(150, 560);
          }
        }

        const dx = bf.targetX - bf.x;
        const dy = bf.targetY - bf.y;
        const d = Math.sqrt(dx * dx + dy * dy) + 1;
        const spd = bf.isLuna ? 95 : 120;
        bf.vx = U.lerp(bf.vx, (dx / d) * spd, dt * 2.8);
        bf.vy = U.lerp(bf.vy, (dy / d) * spd + Math.sin(time * 5 + i) * 28, dt * 2.8);
        bf.x += bf.vx * dt;
        bf.y += bf.vy * dt;

        if (bf.life <= 0 && (bf.x < -80 || bf.x > WORLD_W + 80)) {
          this.butterflies.splice(i, 1);
        }
      }
    }

    // Tap/brush near butterfly makes it dance & shower sparkles!
    pokeButterfly(wx, wy, world) {
      for (let i = 0; i < this.butterflies.length; i++) {
        const bf = this.butterflies[i];
        if (U.dist(wx, wy, bf.x, bf.y) < 58) {
          bf.perchTimer = 0;
          bf.perchEgg = null;
          bf.targetX = U.clamp(bf.x + (bf.x < wx ? -180 : 180), 160, WORLD_W - 160);
          bf.targetY = U.clamp(bf.y - 110, 120, 480);
          ED.Audio.playButterflyChime();
          if (world) {
            for (let k = 0; k < 8; k++) {
              world.spawnSparkle(
                bf.x + U.randRange(-28, 28),
                bf.y + U.randRange(-24, 24),
                bf.pal[0],
                U.randRange(4, 8.5)
              );
            }
          }
          return true;
        }
      }
      return false;
    }

    hitTestLooseFeather(wx, wy) {
      for (let i = this.draggableFeathers.length - 1; i >= 0; i--) {
        const f = this.draggableFeathers[i];
        if (f.respawnAlpha < 0.7) continue;
        const cx = f.x + Math.cos(f.angle) * f.length * 0.45;
        const cy = f.y + Math.sin(f.angle) * f.length * 0.45;
        if (U.dist(wx, wy, cx, cy) < 56) {
          return f;
        }
      }
      return null;
    }

    drawBackgroundAndAtmosphere(ctx, time) {
      // 1. Pre-rendered woodland clearing
      ctx.drawImage(this.bgCanvas, 0, 0);

      // 2. Subtle golden-hour warmth shift over time (always luminous & cheerful!)
      const goldenWave = 0.5 + 0.5 * Math.sin(this.dayCycle);
      const sunBoost = this.activeEvent && this.activeEvent.type === 'sunbeam' ? this.activeEvent.intensity * 0.16 : 0;
      ctx.fillStyle = `rgba(255, 218, 148, ${0.04 + goldenWave * 0.08 + sunBoost})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 3. Swaying volumetric golden sunbeams from upper right-center (matching m05.jpg!)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayOriginX = 905;
      const rayOriginY = 95;
      const rayCount = 4;
      for (let i = 0; i < rayCount; i++) {
        const spread = -360 + i * 210 + this.sunbeamShift * (0.6 + i * 0.2);
        const w = 125 + i * 24;
        const alpha = (0.065 + Math.sin(time * 0.7 + i * 1.4) * 0.022 + sunBoost * 0.55);
        const g = ctx.createLinearGradient(rayOriginX, rayOriginY, rayOriginX + spread, 820);
        g.addColorStop(0, `rgba(255, 246, 206, ${alpha * 1.6})`);
        g.addColorStop(0.55, `rgba(255, 232, 174, ${alpha})`);
        g.addColorStop(1, 'rgba(255, 224, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rayOriginX - 35, rayOriginY);
        ctx.lineTo(rayOriginX + 45, rayOriginY);
        ctx.lineTo(rayOriginX + spread + w, 860);
        ctx.lineTo(rayOriginX + spread - w, 860);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 4. Floating luminous bokeh orbs (matching upper-right bokeh circles of m05.jpg!)
      for (let i = 0; i < this.bokeh.length; i++) {
        const b = this.bokeh[i];
        const pulse = 0.72 + Math.sin(time * 1.3 + b.phase) * 0.28;
        const a = b.baseAlpha * pulse;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, U.hexAlpha(b.color, a * 1.2));
        g.addColorStop(0.65, U.hexAlpha(b.color, a * 0.65));
        g.addColorStop(1, U.hexAlpha(b.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Liquid soak rings on mossy ground
      for (let i = 0; i < this.soakRings.length; i++) {
        const sr = this.soakRings[i];
        ctx.strokeStyle = U.hexAlpha(sr.color, sr.alpha);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(sr.x, sr.y, sr.r, sr.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawNestBack(ctx) {
      ctx.drawImage(this.nestBackCanvas, 0, 0);
    }

    drawNestFront(ctx) {
      ctx.drawImage(this.nestFrontCanvas, 0, 0);

      // Draw permanent organic curved eggshell shards scattered on nest & moss!
      for (let i = 0; i < this.shellShards.length; i++) {
        const s = this.shellShards[i];
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(-s.size * 0.68, -s.size * 0.12);
        ctx.quadraticCurveTo(-s.size * 0.1, -s.size * 0.65, s.size * 0.62, -s.size * 0.25);
        ctx.lineTo(s.size * 0.36, s.size * 0.45);
        ctx.lineTo(-s.size * 0.22, s.size * 0.24);
        ctx.lineTo(-s.size * 0.56, s.size * 0.44);
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(84, 62, 46, 0.52)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.fillStyle = U.hexAlpha(s.dot, 0.55);
        ctx.beginPath();
        ctx.arc(-s.size * 0.14, -s.size * 0.08, s.size * 0.11, 0, Math.PI * 2);
        ctx.arc(s.size * 0.18, s.size * 0.08, s.size * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawShellPots(ctx, time) {
      for (let i = 0; i < this.shellPots.length; i++) {
        const pot = this.shellPots[i];
        const pal = pot.palette;
        const sway = Math.sin(time * 2.0 + pot.seed) * 0.05;
        ctx.save();
        ctx.translate(pot.x, pot.y);
        ctx.scale(pot.scale, pot.scale);
        ctx.rotate(pot.tilt);

        // Ground shadow
        ctx.fillStyle = 'rgba(38, 42, 24, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 26, 44, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back inner shell hollow
        ctx.beginPath();
        ctx.ellipse(0, -10, 42, 16, 0, 0, Math.PI * 2);
        ctx.fillStyle = U.mixHex(pal.shadow, '#5a4a42', 0.35);
        ctx.fill();

        // Sprouting flowers growing out of cracked shell pot!
        if (pot.bloom > 0.05) {
          const b = U.smoothstep(0, 1, pot.bloom);
          ctx.save();
          ctx.translate(0, -10);
          ctx.rotate(sway);
          // Tender stems & leaves
          ctx.strokeStyle = '#6c8546';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.quadraticCurveTo(-8 * b, -18 * b, -12 * b, -36 * b);
          ctx.moveTo(0, 4);
          ctx.quadraticCurveTo(6 * b, -22 * b, 10 * b, -42 * b);
          ctx.stroke();
          // Little green leaves
          ctx.fillStyle = '#89a35c';
          ctx.beginPath();
          ctx.ellipse(-10 * b, -14 * b, 9 * b, 4.5 * b, -0.5, 0, Math.PI * 2);
          ctx.ellipse(11 * b, -16 * b, 9 * b, 4.5 * b, 0.5, 0, Math.PI * 2);
          ctx.fill();
          // Blossoms matching hatched dragon's palette!
          if (b > 0.35) {
            const flR = 13 * U.smoothstep(0.35, 1, b);
            U.drawForgetMeNot(ctx, 10 * b, -42 * b, flR, pal.flowerColor || '#c7b2e0', sway);
            U.drawForgetMeNot(ctx, -12 * b, -36 * b, flR * 0.82, '#a8c4dc', -sway);
          }
          ctx.restore();
        }

        // Front cracked jagged eggshell cup
        ctx.beginPath();
        ctx.moveTo(-42, -10);
        ctx.lineTo(-26, 2);
        ctx.lineTo(-10, -14);
        ctx.lineTo(6, 4);
        ctx.lineTo(22, -12);
        ctx.lineTo(42, -8);
        ctx.bezierCurveTo(44, 24, 24, 34, 0, 34);
        ctx.bezierCurveTo(-24, 34, -44, 24, -42, -10);
        ctx.closePath();

        const sg = ctx.createRadialGradient(-10, 4, 4, 0, 10, 48);
        sg.addColorStop(0, pal.light);
        sg.addColorStop(0.65, pal.mid);
        sg.addColorStop(1, pal.shadow);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(78, 60, 48, 0.68)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Speckles on shell pot
        ctx.fillStyle = U.hexAlpha(pal.speckles[0], 0.55);
        [[-18, 12, 2.5], [8, 18, 2.2], [22, 8, 2.8], [-4, 22, 2.0], [16, 20, 1.8]].forEach(([x, y, r]) => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.restore();
      }
    }

    drawLooseFeathers(ctx, time) {
      for (let i = 0; i < this.draggableFeathers.length; i++) {
        const f = this.draggableFeathers[i];
        const sway = f.dragging ? 0 : Math.sin(time * 2.0 + f.swayPhase) * 0.04;
        const lift = f.dragging ? -12 : 0;
        if (f.dragging) {
          // Soft shadow under lifted feather
          ctx.fillStyle = 'rgba(42, 34, 20, 0.2)';
          ctx.beginPath();
          ctx.ellipse(f.x + 30, f.y + 24, 42, 12, f.angle, 0, Math.PI * 2);
          ctx.fill();
        }
        U.drawFeather(
          ctx,
          f.x,
          f.y + lift,
          f.length * (f.dragging ? 1.1 : 1),
          f.width * (f.dragging ? 1.1 : 1),
          f.angle + sway,
          f.palette,
          0.16,
          f.respawnAlpha
        );
      }
    }

    drawForegroundBotanicals(ctx, time) {
      const swayBase = Math.sin(time * 1.4) * 0.035;
      const windPush =
        this.activeEvent && this.activeEvent.type === 'breeze'
          ? this.activeEvent.intensity * (0.14 + Math.sin(time * 7) * 0.05)
          : 0;
      const sway = swayBase + windPush;

      // Sprouted wildflowers from dripping dew/sunshowers
      for (let i = 0; i < this.sproutedFlowers.length; i++) {
        const fl = this.sproutedFlowers[i];
        const g = U.smoothstep(0, 1, fl.growth) * fl.maxScale;
        const s = sway + Math.sin(time * 2.1 + fl.phase) * 0.04;
        if (fl.kind === 'forgetMeNot') {
          U.drawForgetMeNot(ctx, fl.x, fl.y, 13 * g, fl.color, s);
        } else if (fl.kind === 'spirea') {
          U.drawPinkSpirea(ctx, fl.x, fl.y, 0.85 * g, s, fl.color);
        } else {
          U.drawMushroom(ctx, fl.x, fl.y, 0.65 * g, s * 0.4);
        }
      }

      // Soft foreground 3-leaf clovers framing bottom edge
      if (this.fgPlants.clovers) {
        this.fgPlants.clovers.forEach((cl, i) => {
          ctx.save();
          ctx.translate(cl.x, cl.y);
          ctx.rotate(sway * 0.8 + i * 0.4);
          ctx.fillStyle = i % 2 === 0 ? '#748a4f' : '#859b5c';
          ctx.strokeStyle = 'rgba(54, 68, 34, 0.52)';
          ctx.lineWidth = 1.0;
          for (let l = 0; l < 3; l++) {
            const a = (l / 3) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * cl.r * 0.6, Math.sin(a) * cl.r * 0.6, cl.r * 0.58, cl.r * 0.48, a, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      // Iconic foreground sprigs, mushrooms, pink spirea & blue forget-me-nots matching m05.jpg!
      this.fgPlants.sprigs.forEach((sp, i) => {
        U.drawLeafSprig(ctx, sp.x, sp.y, sp.h, sp.a + sway * (i % 2 === 0 ? 1 : -0.8), sp.col);
      });
      this.fgPlants.spireas.forEach((sp, i) => {
        U.drawPinkSpirea(ctx, sp.x, sp.y, sp.scale, sway * (0.9 + i * 0.12), sp.col);
      });
      this.fgPlants.mushrooms.forEach((m) => {
        U.drawMushroom(ctx, m.x, m.y, m.scale, m.tilt);
      });
      this.fgPlants.forgetMeNots.forEach((fl, i) => {
        U.drawForgetMeNot(ctx, fl.x, fl.y, fl.r, fl.col, sway * 1.2 + Math.sin(time * 1.7 + i) * 0.04);
      });
    }

    drawWeatherAndButterflies(ctx, time) {
      // Drifting sunlit forest pollen motes
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2.4 + m.phase));
        ctx.fillStyle = `rgba(255, 245, 206, ${a})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cool breeze translucent silk wind ribbons
      for (let i = 0; i < this.windRibbons.length; i++) {
        const w = this.windRibbons[i];
        const a = Math.min(1, w.life * 0.5) * 0.36;
        ctx.strokeStyle = `rgba(214, 238, 252, ${a})`;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const t = s / 18;
          const px = w.x + t * w.len;
          const py = w.y + Math.sin(t * Math.PI * 2 + time * 4) * w.amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Swirling breeze leaves
      for (let i = 0; i < this.windLeaves.length; i++) {
        const l = this.windLeaves[i];
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 62, 42, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Pearlescent sunlit raindrops
      for (let i = 0; i < this.raindrops.length; i++) {
        const r = this.raindrops[i];
        ctx.strokeStyle = 'rgba(224, 244, 255, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x + 2, r.y - r.len);
        ctx.stroke();
      }

      // Watercolor butterflies!
      for (let i = 0; i < this.butterflies.length; i++) {
        const bf = this.butterflies[i];
        const flap = Math.abs(Math.cos(bf.wingPhase));
        const dir = bf.vx >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.scale(dir * bf.scale, bf.scale);

        if (bf.isLuna) {
          // Rare glowing halo for Luna-butterfly
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
          g.addColorStop(0, 'rgba(225, 255, 240, 0.45)');
          g.addColorStop(1, 'rgba(225, 255, 240, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 32, 0, Math.PI * 2);
          ctx.fill();
        }

        // Upper & lower fluttering watercolor wings
        for (let side = -1; side <= 1; side += 2) {
          ctx.save();
          ctx.scale(side === -1 ? 0.45 + flap * 0.55 : 0.25 + flap * 0.75, 1);
          ctx.fillStyle = bf.pal[0];
          ctx.strokeStyle = 'rgba(78, 62, 54, 0.55)';
          ctx.lineWidth = 1.2;
          // Forewing
          ctx.beginPath();
          ctx.ellipse(side * 12, -6, 14, 10, side * -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Hindwing
          ctx.fillStyle = bf.pal[1];
          ctx.beginPath();
          ctx.ellipse(side * 9, 6, 10, 8, side * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Wing glint dot
          ctx.fillStyle = bf.pal[2];
          ctx.beginPath();
          ctx.arc(side * 13, -7, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Tiny body
        ctx.fillStyle = '#5a4638';
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.2, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  ED.Environment = Environment;
  ED.WORLD_W = WORLD_W;
  ED.WORLD_H = WORLD_H;
})(window);

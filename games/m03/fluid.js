(function () {
  'use strict';

  const Onsen = (window.Onsen = window.Onsen || {});

  // 5 vibrant watercolor pigments (matches wooden mugs in concept art + expanded palette)
  const PIGMENTS = [
    { id: 'pink',   r: 248, g: 122, b: 176, light: '#ffc7de', deep: '#d95591', sparkle: '#ffe4f1' },
    { id: 'yellow', r: 255, g: 214, b: 74,  light: '#fff0a8', deep: '#dfa420', sparkle: '#fff8d4' },
    { id: 'blue',   r: 78,  g: 196, b: 252, light: '#bcebff', deep: '#2d8fd4', sparkle: '#e2f7ff' },
    { id: 'purple', r: 176, g: 124, b: 248, light: '#e1ccff', deep: '#8a52d4', sparkle: '#f2e8ff' },
    { id: 'mint',   r: 82,  g: 228, b: 182, light: '#c2fae6', deep: '#2ca982', sparkle: '#e4fff6' },
  ];

  Onsen.PIGMENTS = PIGMENTS;

  // Organic pool boundary polygon in 1200x800 world coordinates
  // Carefully shaped after assets/m03.jpg with a flat stone ledge indentation on the right for Rabbit
  const POOL_PTS = [
    { x: 112, y: 468 },
    { x: 138, y: 382 },
    { x: 222, y: 326 },
    { x: 356, y: 298 },
    { x: 525, y: 292 },
    { x: 696, y: 300 },
    { x: 856, y: 324 },
    { x: 992, y: 368 },
    { x: 1086, y: 432 },
    { x: 1094, y: 492 },
    // Slight inward bend near right stone ledge where Rabbit leans
    { x: 1020, y: 534 },
    { x: 988, y: 584 },
    { x: 904, y: 632 },
    { x: 756, y: 668 },
    { x: 572, y: 682 },
    { x: 378, y: 668 },
    { x: 216, y: 626 },
    { x: 126, y: 558 },
  ];

  Onsen.POOL_PTS = POOL_PTS;

  // Trace smooth closed Catmull-Rom-like quadratic curve of the pool
  function tracePoolPath(ctx, inset = 0) {
    const cx = 585;
    const cy = 485;
    const pts = POOL_PTS.map((p) => {
      if (inset === 0) return p;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      return { x: p.x - (dx / d) * inset, y: p.y - (dy / d) * inset };
    });
    const n = pts.length;
    ctx.beginPath();
    const startX = (pts[n - 1].x + pts[0].x) * 0.5;
    const startY = (pts[n - 1].y + pts[0].y) * 0.5;
    ctx.moveTo(startX, startY);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const mx = (curr.x + next.x) * 0.5;
      const my = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
    }
    ctx.closePath();
  }

  Onsen.tracePoolPath = tracePoolPath;

  // Point-in-polygon check (smooth approximation via dense sampling)
  const DENSE_POOL = [];
  (function buildDensePool() {
    const n = POOL_PTS.length;
    for (let i = 0; i < n; i++) {
      const p0 = POOL_PTS[(i - 1 + n) % n];
      const p1 = POOL_PTS[i];
      const p2 = POOL_PTS[(i + 1) % n];
      const ax = (p0.x + p1.x) * 0.5;
      const ay = (p0.y + p1.y) * 0.5;
      const bx = (p1.x + p2.x) * 0.5;
      const by = (p1.y + p2.y) * 0.5;
      for (let s = 0; s < 4; s++) {
        const t = s / 4;
        const it = 1 - t;
        DENSE_POOL.push({
          x: it * it * ax + 2 * it * t * p1.x + t * t * bx,
          y: it * it * ay + 2 * it * t * p1.y + t * t * by,
        });
      }
    }
  })();

  function isInsidePool(x, y, margin = 0) {
    if (margin !== 0) {
      const cx = 585, cy = 485;
      const dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx, dy) || 1;
      x = x + (dx / d) * margin;
      y = y + (dy / d) * margin;
    }
    let inside = false;
    for (let i = 0, j = DENSE_POOL.length - 1; i < DENSE_POOL.length; j = i++) {
      const xi = DENSE_POOL[i].x, yi = DENSE_POOL[i].y;
      const xj = DENSE_POOL[j].x, yj = DENSE_POOL[j].y;
      const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function clampToPool(x, y, margin = 24) {
    if (isInsidePool(x, y, margin)) return { x, y };
    const cx = 585, cy = 485;
    let lo = 0, hi = 1;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) * 0.5;
      const tx = cx + (x - cx) * mid;
      const ty = cy + (y - cy) * mid;
      if (isInsidePool(tx, ty, margin)) lo = mid;
      else hi = mid;
    }
    return { x: cx + (x - cx) * lo, y: cy + (y - cy) * lo };
  }

  Onsen.isInsidePool = isInsidePool;
  Onsen.clampToPool = clampToPool;

  // HSL-like vibrant blend helper to prevent muddy grays when mixing complements
  function mixPigmentRGB(p0, p1, p2, p3, p4) {
    const sum = p0 + p1 + p2 + p3 + p4;
    if (sum < 0.0001) return { r: 72, g: 130, b: 196, sum: 0, diversity: 0 };

    const w0 = p0 / sum;
    const w1 = p1 / sum;
    const w2 = p2 / sum;
    const w3 = p3 / sum;
    const w4 = p4 / sum;

    // Count distinct active pigments for iridescence/rainbow detection
    let diversity = 0;
    if (w0 > 0.08) diversity++;
    if (w1 > 0.08) diversity++;
    if (w2 > 0.08) diversity++;
    if (w3 > 0.08) diversity++;
    if (w4 > 0.08) diversity++;

    // Base weighted RGB
    let r = w0 * 248 + w1 * 255 + w2 * 78  + w3 * 176 + w4 * 82;
    let g = w0 * 116 + w1 * 216 + w2 * 198 + w3 * 120 + w4 * 232;
    let b = w0 * 176 + w1 * 68  + w2 * 254 + w3 * 250 + w4 * 184;

    // Special perceptual boosts for iconic color combos:
    // Pink + Yellow -> glowing sunset coral/gold
    const sunsetBoost = Math.min(w0, w1) * 2;
    if (sunsetBoost > 0.05) {
      r += sunsetBoost * 24;
      g += sunsetBoost * 16;
      b -= sunsetBoost * 10;
    }
    // Blue + Yellow -> radiant emerald jade
    const emeraldBoost = Math.min(w2, w1) * 2;
    if (emeraldBoost > 0.05) {
      r -= emeraldBoost * 45;
      g += emeraldBoost * 42;
      b += emeraldBoost * 8;
    }
    // Purple + Yellow -> avoid muddy tan! Shift toward luminous rose-peach pearl
    const pyBoost = Math.min(w3, w1) * 2;
    if (pyBoost > 0.05) {
      r += pyBoost * 36;
      g += pyBoost * 10;
      b += pyBoost * 32;
    }

    // Preserve saturation (chroma boost so mixed water stays jewel-like watercolor, never gray mud)
    const avg = (r + g + b) / 3;
    const satBoost = 1.24;
    r = avg + (r - avg) * satBoost;
    g = avg + (g - avg) * satBoost;
    b = avg + (b - avg) * satBoost;

    // Slight milky luminous lift (湯の花 pearlescence)
    const milky = Math.min(0.28, sum * 0.08);
    r = r * (1 - milky) + 255 * milky;
    g = g * (1 - milky) + 250 * milky;
    b = b * (1 - milky) + 252 * milky;

    return {
      r: Math.max(0, Math.min(255, r)),
      g: Math.max(0, Math.min(255, g)),
      b: Math.max(0, Math.min(255, b)),
      sum,
      diversity,
    };
  }

  class FluidSim {
    constructor() {
      this.x0 = 96;
      this.y0 = 282;
      this.wWorld = 1012;
      this.hWorld = 410;

      this.gw = 152;
      this.gh = 84;
      const n = this.gw * this.gh;

      this.vx = new Float32Array(n);
      this.vy = new Float32Array(n);
      this.vx2 = new Float32Array(n);
      this.vy2 = new Float32Array(n);

      // 5 pigment channels + scratch buffers
      this.p = [];
      this.p2 = [];
      for (let c = 0; c < 5; c++) {
        this.p.push(new Float32Array(n));
        this.p2.push(new Float32Array(n));
      }

      this.foam = new Float32Array(n);
      this.foam2 = new Float32Array(n);

      // Persistent bottom mineral sediment (accumulates slowly over session)
      this.sedR = new Float32Array(n);
      this.sedG = new Float32Array(n);
      this.sedB = new Float32Array(n);
      this.sedA = new Float32Array(n);

      // Pool mask + depth factor (0 outside, 0..1 inside)
      this.mask = new Float32Array(n);
      this._buildMask();

      // Offscreen rendering canvas for fluid surface
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.gw;
      this.canvas.height = this.gh;
      this.ctx = this.canvas.getContext('2d');
      this.imgData = this.ctx.createImageData(this.gw, this.gh);

      // Interactive ripple rings
      this.ripples = [];

      // Aggregate state read by characters, steam, sky, audio
      this.totals = [0, 0, 0, 0, 0];
      this.totalPigment = 0;
      this.foamLevel = 0;
      this.swirlEnergy = 0;
      this.dominantRGB = { r: 105, g: 162, b: 220 };
      this.steamRGB = { r: 242, g: 246, b: 255 };
      this.specialMood = 'clear';
      this.discoveredMoods = new Set();
      this.onMoodDiscover = null;
      this.rainbowStrength = 0;
      this.time = 0;
      this.pourCount = 0;
      this.uniquePoured = new Set();

      // Seed a tiny hint of tranquil initial mineral glow so it begins inviting yet unfinished
      this._seedInitial();
    }

    _buildMask() {
      const cx = 565, cy = 492;
      for (let j = 0; j < this.gh; j++) {
        const wy = this.y0 + ((j + 0.5) / this.gh) * this.hWorld;
        for (let i = 0; i < this.gw; i++) {
          const wx = this.x0 + ((i + 0.5) / this.gw) * this.wWorld;
          const idx = j * this.gw + i;
          if (isInsidePool(wx, wy, -6)) {
            // Compute gentle interior depth (0.25 at edge -> 1.0 in center)
            const edge = isInsidePool(wx, wy, 26) ? 1.0 : isInsidePool(wx, wy, 10) ? 0.65 : 0.35;
            const distC = Math.hypot((wx - cx) / 480, (wy - cy) / 210);
            this.mask[idx] = Math.max(0.25, Math.min(1, edge * (1.08 - distC * 0.25)));
          } else {
            this.mask[idx] = 0;
          }
        }
      }
    }

    _seedInitial() {
      // Very soft pale sky-blue & whisper of pastel shimmer in the center — clearly "unfinished"
      // so pouring the first colors makes a dramatic, joyful transformation!
      this.injectPigment(545, 505, 2, 0.28, 72, 0.3);
      this.injectPigment(610, 480, 4, 0.14, 56, -0.2);
    }

    worldToGrid(wx, wy) {
      return {
        gx: ((wx - this.x0) / this.wWorld) * this.gw,
        gy: ((wy - this.y0) / this.hWorld) * this.gh,
      };
    }

    // Pour colored bath salt / pigment at world (wx, wy)
    injectPigment(wx, wy, pigmentIdx, amount = 0.65, radiusWorld = 48, swirlSign = 1) {
      if (pigmentIdx < 0 || pigmentIdx >= 5) return;
      const g = this.worldToGrid(wx, wy);
      const rx = (radiusWorld / this.wWorld) * this.gw;
      const ry = (radiusWorld / this.hWorld) * this.gh;
      const minI = Math.max(1, Math.floor(g.gx - rx - 1));
      const maxI = Math.min(this.gw - 2, Math.ceil(g.gx + rx + 1));
      const minJ = Math.max(1, Math.floor(g.gy - ry - 1));
      const maxJ = Math.min(this.gh - 2, Math.ceil(g.gy + ry + 1));

      const chan = this.p[pigmentIdx];
      const pig = PIGMENTS[pigmentIdx];
      for (let j = minJ; j <= maxJ; j++) {
        const dy = (j - g.gy) / ry;
        for (let i = minI; i <= maxI; i++) {
          const dx = (i - g.gx) / rx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const idx = j * this.gw + i;
          if (this.mask[idx] <= 0) continue;
          const fall = (1 - d2) * (1 - d2);
          chan[idx] = Math.min(3.2, chan[idx] + amount * fall);

          // Gentle outward + swirling momentum
          const d = Math.sqrt(d2) + 0.08;
          const tangX = (-dy / d) * swirlSign * 1.45;
          const tangY = (dx / d) * swirlSign * 1.45;
          this.vx[idx] += (dx / d * 0.55 + tangX) * fall * amount * 0.9;
          this.vy[idx] += (dy / d * 0.55 + tangY) * fall * amount * 0.9;

          // Sky-blue bath salt has extra playful fizz!
          if (pigmentIdx === 2) {
            this.foam[idx] = Math.min(2.2, this.foam[idx] + amount * fall * 0.16);
          }

          // Deposit faint trace directly into floor sediment
          const sAdd = fall * amount * 0.045;
          const prevA = this.sedA[idx];
          const newA = Math.min(0.68, prevA + sAdd);
          if (newA > 0.001) {
            const blend = sAdd / (prevA + sAdd + 0.001);
            this.sedR[idx] = this.sedR[idx] * (1 - blend) + pig.r * blend;
            this.sedG[idx] = this.sedG[idx] * (1 - blend) + pig.g * blend;
            this.sedB[idx] = this.sedB[idx] * (1 - blend) + pig.b * blend;
            this.sedA[idx] = newA;
          }
        }
      }
      this.pourCount++;
      this.uniquePoured.add(pigmentIdx);
    }

    // Add creamy bath foam at (wx, wy)
    injectFoam(wx, wy, amount = 0.75, radiusWorld = 54) {
      const g = this.worldToGrid(wx, wy);
      const rx = (radiusWorld / this.wWorld) * this.gw;
      const ry = (radiusWorld / this.hWorld) * this.gh;
      const minI = Math.max(1, Math.floor(g.gx - rx - 1));
      const maxI = Math.min(this.gw - 2, Math.ceil(g.gx + rx + 1));
      const minJ = Math.max(1, Math.floor(g.gy - ry - 1));
      const maxJ = Math.min(this.gh - 2, Math.ceil(g.gy + ry + 1));

      for (let j = minJ; j <= maxJ; j++) {
        const dy = (j - g.gy) / ry;
        for (let i = minI; i <= maxI; i++) {
          const dx = (i - g.gx) / rx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const idx = j * this.gw + i;
          if (this.mask[idx] <= 0) continue;
          const fall = (1 - d2) * (1 - d2);
          this.foam[idx] = Math.min(2.4, this.foam[idx] + amount * fall);
        }
      }
    }

    // Stir velocity field when dragging finger/toy through water
    stir(wx, wy, dvxWorld, dvyWorld, radiusWorld = 64) {
      const g = this.worldToGrid(wx, wy);
      const rx = (radiusWorld / this.wWorld) * this.gw;
      const ry = (radiusWorld / this.hWorld) * this.gh;
      const minI = Math.max(1, Math.floor(g.gx - rx - 1));
      const maxI = Math.min(this.gw - 2, Math.ceil(g.gx + rx + 1));
      const minJ = Math.max(1, Math.floor(g.gy - ry - 1));
      const maxJ = Math.min(this.gh - 2, Math.ceil(g.gy + ry + 1));

      const gvx = Math.max(-7, Math.min(7, (dvxWorld / this.wWorld) * this.gw * 0.45));
      const gvy = Math.max(-7, Math.min(7, (dvyWorld / this.hWorld) * this.gh * 0.45));

      for (let j = minJ; j <= maxJ; j++) {
        const dy = (j - g.gy) / ry;
        for (let i = minI; i <= maxI; i++) {
          const dx = (i - g.gx) / rx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const idx = j * this.gw + i;
          if (this.mask[idx] <= 0) continue;
          const fall = (1 - d2);
          // Combine linear push + subtle vortex curl so ribbons spiral gracefully
          this.vx[idx] = Math.max(-8, Math.min(8, this.vx[idx] + (gvx - dy * 0.55) * fall));
          this.vy[idx] = Math.max(-8, Math.min(8, this.vy[idx] + (gvy + dx * 0.55) * fall));
        }
      }
      this.swirlEnergy = Math.min(1.5, this.swirlEnergy + Math.hypot(dvxWorld, dvyWorld) * 0.008);
    }

    // Fresh warm spring water rinse from the bamboo shishi-odoshi (gently dilutes surface, swirls, keeps bottom sediment!)
    pourFreshWater(wx, wy, strength = 0.5) {
      const g = this.worldToGrid(wx, wy);
      const rx = 16;
      const ry = 10;
      const minI = Math.max(1, Math.floor(g.gx - rx));
      const maxI = Math.min(this.gw - 2, Math.ceil(g.gx + rx));
      const minJ = Math.max(1, Math.floor(g.gy - ry));
      const maxJ = Math.min(this.gh - 2, Math.ceil(g.gy + ry));
      for (let j = minJ; j <= maxJ; j++) {
        const dy = (j - g.gy) / ry;
        for (let i = minI; i <= maxI; i++) {
          const dx = (i - g.gx) / rx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= 1) continue;
          const idx = j * this.gw + i;
          if (this.mask[idx] <= 0) continue;
          const fall = (1 - d2) * strength;
          this.vx[idx] += 1.65 * fall;
          this.vy[idx] += 0.95 * fall;
          const dil = 1 - fall * 0.22;
          for (let c = 0; c < 5; c++) this.p[c][idx] *= dil;
          this.foam[idx] *= (1 - fall * 0.35);
        }
      }
      this.addRipple(wx + 12, wy + 8, 95, 'rgba(220, 245, 255, 0.72)');
    }

    addRipple(wx, wy, maxRadius = 85, color = 'rgba(255,255,255,0.7)') {
      if (this.ripples.length > 34) this.ripples.shift();
      this.ripples.push({
        x: wx,
        y: wy,
        r: 6,
        maxR: maxRadius,
        speed: 44 + Math.random() * 24,
        alpha: 0.85,
        color,
      });
    }

    sampleVelocityAt(wx, wy) {
      const g = this.worldToGrid(wx, wy);
      const i = Math.max(0, Math.min(this.gw - 1, Math.round(g.gx)));
      const j = Math.max(0, Math.min(this.gh - 1, Math.round(g.gy)));
      const idx = j * this.gw + i;
      return {
        vx: (this.vx[idx] / this.gw) * this.wWorld * 2.2,
        vy: (this.vy[idx] / this.gh) * this.hWorld * 2.2,
      };
    }

    sampleColorAt(wx, wy) {
      const g = this.worldToGrid(wx, wy);
      const i = Math.max(0, Math.min(this.gw - 1, Math.round(g.gx)));
      const j = Math.max(0, Math.min(this.gh - 1, Math.round(g.gy)));
      const idx = j * this.gw + i;
      const m = mixPigmentRGB(
        this.p[0][idx],
        this.p[1][idx],
        this.p[2][idx],
        this.p[3][idx],
        this.p[4][idx]
      );
      if (m.sum < 0.04) {
        return { r: 96, g: 158, b: 222, intensity: 0, foam: this.foam[idx] };
      }
      return {
        r: m.r,
        g: m.g,
        b: m.b,
        intensity: Math.min(1, m.sum * 0.7),
        foam: this.foam[idx],
      };
    }

    _advectField(src, dst, dt, diff, decay) {
      const gw = this.gw;
      const gh = this.gh;
      const vx = this.vx;
      const vy = this.vy;
      const mask = this.mask;

      for (let j = 1; j < gh - 1; j++) {
        const row = j * gw;
        for (let i = 1; i < gw - 1; i++) {
          const idx = row + i;
          if (mask[idx] <= 0) {
            dst[idx] = 0;
            continue;
          }
          // Backtrace along velocity
          let sx = i - vx[idx] * dt * 11.5;
          let sy = j - vy[idx] * dt * 11.5;
          if (sx < 1) sx = 1;
          else if (sx > gw - 2.001) sx = gw - 2.001;
          if (sy < 1) sy = 1;
          else if (sy > gh - 2.001) sy = gh - 2.001;

          const i0 = sx | 0;
          const j0 = sy | 0;
          const fx = sx - i0;
          const fy = sy - j0;
          const r0 = j0 * gw + i0;
          const r1 = r0 + gw;

          const v00 = src[r0];
          const v10 = src[r0 + 1];
          const v01 = src[r1];
          const v11 = src[r1 + 1];
          const adv = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;

          // Subtle neighbor diffusion so dyes spread organically without blurring too fast
          const avgN = (src[idx - 1] + src[idx + 1] + src[idx - gw] + src[idx + gw]) * 0.25;
          dst[idx] = (adv * (1 - diff) + avgN * diff) * decay;
        }
      }
    }

    update(dt) {
      const stepDt = Math.min(0.033, dt);
      this.time += stepDt;

      const gw = this.gw;
      const gh = this.gh;
      const mask = this.mask;

      // 1. Apply gentle persistent onsen vortex swirl around centerpiece (540, 510)
      //    so colors naturally form graceful painterly spirals like assets/m03.jpg!
      const vc = this.worldToGrid(545, 505);
      const spout = this.worldToGrid(255, 325);
      const pulse = 0.85 + 0.25 * Math.sin(this.time * 0.45);

      for (let j = 1; j < gh - 1; j++) {
        const row = j * gw;
        const dy = (j - vc.gy) * 1.45;
        for (let i = 1; i < gw - 1; i++) {
          const idx = row + i;
          if (mask[idx] <= 0) {
            this.vx[idx] = 0;
            this.vy[idx] = 0;
            continue;
          }
          const dx = i - vc.gx;
          const r2 = dx * dx + dy * dy;
          const r = Math.sqrt(r2) + 4.5;
          // Gentle clockwise-ish spiral swirl
          const swirlStr = (0.34 * pulse) / (1 + r2 * 0.0014);
          const targetVx = (-dy / r) * swirlStr - (dx / r) * 0.025;
          const targetVy = (dx / r) * swirlStr * 0.68 - (dy / r) * 0.025;

          // Soft ambient spring trickle from back-left bamboo spout
          const sdx = i - spout.gx;
          const sdy = j - spout.gy;
          const sr2 = sdx * sdx + sdy * sdy;
          let spVx = 0, spVy = 0;
          if (sr2 < 180) {
            const sf = (1 - sr2 / 180) * 0.24;
            spVx = sf * 1.1;
            spVy = sf * 0.7;
          }

          this.vx[idx] = this.vx[idx] * 0.968 + (targetVx + spVx) * 0.042;
          this.vy[idx] = this.vy[idx] * 0.968 + (targetVy + spVy) * 0.042;
        }
      }

      // 2. Advect velocity slightly for organic eddies
      this._advectField(this.vx, this.vx2, stepDt, 0.06, 0.992);
      this._advectField(this.vy, this.vy2, stepDt, 0.06, 0.992);
      let tmp = this.vx; this.vx = this.vx2; this.vx2 = tmp;
      tmp = this.vy; this.vy = this.vy2; this.vy2 = tmp;

      // 3. Advect all 5 pigments (ultra-slow fade so poured colors accumulate & persist richly all session!)
      for (let c = 0; c < 5; c++) {
        this._advectField(this.p[c], this.p2[c], stepDt, 0.011, 0.99993);
        tmp = this.p[c]; this.p[c] = this.p2[c]; this.p2[c] = tmp;
      }

      // 4. Advect bath foam (dissolves gently over ~45s)
      this._advectField(this.foam, this.foam2, stepDt, 0.02, 0.9978);
      tmp = this.foam; this.foam = this.foam2; this.foam2 = tmp;

      // 5. Slowly settle a micro-trace of active pigments into persistent bottom sediment
      if (Math.floor(this.time * 12) !== Math.floor((this.time - stepDt) * 12)) {
        for (let idx = 0; idx < gw * gh; idx += 3) {
          if (mask[idx] <= 0) continue;
          const p0 = this.p[0][idx], p1 = this.p[1][idx], p2 = this.p[2][idx], p3 = this.p[3][idx], p4 = this.p[4][idx];
          const s = p0 + p1 + p2 + p3 + p4;
          if (s > 0.25) {
            const m = mixPigmentRGB(p0, p1, p2, p3, p4);
            const inc = 0.0018 * Math.min(1, s);
            const prev = this.sedA[idx];
            const next = Math.min(0.55, prev + inc);
            const bl = inc / (prev + inc + 0.001);
            this.sedR[idx] = this.sedR[idx] * (1 - bl) + m.r * bl;
            this.sedG[idx] = this.sedG[idx] * (1 - bl) + m.g * bl;
            this.sedB[idx] = this.sedB[idx] * (1 - bl) + m.b * bl;
            this.sedA[idx] = next;
          }
        }
      }

      this.swirlEnergy *= Math.pow(0.5, stepDt);

      // 6. Update ripple rings
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += rp.speed * stepDt;
        rp.alpha = Math.max(0, (1 - rp.r / rp.maxR) * 0.78);
        if (rp.r >= rp.maxR) this.ripples.splice(i, 1);
      }

      // 7. Compute global summary stats & special bath mood
      this._analyzeBathState(stepDt);

      // 8. Rasterize fluid pixels to offscreen canvas
      this._rasterizeFluid();
    }

    _analyzeBathState(dt) {
      const n = this.gw * this.gh;
      let t0 = 0, t1 = 0, t2 = 0, t3 = 0, t4 = 0, tf = 0, count = 0;
      for (let idx = 0; idx < n; idx += 4) {
        if (this.mask[idx] <= 0) continue;
        t0 += this.p[0][idx];
        t1 += this.p[1][idx];
        t2 += this.p[2][idx];
        t3 += this.p[3][idx];
        t4 += this.p[4][idx];
        tf += this.foam[idx];
        count++;
      }
      const inv = count > 0 ? 1 / count : 1;
      this.totals[0] = t0 * inv;
      this.totals[1] = t1 * inv;
      this.totals[2] = t2 * inv;
      this.totals[3] = t3 * inv;
      this.totals[4] = t4 * inv;
      this.totalPigment = this.totals[0] + this.totals[1] + this.totals[2] + this.totals[3] + this.totals[4];
      this.foamLevel = Math.min(1, tf * inv * 2.4);

      const mix = mixPigmentRGB(
        this.totals[0],
        this.totals[1],
        this.totals[2],
        this.totals[3],
        this.totals[4]
      );
      if (this.totalPigment > 0.04) {
        const blend = Math.min(1, this.totalPigment * 3.0);
        this.dominantRGB.r = 92 * (1 - blend) + mix.r * blend;
        this.dominantRGB.g = 152 * (1 - blend) + mix.g * blend;
        this.dominantRGB.b = 216 * (1 - blend) + mix.b * blend;

        // Soft tinted steam
        this.steamRGB.r = 250 * (1 - blend * 0.42) + mix.r * (blend * 0.42);
        this.steamRGB.g = 248 * (1 - blend * 0.42) + mix.g * (blend * 0.42);
        this.steamRGB.b = 252 * (1 - blend * 0.42) + mix.b * (blend * 0.42);
      } else {
        this.dominantRGB = { r: 92, g: 152, b: 216 };
        this.steamRGB = { r: 245, g: 248, b: 255 };
      }

      // Count meaningfully present colors
      let activeColors = 0;
      for (let c = 0; c < 5; c++) {
        if (this.totals[c] > 0.032) activeColors++;
      }

      const targetRainbow = activeColors >= 3 && this.totalPigment > 0.16
        ? Math.min(1, (activeColors - 2) * 0.45 + this.totalPigment * 0.65)
        : 0;
      this.rainbowStrength += (targetRainbow - this.rainbowStrength) * Math.min(1, dt * 1.8);

      let mood = 'clear';
      if (this.rainbowStrength > 0.38) {
        mood = 'rainbow';
      } else if (this.foamLevel > 0.35) {
        mood = 'bubble';
      } else if (this.totals[0] > 0.035 && this.totals[1] > 0.035 && (this.totals[0] + this.totals[1]) > this.totalPigment * 0.52) {
        mood = 'sunset';
      } else if ((this.totals[2] > 0.03 || this.totals[4] > 0.03) && this.totals[1] > 0.035) {
        mood = 'emerald';
      } else if (this.totals[0] > 0.035 && this.totals[3] > 0.03) {
        mood = 'sakura';
      } else if (this.totals[2] > 0.035 && this.totals[4] > 0.03) {
        mood = 'soda';
      }

      if (mood !== 'clear' && mood !== this.specialMood) {
        this.specialMood = mood;
        if (!this.discoveredMoods.has(mood)) {
          this.discoveredMoods.add(mood);
          if (typeof this.onMoodDiscover === 'function') {
            this.onMoodDiscover(mood);
          }
        }
      } else if (mood === 'clear' && this.totalPigment < 0.03) {
        this.specialMood = 'clear';
      }
    }

    _rasterizeFluid() {
      const data = this.imgData.data;
      const gw = this.gw;
      const gh = this.gh;
      const mask = this.mask;
      const p0a = this.p[0], p1a = this.p[1], p2a = this.p[2], p3a = this.p[3], p4a = this.p[4];
      const foama = this.foam;
      const sedRa = this.sedR, sedGa = this.sedG, sedBa = this.sedB, sedAa = this.sedA;
      const t = this.time;
      const rain = this.rainbowStrength;
      const vc = this.worldToGrid(545, 505);

      for (let j = 0; j < gh; j++) {
        const row = j * gw;
        const ny = j / gh;
        const dy = (j - vc.gy) * 1.65;
        for (let i = 0; i < gw; i++) {
          const idx = row + i;
          const off = idx * 4;
          const m = mask[idx];
          if (m <= 0) {
            data[off] = 68;
            data[off + 1] = 112;
            data[off + 2] = 176;
            data[off + 3] = 0;
            continue;
          }

          const nx = i / gw;
          const dx = i - vc.gx;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const ang = Math.atan2(dy, dx);

          // Base twilight-sky-reflecting onsen water gradient (just like assets/m03.jpg's rich indigo-blue edge & luminous center)
          const edgeShadow = 0.68 + m * 0.32;
          const wave = Math.sin(dist * 0.36 - t * 1.25 + ang * 2.0) * 0.5 +
                       Math.cos(nx * 14 + ny * 9 - t * 0.85) * 0.5;
          let r = (66 + (1 - ny) * 38 + wave * 8) * edgeShadow;
          let g = (116 + (1 - ny) * 44 + wave * 9) * edgeShadow;
          let b = (186 + (1 - ny) * 32 + wave * 8) * edgeShadow;

          // Subtle warm golden glow reflection from left & top-right lanterns
          const lanternGlow = Math.exp(-((nx - 0.16) * (nx - 0.16) * 12 + ny * ny * 7)) * 0.22 +
                              Math.exp(-((nx - 0.72) * (nx - 0.72) * 14 + ny * ny * 8)) * 0.16;
          r += lanternGlow * 120;
          g += lanternGlow * 84;
          b += lanternGlow * 22;

          // Persistent bottom mineral sediment strata peeking softly through deep water
          const sa = sedAa[idx];
          if (sa > 0.005) {
            const sb = sa * 0.42;
            r = r * (1 - sb) + sedRa[idx] * sb;
            g = g * (1 - sb) + sedGa[idx] * sb;
            b = b * (1 - sb) + sedBa[idx] * sb;
          }

          // Active swirling watercolor pigments
          const p0 = p0a[idx], p1 = p1a[idx], p2 = p2a[idx], p3 = p3a[idx], p4 = p4a[idx];
          const pSum = p0 + p1 + p2 + p3 + p4;
          if (pSum > 0.003) {
            const mix = mixPigmentRGB(p0, p1, p2, p3, p4);
            // Watercolor marbled ribbon contrast: subtle streamline bands!
            const spiralBand = Math.sin(dist * 0.42 - ang * 2.0 - t * 0.75);
            const alpha = Math.min(0.94, 1 - Math.exp(-pSum * 1.45));

            let mr = mix.r;
            let mg = mix.g;
            let mb = mix.b;

            // Prismatic watercolor spiral shimmer when rainbow bath develops (echoing assets/m03.jpg's iconic rainbow swirl!)
            if (rain > 0.04 && pSum > 0.06) {
              const phase = dist * 0.28 - ang * 1.0 - t * 0.55;
              const rr = 188 + 67 * Math.sin(phase);
              const rg = 188 + 67 * Math.sin(phase + 2.094);
              const rb = 188 + 67 * Math.sin(phase + 4.188);
              const rMix = rain * Math.min(0.76, pSum * 0.72) * (0.62 + 0.38 * Math.exp(-dist * 0.012));
              mr = mr * (1 - rMix) + rr * rMix;
              mg = mg * (1 - rMix) + rg * rMix;
              mb = mb * (1 - rMix) + rb * rMix;
            }

            // Crisp milky-cream watercolor marbling along spiral ridges
            const ridge = Math.pow(Math.max(0, spiralBand), 1.6) * 0.32 * Math.min(1, pSum * 1.4);
            mr = mr * (1 - ridge) + 255 * ridge;
            mg = mg * (1 - ridge) + 252 * ridge;
            mb = mb * (1 - ridge) + 255 * ridge;

            r = r * (1 - alpha) + mr * alpha;
            g = g * (1 - alpha) + mg * alpha;
            b = b * (1 - alpha) + mb * alpha;
          }

          // Creamy tinted bath foam floating on surface
          const f = foama[idx];
          if (f > 0.02) {
            const fa = Math.min(0.88, f * 0.58);
            const foamNoise = 0.92 + 0.08 * Math.sin(i * 1.7 + j * 1.3 + t * 1.5);
            const fr = (248 * 0.85 + r * 0.15) * foamNoise;
            const fg = (250 * 0.85 + g * 0.15) * foamNoise;
            const fb = (255 * 0.85 + b * 0.15) * foamNoise;
            r = r * (1 - fa) + fr * fa;
            g = g * (1 - fa) + fg * fa;
            b = b * (1 - fa) + fb * fa;
          }

          data[off] = r > 255 ? 255 : r < 0 ? 0 : r;
          data[off + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
          data[off + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
          data[off + 3] = 255;
        }
      }

      this.ctx.putImageData(this.imgData, 0, 0);
    }

    // Draw the fluid surface + organic watercolor swirl highlights + ripples into main world ctx
    draw(ctx, skyPhase = 0) {
      ctx.save();
      tracePoolPath(ctx, -3);
      ctx.clip();

      // Deep basin backdrop so edges never show seams
      ctx.fillStyle = '#3f6aa8';
      ctx.fillRect(this.x0 - 20, this.y0 - 20, this.wWorld + 40, this.hWorld + 40);

      // Draw smoothly interpolated fluid canvas
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.canvas, this.x0, this.y0, this.wWorld, this.hWorld);

      // Hand-painted translucent spiral watercolor brush highlights (echoes assets/m03.jpg's crisp milky white swirl lines!)
      this._drawSwirlSheen(ctx);

      // Warm twilight sky & lantern specular glints on water
      const glintAlpha = 0.14 + 0.08 * Math.sin(this.time * 1.3);
      const gradL = ctx.createRadialGradient(230, 340, 10, 230, 360, 190);
      gradL.addColorStop(0, `rgba(255, 226, 155, ${glintAlpha})`);
      gradL.addColorStop(1, 'rgba(255, 226, 155, 0)');
      ctx.fillStyle = gradL;
      ctx.fillRect(60, 280, 420, 300);

      const gradR = ctx.createRadialGradient(780, 330, 10, 780, 355, 170);
      gradR.addColorStop(0, `rgba(255, 214, 138, ${glintAlpha * 0.85})`);
      gradR.addColorStop(1, 'rgba(255, 214, 138, 0)');
      ctx.fillStyle = gradR;
      ctx.fillRect(580, 280, 420, 280);

      // Soft inner rock shadow around pool perimeter for depth
      ctx.strokeStyle = 'rgba(42, 54, 92, 0.34)';
      ctx.lineWidth = 18;
      tracePoolPath(ctx, -2);
      ctx.stroke();

      // Expanding interactive water ripples
      ctx.lineCap = 'round';
      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        ctx.save();
        ctx.globalAlpha = rp.alpha;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (rp.r > 18) {
          ctx.globalAlpha = rp.alpha * 0.45;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r * 0.72, rp.r * 0.31, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Subtle night-phase twilight sheen (keeps bath luminous and magical)
      if (skyPhase > 0.35) {
        const nightTint = Math.sin(Math.min(1, (skyPhase - 0.35) / 0.45) * Math.PI) * 0.1;
        ctx.fillStyle = `rgba(38, 32, 86, ${nightTint.toFixed(3)})`;
        ctx.fillRect(this.x0 - 20, this.y0 - 20, this.wWorld + 40, this.hWorld + 40);
      }

      ctx.restore();
    }

    _drawSwirlSheen(ctx) {
      const cx = 545;
      const cy = 510;
      const t = this.time;
      const vis = 0.24 + Math.min(0.42, this.totalPigment * 0.45 + this.rainbowStrength * 0.25);

      ctx.save();
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 3; arm++) {
        const baseA = (arm * Math.PI * 2) / 3 + t * 0.28;
        ctx.beginPath();
        for (let s = 0; s <= 38; s++) {
          const u = s / 38;
          const a = baseA + u * 5.2;
          const rx = 14 + u * 230;
          const ry = 7 + u * 98;
          const wobble = Math.sin(u * 10 - t * 1.4 + arm) * 3.5;
          const px = cx + Math.cos(a) * (rx + wobble);
          const py = cy + Math.sin(a) * (ry + wobble * 0.45);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(255, 253, 248, ${(vis * (0.45 + arm * 0.08)).toFixed(3)})`;
        ctx.lineWidth = 2.6 + (arm === 0 ? 1.2 : 0);
        ctx.stroke();
      }

      // Delicate drifting horizontal shimmer glints across the pool
      ctx.strokeStyle = 'rgba(255, 252, 244, 0.24)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 11; k++) {
        const px = 210 + ((k * 173 + t * (10 + (k % 3) * 5)) % 760);
        const py = 335 + ((k * 67) % 300);
        const len = 18 + Math.sin(t * 1.8 + k) * 9;
        ctx.beginPath();
        ctx.moveTo(px - len, py);
        ctx.quadraticCurveTo(px, py - 2.5, px + len, py);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  Onsen.FluidSim = FluidSim;
})();

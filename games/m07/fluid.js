(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});

  class FluidField {
    constructor(width, height) {
      this.cols = 28;
      this.rows = 16;
      const n = this.cols * this.rows;
      this.vx = new Float32Array(n);
      this.vy = new Float32Array(n);
      this.vxTmp = new Float32Array(n);
      this.vyTmp = new Float32Array(n);
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);

      // Liquid/dissolving watercolor traces & persistent seabed stains
      this.dyePlumes = [];
      this.seabedStains = [];
      this.waveRibbons = [];
      this.ripples = [];
      this.time = 0;
    }

    resize(width, height) {
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);
    }

    _idx(c, r) {
      return r * this.cols + c;
    }

    addForce(px, py, fx, fy, radius) {
      const rPx = radius || Math.min(this.width, this.height) * 0.16;
      const cellW = this.width / this.cols;
      const cellH = this.height / this.rows;
      const minC = Math.max(0, Math.floor((px - rPx) / cellW));
      const maxC = Math.min(this.cols - 1, Math.ceil((px + rPx) / cellW));
      const minR = Math.max(0, Math.floor((py - rPx) / cellH));
      const maxR = Math.min(this.rows - 1, Math.ceil((py + rPx) / cellH));
      const invR2 = 1 / (rPx * rPx);

      for (let r = minR; r <= maxR; r++) {
        const cy = (r + 0.5) * cellH;
        const dy = cy - py;
        for (let c = minC; c <= maxC; c++) {
          const cx = (c + 0.5) * cellW;
          const dx = cx - px;
          const d2 = dx * dx + dy * dy;
          if (d2 < rPx * rPx) {
            const w = Math.pow(1 - d2 * invR2, 1.35);
            const idx = this._idx(c, r);
            this.vx[idx] = Math.max(-460, Math.min(460, this.vx[idx] + fx * w));
            this.vy[idx] = Math.max(-460, Math.min(460, this.vy[idx] + fy * w));
          }
        }
      }
    }

    addSwirl(px, py, strength, radius) {
      const rPx = radius || Math.min(this.width, this.height) * 0.2;
      const cellW = this.width / this.cols;
      const cellH = this.height / this.rows;
      const minC = Math.max(0, Math.floor((px - rPx) / cellW));
      const maxC = Math.min(this.cols - 1, Math.ceil((px + rPx) / cellW));
      const minR = Math.max(0, Math.floor((py - rPx) / cellH));
      const maxR = Math.min(this.rows - 1, Math.ceil((py + rPx) / cellH));

      for (let r = minR; r <= maxR; r++) {
        const cy = (r + 0.5) * cellH;
        const dy = cy - py;
        for (let c = minC; c <= maxC; c++) {
          const cx = (c + 0.5) * cellW;
          const dx = cx - px;
          const dist = Math.hypot(dx, dy);
          if (dist > 2 && dist < rPx) {
            const t = 1 - dist / rPx;
            const w = t * t * strength;
            const tx = -dy / dist;
            const ty = dx / dist;
            const ix = -dx / dist * 0.28;
            const iy = -dy / dist * 0.28;
            const idx = this._idx(c, r);
            this.vx[idx] = Math.max(-460, Math.min(460, this.vx[idx] + (tx + ix) * w));
            this.vy[idx] = Math.max(-460, Math.min(460, this.vy[idx] + (ty + iy) * w));
          }
        }
      }
    }

    addRadialPulse(px, py, strength, radius) {
      const rPx = radius || Math.min(this.width, this.height) * 0.18;
      const cellW = this.width / this.cols;
      const cellH = this.height / this.rows;
      const minC = Math.max(0, Math.floor((px - rPx) / cellW));
      const maxC = Math.min(this.cols - 1, Math.ceil((px + rPx) / cellW));
      const minR = Math.max(0, Math.floor((py - rPx) / cellH));
      const maxR = Math.min(this.rows - 1, Math.ceil((py + rPx) / cellH));

      for (let r = minR; r <= maxR; r++) {
        const cy = (r + 0.5) * cellH;
        const dy = cy - py;
        for (let c = minC; c <= maxC; c++) {
          const cx = (c + 0.5) * cellW;
          const dx = cx - px;
          const dist = Math.hypot(dx, dy);
          if (dist > 2 && dist < rPx) {
            const w = (1 - dist / rPx) * strength;
            const idx = this._idx(c, r);
            this.vx[idx] = Math.max(-460, Math.min(460, this.vx[idx] + (dx / dist) * w));
            this.vy[idx] = Math.max(-460, Math.min(460, this.vy[idx] + (dy / dist) * w));
          }
        }
      }
    }

    sample(px, py) {
      const gx = (px / this.width) * this.cols - 0.5;
      const gy = (py / this.height) * this.rows - 0.5;
      const c0 = Math.max(0, Math.min(this.cols - 1, Math.floor(gx)));
      const r0 = Math.max(0, Math.min(this.rows - 1, Math.floor(gy)));
      const c1 = Math.min(this.cols - 1, c0 + 1);
      const r1 = Math.min(this.rows - 1, r0 + 1);
      const tx = Math.max(0, Math.min(1, gx - c0));
      const ty = Math.max(0, Math.min(1, gy - r0));

      const i00 = this._idx(c0, r0);
      const i10 = this._idx(c1, r0);
      const i01 = this._idx(c0, r1);
      const i11 = this._idx(c1, r1);

      const vxTop = this.vx[i00] * (1 - tx) + this.vx[i10] * tx;
      const vxBot = this.vx[i01] * (1 - tx) + this.vx[i11] * tx;
      const vyTop = this.vy[i00] * (1 - tx) + this.vy[i10] * tx;
      const vyBot = this.vy[i01] * (1 - tx) + this.vy[i11] * tx;

      // Gentle ambient tide (noticeable living drift, never overpowering player waves)
      const nx = px / this.width;
      const ny = py / this.height;
      const t = this.time;
      const tideX = Math.sin(t * 0.25 + ny * 3.6) * 11 + Math.cos(t * 0.14 + nx * 2.1) * 7;
      const tideY = Math.cos(t * 0.21 + nx * 4.0) * 6.5 + Math.sin(t * 0.29 - ny * 2.4) * 4;

      return {
        vx: vxTop * (1 - ty) + vxBot * ty + tideX,
        vy: vyTop * (1 - ty) + vyBot * ty + tideY
      };
    }

    addDyePlume(x, y, color, radius, vx, vy) {
      if (this.dyePlumes.length > 85) {
        this.dyePlumes.shift();
      }
      this.dyePlumes.push({
        x: x,
        y: y,
        vx: vx || 0,
        vy: vy || 0,
        r: radius || 22,
        maxR: (radius || 22) * (2.8 + Math.random() * 1.4),
        h: color.h,
        s: Math.min(86, (color.s || 65) + 6),
        l: color.l || 80,
        alpha: 0.42,
        life: 0,
        maxLife: 5.5 + Math.random() * 3.5,
        stained: false
      });
    }

    addSeabedStain(nx, ny, color, radiusNorm) {
      for (let i = 0; i < this.seabedStains.length; i++) {
        const st = this.seabedStains[i];
        const d = Math.hypot(st.nx - nx, st.ny - ny);
        if (d < 0.075) {
          const dh = ((color.h - st.h + 540) % 360) - 180;
          st.h = (st.h + dh * 0.42 + 360) % 360;
          st.s = Math.min(86, st.s * 0.65 + (color.s || 68) * 0.35 + 5);
          st.l = st.l * 0.65 + (color.l || 78) * 0.35;
          st.r = Math.min(0.20, st.r + 0.012);
          st.strength = Math.min(0.84, st.strength + 0.16);
          st.pulse = 1;
          return;
        }
      }
      if (this.seabedStains.length >= 34) {
        this.seabedStains.shift();
      }
      this.seabedStains.push({
        nx: Math.max(0.03, Math.min(0.97, nx)),
        ny: Math.max(0.60, Math.min(0.96, ny)),
        r: radiusNorm || 0.095,
        h: color.h,
        s: Math.min(86, (color.s || 66) + 6),
        l: color.l || 78,
        strength: 0.42,
        pulse: 1
      });
    }

    addWaveRibbonPoint(pointerId, x, y, vx, vy, color) {
      let ribbon = null;
      for (let i = this.waveRibbons.length - 1; i >= 0; i--) {
        if (this.waveRibbons[i].pointerId === pointerId && !this.waveRibbons[i].closed) {
          ribbon = this.waveRibbons[i];
          break;
        }
      }
      if (!ribbon) {
        if (this.waveRibbons.length > 16) {
          this.waveRibbons.shift();
        }
        ribbon = {
          pointerId: pointerId,
          points: [],
          closed: false,
          hue: color ? color.h : 196
        };
        this.waveRibbons.push(ribbon);
      }
      ribbon.points.push({
        x: x,
        y: y,
        vx: vx * 0.14,
        vy: vy * 0.14,
        age: 0,
        maxAge: 3.1
      });
      if (ribbon.points.length > 42) {
        ribbon.points.shift();
      }
    }

    closeWaveRibbon(pointerId) {
      for (let i = 0; i < this.waveRibbons.length; i++) {
        if (this.waveRibbons[i].pointerId === pointerId) {
          this.waveRibbons[i].closed = true;
        }
      }
    }

    addRipple(x, y, color, maxRadius) {
      if (this.ripples.length > 30) {
        this.ripples.shift();
      }
      this.ripples.push({
        x: x,
        y: y,
        r: 8,
        maxR: maxRadius || Math.min(this.width, this.height) * 0.15,
        h: color ? color.h : 195,
        s: color ? color.s : 65,
        l: color ? color.l : 88,
        life: 0,
        maxLife: 1.55
      });
    }

    step(dt) {
      this.time += dt;

      const cols = this.cols;
      const rows = this.rows;
      const damp = Math.pow(0.42, dt); // Longer-lasting silky current momentum
      const diff = Math.min(0.45, dt * 3.6);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          let sumX = this.vx[i];
          let sumY = this.vy[i];
          let count = 1;
          if (c > 0) { sumX += this.vx[i - 1]; sumY += this.vy[i - 1]; count++; }
          if (c < cols - 1) { sumX += this.vx[i + 1]; sumY += this.vy[i + 1]; count++; }
          if (r > 0) { sumX += this.vx[i - cols]; sumY += this.vy[i - cols]; count++; }
          if (r < rows - 1) { sumX += this.vx[i + cols]; sumY += this.vy[i + cols]; count++; }

          const avgX = sumX / count;
          const avgY = sumY / count;
          this.vxTmp[i] = (this.vx[i] * (1 - diff) + avgX * diff) * damp;
          this.vyTmp[i] = (this.vy[i] * (1 - diff) + avgY * diff) * damp;
        }
      }
      const swapX = this.vx; this.vx = this.vxTmp; this.vxTmp = swapX;
      const swapY = this.vy; this.vy = this.vyTmp; this.vyTmp = swapY;

      for (let i = this.dyePlumes.length - 1; i >= 0; i--) {
        const p = this.dyePlumes[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.dyePlumes.splice(i, 1);
          continue;
        }
        const f = this.sample(p.x, p.y);
        p.vx = p.vx * Math.pow(0.22, dt) + f.vx * 0.45 * dt;
        p.vy = p.vy * Math.pow(0.22, dt) + (f.vy * 0.45 + 7) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const progress = p.life / p.maxLife;
        p.r = p.r + (p.maxR - p.r) * dt * 0.65;
        p.alpha = 0.42 * Math.sin(Math.min(1, progress * 3.5) * Math.PI * 0.5) * Math.pow(1 - progress, 1.25);

        if (!p.stained && p.y > this.height * 0.64) {
          p.stained = true;
          this.addSeabedStain(p.x / this.width, p.y / this.height, p, 0.095);
        }
      }

      for (let i = 0; i < this.seabedStains.length; i++) {
        if (this.seabedStains[i].pulse > 0) {
          this.seabedStains[i].pulse = Math.max(0, this.seabedStains[i].pulse - dt * 1.2);
        }
      }

      for (let i = this.waveRibbons.length - 1; i >= 0; i--) {
        const rib = this.waveRibbons[i];
        for (let j = rib.points.length - 1; j >= 0; j--) {
          const pt = rib.points[j];
          pt.age += dt;
          const f = this.sample(pt.x, pt.y);
          pt.x += (pt.vx + f.vx * 0.25) * dt;
          pt.y += (pt.vy + f.vy * 0.25 - 3) * dt;
          pt.vx *= Math.pow(0.4, dt);
          pt.vy *= Math.pow(0.4, dt);
          if (pt.age >= pt.maxAge) {
            rib.points.splice(j, 1);
          }
        }
        if (rib.points.length === 0 && rib.closed) {
          this.waveRibbons.splice(i, 1);
        }
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life += dt;
        if (rp.life >= rp.maxLife) {
          this.ripples.splice(i, 1);
          continue;
        }
        const t = rp.life / rp.maxLife;
        rp.r = 8 + (rp.maxR - 8) * (1 - Math.pow(1 - t, 2.2));
      }
    }
  }

  JellySea.FluidField = FluidField;
})();

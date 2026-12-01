// Storybook Painterly 2D Canvas Renderer for Sound-Swap Hill (おとかえっこ の おか)
// Zero text — communicates entirely through shapes, motion, eyes, color, and particles.

(function () {
  const { VOICES, SKY_THEMES } = window.World;

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createPaperPattern() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 230 + Math.floor(Math.random() * 25);
      d[i] = v;
      d[i + 1] = v - 4;
      d[i + 2] = v - 10;
      d[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.paperCanvas = createPaperPattern();
      this.paperPattern = null;
    }

    _getTheme(world) {
      const a = SKY_THEMES[world.prevThemeIndex];
      const b = SKY_THEMES[world.themeIndex];
      const t = world.themeBlend;
      if (t >= 0.999) return b;
      return {
        skyTop: lerpColor(a.skyTop, b.skyTop, t),
        skyBottom: lerpColor(a.skyBottom, b.skyBottom, t),
        hillFar: lerpColor(a.hillFar, b.hillFar, t),
        hillMid: lerpColor(a.hillMid, b.hillMid, t),
        hillNear: lerpColor(a.hillNear, b.hillNear, t),
        pondOuter: lerpColor(a.pondOuter, b.pondOuter, t),
        pondInner: lerpColor(a.pondInner, b.pondInner, t),
        sunCore: lerpColor(a.sunCore, b.sunCore, t),
        sunRays: lerpColor(a.sunRays, b.sunRays, t),
        starsAlpha: lerp(a.starsAlpha, b.starsAlpha, t),
        fireflies: b.fireflies || a.fireflies,
      };
    }

    render(world) {
      const ctx = this.ctx;
      const w = world.width;
      const h = world.height;
      const theme = this._getTheme(world);

      ctx.save();
      // Subtle celebratory lift-off camera wiggle
      if (world.hill && world.hill.shake > 0.01) {
        const s = world.hill.shake * 7;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }

      this._drawSkyAndHills(ctx, world, theme, w, h);
      this._drawCosmicWeatherBack(ctx, world, w, h);
      this._drawHillSpiritOrTitan(ctx, world, w, h);
      this._drawParadeWave(ctx, world, w, h);
      this._drawShockwaves(ctx, world);
      this._drawTopBar(ctx, world, theme);
      this._drawModifiers(ctx, world);
      this._drawResidents(ctx, world);
      this._drawDragTethers(ctx, world);
      this._drawAutoSwaps(ctx, world);
      this._drawBlobs(ctx, world);
      this._drawBubbles(ctx, world);
      this._drawEnergySparks(ctx, world);
      this._drawParticles(ctx, world);
      this._drawComet(ctx, world);
      this._drawIdleHint(ctx, world);

      // Subtle warm storybook paper grain overlay
      if (!this.paperPattern) {
        this.paperPattern = ctx.createPattern(this.paperCanvas, 'repeat');
      }
      if (this.paperPattern) {
        ctx.fillStyle = this.paperPattern;
        ctx.fillRect(0, 0, w, h);
      }

      // Opening wake-bell overlay (fades out smoothly when tapped)
      if (world.curtainProgress < 1) {
        this._drawOpeningBell(ctx, world, w, h);
      }

      ctx.restore();
    }

    _drawSkyAndHills(ctx, world, theme, w, h) {
      const lift = world.hill ? world.hill.liftProgress : 0;

      // Sky gradient (smoothly morphs into deep velvety Cosmic Aurora Sky as the Hill lifts off!)
      const cosmicTop = '#171C54';
      const cosmicBottom = '#4F3A8C';
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.85);
      skyGrad.addColorStop(0, lift > 0 ? lerpColor(theme.skyTop, cosmicTop, lift) : theme.skyTop);
      skyGrad.addColorStop(1, lift > 0 ? lerpColor(theme.skyBottom, cosmicBottom, lift) : theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Sweeping silky Cosmic Aurora Ribbons colored by the Giant Titan's current voice!
      if (lift > 0.02) {
        const titanVoice = VOICES[world.hill.recipe.voices[0]] || VOICES.harp;
        const titanVoice2 = world.hill.recipe.voices[1] ? VOICES[world.hill.recipe.voices[1]] : null;
        ctx.save();
        ctx.globalAlpha = lift * 0.44;
        for (let band = 0; band < 3; band++) {
          const baseY = h * (0.14 + band * 0.15);
          const bandH = h * 0.22;
          const grad = ctx.createLinearGradient(0, baseY - bandH * 0.35, 0, baseY + bandH);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          grad.addColorStop(0.45, band === 1 && titanVoice2 ? titanVoice2.color : titanVoice.color);
          grad.addColorStop(0.75, band === 2 ? '#7EF5B5' : titanVoice.accent);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          const steps = 14;
          for (let i = 0; i <= steps; i++) {
            const x = (i / steps) * w;
            const wave = Math.sin(x * 0.0055 + world.time * (0.8 + band * 0.3) + band * 2.1) * h * 0.065;
            if (i === 0) ctx.moveTo(x, baseY + wave);
            else ctx.lineTo(x, baseY + wave);
          }
          for (let i = steps; i >= 0; i--) {
            const x = (i / steps) * w;
            const wave2 = Math.sin(x * 0.0048 + world.time * (0.65 + band * 0.25) + band * 1.4 + 1.2) * h * 0.055;
            ctx.lineTo(x, baseY + bandH + wave2);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Twinkling stars (bright & plentiful in Cosmos Mode!)
      const starAlpha = Math.max(theme.starsAlpha, lift);
      if (starAlpha > 0.02) {
        world.stars.forEach((s) => {
          const tw = 0.45 + 0.55 * Math.sin(world.time * 2.6 + s.phase);
          ctx.save();
          ctx.globalAlpha = starAlpha * tw;
          ctx.fillStyle = '#FFFCE0';
          this._drawFourPointStar(ctx, s.nx * w, s.ny * h * (1 + lift * 0.7), s.r * (1.6 + lift * 0.6));
          ctx.restore();
        });
      }

      // Floating pastel candy planets in Cosmos Mode!
      if (lift > 0.05 && world.cosmicPlanets) {
        ctx.save();
        ctx.globalAlpha = lift;
        world.cosmicPlanets.forEach((pl) => {
          const px = pl.nx * w;
          const py = pl.ny * h + Math.sin(world.time * 1.4 + pl.phase) * 8 - (1 - lift) * 60;
          const pr = world.unit * pl.r;
          ctx.save();
          ctx.translate(px, py);
          if (pl.ring) {
            ctx.strokeStyle = 'rgba(255, 248, 195, 0.75)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 0, pr * 1.65, pr * 0.42, -0.25, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = pl.color;
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(-pr * 0.3, -pr * 0.3, pr * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();
      }

      // Soft drifting background clouds (fade nicely into starlight haze during Cosmos)
      if (lift < 0.95) {
        ctx.save();
        ctx.globalAlpha = (1 - lift) * 0.34;
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 0.28 + world.time * 0.008 * (i % 2 ? 1 : 0.7)) % 1.25 - 0.12) * w;
          const cy = h * (0.14 + (i % 3) * 0.09) + lift * h * 0.3;
          const s = world.unit * (0.045 + (i % 2) * 0.015);
          [
            [cx, cy, s],
            [cx - s * 0.85, cy + s * 0.2, s * 0.72],
            [cx + s * 0.85, cy + s * 0.22, s * 0.76],
          ].forEach(([px, py, pr]) => {
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();
      }

      // Ground hills glide gracefully downward as we soar into the Sound Cosmos!
      const groundDrop = lift * h * 0.58;

      if (lift < 0.98) {
        ctx.save();
        ctx.translate(0, groundDrop);
        ctx.globalAlpha = Math.max(0, 1 - lift * 1.15);

        // Far rolling hill
        ctx.fillStyle = theme.hillFar;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.52);
        ctx.bezierCurveTo(w * 0.22, h * 0.36, w * 0.48, h * 0.44, w * 0.72, h * 0.38);
        ctx.bezierCurveTo(w * 0.86, h * 0.34, w * 0.96, h * 0.40, w, h * 0.44);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Mid rolling hill
        ctx.fillStyle = theme.hillMid;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.58);
        ctx.bezierCurveTo(w * 0.18, h * 0.49, w * 0.42, h * 0.44, w * 0.64, h * 0.52);
        ctx.bezierCurveTo(w * 0.80, h * 0.58, w * 0.92, h * 0.50, w, h * 0.54);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Shimmering pond on right for the whale
        const whale = world.residents.find((r) => r.id === 'whale');
        if (whale) {
          const px = whale.groundX || whale.x;
          const py = (whale.groundY || whale.y) + whale.radius * 0.34;
          const prx = whale.radius * 1.65;
          const pry = whale.radius * 0.66;
          ctx.save();
          ctx.fillStyle = theme.pondOuter;
          ctx.beginPath();
          ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.pondInner;
          ctx.beginPath();
          ctx.ellipse(px, py - pry * 0.06, prx * 0.82, pry * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 2; i++) {
            const rp = ((world.time * 0.45 + i * 0.5) % 1);
            ctx.globalAlpha = (1 - rp) * 0.65 * Math.max(0, 1 - lift * 1.2);
            ctx.beginPath();
            ctx.ellipse(px, py, prx * (0.45 + rp * 0.52), pry * (0.4 + rp * 0.52), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // Foreground shelf: grassy meadow on ground -> morphs into dreamy pastel Starlight Cloud Shelf in Cosmos!
      const shelfColor = lift > 0 ? lerpColor(theme.hillNear, '#6A58B8', lift) : theme.hillNear;
      ctx.fillStyle = shelfColor;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.bezierCurveTo(w * 0.25, h * 0.73, w * 0.50, h * 0.79, w * 0.76, h * 0.74);
      ctx.bezierCurveTo(w * 0.88, h * 0.72, w * 0.96, h * 0.75, w, h * 0.77);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Fluffy glowing starlight cloud edge when in Cosmos!
      ctx.strokeStyle = lift > 0.3 ? 'rgba(255, 240, 255, 0.55)' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 4 + lift * 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.78);
      ctx.bezierCurveTo(w * 0.25, h * 0.73, w * 0.50, h * 0.79, w * 0.76, h * 0.74);
      ctx.bezierCurveTo(w * 0.88, h * 0.72, w * 0.96, h * 0.75, w, h * 0.77);
      ctx.stroke();

      // Swaying grass tufts (fade out as we lift into space)
      if (lift < 0.85) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - lift * 1.3);
        world.grassTufts.forEach((tuft, idx) => {
          const gx = tuft.nx * w;
          const gy = tuft.ny * h + (tuft.ny < 0.75 ? groundDrop : 0);
          const sway = Math.sin(world.time * 1.9 + tuft.phase) * 0.14 + Math.sin(world.time * 14) * tuft.wiggle * 0.45;
          const sc = world.unit * 0.015 * tuft.size;
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(sway);
          ctx.strokeStyle = 'rgba(42, 118, 64, 0.35)';
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-sc * 0.6, -sc, -sc * 0.9, -sc * 1.3);
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(0, -sc * 1.1, sc * 0.1, -sc * 1.55);
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(sc * 0.6, -sc, sc * 0.95, -sc * 1.2);
          ctx.stroke();

          if (idx % 3 === 0) {
            ctx.fillStyle = idx % 6 === 0 ? '#FFF4A3' : '#FFD1E6';
            ctx.beginPath();
            ctx.arc(sc * 0.1, -sc * 1.65, sc * 0.36, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
        ctx.restore();
      }

      // Fireflies at starry night or Cosmos!
      if (theme.fireflies || lift > 0.2) {
        const fAlpha = Math.max(theme.fireflies ? 1 : 0, lift);
        world.fireflies.forEach((f) => {
          const fx = (f.nx + Math.sin(world.time * f.speed + f.phase) * 0.04) * w;
          const fy = (f.ny + Math.cos(world.time * f.speed * 1.3 + f.phase) * 0.03) * h;
          const glow = (0.35 + 0.65 * Math.sin(world.time * 3 + f.phase)) * fAlpha;
          ctx.save();
          ctx.globalAlpha = glow * 0.85;
          ctx.fillStyle = '#FFF79A';
          ctx.beginPath();
          ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = glow * 0.3;
          ctx.beginPath();
          ctx.arc(fx, fy, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    }

    _drawParadeWave(ctx, world, w, h) {
      if (!world.paradePlaying && world.paradeWaveX < 0) return;
      const wx = world.paradeWaveX * w;
      if (wx < -w * 0.2 || wx > w * 1.2) return;
      ctx.save();
      const grad = ctx.createLinearGradient(wx - 90, 0, wx + 90, 0);
      grad.addColorStop(0, 'rgba(255, 240, 150, 0)');
      grad.addColorStop(0.5, 'rgba(255, 250, 195, 0.32)');
      grad.addColorStop(1, 'rgba(255, 240, 150, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(wx - 90, 0, 180, h);
      ctx.restore();
    }

    _drawTopBar(ctx, world, theme) {
      const sun = world.sun;
      const hat = world.magicHat;
      const bell = world.resetBell;

      // 1. Garland vine with 6 Flower-Lantern discovery buds flanking the sun!
      const lanternOffsets = [-2.95, -2.05, -1.25, 1.25, 2.05, 2.95];
      const spacing = Math.min(world.width * 0.072, sun.radius * 1.55);
      const lanternColors = ['#FF7EB6', '#FFB833', '#5EC8F2', '#A26BFF', '#3DD9B5', '#FF785A'];

      // Delicate dotted garland arc
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(sun.x + lanternOffsets[0] * spacing, sun.y + 8);
      ctx.quadraticCurveTo(sun.x, sun.y + 24, sun.x + lanternOffsets[5] * spacing, sun.y + 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      lanternOffsets.forEach((off, i) => {
        const lx = sun.x + off * spacing;
        const ly = sun.y + 12 + (1 - Math.abs(off) / 3.2) * 8;
        const bloom = world.lanternAnimations[i] || 0;
        const isLit = i < world.lanternCount;
        const r = Math.max(9, sun.radius * 0.25);

        ctx.save();
        ctx.translate(lx, ly);
        if (isLit) {
          const sc = 0.85 + bloom * 0.35 + Math.sin(world.time * 3 + i) * 0.06;
          ctx.scale(sc, sc);
          // Warm glow
          ctx.fillStyle = lanternColors[i];
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          // 5 blooming flower petals
          ctx.fillStyle = lanternColors[i];
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2 + world.time * 0.35;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          // Sunny center
          ctx.fillStyle = '#FFF7B8';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Sleeping little bud
          ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      });

      // 2. Center: Smiling Pinwheel-Sun (Parade Conductor!)
      ctx.save();
      ctx.translate(sun.x, sun.y);
      const sunScale = 1 + sun.bounce * 0.22 + (world.paradePlaying ? Math.sin(world.time * 9) * 0.05 : 0);
      ctx.scale(sunScale, sunScale);

      // Soft pulsing halo when Parade Jam is playing
      if (world.paradePlaying) {
        const haloR = sun.radius * (1.42 + Math.sin(world.time * 8) * 0.1);
        const hGrad = ctx.createRadialGradient(0, 0, sun.radius * 0.6, 0, 0, haloR);
        hGrad.addColorStop(0, 'rgba(255, 238, 120, 0.65)');
        hGrad.addColorStop(1, 'rgba(255, 170, 220, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating pinwheel rays
      ctx.save();
      ctx.rotate(sun.angle);
      const rayCount = 8;
      const pinColors = ['#FF7EB6', '#FFB833', '#FFE05C', '#7CE6A2', '#5EC8F2', '#A26BFF', '#FF8E6E', '#FFD166'];
      for (let i = 0; i < rayCount; i++) {
        ctx.save();
        ctx.rotate((i / rayCount) * Math.PI * 2);
        ctx.fillStyle = world.paradePlaying ? pinColors[i] : theme.sunRays;
        ctx.beginPath();
        ctx.moveTo(0, -sun.radius * 0.55);
        ctx.quadraticCurveTo(sun.radius * 0.45, -sun.radius * 1.12, 0, -sun.radius * 1.32);
        ctx.quadraticCurveTo(-sun.radius * 0.28, -sun.radius * 1.0, 0, -sun.radius * 0.55);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Sun face circle
      ctx.fillStyle = theme.sunCore;
      ctx.strokeStyle = '#FFF8DB';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, sun.radius * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute sun face (or musical note smile when playing)
      this._drawSimpleFace(ctx, 0, 2, sun.radius * 0.65, world.paradePlaying ? 0.8 : 0.15, false, 0, 0, world.paradePlaying);
      ctx.restore();

      // 3. Left: Magic Star-Hat (Random Shuffle Toy!)
      ctx.save();
      ctx.translate(hat.x, hat.y);
      const hatSc = 1 + hat.bounce * 0.25;
      ctx.scale(hatSc, hatSc);
      ctx.rotate(hat.tilt + Math.sin(world.time * 2.2) * 0.05);

      // Soft round badge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, hat.radius * 1.08, 0, Math.PI * 2);
      ctx.fill();

      // Wizard hat cone & brim
      const hr = hat.radius * 0.78;
      ctx.fillStyle = '#7E57C2';
      ctx.strokeStyle = '#4A2C7A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-hr * 0.72, hr * 0.35);
      ctx.quadraticCurveTo(-hr * 0.15, -hr * 0.65, hr * 0.22, -hr * 0.95);
      ctx.quadraticCurveTo(hr * 0.45, -hr * 0.25, hr * 0.72, hr * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hat brim
      ctx.fillStyle = '#9575CD';
      ctx.beginPath();
      ctx.ellipse(0, hr * 0.38, hr * 0.98, hr * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden star on hat
      ctx.fillStyle = '#FFE05C';
      this._drawFourPointStar(ctx, 0, -hr * 0.1, hr * 0.34);
      ctx.restore();

      // 4. Right: Gentle Reset Chime-Bell (Restore calm native voices!)
      ctx.save();
      ctx.translate(bell.x, bell.y);
      const bellSc = 1 + bell.bounce * 0.25;
      ctx.scale(bellSc, bellSc);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, bell.radius * 1.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(bell.swing);
      const br = bell.radius * 0.72;
      // Soft leaf/handle on top
      ctx.fillStyle = '#72D687';
      ctx.beginPath();
      ctx.ellipse(br * 0.22, -br * 0.78, br * 0.32, br * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Bell dome
      ctx.fillStyle = '#70D6FF';
      ctx.strokeStyle = '#2B7DA3';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-br * 0.75, br * 0.45);
      ctx.quadraticCurveTo(-br * 0.6, -br * 0.65, 0, -br * 0.72);
      ctx.quadraticCurveTo(br * 0.6, -br * 0.65, br * 0.75, br * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bell clapper
      ctx.fillStyle = '#FFE05C';
      ctx.beginPath();
      ctx.arc(0, br * 0.56, br * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawModifiers(ctx, world) {
      world.modifiers.forEach((mod) => {
        const r = mod.radius;
        ctx.save();
        ctx.translate(mod.x, mod.y);

        // Soft ground shadow
        ctx.fillStyle = 'rgba(30, 75, 45, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.78, r * 1.05, r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hover glow ring when carrying a blob near it
        if (mod.hoverGlow > 0.02 || mod.activeFlash > 0.02) {
          const glow = Math.max(mod.hoverGlow, mod.activeFlash);
          ctx.save();
          ctx.globalAlpha = glow * 0.65;
          ctx.fillStyle = mod.id === 'big' ? '#FFD166' : mod.id === 'tiny' ? '#9BF6FF' : '#FFADDF';
          ctx.beginPath();
          ctx.arc(0, 0, r * (1.28 + glow * 0.2), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const sc = 1 + mod.bounce * 0.22 + mod.hoverGlow * 0.1;
        ctx.scale(sc, 2 - sc * 0.98 > 0.7 ? 1 + mod.bounce * 0.18 + mod.hoverGlow * 0.1 : sc);

        if (mod.id === 'big') {
          this._drawBigTubaStump(ctx, r, world.time);
        } else if (mod.id === 'wobble') {
          this._drawJellyTrampoline(ctx, r, world.time, mod.hoverGlow);
        } else if (mod.id === 'tiny') {
          this._drawTinyChimeCup(ctx, r, world.time);
        }

        ctx.restore();
      });
    }

    // Contraption 1: Giant Tuba-Stump (makes sounds HUGE, DEEP, SLOW!)
    _drawBigTubaStump(ctx, r, time) {
      const breathe = Math.sin(time * 2.2) * 0.04;
      ctx.scale(1 + breathe, 1 - breathe);

      // Cozy chunky wood base
      ctx.fillStyle = '#B57B4C';
      ctx.strokeStyle = '#6E4526';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, r * 0.72);
      ctx.quadraticCurveTo(-r * 0.56, r * 0.1, -r * 0.48, -r * 0.15);
      ctx.lineTo(r * 0.48, -r * 0.15);
      ctx.quadraticCurveTo(r * 0.56, r * 0.1, r * 0.68, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Huge flared golden brass tuba bell opening up!
      const bellGrad = ctx.createLinearGradient(-r, -r * 0.6, r, 0);
      bellGrad.addColorStop(0, '#FFE066');
      bellGrad.addColorStop(0.5, '#FFB833');
      bellGrad.addColorStop(1, '#E08B1B');
      ctx.fillStyle = bellGrad;
      ctx.strokeStyle = '#8A520A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, 0);
      ctx.quadraticCurveTo(-r * 0.85, -r * 0.35, -r * 1.05, -r * 0.55);
      ctx.quadraticCurveTo(0, -r * 0.92, r * 1.05, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.35, r * 0.46, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep tuba opening ellipse
      ctx.fillStyle = '#733D0E';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.56, r * 0.88, r * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sleepy cozy eyes on stump
      ctx.fillStyle = '#4A2B13';
      ctx.beginPath();
      ctx.arc(-r * 0.22, r * 0.3, r * 0.08, 0, Math.PI * 2);
      ctx.arc(r * 0.22, r * 0.3, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF9EB5';
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(-r * 0.36, r * 0.38, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.36, r * 0.38, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Contraption 2: Wiggly Jelly-Trampoline (makes sounds WOBBLY + ECHO!)
    _drawJellyTrampoline(ctx, r, time, hover) {
      const wigg = Math.sin(time * 7.5) * (0.07 + hover * 0.06);
      ctx.transform(1 + wigg * 0.5, 0, wigg, 1 - wigg * 0.35, 0, 0);

      // Cute bouncy coiled feet
      ctx.strokeStyle = '#7A4FA3';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      [-0.58, 0.58].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(r * side, r * 0.25);
        ctx.lineTo(r * side * 1.15, r * 0.72);
        ctx.stroke();
      });

      // Pudding-jelly dome
      const jGrad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.45);
      jGrad.addColorStop(0, '#FFB5E8');
      jGrad.addColorStop(0.55, '#D896FF');
      jGrad.addColorStop(1, '#9E6BFF');
      ctx.fillStyle = jGrad;
      ctx.strokeStyle = '#6839A6';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.96, r * 0.35);
      ctx.bezierCurveTo(-r * 1.05, -r * 0.55, r * 1.05, -r * 0.55, r * 0.96, r * 0.35);
      ctx.quadraticCurveTo(0, r * 0.55, -r * 0.96, r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy top wave highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.18, r * 0.48, r * 0.16, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Wavy swirl symbol + cheerful eyes on jelly belly
      ctx.strokeStyle = '#FFF5FF';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const x = (i / 3) * r * 0.52;
        const y = r * 0.20 + Math.sin(i * 1.7 + time * 8) * r * 0.08;
        if (i === -3) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#4B2878';
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.02, r * 0.075, 0, Math.PI * 2);
      ctx.arc(r * 0.26, -r * 0.02, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.29, -r * 0.05, r * 0.028, 0, Math.PI * 2);
      ctx.arc(r * 0.23, -r * 0.05, r * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }

    // Contraption 3: Fairy Chime-Cup (makes sounds TINY, FAST, SQUEAKY!)
    _drawTinyChimeCup(ctx, r, time) {
      const hop = Math.abs(Math.sin(time * 5.2)) * r * 0.08;
      ctx.translate(0, -hop);

      // Cute delicate pedestal
      ctx.fillStyle = '#FFE484';
      ctx.strokeStyle = '#A6781E';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.62, r * 0.48, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.12, r * 0.6);
      ctx.lineTo(-r * 0.09, r * 0.18);
      ctx.lineTo(r * 0.09, r * 0.18);
      ctx.lineTo(r * 0.12, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Petite sparkling crystal teacup-bell
      const cGrad = ctx.createLinearGradient(-r * 0.55, -r * 0.4, r * 0.55, r * 0.25);
      cGrad.addColorStop(0, '#E0FBFF');
      cGrad.addColorStop(0.5, '#7EE8FA');
      cGrad.addColorStop(1, '#58B8F0');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#2A7FA8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.52, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rim ellipse
      ctx.fillStyle = '#FFFCE8';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.12, r * 0.52, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute sparkly tiny eyes on teacup
      ctx.fillStyle = '#1E5B7A';
      ctx.beginPath();
      ctx.arc(-r * 0.18, r * 0.14, r * 0.065, 0, Math.PI * 2);
      ctx.arc(r * 0.18, r * 0.14, r * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.20, r * 0.11, r * 0.025, 0, Math.PI * 2);
      ctx.arc(r * 0.16, r * 0.11, r * 0.025, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling mini stars dancing above!
      for (let i = 0; i < 3; i++) {
        const a = time * 2.5 + i * 2.1;
        const sx = Math.cos(a) * r * 0.55;
        const sy = -r * 0.55 + Math.sin(a * 1.4) * r * 0.16;
        ctx.fillStyle = i === 1 ? '#FF9AD5' : '#FFF176';
        this._drawFourPointStar(ctx, sx, sy, r * 0.16);
      }
    }

    _drawResidents(ctx, world) {
      // Draw residents sorted by Y so foreground overlaps naturally
      const sorted = [...world.residents].sort((a, b) => a.y - b.y);
      sorted.forEach((res) => this._drawResident(ctx, world, res));
    }

    _drawResident(ctx, world, res) {
      const r = res.radius;
      const t = world.time;
      const isSinging = res.singTimer > 0;
      const singProg = isSinging ? Math.sin((res.singTimer / res.singDuration) * Math.PI) : 0;

      ctx.save();
      ctx.translate(res.x, res.y);

      // Soft ground shadow (skip for sky cloud)
      if (res.id !== 'cloud') {
        const shadowScale = Math.max(0.6, 1 - res.jumpY / (r * 2.5)) * res.sizeVisual;
        ctx.fillStyle = res.id === 'whale' ? 'rgba(20, 110, 130, 0.22)' : 'rgba(35, 85, 50, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.85, r * 0.82 * shadowScale, r * 0.22 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hover or parade glow halo behind resident
      const glow = Math.max(res.hoverGlow, res.paradeGlow, singProg * 0.6);
      if (glow > 0.02) {
        const mainVoice = VOICES[res.recipe.voices[0]] || VOICES.meow;
        ctx.save();
        ctx.globalAlpha = glow * 0.45;
        ctx.fillStyle = mainVoice.light;
        ctx.beginPath();
        ctx.arc(0, -res.jumpY, r * res.sizeVisual * (1.28 + glow * 0.18), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Apply jump, idle float, scale, squash-stretch, tilt, and wobble!
      const idleBob = Math.sin(t * (res.recipe.size === 'tiny' ? 5.2 : 2.3) + res.phase) * (res.id === 'cloud' ? 7 : 3);
      ctx.translate(0, -res.jumpY + idleBob);

      const sx = res.sizeVisual * (1 - res.squash * 0.24);
      const sy = res.sizeVisual * (1 + res.squash * 0.24);
      ctx.scale(sx, sy);

      const tiltWobble = res.tilt + (res.wobbleVisual > 0.05 ? Math.sin(t * 11 + res.phase) * 0.12 * res.wobbleVisual : 0);
      ctx.rotate(tiltWobble);

      // Real-time jelly shear when wobble mutation is active!
      if (res.wobbleVisual > 0.05) {
        const sh = Math.sin(t * 13 + res.phase) * 0.16 * res.wobbleVisual;
        ctx.transform(1, 0, sh, 1, 0, 0);
      }

      // Draw fusion aura ring if wearing 2 combined voices!
      if (res.recipe.voices.length > 1) {
        const vA = VOICES[res.recipe.voices[0]];
        const vB = VOICES[res.recipe.voices[1]];
        ctx.save();
        ctx.rotate(t * 1.4);
        ctx.lineWidth = 4;
        ctx.strokeStyle = vA.color;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = vB.color;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Harp petal collar BEHIND the resident if mutated with harp!
      const hasHarpMut = res.id !== 'flower' && res.recipe.voices.includes('harp');
      if (hasHarpMut) {
        this._drawHarpMutationBack(ctx, r, t);
      }

      // Draw resident base body!
      const mouthAmt = Math.max(res.mouthOpen, singProg);
      const blinking = res.blinking > 0;
      switch (res.id) {
        case 'cloud':
          this._drawCloudBody(ctx, r, t, mouthAmt, blinking, res);
          break;
        case 'cat':
          this._drawCatBody(ctx, r, t, mouthAmt, blinking, res);
          break;
        case 'kettle':
          this._drawKettleBody(ctx, r, t, mouthAmt, blinking, res);
          break;
        case 'mushroom':
          this._drawMushroomBody(ctx, r, t, mouthAmt, blinking, res);
          break;
        case 'flower':
          this._drawFlowerBody(ctx, r, t, mouthAmt, blinking, res);
          break;
        case 'whale':
          this._drawWhaleBody(ctx, r, t, mouthAmt, blinking, res);
          break;
      }

      // Draw stackable visual mutations ON TOP of the resident!
      this._drawMutationsOverlay(ctx, res, r, t);

      ctx.restore();
    }

    _drawCloudBody(ctx, r, t, mouth, blinking, res) {
      const tint = res.recipe.voices.includes('meow')
        ? '#FFE8F2'
        : res.recipe.voices.includes('whistle')
        ? '#FFE8E0'
        : '#FFFFFF';

      // Little hanging musical rain charms underneath
      ctx.fillStyle = '#7EE0FF';
      [-0.42, 0, 0.42].forEach((ox, i) => {
        const dy = Math.sin(t * 3.2 + i) * 3;
        ctx.beginPath();
        ctx.arc(ox * r, r * 0.72 + dy, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
      });

      // Fluffy cloud puffs — clean seamless silhouette (outer stroke first, then crisp fill!)
      const puffs = [
        [-r * 0.56, r * 0.08, r * 0.44],
        [-r * 0.16, -r * 0.24, r * 0.50],
        [r * 0.34, -r * 0.14, r * 0.45],
        [r * 0.56, r * 0.14, r * 0.38],
        [0, r * 0.14, r * 0.52],
      ];
      ctx.fillStyle = '#6A9AB8';
      puffs.forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px, py, pr + 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = tint;
      puffs.forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Inner puff highlight
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-r * 0.16, -r * 0.26, r * 0.24, 0, Math.PI * 2);
      ctx.fill();

      this._drawSimpleFace(ctx, 0, r * 0.08, r * 0.62, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawCatBody(ctx, r, t, mouth, blinking, res) {
      // Swishing cat tail behind
      ctx.save();
      ctx.strokeStyle = '#FF9C6E';
      ctx.lineWidth = r * 0.19;
      ctx.lineCap = 'round';
      const swish = Math.sin(t * 3.8 + res.phase) * 0.25;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, r * 0.3);
      ctx.quadraticCurveTo(r * 1.05, r * (0.05 + swish), r * 0.88, -r * (0.45 - swish));
      ctx.stroke();
      ctx.strokeStyle = '#9C4D2B';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();

      // Teacup handle
      ctx.strokeStyle = '#3D9E8E';
      ctx.lineWidth = r * 0.15;
      ctx.beginPath();
      ctx.arc(r * 0.72, r * 0.35, r * 0.26, -Math.PI * 0.45, Math.PI * 0.48);
      ctx.stroke();

      // Cat head peeking out of teacup
      ctx.fillStyle = '#FFC996';
      ctx.strokeStyle = '#8F4C2E';
      ctx.lineWidth = 3.2;

      // Cat ears
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.55, -r * 0.28);
        ctx.lineTo(side * r * 0.62, -r * 0.82);
        ctx.lineTo(side * r * 0.12, -r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFA3C4';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.48, -r * 0.36);
        ctx.lineTo(side * r * 0.53, -r * 0.68);
        ctx.lineTo(side * r * 0.22, -r * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFC996';
      });

      // Round plump cat face
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.12, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forehead tabby stripes
      ctx.strokeStyle = '#E08A55';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      [-0.14, 0, 0.14].forEach((ox) => {
        ctx.beginPath();
        ctx.moveTo(ox * r, -r * 0.64);
        ctx.lineTo(ox * r, -r * 0.46);
        ctx.stroke();
      });

      // Whiskers
      ctx.strokeStyle = '#8F4C2E';
      ctx.lineWidth = 2.2;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.44, -r * 0.08);
        ctx.lineTo(side * r * 0.85, -r * 0.15);
        ctx.moveTo(side * r * 0.44, r * 0.02);
        ctx.lineTo(side * r * 0.84, r * 0.08);
        ctx.stroke();
      });

      // Mint teacup sitting around cat's belly (with cleanly clipped cream stripe!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, r * 0.14);
      ctx.quadraticCurveTo(-r * 0.68, r * 0.82, 0, r * 0.82);
      ctx.quadraticCurveTo(r * 0.68, r * 0.82, r * 0.74, r * 0.14);
      ctx.closePath();
      ctx.fillStyle = '#8CE6D4';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#FFF5D6';
      ctx.fillRect(-r * 0.8, r * 0.38, r * 1.6, r * 0.16);
      ctx.restore();

      ctx.strokeStyle = '#338A7B';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();

      // Cute paws resting on teacup rim
      ctx.fillStyle = '#FFC996';
      ctx.strokeStyle = '#8F4C2E';
      ctx.lineWidth = 2.6;
      [-0.32, 0.32].forEach((ox) => {
        ctx.beginPath();
        ctx.ellipse(ox * r, r * 0.16, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      this._drawSimpleFace(ctx, 0, -r * 0.1, r * 0.56, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawKettleBody(ctx, r, t, mouth, blinking, res) {
      const legKick = Math.sin(t * 4.5 + res.phase) * (mouth > 0.2 ? 0.24 : 0.06);

      // Cute stubby dancing legs
      ctx.strokeStyle = '#7A2E22';
      ctx.lineWidth = r * 0.13;
      ctx.lineCap = 'round';
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.28, r * 0.52);
        ctx.lineTo(side * r * (0.34 + legKick * side), r * 0.84);
        ctx.stroke();
      });

      // Arched top handle
      ctx.strokeStyle = '#5C3A2E';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.arc(0, -r * 0.22, r * 0.66, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Curved brass spout on the right
      ctx.fillStyle = '#FF9070';
      ctx.strokeStyle = '#8A3022';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.52, r * 0.12);
      ctx.quadraticCurveTo(r * 0.96, 0, r * 0.98, -r * 0.44);
      ctx.lineTo(r * 0.78, -r * 0.48);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.12, r * 0.46, -r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Plump enameled kettle body
      const kGrad = ctx.createRadialGradient(-r * 0.22, -r * 0.1, r * 0.1, 0, r * 0.1, r * 0.9);
      kGrad.addColorStop(0, '#FFA088');
      kGrad.addColorStop(1, '#F25C44');
      ctx.fillStyle = kGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, r * 0.46);
      ctx.quadraticCurveTo(-r * 0.76, -r * 0.4, 0, -r * 0.46);
      ctx.quadraticCurveTo(r * 0.76, -r * 0.4, r * 0.68, r * 0.46);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.68, r * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy reflection
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.12, r * 0.14, r * 0.26, 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Lid that hops up when singing!
      const lidLift = mouth * r * 0.22;
      ctx.save();
      ctx.translate(0, -lidLift);
      ctx.rotate(mouth * -0.18);
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#8A520A';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.44, r * 0.42, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.6, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      this._drawSimpleFace(ctx, -r * 0.02, r * 0.1, r * 0.58, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawMushroomBody(ctx, r, t, mouth, blinking, res) {
      // Plump cream stalk
      ctx.fillStyle = '#FFF3D9';
      ctx.strokeStyle = '#8A6648';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.56, r * 0.76, 0, r * 0.78);
      ctx.quadraticCurveTo(r * 0.56, r * 0.76, r * 0.44, r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wide bouncy polka-dot dome cap
      const mGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.45, r * 0.1, 0, -r * 0.2, r * 0.95);
      mGrad.addColorStop(0, '#C49BFF');
      mGrad.addColorStop(1, '#8D52EB');
      ctx.fillStyle = mGrad;
      ctx.strokeStyle = '#502696';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, r * 0.06);
      ctx.bezierCurveTo(-r * 0.98, -r * 0.92, r * 0.98, -r * 0.92, r * 0.92, r * 0.06);
      ctx.quadraticCurveTo(0, r * 0.24, -r * 0.92, r * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pastel polka dots
      ctx.fillStyle = '#FFF4CC';
      const dots = [
        [-0.48, -0.22, 0.16],
        [0.02, -0.48, 0.19],
        [0.48, -0.20, 0.15],
        [-0.18, -0.10, 0.11],
        [0.32, -0.44, 0.11],
      ];
      dots.forEach(([dx, dy, dr]) => {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, dr * r, 0, Math.PI * 2);
        ctx.fill();
      });

      this._drawSimpleFace(ctx, 0, r * 0.38, r * 0.5, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawFlowerBody(ctx, r, t, mouth, blinking, res) {
      // Swaying leafy green stem underneath
      ctx.save();
      ctx.strokeStyle = '#47A857';
      ctx.lineWidth = r * 0.18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.42);
      ctx.quadraticCurveTo(-r * 0.12, r * 1.1, r * 0.05, r * 1.75);
      ctx.stroke();

      // Two cheerful leaves
      ctx.fillStyle = '#6BD479';
      ctx.strokeStyle = '#338040';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(-r * 0.42, r * 0.95, r * 0.36, r * 0.17, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.42, r * 1.15, r * 0.36, r * 0.17, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Radiant spinning bloom petals
      const petalCount = 8;
      const pRot = Math.sin(t * 1.6 + res.phase) * 0.08 + mouth * 0.12;
      ctx.save();
      ctx.rotate(pRot);
      for (let i = 0; i < petalCount; i++) {
        ctx.save();
        ctx.rotate((i / petalCount) * Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFBE3B' : '#FF8DC7';
        ctx.strokeStyle = '#B85D19';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.62, r * 0.28, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Warm sunny flower face center
      ctx.fillStyle = '#FFF2A6';
      ctx.strokeStyle = '#C77A14';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      this._drawSimpleFace(ctx, 0, r * 0.02, r * 0.54, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawWhaleBody(ctx, r, t, mouth, blinking, res) {
      const flap = Math.sin(t * 4 + res.phase) * 0.18;

      // Cute spout splash on top of head!
      ctx.strokeStyle = '#B5F6FF';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const spH = r * (0.45 + mouth * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.quadraticCurveTo(-r * 0.15, -r * 0.55 - spH, -r * 0.32, -r * 0.55 - spH * 0.72);
      ctx.moveTo(0, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.15, -r * 0.55 - spH, r * 0.32, -r * 0.55 - spH * 0.72);
      ctx.stroke();

      // Flappy tail on right
      ctx.fillStyle = '#38C7B2';
      ctx.strokeStyle = '#197568';
      ctx.lineWidth = 3;
      ctx.save();
      ctx.translate(r * 0.76, r * 0.12);
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.35, -r * 0.35, r * 0.45, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.25, r * 0.05, r * 0.42, r * 0.25);
      ctx.quadraticCurveTo(r * 0.15, r * 0.3, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Plump round aqua baby whale body
      const wGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r * 0.9);
      wGrad.addColorStop(0, '#72F0DC');
      wGrad.addColorStop(1, '#2BB8A4');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.84, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream scalloped belly
      ctx.fillStyle = '#E6FFF9';
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.32, r * 0.58, r * 0.24, 0, 0, Math.PI);
      ctx.fill();

      // Tiny side flipper
      ctx.save();
      ctx.translate(-r * 0.35, r * 0.24);
      ctx.rotate(-flap);
      ctx.fillStyle = '#4ADBC5';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.22, r * 0.13, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      this._drawSimpleFace(ctx, -r * 0.14, -r * 0.02, r * 0.58, mouth, blinking, res.lookX, res.lookY, res.recipe.size === 'tiny', res.wobbleVisual > 0.2);
    }

    _drawSimpleFace(ctx, x, y, scale, mouth, blinking, lookX, lookY, starEyes = false, dizzyCheeks = false) {
      ctx.save();
      ctx.translate(x, y);

      const eyeSep = scale * 0.36;
      const eyeY = -scale * 0.08;
      const eyeR = scale * 0.13;

      // Eyes
      [-1, 1].forEach((side) => {
        const ex = side * eyeSep;
        if (blinking) {
          ctx.strokeStyle = '#3B2838';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, eyeY + 2, eyeR * 0.9, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#3B2838';
          ctx.beginPath();
          ctx.arc(ex + lookX * 3.5, eyeY + lookY * 3.5, eyeR, 0, Math.PI * 2);
          ctx.fill();

          // Cute eye sparkle (extra sparkly for tiny mode!)
          ctx.fillStyle = '#FFFFFF';
          if (starEyes) {
            this._drawFourPointStar(ctx, ex + lookX * 3.5 - eyeR * 0.2, eyeY + lookY * 3.5 - eyeR * 0.25, eyeR * 0.72);
          } else {
            ctx.beginPath();
            ctx.arc(ex + lookX * 3.5 - eyeR * 0.32, eyeY + lookY * 3.5 - eyeR * 0.32, eyeR * 0.36, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // Rosy cheeks (swirly when wobbly!)
      [-1, 1].forEach((side) => {
        const cx = side * (eyeSep + scale * 0.16);
        const cy = eyeY + scale * 0.22;
        if (dizzyCheeks) {
          ctx.strokeStyle = '#FF6FA8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 3.2; a += 0.35) {
            const sr = (a / (Math.PI * 3.2)) * scale * 0.14;
            const px = cx + Math.cos(a) * sr;
            const py = cy + Math.sin(a) * sr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 130, 165, 0.55)';
          ctx.beginPath();
          ctx.ellipse(cx, cy, scale * 0.14, scale * 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Mouth: gentle smile when idle, big joyful "O" / singing mouth when singing or expecting food!
      const my = eyeY + scale * 0.26;
      if (mouth > 0.12) {
        const mw = scale * (0.14 + mouth * 0.18);
        const mh = scale * (0.10 + mouth * 0.22);
        ctx.fillStyle = '#D94B72';
        ctx.strokeStyle = '#3B2838';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, my + mh * 0.2, mw, mh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute pink tongue
        ctx.fillStyle = '#FF94B4';
        ctx.beginPath();
        ctx.ellipse(0, my + mh * 0.65, mw * 0.62, mh * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#3B2838';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, my - scale * 0.04, scale * 0.15, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawHarpMutationBack(ctx, r, t) {
      ctx.save();
      ctx.rotate(t * 0.55);
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.rotate((i / 10) * Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFD466' : '#FFA6D6';
        ctx.strokeStyle = '#C97B18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.92, r * 0.18, r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Visual costume/trait mutations on ANY Resident when transplanted with another voice!
    _drawMutationsOverlay(ctx, res, r, t) {
      const voices = res.recipe.voices;

      // 1. Meow mutation -> bouncy pink cat ears + whiskers!
      if (res.id !== 'cat' && voices.includes('meow')) {
        ctx.save();
        [-1, 1].forEach((side) => {
          ctx.fillStyle = '#FF7EB6';
          ctx.strokeStyle = '#9E2B61';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.55, -r * 0.52);
          ctx.lineTo(side * r * 0.68, -r * 1.12);
          ctx.lineTo(side * r * 0.12, -r * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFE0EE';
          ctx.beginPath();
          ctx.moveTo(side * r * 0.48, -r * 0.60);
          ctx.lineTo(side * r * 0.58, -r * 0.96);
          ctx.lineTo(side * r * 0.24, -r * 0.70);
          ctx.closePath();
          ctx.fill();

          // Twitching pink whiskers
          ctx.strokeStyle = '#C94480';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.56, r * 0.04);
          ctx.lineTo(side * r * 1.04, -r * 0.04 + Math.sin(t * 8) * 3);
          ctx.moveTo(side * r * 0.56, r * 0.16);
          ctx.lineTo(side * r * 1.02, r * 0.24 - Math.sin(t * 8) * 3);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 2. Whistle mutation -> shiny brass kettle-spout hat + puffing steam ring!
      if (res.id !== 'kettle' && voices.includes('whistle')) {
        ctx.save();
        ctx.translate(0, -r * 0.72);
        ctx.fillStyle = '#FF785A';
        ctx.strokeStyle = '#8F2D19';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, r * 0.12);
        ctx.quadraticCurveTo(-r * 0.12, -r * 0.35, r * 0.24, -r * 0.52);
        ctx.lineTo(r * 0.38, -r * 0.38);
        ctx.quadraticCurveTo(r * 0.14, -r * 0.15, r * 0.2, r * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Brass lid rim
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.1, r * 0.34, r * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Floating steam puff
        const puff = (t * 1.2) % 1;
        ctx.globalAlpha = (1 - puff) * 0.75;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r * 0.38 + puff * r * 0.3, -r * 0.55 - puff * r * 0.45, r * (0.1 + puff * 0.16), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Rain mutation -> floating mini raincloud crown & hanging crystal drops!
      if (res.id !== 'cloud' && voices.includes('rain')) {
        ctx.save();
        const hoverY = -r * 1.05 + Math.sin(t * 3.5) * 4;
        ctx.translate(0, hoverY);
        ctx.fillStyle = '#D9F4FF';
        ctx.strokeStyle = '#3A94BF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-r * 0.28, 0, r * 0.2, 0, Math.PI * 2);
        ctx.arc(0, -r * 0.08, r * 0.25, 0, Math.PI * 2);
        ctx.arc(r * 0.28, 0, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hanging glistening raindrops
        ctx.fillStyle = '#5EC8F2';
        [-0.22, 0, 0.22].forEach((ox, i) => {
          const dropY = ((t * 1.5 + i * 0.33) % 1) * r * 0.4;
          ctx.globalAlpha = 1 - (dropY / (r * 0.4));
          ctx.beginPath();
          ctx.arc(ox * r, r * 0.22 + dropY, r * 0.07, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 4. Boing mutation -> twin bouncy colorful spring-coils!
      if (res.id !== 'mushroom' && voices.includes('boing')) {
        ctx.save();
        [-1, 1].forEach((side) => {
          const wag = Math.sin(t * 9 + side) * r * 0.12;
          ctx.strokeStyle = '#7E4BE0';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.3, -r * 0.62);
          ctx.quadraticCurveTo(side * r * 0.45 + wag, -r * 0.85, side * r * 0.22 + wag, -r * 0.95);
          ctx.quadraticCurveTo(side * r * 0.55 + wag, -r * 1.05, side * r * 0.4 + wag, -r * 1.2);
          ctx.stroke();

          ctx.fillStyle = '#7EF5B5';
          ctx.strokeStyle = '#4B2896';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(side * r * 0.4 + wag, -r * 1.22, r * 0.13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
      }

      // 5. Bloop mutation -> iridescent clinging soap bubbles around the resident!
      if (res.id !== 'whale' && voices.includes('bloop')) {
        ctx.save();
        for (let i = 0; i < 4; i++) {
          const a = t * 1.5 + (i / 4) * Math.PI * 2;
          const bx = Math.cos(a) * r * 0.92;
          const by = Math.sin(a) * r * 0.72 - r * 0.1;
          const br = r * (0.14 + (i % 2) * 0.05);
          this._drawBubbleSphere(ctx, bx, by, br, 0.85);
        }
        ctx.restore();
      }
    }

    _drawDragTethers(ctx, world) {
      world.blobs.forEach((blob) => {
        if (!blob.dragging || !blob.snapTarget) return;
        const target = blob.snapTarget;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 10]);
        ctx.lineDashOffset = -world.time * 42;
        ctx.beginPath();
        ctx.moveTo(blob.x, blob.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });
    }

    _drawBlobs(ctx, world) {
      world.blobs.forEach((blob) => {
        const v1 = VOICES[blob.recipe.voices[0]] || VOICES.meow;
        const v2 = blob.recipe.voices[1] ? VOICES[blob.recipe.voices[1]] : null;
        const sizeMult = blob.recipe.size === 'big' ? 1.38 : blob.recipe.size === 'tiny' ? 0.74 : 1.0;
        const r = blob.radius * sizeMult * (blob.dragging ? 1.15 : 1.0) * blob.spawnScale;
        const t = world.time;

        // Draw sparkly trail behind dragged blob
        if (blob.trail && blob.trail.length > 1) {
          ctx.save();
          blob.trail.forEach((pt, idx) => {
            const frac = idx / blob.trail.length;
            ctx.globalAlpha = frac * 0.45;
            ctx.fillStyle = idx % 2 === 0 ? v1.light : (v2 ? v2.light : v1.accent);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r * 0.35 * frac, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        }

        ctx.save();
        const bobY = blob.dragging ? 0 : Math.sin(t * 4.2 + blob.phase) * 6;
        ctx.translate(blob.x, blob.y + bobY);

        // Wobbly jelly transform
        if (blob.recipe.wobble) {
          const sh = Math.sin(t * 14 + blob.phase) * 0.2;
          ctx.transform(1 + sh * 0.3, 0, sh, 1 - sh * 0.2, 0, 0);
        }

        // Outer soft luminous halo
        ctx.fillStyle = v1.light;
        ctx.globalAlpha = blob.dragging ? 0.55 : 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Marshmallow-droplet jelly body (split gradient if fused!)
        const bodyGrad = ctx.createLinearGradient(-r, -r, r, r);
        if (v2) {
          bodyGrad.addColorStop(0, v1.color);
          bodyGrad.addColorStop(0.48, v1.color);
          bodyGrad.addColorStop(0.52, v2.color);
          bodyGrad.addColorStop(1, v2.color);
        } else {
          bodyGrad.addColorStop(0, v1.light);
          bodyGrad.addColorStop(0.35, v1.color);
          bodyGrad.addColorStop(1, v1.dark);
        }

        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;

        // Cute organic sound-note blob silhouette (slightly pinched top like a cheerful droplet!)
        ctx.beginPath();
        const pts = 24;
        for (let i = 0; i <= pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          const wob = blob.recipe.wobble ? Math.sin(a * 5 + t * 12) * r * 0.09 : Math.sin(a * 3 + t * 4 + blob.phase) * r * 0.03;
          const rad = r + wob;
          const px = Math.cos(a) * rad * 1.06;
          const py = Math.sin(a) * rad * 0.96;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glossy specular bubble shine
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.32, r * 0.28, r * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();

        // Draw mini iconic traits for each voice in this Sound-Blob!
        blob.recipe.voices.forEach((vid, idx) => {
          const offsetX = blob.recipe.voices.length > 1 ? (idx === 0 ? -r * 0.32 : r * 0.32) : 0;
          this._drawBlobMiniTrait(ctx, vid, offsetX, -r * 0.92, r * 0.42, t);
        });

        // Expressive cute face on Sound-Blob
        const isBig = blob.recipe.size === 'big';
        const isTiny = blob.recipe.size === 'tiny';
        this._drawSimpleFace(ctx, 0, r * 0.08, r * 0.85, blob.dragging ? 0.55 : 0.15, isBig && Math.sin(t * 2 + blob.phase) > 0.7, 0, 0, isTiny, blob.recipe.wobble);

        ctx.restore();
      });
    }

    _drawBlobMiniTrait(ctx, voiceId, x, y, s, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.lineWidth = 2.2;

      if (voiceId === 'meow') {
        // Mini pink cat ears
        ctx.fillStyle = '#FF7EB6';
        ctx.strokeStyle = '#FFFFFF';
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.moveTo(side * s * 0.2, s * 0.35);
          ctx.lineTo(side * s * 0.75, -s * 0.45);
          ctx.lineTo(side * s * 0.95, s * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      } else if (voiceId === 'whistle') {
        // Mini kettle spout
        ctx.fillStyle = '#FFE066';
        ctx.strokeStyle = '#A6541C';
        ctx.beginPath();
        ctx.moveTo(-s * 0.35, s * 0.4);
        ctx.lineTo(s * 0.35, -s * 0.55);
        ctx.lineTo(s * 0.65, -s * 0.25);
        ctx.lineTo(s * 0.25, s * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (voiceId === 'rain') {
        // Mini raindrop crown
        ctx.fillStyle = '#C5EEFF';
        ctx.strokeStyle = '#2D8CB8';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.65);
        ctx.quadraticCurveTo(s * 0.55, s * 0.1, 0, s * 0.42);
        ctx.quadraticCurveTo(-s * 0.55, s * 0.1, 0, -s * 0.65);
        ctx.fill();
        ctx.stroke();
      } else if (voiceId === 'boing') {
        // Mini spring curl
        ctx.strokeStyle = '#FFF4A3';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.quadraticCurveTo(s * 0.5, 0, 0, -s * 0.2);
        ctx.quadraticCurveTo(-s * 0.5, -s * 0.4, Math.sin(t * 10) * s * 0.2, -s * 0.65);
        ctx.stroke();
        ctx.fillStyle = '#7EF5B5';
        ctx.beginPath();
        ctx.arc(Math.sin(t * 10) * s * 0.2, -s * 0.65, s * 0.26, 0, Math.PI * 2);
        ctx.fill();
      } else if (voiceId === 'harp') {
        // Mini blooming flower crown
        ctx.fillStyle = '#FFF4A3';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + t;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * s * 0.36, -s * 0.1 + Math.sin(a) * s * 0.36, s * 0.26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FF85C0';
        ctx.beginPath();
        ctx.arc(0, -s * 0.1, s * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else if (voiceId === 'bloop') {
        // Mini sparkling bubble cluster
        this._drawBubbleSphere(ctx, -s * 0.25, -s * 0.1, s * 0.38, 0.95);
        this._drawBubbleSphere(ctx, s * 0.3, -s * 0.32, s * 0.28, 0.95);
      }

      ctx.restore();
    }

    _drawBubbleSphere(ctx, x, y, r, alpha = 0.9) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(0.55, 'rgba(170, 240, 255, 0.32)');
      g.addColorStop(0.85, 'rgba(255, 175, 235, 0.45)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0.88)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Specular crescent
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.11, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBubbles(ctx, world) {
      world.bubbles.forEach((b) => {
        const wobX = Math.sin(world.time * 3 + b.phase) * 0.06;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(1 + wobX, 1 - wobX);
        this._drawBubbleSphere(ctx, 0, 0, b.r, Math.min(1, b.life * 1.5));
        ctx.restore();
      });
    }

    _drawShockwaves(ctx, world) {
      world.shockwaves.forEach((sw) => {
        ctx.save();
        ctx.globalAlpha = sw.life * 0.65;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 5 * sw.life;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    _drawParticles(ctx, world) {
      world.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.kind === 'note') {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.75, p.size * 0.55, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p.size * 0.6, 0);
          ctx.lineTo(p.size * 0.6, -p.size * 1.9);
          ctx.quadraticCurveTo(p.size * 1.35, -p.size * 1.6, p.size * 1.15, -p.size * 0.95);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.2;
          ctx.stroke();
        } else if (p.kind === 'star') {
          ctx.fillStyle = p.color;
          this._drawFourPointStar(ctx, 0, 0, p.size);
        } else if (p.kind === 'heart') {
          ctx.fillStyle = p.color;
          const s = p.size * 0.65;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.7);
          ctx.bezierCurveTo(-s * 1.3, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.4);
          ctx.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.3, -s * 0.2, 0, s * 0.7);
          ctx.fill();
        } else if (p.kind === 'steam') {
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'drop') {
          ctx.fillStyle = p.color;
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(s * 0.75, s * 0.2, 0, s * 0.7);
          ctx.quadraticCurveTo(-s * 0.75, s * 0.2, 0, -s);
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    _drawComet(ctx, world) {
      if (world.celebrationTimer <= 0) return;
      const cx = world.cometX * world.width;
      const cy = world.height * 0.22 + Math.sin(world.cometX * Math.PI * 2) * world.height * 0.08;
      const r = world.unit * 0.048;

      ctx.save();
      // Rainbow ribbon tail behind comet
      const colors = ['#FF7EB6', '#FFB833', '#FFE05C', '#7CE6A2', '#5EC8F2', '#A26BFF'];
      colors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy + (i - 2.5) * 6);
        ctx.quadraticCurveTo(cx - 110, cy + (i - 2.5) * 8 + Math.sin(world.time * 10 + i) * 14, cx - 240, cy + (i - 2.5) * 10);
        ctx.stroke();
      });

      // Smiling rainbow star comet head
      ctx.fillStyle = '#FFF58C';
      ctx.strokeStyle = '#FF9F1C';
      ctx.lineWidth = 3;
      this._drawFourPointStar(ctx, cx, cy, r * 1.4);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this._drawSimpleFace(ctx, cx, cy + 2, r * 0.6, 0.55, false, 0.5, 0);
      ctx.restore();
    }

    // Gentle non-verbal dotted arc hint ONLY if the child hasn't dragged a Sound-Blob yet after tapping
    _drawIdleHint(ctx, world) {
      if (!world.started || world.hasDraggedOnce || world.blobs.length === 0 || world.idleHintTimer < 3.5) return;
      const blob = world.blobs[0];
      if (blob.dragging) return;

      // Pick a friendly neighboring resident different from the blob's native source
      const target = world.residents.find((r) => r.id !== blob.sourceResidentId) || world.residents[0];
      if (!target) return;

      const prog = (world.time * 0.55) % 1;
      const midX = (blob.x + target.x) * 0.5;
      const midY = Math.min(blob.y, target.y) - world.unit * 0.14;
      const inv = 1 - prog;
      const hx = inv * inv * blob.x + 2 * inv * prog * midX + prog * prog * target.x;
      const hy = inv * inv * blob.y + 2 * inv * prog * midY + prog * prog * target.y;

      ctx.save();
      const fade = Math.min(1, (world.idleHintTimer - 3.5) * 0.8);
      ctx.globalAlpha = fade * 0.65;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(blob.x, blob.y);
      ctx.quadraticCurveTo(midX, midY, target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing sparkle orb gliding along the path (no scary pointer arrow, just a magical firefly!)
      ctx.globalAlpha = fade * Math.sin(prog * Math.PI);
      ctx.fillStyle = '#FFFCE0';
      ctx.beginPath();
      ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF9AD5';
      this._drawFourPointStar(ctx, hx, hy, 11);
      ctx.restore();
    }

    // Zero-text welcoming opening screen: glowing smiling golden bell inviting one tap!
    _drawOpeningBell(ctx, world, w, h) {
      const open = world.curtainProgress;
      const alpha = Math.max(0, 1 - open);
      const bell = world.wakeBell;
      const r = bell.radius * (1 + open * 0.5);
      const t = world.time;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Cozy dreamy twilight veil letting the colorful hills peek through
      ctx.fillStyle = 'rgba(38, 34, 88, 0.52)';
      ctx.fillRect(0, 0, w, h);

      ctx.translate(bell.x, bell.y);

      // Pulsing welcoming sound rings
      for (let i = 0; i < 3; i++) {
        const ring = (t * 0.55 + i / 3) % 1;
        ctx.strokeStyle = `rgba(255, 240, 150, ${(1 - ring) * 0.72})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.95 + ring * 1.25), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Gentle joyful sway
      const sway = Math.sin(t * 2.6) * 0.14;
      const pulse = 1 + Math.sin(t * 4.0) * 0.05;
      ctx.scale(pulse, pulse);
      ctx.rotate(sway);

      // Soft warm glow behind bell
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
      g.addColorStop(0, 'rgba(255, 236, 130, 0.85)');
      g.addColorStop(1, 'rgba(255, 180, 220, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Cute floating musical notes orbiting the bell
      ['#FF7EB6', '#5EC8F2', '#7CE6A2'].forEach((c, i) => {
        const a = t * 1.4 + i * 2.1;
        const nx = Math.cos(a) * r * 1.2;
        const ny = Math.sin(a) * r * 0.9;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(nx, ny, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(nx + 7, ny);
        ctx.lineTo(nx + 7, ny - 22);
        ctx.lineTo(nx + 18, ny - 16);
        ctx.stroke();
      });

      // Big friendly golden bell dome
      const bGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.8, r * 0.6, r * 0.7);
      bGrad.addColorStop(0, '#FFF4A3');
      bGrad.addColorStop(0.55, '#FFD046');
      bGrad.addColorStop(1, '#FFA424');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.5);
      ctx.bezierCurveTo(-r * 0.72, -r * 0.78, r * 0.72, -r * 0.78, r * 0.82, r * 0.5);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.82, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top ribbon loop
      ctx.fillStyle = '#FF7EB6';
      ctx.beginPath();
      ctx.arc(0, -r * 0.66, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clapper sphere
      ctx.fillStyle = '#FF8FA3';
      ctx.beginPath();
      ctx.arc(0, r * 0.68, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Happy inviting smiling face!
      this._drawSimpleFace(ctx, 0, r * 0.04, r * 0.76, 0.25 + Math.max(0, Math.sin(t * 2.6)) * 0.2, false, 0, 0);

      ctx.restore();
    }

    _drawFourPointStar(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.36;
        const px = x + Math.cos(a) * rad;
        const py = y + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    // --- GIANT SLEEPING HILL -> COSMIC SOUND-TITAN RENDERING ---

    _drawHillSpiritOrTitan(ctx, world, w, h) {
      const hill = world.hill;
      if (!hill) return;
      const t = world.time;
      const lift = hill.liftProgress;

      // 1. Before full liftoff: cute Sleeping Hill Face & 3 Glowing Awakening Heart-Buds on the green hill!
      if (lift < 0.92) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - lift * 1.4);
        const hx = hill.sleepX;
        const hy = hill.sleepY - lift * h * 0.15;
        const r = Math.min(w, h) * 0.088;
        const breathe = Math.sin(t * 2.1) * 3.5;

        ctx.translate(hx, hy + breathe);

        // Warm awakening aura behind the sleeping hill as energy builds!
        const energyRatio = Math.min(1, hill.energy / 10);
        if (energyRatio > 0.05) {
          const glowR = r * (1.2 + energyRatio * 1.0);
          const g = ctx.createRadialGradient(0, -r * 0.1, r * 0.2, 0, -r * 0.1, glowR);
          g.addColorStop(0, `rgba(255, 245, 160, ${0.22 + energyRatio * 0.45})`);
          g.addColorStop(1, 'rgba(255, 200, 240, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, -r * 0.1, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3 Glowing Awakening Heart-Buds arching above the hill's eyes (1 -> 2 -> 3 = LIFTOFF!)
        const budThresholds = [3.2, 6.5, 9.8];
        [-0.75, 0, 0.75].forEach((ox, i) => {
          const bx = ox * r * 0.85;
          const by = -r * (0.72 + (i === 1 ? 0.18 : 0));
          const lit = hill.energy >= budThresholds[i];
          const fillFrac = i === 0
            ? Math.min(1, hill.energy / 3.2)
            : i === 1
            ? Math.max(0, Math.min(1, (hill.energy - 3.2) / 3.3))
            : Math.max(0, Math.min(1, (hill.energy - 6.5) / 3.5));
          const pop = 1 + (hill.budAnims[i] || 0) * 0.45;

          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(pop, pop);

          // Soft socket ring
          ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (fillFrac > 0.02) {
            ctx.fillStyle = lit ? (i === 0 ? '#FF85C0' : i === 1 ? '#FFE05C' : '#6FFFE9') : '#FFF4A3';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.2 * (0.35 + fillFrac * 0.65), 0, Math.PI * 2);
            ctx.fill();
          }
          if (lit) {
            ctx.fillStyle = '#FFFFFF';
            this._drawFourPointStar(ctx, 0, 0, r * 0.24);
          }
          ctx.restore();
        });

        // Hill Eyes: Stage 0 = both peacefully sleeping; Stage 1 = left eye peeks open!; Stage 2 = BOTH eyes pop wide open!
        const eyeSep = r * 0.48;
        const eyeR = r * 0.16;
        [-1, 1].forEach((side) => {
          const ex = side * eyeSep;
          const isOpen = (hill.stage === 1 && side === -1) || hill.stage >= 2;
          if (isOpen) {
            ctx.fillStyle = '#2F5E3F';
            ctx.beginPath();
            ctx.arc(ex + hill.lookX * 4, 0 + hill.lookY * 4, eyeR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            this._drawFourPointStar(ctx, ex + hill.lookX * 4 - eyeR * 0.2, -eyeR * 0.25, eyeR * 0.65);
          } else {
            ctx.strokeStyle = '#3B784A';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(ex, 4, eyeR * 1.15, Math.PI * 0.15, Math.PI * 0.85);
            ctx.stroke();
          }
        });

        // Rosy hill cheeks
        ctx.fillStyle = hill.stage >= 2 ? 'rgba(255, 130, 185, 0.72)' : 'rgba(255, 150, 180, 0.42)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.85, r * 0.14, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
        ctx.ellipse(r * 0.85, r * 0.14, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cozy smile (or wide excited grin in Stage 2!)
        if (hill.stage >= 2) {
          ctx.fillStyle = '#E05286';
          ctx.strokeStyle = '#2F5E3F';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, r * 0.14, r * 0.24, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#3B784A';
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, r * 0.08, r * 0.18, 0.18 * Math.PI, 0.82 * Math.PI);
          ctx.stroke();

          // Cute floating snoring sound-bubble when peacefully asleep (Stage 0)
          if (hill.stage === 0) {
            const p = (t * 0.5) % 1;
            ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(r * 0.3 + p * r * 0.4, r * 0.05 - p * r * 0.65, r * (0.08 + p * 0.08), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      // 2. COSMIC SOUND-TITAN (rises majestically into center sky during & after Stage 3 Liftoff!)
      if (lift > 0.04) {
        const r = hill.radius;
        const primaryVoice = VOICES[hill.recipe.voices[0]] || VOICES.harp;
        const secondVoice = hill.recipe.voices[1] ? VOICES[hill.recipe.voices[1]] : null;
        const singProg = hill.singTimer > 0 ? Math.sin((hill.singTimer / hill.singDuration) * Math.PI) : 0;
        const mouthAmt = Math.max(hill.mouthOpen, singProg);
        const floatY = Math.sin(t * 2.1) * 10;

        ctx.save();
        ctx.globalAlpha = Math.min(1, lift * 1.35);
        ctx.translate(hill.x, hill.y + floatY);

        const popScale = (0.55 + lift * 0.45) * (1 + hill.hoverGlow * 0.08);
        const sx = popScale * (1 - hill.squash * 0.16);
        const sy = popScale * (1 + hill.squash * 0.16);
        ctx.scale(sx, sy);

        if (hill.recipe.wobble) {
          const sh = Math.sin(t * 11) * 0.12;
          ctx.transform(1, 0, sh, 1, 0, 0);
        }

        // Radiant cosmic halo behind the Giant Titan
        const haloR = r * (1.85 + singProg * 0.35 + hill.hoverGlow * 0.25);
        const hGrad = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, haloR);
        hGrad.addColorStop(0, primaryVoice.light);
        hGrad.addColorStop(0.55, 'rgba(255, 220, 255, 0.28)');
        hGrad.addColorStop(1, 'rgba(180, 220, 255, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        // GIANT PASTEL RAINBOW WINGS flapping gracefully on both sides!
        const flapAngle = Math.sin(t * 3.2 + hill.wingFlap) * 0.22 + singProg * 0.28;
        const wingColors = ['#FF8EC7', '#FFE066', '#7EF5B5', '#7CE8FF'];
        [-1, 1].forEach((side) => {
          ctx.save();
          ctx.translate(side * r * 0.85, r * 0.05);
          ctx.scale(side, 1);
          ctx.rotate(-0.18 + flapAngle);
          for (let f = 0; f < 4; f++) {
            ctx.save();
            ctx.rotate(f * 0.24 - 0.32);
            ctx.fillStyle = wingColors[f];
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(r * (0.68 - f * 0.08), 0, r * (0.66 - f * 0.08), r * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        });

        // Harp giant cosmic petal ring BEHIND Titan when wearing Harp!
        if (hill.recipe.voices.includes('harp')) {
          this._drawHarpMutationBack(ctx, r * 1.15, t * 0.8);
        }

        // Giant Fluffy Pastel Cloud-Hill Titan Body (clean seamless silhouette!)
        const bodyPuffs = [
          [-r * 0.62, r * 0.18, r * 0.52],
          [-r * 0.26, -r * 0.32, r * 0.56],
          [r * 0.26, -r * 0.32, r * 0.56],
          [r * 0.62, r * 0.18, r * 0.52],
          [0, r * 0.14, r * 0.72],
        ];
        ctx.fillStyle = '#FFFFFF';
        bodyPuffs.forEach(([px, py, pr]) => {
          ctx.beginPath();
          ctx.arc(px, py, pr + 4.5, 0, Math.PI * 2);
          ctx.fill();
        });

        const bodyGrad = ctx.createLinearGradient(-r, -r, r, r);
        bodyGrad.addColorStop(0, primaryVoice.light);
        bodyGrad.addColorStop(0.55, secondVoice ? secondVoice.light : '#E8FFF6');
        bodyGrad.addColorStop(1, primaryVoice.color);
        ctx.fillStyle = bodyGrad;
        bodyPuffs.forEach(([px, py, pr]) => {
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        });

        // Soft belly shimmer highlight
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.38, r * 0.42, r * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();

        // GIANT TITAN COSTUME MUTATIONS matching its current voice(s)!
        const titanFakeRes = { id: 'titan', recipe: hill.recipe };
        this._drawMutationsOverlay(ctx, titanFakeRes, r * 0.98, t);

        // Giant joyful face with big twinkling star eyes & wide magnetic singing mouth!
        this._drawSimpleFace(
          ctx,
          0,
          r * 0.08,
          r * 0.78,
          Math.max(0.22, mouthAmt),
          hill.blinking > 0,
          hill.lookX,
          hill.lookY,
          true,
          hill.recipe.wobble
        );

        ctx.restore();
      }
    }

    // Sky-wide Universe Weather objects spawned by the Giant Cosmic Titan!
    _drawCosmicWeatherBack(ctx, world, w, h) {
      if (!world.cosmicEffects || world.cosmicEffects.length === 0) return;
      world.cosmicEffects.forEach((ef) => {
        const alpha = Math.min(1, ef.life / 0.6) * Math.min(1, (ef.maxLife - ef.life) * 3.5);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.rot);

        if (ef.kind === 'catConstellation') {
          const s = ef.size;
          ctx.strokeStyle = '#FF9CE0';
          ctx.fillStyle = 'rgba(255, 130, 210, 0.25)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Glowing cat ears
          [-1, 1].forEach((side) => {
            ctx.beginPath();
            ctx.moveTo(side * s * 0.85, -s * 0.45);
            ctx.lineTo(side * s * 0.95, -s * 1.45);
            ctx.lineTo(side * s * 0.2, -s * 0.92);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          });
          ctx.fillStyle = '#FFFCE0';
          this._drawFourPointStar(ctx, -s * 0.35, -s * 0.1, s * 0.22);
          this._drawFourPointStar(ctx, s * 0.35, -s * 0.1, s * 0.22);
        } else if (ef.kind === 'steamRing') {
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 6 * (ef.life / ef.maxLife);
          ctx.beginPath();
          ctx.arc(0, 0, ef.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ef.kind === 'auroraDrop') {
          const s = ef.size;
          ctx.fillStyle = ef.color;
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4);
          ctx.quadraticCurveTo(s * 0.9, s * 0.2, 0, s * 0.9);
          ctx.quadraticCurveTo(-s * 0.9, s * 0.2, 0, -s * 1.4);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-s * 0.18, -s * 0.1, s * 0.22, 0, Math.PI * 2);
          ctx.fill();
        } else if (ef.kind === 'starFlower') {
          const s = ef.size;
          for (let p = 0; p < 6; p++) {
            ctx.save();
            ctx.rotate((p / 6) * Math.PI * 2);
            ctx.fillStyle = p % 2 === 0 ? '#FFE066' : '#FF9AD5';
            ctx.beginPath();
            ctx.ellipse(0, -s * 0.65, s * 0.28, s * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });
    }

    // Glowing golden orbs flying from every player tap into the Sleeping Hill!
    _drawEnergySparks(ctx, world) {
      if (!world.energySparks || world.energySparks.length === 0) return;
      world.energySparks.forEach((sp) => {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 240, 140, 0.42)';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFCE0';
        this._drawFourPointStar(ctx, sp.x, sp.y, 11);
        ctx.restore();
      });
    }

    // Playful visible arcing Sound-Blob tossed by the Hill in Stages 1 & 2 (show-don't-tell!)
    _drawAutoSwaps(ctx, world) {
      if (!world.autoSwaps || world.autoSwaps.length === 0) return;
      world.autoSwaps.forEach((sw) => {
        const v = VOICES[sw.recipe.voices[0]] || VOICES.meow;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(sw.sx, sw.sy);
        ctx.quadraticCurveTo(sw.mx, sw.my, sw.tx, sw.ty);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.translate(sw.x, sw.y);
        ctx.fillStyle = v.light;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = v.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        this._drawBlobMiniTrait(ctx, sw.recipe.voices[0], 0, -24, 11, world.time);
        this._drawSimpleFace(ctx, 0, 2, 20, 0.45, false, 0, 0);
        ctx.restore();
      });
    }
  }

  window.Renderer = Renderer;
})();

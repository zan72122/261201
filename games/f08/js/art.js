(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};

  let grainPattern = null;

  function getGrainPattern(ctx) {
    if (grainPattern) return grainPattern;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 520; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(40,32,24,0.022)';
      g.fillRect(x, y, 2, 2);
    }
    grainPattern = ctx.createPattern(c, 'repeat');
    return grainPattern;
  }

  function drawSubtleTexture(ctx, w, h) {
    const p = getGrainPattern(ctx);
    if (!p) return;
    ctx.save();
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /**
   * Real-world directional lighting parameters for each time of day.
   */
  function getLighting(timeState) {
    if (timeState === 'morning') {
      return {
        shadowDx: 30,
        shadowScaleX: 1.42,
        shadowColor: 'rgba(48, 62, 82, 0.24)',
        contactColor: 'rgba(38, 48, 64, 0.30)',
        lightDir: -1, // light from left (east)
        rimColor: 'rgba(255, 236, 212, 0.55)',
        ambientTint: 'rgba(225, 240, 255, 0.08)'
      };
    }
    if (timeState === 'evening') {
      return {
        shadowDx: -34,
        shadowScaleX: 1.52,
        shadowColor: 'rgba(72, 38, 48, 0.28)',
        contactColor: 'rgba(54, 28, 36, 0.34)',
        lightDir: 1, // light from right (west)
        rimColor: 'rgba(255, 198, 122, 0.65)',
        ambientTint: 'rgba(255, 152, 74, 0.14)'
      };
    }
    if (timeState === 'night') {
      return {
        shadowDx: -14,
        shadowScaleX: 1.18,
        shadowColor: 'rgba(10, 14, 28, 0.36)',
        contactColor: 'rgba(6, 10, 22, 0.48)',
        lightDir: 0.4,
        rimColor: 'rgba(170, 205, 255, 0.35)',
        ambientTint: 'rgba(18, 28, 56, 0.30)'
      };
    }
    // noon
    return {
      shadowDx: 5,
      shadowScaleX: 1.04,
      shadowColor: 'rgba(44, 52, 42, 0.20)',
      contactColor: 'rgba(32, 38, 30, 0.28)',
      lightDir: 0,
      rimColor: 'rgba(255, 254, 245, 0.55)',
      ambientTint: 'rgba(255, 255, 250, 0.0)'
    };
  }

  /**
   * Grounded physical shadow (directional cast shadow + soft contact occlusion).
   */
  function drawCastShadow(ctx, x, y, rx, ry, timeState) {
    const L = getLighting(timeState);
    ctx.save();
    // Directional cast shadow
    ctx.fillStyle = L.shadowColor;
    ctx.beginPath();
    ctx.ellipse(x + L.shadowDx * (rx / 60), y + 2, rx * L.shadowScaleX, ry * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crisp contact occlusion right beneath the object
    ctx.fillStyle = L.contactColor;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, rx * 0.78, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWoodPlanks(ctx, x, y, w, h, baseCol, darkCol, seamCol, count) {
    ctx.save();
    ctx.fillStyle = baseCol;
    ctx.fillRect(x, y, w, h);
    const n = count || 5;
    const ph = h / n;
    for (let i = 0; i < n; i++) {
      const py = y + i * ph;
      // Subtle plank variation
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(60,36,16,0.05)';
      ctx.fillRect(x, py, w, ph);
      // Soft wood grain lines
      ctx.strokeStyle = darkCol;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.16;
      for (let g = 0; g < 3; g++) {
        const gy = py + (g + 0.5) * (ph / 3);
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + w * 0.33, gy + Math.sin(i + g) * 3, x + w * 0.66, gy - Math.cos(i + g) * 3, x + w, gy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Plank seam
      ctx.strokeStyle = seamCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTileWall(ctx, x, y, w, h, tileSize, baseCol, groutCol) {
    ctx.save();
    ctx.fillStyle = baseCol;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = groutCol;
    ctx.lineWidth = 1.4;
    for (let tx = x; tx <= x + w; tx += tileSize) {
      ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx, y + h); ctx.stroke();
    }
    for (let ty = y; ty <= y + h; ty += tileSize) {
      ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke();
    }
    // Gentle tile sheen highlights
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let ty = y; ty < y + h; ty += tileSize) {
      for (let tx = x; tx < x + w; tx += tileSize) {
        if (((tx / tileSize + ty / tileSize) | 0) % 3 === 0) {
          ctx.fillRect(tx + 3, ty + 3, tileSize - 6, 4);
        }
      }
    }
    ctx.restore();
  }

  /**
   * Real cherry blossom petal (sakura notched heart-oval, realistic shading).
   */
  function drawCherryPetal(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color || '#f7c5d2';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.65);
    ctx.bezierCurveTo(-size * 0.72, size * 0.25, -size * 0.62, -size * 0.58, -size * 0.14, -size * 0.68);
    ctx.lineTo(0, -size * 0.42);
    ctx.lineTo(size * 0.14, -size * 0.68);
    ctx.bezierCurveTo(size * 0.62, -size * 0.58, size * 0.72, size * 0.25, 0, size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Real dandelion parachute seed (watage).
   */
  function drawDandelionFluff(ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    // Tiny brown seed at bottom
    ctx.fillStyle = '#7a6348';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.55, size * 0.12, size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Delicate stem
    ctx.strokeStyle = 'rgba(230, 224, 212, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.lineTo(0, -size * 0.2);
    ctx.stroke();
    // Wispy white parachute crown
    ctx.strokeStyle = 'rgba(255, 255, 252, 0.92)';
    ctx.lineWidth = 1.1;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI * 0.5 + i * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.2);
      ctx.lineTo(Math.cos(a) * size * 0.68, -size * 0.2 + Math.sin(a) * size * 0.52);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.arc(0, -size * 0.42, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Soft natural rising steam / mist cloud.
   */
  function drawSteamPuff(ctx, x, y, r, alpha) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${(alpha || 0.36)})`);
    g.addColorStop(0.6, `rgba(248, 250, 255, ${(alpha || 0.36) * 0.45})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Realistic thin-film iridescent soap bubble (no face!).
   */
  function drawSoapBubbleRim(ctx, b, t) {
    const { x, y, r, seed, vx, vy } = b;
    ctx.save();
    buildLensPath(ctx, x, y, r, t, seed, vx * 0.06, vy * 0.06);

    // Subtle real thin-film refraction shimmer
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    g.addColorStop(0.75, 'rgba(195, 232, 255, 0.09)');
    g.addColorStop(0.92, 'rgba(255, 205, 232, 0.22)');
    g.addColorStop(1, 'rgba(210, 245, 255, 0.42)');
    ctx.fillStyle = g;
    ctx.fill();

    // Fine crisp outer rim
    const rimCol =
      b.kind === 'morning' ? 'rgba(165, 210, 238, 0.85)' :
      b.kind === 'evening' ? 'rgba(242, 178, 112, 0.85)' :
      b.kind === 'night'   ? 'rgba(135, 165, 224, 0.85)' :
      'rgba(225, 242, 252, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = rimCol;
    ctx.stroke();

    // Window reflection highlight top-left & tiny bounce highlight bottom-right
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.38, y - r * 0.36, r * 0.2, r * 0.11, -0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.arc(x + r * 0.42, y + r * 0.4, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Smooth optical lens path with subtle natural inertia flex on fast drag.
   */
  function buildLensPath(ctx, cx, cy, r, t, seed, vx, vy) {
    const segs = 44;
    const speed = Math.min(22, Math.hypot(vx || 0, vy || 0));
    const stretch = speed * 0.0028;
    const moveAngle = speed > 0.5 ? Math.atan2(vy || 0, vx || 0) : 0;

    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const dirCos = Math.cos(a - moveAngle);
      const squish = 1 + stretch * (dirCos * dirCos - 0.5);
      const rr = r * squish;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawLensInteriorTint(ctx, lens) {
    const { x, y, r, kind } = lens;
    ctx.save();
    // Subtle real optical glass edge vignette (curved lens depth)
    const grad = ctx.createRadialGradient(x, y, r * 0.62, x, y, r * 1.02);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    if (kind === 'morning') {
      grad.addColorStop(1, 'rgba(175, 215, 240, 0.20)');
    } else if (kind === 'evening') {
      grad.addColorStop(1, 'rgba(225, 138, 68, 0.22)');
    } else if (kind === 'night') {
      grad.addColorStop(1, 'rgba(25, 42, 92, 0.28)');
    } else {
      grad.addColorStop(1, 'rgba(255, 250, 235, 0.16)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x - r - 8, y - r - 8, (r + 8) * 2, (r + 8) * 2);
    ctx.restore();
  }

  function drawTimeIcon(ctx, kind, radius, t) {
    ctx.save();
    if (kind === 'morning') {
      // Pale morning sky + low sunrise horizon
      ctx.fillStyle = '#c4e4f7';
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5be6b';
      ctx.beginPath(); ctx.arc(0, radius * 0.28, radius * 0.54, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#7ea862';
      ctx.beginPath(); ctx.arc(0, 0, radius, 0.14 * Math.PI, 0.86 * Math.PI); ctx.closePath(); ctx.fill();
    } else if (kind === 'noon') {
      // Clear blue sky + bright overhead sun
      ctx.fillStyle = '#7cc6f0';
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe169';
      ctx.beginPath(); ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffe88a';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (t || 0) * 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62);
        ctx.lineTo(Math.cos(a) * radius * 0.82, Math.sin(a) * radius * 0.82);
        ctx.stroke();
      }
    } else if (kind === 'evening') {
      // Warm amber sunset sky + low orange sun
      const g = ctx.createLinearGradient(0, -radius, 0, radius);
      g.addColorStop(0, '#c46c5c');
      g.addColorStop(0.65, '#f2a452');
      g.addColorStop(1, '#6e4e44');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd573';
      ctx.beginPath(); ctx.arc(0, radius * 0.15, radius * 0.45, Math.PI, 0); ctx.fill();
    } else {
      // Deep night sky + silver crescent moon & real pinpoint stars
      ctx.fillStyle = '#202d54';
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5e6a3';
      ctx.beginPath();
      ctx.arc(-radius * 0.08, 0, radius * 0.54, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.quadraticCurveTo(-radius * 0.15, 0, radius * 0.3, -radius * 0.36);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(radius * 0.42, -radius * 0.32, 1.8, 0, Math.PI * 2);
      ctx.arc(radius * 0.48, radius * 0.25, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Realistic optical magnifying lens rim (wood / brushed brass / steel) + cast shadow.
   */
  function drawOpticalLensFrame(ctx, lens, t, isDragged, showHint) {
    const { x, y, r, kind, seed, vx, vy } = lens;
    ctx.save();

    // Realistic drop shadow cast onto the scene below
    ctx.save();
    ctx.translate(isDragged ? 6 : 3, isDragged ? 14 : 7);
    buildLensPath(ctx, x, y, r + 2, t, seed, vx, vy);
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.22)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Gentle invite ripple before first drag
    if (showHint) {
      const pulse = 1 + Math.sin(t * 3.8) * 0.045;
      ctx.save();
      ctx.setLineDash([10, 9]);
      ctx.lineDashOffset = -t * 24;
      ctx.strokeStyle = 'rgba(255, 244, 210, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, (r + 16) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Metallic / hardwood frame rim
    buildLensPath(ctx, x, y, r, t, seed, vx, vy);
    const rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    if (kind === 'morning') {
      rimGrad.addColorStop(0, '#e8edf2');
      rimGrad.addColorStop(0.5, '#9ab5c9');
      rimGrad.addColorStop(1, '#5c7c94');
    } else if (kind === 'evening') {
      rimGrad.addColorStop(0, '#f2cf9b');
      rimGrad.addColorStop(0.5, '#c98849');
      rimGrad.addColorStop(1, '#854e24');
    } else if (kind === 'night') {
      rimGrad.addColorStop(0, '#96a6c7');
      rimGrad.addColorStop(0.5, '#4c5c82');
      rimGrad.addColorStop(1, '#26314f');
    } else {
      // noon: warm natural beechwood & brass
      rimGrad.addColorStop(0, '#f5e4be');
      rimGrad.addColorStop(0.5, '#d4a65a');
      rimGrad.addColorStop(1, '#966c32');
    }
    ctx.lineWidth = isDragged ? 12.5 : 10.5;
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // Inner glass bevel reflection
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.stroke();

    // Realistic curved optical glare arc (top-left)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.lineWidth = Math.max(3.5, r * 0.04);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.86, Math.PI * 1.13, Math.PI * 1.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.86, Math.PI * 1.42, Math.PI * 1.46);
    ctx.stroke();
    ctx.restore();

    // Clean real-world sun/moon medallion at bottom of ring
    const bx = x;
    const by = y + r - 1;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawTimeIcon(ctx, kind, 14.5, t);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Top-center 5-Bead Brass Sky-Dial showing progress toward the full-screen Time-Lapse Surge.
   */
  function drawSkyDial(ctx, x, y, charge, maxCharge, t, bounce, isReady, nextTimeState) {
    ctx.save();
    ctx.translate(x, y);
    const s = 1 + bounce * 0.2 + (isReady ? Math.sin(t * 8) * 0.07 : 0);
    ctx.scale(s, s);

    // Warm sunlit halo when charging or ready
    if (charge > 0 || isReady) {
      const gr = 38 + charge * 4 + (isReady ? 12 : 0);
      const halo = ctx.createRadialGradient(0, 0, 16, 0, 0, gr);
      halo.addColorStop(0, isReady ? 'rgba(255, 224, 130, 0.65)' : 'rgba(255, 238, 185, 0.35)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass pocket-watch body
    const dialR = 25 + charge * 0.9;
    const rim = ctx.createLinearGradient(-dialR, -dialR, dialR, dialR);
    rim.addColorStop(0, '#f5deb0');
    rim.addColorStop(0.5, '#c9974e');
    rim.addColorStop(1, '#855a26');

    ctx.fillStyle = '#fcf8f0';
    ctx.strokeStyle = rim;
    ctx.lineWidth = isReady ? 5 : 4;
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Preview of the NEXT time of day inside the dial
    drawTimeIcon(ctx, nextTimeState, dialR - 6.5, t);

    // Subtle glass dome reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-dialR * 0.24, -dialR * 0.28, dialR * 0.32, dialR * 0.17, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // 5 clear glass beads around the dial (light up amber-gold 1..5!)
    for (let i = 0; i < maxCharge; i++) {
      const ang = -Math.PI * 0.5 + (i * Math.PI * 2) / maxCharge + (isReady ? t * 1.8 : 0);
      const dist = dialR + 13;
      const bx = Math.cos(ang) * dist;
      const by = Math.sin(ang) * dist;
      const lit = i < charge;
      ctx.save();
      ctx.translate(bx, by);
      if (lit) {
        ctx.fillStyle = '#ffcf56';
        ctx.strokeStyle = '#fffdf5';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, isReady ? 7.8 : 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 252, 244, 0.72)';
        ctx.strokeStyle = 'rgba(130, 108, 82, 0.52)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Clean expanding optical light-ring during the full-screen Time-Lapse Surge.
   */
  function drawApertureWave(ctx, cx, cy, r) {
    if (r <= 1) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 246, 224, 0.85)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(218, 172, 102, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  window.TimeLens.Art = {
    drawSubtleTexture,
    getLighting,
    drawCastShadow,
    drawWoodPlanks,
    drawTileWall,
    drawCherryPetal,
    drawDandelionFluff,
    drawSteamPuff,
    drawSoapBubbleRim,
    buildLensPath,
    drawLensInteriorTint,
    drawTimeIcon,
    drawOpticalLensFrame,
    drawSkyDial,
    drawApertureWave
  };
})();

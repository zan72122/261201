// Realistic procedural surface textures, directional window lighting, shadows & physical object renderers
(function (global) {
  'use strict';

  const PI = Math.PI;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Procedural warm oak wood grain texture
  function createWoodPattern(ctx, baseHex = '#C89B6E', grainHex = '#9E7147') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 128);

    // Subtle horizontal wood fibers
    g.strokeStyle = grainHex;
    for (let y = 0; y < 128; y += 3) {
      g.globalAlpha = 0.08 + Math.random() * 0.12;
      g.lineWidth = 1 + Math.random() * 1.4;
      g.beginPath();
      g.moveTo(0, y);
      const wave = (Math.random() - 0.5) * 4;
      g.bezierCurveTo(85, y + wave, 170, y - wave, 256, y);
      g.stroke();
    }
    // Warm sunlight sheen highlight lines
    g.strokeStyle = '#F5DFC2';
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = 0.08;
      g.lineWidth = 2;
      const y = Math.random() * 128;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    // Plank seam
    g.globalAlpha = 0.22;
    g.strokeStyle = '#6B492B';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 64);
    g.lineTo(256, 64);
    g.stroke();
    return ctx.createPattern(c, 'repeat');
  }

  // Procedural glossy ceramic kitchen subway tiles
  function createSubwayTilePattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 88;
    const g = c.getContext('2d');
    g.fillStyle = '#DED8CE'; // warm grout
    g.fillRect(0, 0, 160, 88);

    const drawTile = (x, y, w, h) => {
      const grad = g.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#FCFBF8');
      grad.addColorStop(0.6, '#F4F0E9');
      grad.addColorStop(1, '#E9E3D9');
      g.fillStyle = grad;
      g.fillRect(x + 2, y + 2, w - 4, h - 4);
      // Subtle top-left ceramic bevel specular
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.fillRect(x + 2, y + 2, w - 4, 2);
      g.fillRect(x + 2, y + 2, 2, h - 4);
    };

    drawTile(0, 0, 80, 44);
    drawTile(80, 0, 80, 44);
    drawTile(-40, 44, 80, 44);
    drawTile(40, 44, 80, 44);
    drawTile(120, 44, 80, 44);
    return ctx.createPattern(c, 'repeat');
  }

  // Procedural clean Japanese bathroom square ceramic tiles
  function createBathTilePattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#C9DCE2'; // damp cool grout
    g.fillRect(0, 0, 96, 96);

    const drawSq = (x, y) => {
      const grad = g.createLinearGradient(x, y, x + 48, y + 48);
      grad.addColorStop(0, '#F6FCFE');
      grad.addColorStop(0.55, '#E7F4F8');
      grad.addColorStop(1, '#D8ECF2');
      g.fillStyle = grad;
      g.fillRect(x + 2, y + 2, 44, 44);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(x + 2, y + 2, 44, 2);
    };
    drawSq(0, 0);
    drawSq(48, 0);
    drawSq(0, 48);
    drawSq(48, 48);
    return ctx.createPattern(c, 'repeat');
  }

  // Subtle photographic grain
  function createFilmGrain(ctx) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 228 + Math.floor(Math.random() * 24);
      d[i] = v;
      d[i + 1] = v - 2;
      d[i + 2] = v - 5;
      d[i + 3] = 9;
    }
    g.putImageData(img, 0, 0);
    return ctx.createPattern(c, 'repeat');
  }

  // Directional soft cast shadow (consistent upper-left sunlight -> cast slightly lower-right!)
  function drawCastShadow(ctx, x, floorY, rx, ry, heightAbove, alpha = 0.24) {
    const f = clamp(1 - heightAbove / 320, 0.14, 1);
    const offsetX = 10 + heightAbove * 0.08;
    ctx.save();
    ctx.translate(x + offsetX, floorY);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1 * f, 0, 0, rx * f);
    grad.addColorStop(0, `rgba(38, 28, 18, ${alpha * f})`);
    grad.addColorStop(0.7, `rgba(38, 28, 18, ${alpha * 0.45 * f})`);
    grad.addColorStop(1, 'rgba(38, 28, 18, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * f, ry * f, 0, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Diagonal natural window sunlight beams from upper-left
  function drawSunbeams(ctx, x0, y0, width, height, alpha = 0.14) {
    ctx.save();
    const grad = ctx.createLinearGradient(x0, y0, x0 + width * 0.7, y0 + height * 0.9);
    grad.addColorStop(0, `rgba(255, 248, 224, ${alpha})`);
    grad.addColorStop(0.6, `rgba(255, 244, 212, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 244, 212, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + width * 0.42, y0);
    ctx.lineTo(x0 + width * 0.92, y0 + height);
    ctx.lineTo(x0 + width * 0.25, y0 + height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Realistic organic butterfly-shaped popcorn puff (ruffled matte-white lobes + subtle toasted butter cleft)
  function drawPopcornPuff(ctx, p) {
    const r = p.size;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot || 0);
    const s = ((p.seed || 0) % 5) * 0.08;

    // Soft cast shadow/underside lobes (light from top-left)
    const lobes = [
      [-r * (0.52 + s), -r * 0.22, r * 0.48],
      [r * (0.48 - s), -r * 0.34, r * 0.46],
      [-r * 0.18, r * (0.42 + s), r * 0.46],
      [r * 0.46, r * 0.24, r * 0.44],
      [-r * 0.08, -r * 0.46, r * 0.44]
    ];

    // Subtle warm contour shadow behind lobes (organic scalloped outline, never a circle!)
    ctx.fillStyle = '#D9C69E';
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath();
      ctx.arc(lx + 1.4, ly + 1.8, lr + 0.6, 0, PI * 2);
      ctx.fill();
    }

    // Creamy matte popcorn lobes
    for (let i = 0; i < lobes.length; i++) {
      const [lx, ly, lr] = lobes[i];
      ctx.fillStyle = i < 2 ? '#FFFDF7' : (i === 4 ? '#FFF9E8' : '#F8EED2');
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, PI * 2);
      ctx.fill();
    }

    // Subtle irregular butter-golden kernel crease in center (small & organic, not a dot!)
    ctx.fillStyle = '#E8C574';
    ctx.beginPath();
    ctx.ellipse(-r * 0.04, r * 0.02, r * 0.28, r * 0.15, 0.55, 0, PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.08, -r * 0.06, r * 0.18, r * 0.11, -0.4, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Realistic refractive glass marble (ビー玉)
  function drawGlassMarble(ctx, x, y, r, tint = '#2A8CB8', swirl = '#8CE0F5') {
    ctx.save();
    ctx.translate(x, y);

    // Base translucent sphere gradient
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.28, swirl);
    g.addColorStop(0.75, tint);
    g.addColorStop(1, '#12374A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, PI * 2);
    ctx.fill();

    // Inner cat's-eye glass ribbon
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = r * 0.36;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.25);
    ctx.quadraticCurveTo(0, -r * 0.4, r * 0.6, r * 0.15);
    ctx.stroke();
    ctx.restore();

    // Bottom-right caustic glow (light passing through glass!)
    ctx.fillStyle = 'rgba(220, 252, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(r * 0.28, r * 0.42, r * 0.36, r * 0.18, -0.5, 0, PI * 2);
    ctx.fill();

    // Sharp window specular reflection at top-left
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.24, r * 0.14, -0.65, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Realistic translucent iridescent soap bubble (シャボン玉)
  function drawRealBubble(ctx, b) {
    const r = b.size;
    ctx.save();
    ctx.translate(b.x, b.y);
    const wobble = 1 + Math.sin((b.age || 0) * 5 + (b.seed || 0)) * 0.04;
    ctx.scale(wobble, 2 - wobble);

    // Subtle thin-film Fresnel shell
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.15, 0, 0, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    g.addColorStop(0.68, 'rgba(215, 245, 255, 0.12)');
    g.addColorStop(0.86, 'rgba(255, 210, 235, 0.32)');
    g.addColorStop(0.95, 'rgba(170, 240, 255, 0.55)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, PI * 2);
    ctx.fill();

    // Iridescent rim arcs
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.strokeStyle = 'rgba(130, 225, 245, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, PI * 0.9, PI * 1.65);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 190, 225, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, PI * 0.05, PI * 0.75);
    ctx.stroke();

    // Crisp curved bathroom window reflection at top-left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.36, r * 0.26, r * 0.13, -0.75, 0, PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.12, -r * 0.56, r * 0.07, 0, PI * 2);
    ctx.fill();

    // Soft bottom bounce reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(r * 0.32, r * 0.42, r * 0.18, r * 0.08, -0.6, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Realistic translucent water droplet
  function drawWaterDrop(ctx, d) {
    const r = d.size;
    ctx.save();
    ctx.translate(d.x, d.y);
    const ang = Math.atan2(d.vy || 1, d.vx || 0) - PI / 2;
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(155, 220, 245, 0.65)';
    ctx.strokeStyle = 'rgba(90, 170, 205, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.5);
    ctx.quadraticCurveTo(r * 0.95, 0, 0, r * 0.95);
    ctx.quadraticCurveTo(-r * 0.95, 0, 0, -r * 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.1, r * 0.22, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Realistic botanical autumn maple or golden ginkgo leaf
  function drawLeaf(ctx, l) {
    const r = l.size;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot || 0);
    const tilt = Math.cos((l.flutterPhase || 0)) * 0.35 + 0.65;
    ctx.scale(1, tilt);

    if (l.leafType === 'ginkgo') {
      // Fan-shaped golden ginkgo leaf (いちょう)
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#F6CE46');
      g.addColorStop(1, '#D1931F');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#9E6A12';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.7);
      ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 0.95, -r * 0.95, -r * 0.08, -r * 0.72);
      ctx.lineTo(0, -r * 0.35);
      ctx.lineTo(r * 0.08, -r * 0.72);
      ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.25, r * 0.1, 0, r * 0.7);
      ctx.fill();
      ctx.stroke();
      // Stem
      ctx.strokeStyle = '#8A5B14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.7);
      ctx.lineTo(0, r * 1.25);
      ctx.stroke();
    } else {
      // 5-lobed Japanese maple leaf (もみじ)
      const colA = l.color || '#D95333';
      const colB = l.colorDark || '#9E2B16';
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, colA);
      g.addColorStop(1, colB);
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(90, 26, 12, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.lineTo(r * 0.24, -r * 0.32);
      ctx.lineTo(r * 0.95, -r * 0.42);
      ctx.lineTo(r * 0.44, r * 0.08);
      ctx.lineTo(r * 0.78, r * 0.56);
      ctx.lineTo(r * 0.18, r * 0.44);
      ctx.lineTo(0, r * 0.72);
      ctx.lineTo(-r * 0.18, r * 0.44);
      ctx.lineTo(-r * 0.78, r * 0.56);
      ctx.lineTo(-r * 0.44, r * 0.08);
      ctx.lineTo(-r * 0.95, -r * 0.42);
      ctx.lineTo(-r * 0.24, -r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Delicate veins + stem
      ctx.strokeStyle = 'rgba(255, 225, 185, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.6);
      ctx.lineTo(0, -r * 0.78);
      ctx.moveTo(0, r * 0.2);
      ctx.lineTo(r * 0.6, -r * 0.22);
      ctx.moveTo(0, r * 0.2);
      ctx.lineTo(-r * 0.6, -r * 0.22);
      ctx.stroke();
      ctx.strokeStyle = '#753118';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.65);
      ctx.lineTo(0, r * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Realistic botanical dandelion seed (たんぽぽの綿毛)
  function drawDandelionSeed(ctx, s) {
    const r = s.size;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate((s.rot || 0) * 0.4);

    // Feathery white parachute pappus
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 1.2;
    for (let i = -4; i <= 4; i++) {
      const a = -PI / 2 + i * 0.22;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.3);
      ctx.lineTo(Math.cos(a) * r * 1.05, -r * 0.3 + Math.sin(a) * r * 0.72);
      ctx.stroke();
    }
    // Thin stem stalk
    ctx.strokeStyle = 'rgba(180, 165, 138, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.3);
    ctx.lineTo(0, r * 0.72);
    ctx.stroke();
    // Tiny brown achene seed at base
    ctx.fillStyle = '#7D5C38';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.84, r * 0.16, r * 0.32, 0, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Realistic glossy chestnut acorn (どんぐり)
  function drawAcorn(ctx, x, y, r, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Glossy chestnut nut body
    const g = ctx.createRadialGradient(-r * 0.25, r * 0.05, r * 0.12, 0, r * 0.2, r);
    g.addColorStop(0, '#C98344');
    g.addColorStop(0.55, '#8F4D20');
    g.addColorStop(1, '#542A10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.15);
    ctx.quadraticCurveTo(-r * 0.78, r * 0.85, 0, r * 1.08);
    ctx.quadraticCurveTo(r * 0.78, r * 0.85, r * 0.72, -r * 0.15);
    ctx.closePath();
    ctx.fill();

    // Specular highlight on chestnut shell
    ctx.fillStyle = 'rgba(255, 232, 200, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, r * 0.28, r * 0.16, r * 0.34, -0.2, 0, PI * 2);
    ctx.fill();

    // Textured acorn cap (帽子)
    ctx.fillStyle = '#6E4728';
    ctx.strokeStyle = '#4A2E18';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.18, r * 0.86, r * 0.44, 0, PI, 0);
    ctx.quadraticCurveTo(0, r * 0.05, -r * 0.86, -r * 0.18);
    ctx.fill();
    ctx.stroke();

    // Stem twig
    ctx.strokeStyle = '#4A2E18';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6);
    ctx.lineTo(r * 0.15, -r * 0.96);
    ctx.stroke();
    ctx.restore();
  }

  global.Materials = {
    clamp,
    lerp,
    smoothstep,
    createWoodPattern,
    createSubwayTilePattern,
    createBathTilePattern,
    createFilmGrain,
    drawCastShadow,
    drawSunbeams,
    drawPopcornPuff,
    drawGlassMarble,
    drawRealBubble,
    drawWaterDrop,
    drawLeaf,
    drawDandelionSeed,
    drawAcorn
  };
})(window);

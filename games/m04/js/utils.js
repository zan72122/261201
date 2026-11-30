(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = clamp(t, 0, 1) - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function easeOutCubic(t) {
    const x = 1 - clamp(t, 0, 1);
    return 1 - x * x * x;
  }

  function dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Deterministic seeded PRNG (Mulberry32) for organic watercolor shapes
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Color helpers (RGB & HSL for lush floral pigment mixing)
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h, 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255)
    };
  }

  function rgbStr(c, a) {
    if (a === undefined) {
      return `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})`;
    }
    return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${clamp(a, 0, 1).toFixed(3)})`;
  }

  // Vibrant botanical pigment blend (avoids muddy greys by blending through HSL + light boost)
  function mixFloralColors(c1, c2, ratio) {
    const t = clamp(ratio, 0, 1);
    const hsl1 = rgbToHsl(c1.r, c1.g, c1.b);
    const hsl2 = rgbToHsl(c2.r, c2.g, c2.b);

    // If one is nearly white (daisy), smoothly tint it
    if (hsl1.s < 14 && hsl2.s >= 14) {
      return hslToRgb(hsl2.h, lerp(hsl1.s, hsl2.s, t * 0.92), lerp(hsl1.l, hsl2.l, t * 0.85));
    }
    if (hsl2.s < 14 && hsl1.s >= 14) {
      return hslToRgb(hsl1.h, lerp(hsl1.s, hsl2.s, t * 0.8), lerp(hsl1.l, hsl2.l, t * 0.85));
    }

    // Shortest angular path around color wheel, avoiding drab olive/brown mud
    let dh = ((hsl2.h - hsl1.h + 540) % 360) - 180;
    const h = (hsl1.h + dh * t + 360) % 360;
    const s = clamp(lerp(hsl1.s, hsl2.s, t) + Math.sin(t * Math.PI) * 8, 22, 95);
    const l = clamp(lerp(hsl1.l, hsl2.l, t) + Math.sin(t * Math.PI) * 5, 34, 88);
    return hslToRgb(h, s, l);
  }

  function adjustColor(c, satDelta, lightDelta) {
    const hsl = rgbToHsl(c.r, c.g, c.b);
    return hslToRgb(
      hsl.h,
      clamp(hsl.s + satDelta, 5, 98),
      clamp(hsl.l + lightDelta, 18, 95)
    );
  }

  // Storybook hand-drawn warm sepia ink palette
  const INK = {
    dark: '#3b2d22',
    soft: 'rgba(59, 45, 34, 0.72)',
    faint: 'rgba(59, 45, 34, 0.36)',
    leaf: '#2f4526'
  };

  // Canonical flower species definitions matching assets/m04.jpg
  const SPECIES = {
    poppy: {
      id: 'poppy',
      color: hexToRgb('#ee6277'),
      accent: hexToRgb('#f99ba8'),
      center: hexToRgb('#3d252b'),
      pouchColor: '#f2d9d8',
      pouchTrim: '#d45a6e',
      seedColor: '#3e2b27',
      stemH: 1.0,
      pitchIndex: 2
    },
    daffodil: {
      id: 'daffodil',
      color: hexToRgb('#ffe252'),
      accent: hexToRgb('#ffb429'),
      center: hexToRgb('#f2921d'),
      pouchColor: '#f6edd0',
      pouchTrim: '#e5a922',
      seedColor: '#7a5c22',
      stemH: 1.04,
      pitchIndex: 4
    },
    lupine: {
      id: 'lupine',
      color: hexToRgb('#7e61d6'),
      accent: hexToRgb('#b19bf2'),
      center: hexToRgb('#efe8ff'),
      pouchColor: '#e2dbf4',
      pouchTrim: '#6c4fc2',
      seedColor: '#4c387a',
      stemH: 1.32,
      pitchIndex: 5
    },
    cornflower: {
      id: 'cornflower',
      color: hexToRgb('#4f7fe3'),
      accent: hexToRgb('#8cb2ff'),
      center: hexToRgb('#2d3e87'),
      pouchColor: '#d7e5f7',
      pouchTrim: '#3f6bc9',
      seedColor: '#364d75',
      stemH: 0.94,
      pitchIndex: 3
    },
    marigold: {
      id: 'marigold',
      color: hexToRgb('#f58a24'),
      accent: hexToRgb('#ffc247'),
      center: hexToRgb('#b84c0e'),
      pouchColor: '#f7e4cf',
      pouchTrim: '#d96c16',
      seedColor: '#5c3c18',
      stemH: 0.92,
      pitchIndex: 1
    },
    daisy: {
      id: 'daisy',
      color: hexToRgb('#fffdf4'),
      accent: hexToRgb('#f4e8d1'),
      center: hexToRgb('#f6c330'),
      pouchColor: '#f4f2e8',
      pouchTrim: '#9ab078',
      seedColor: '#8f7d58',
      stemH: 0.86,
      pitchIndex: 6
    }
  };

  const SPECIES_LIST = ['poppy', 'daffodil', 'lupine', 'cornflower', 'marigold', 'daisy'];

  // Hand-painted watercolor blotch helper (layered soft translucent ellipses)
  function drawWatercolorBlob(ctx, x, y, rx, ry, colorStr, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.fillStyle = colorStr;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.ellipse(rx * 0.14, -ry * 0.1, rx * 0.82, ry * 0.86, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  Garden.Utils = {
    clamp,
    lerp,
    smoothstep,
    easeOutBack,
    easeOutCubic,
    dist,
    randRange,
    pick,
    mulberry32,
    hexToRgb,
    rgbToHsl,
    hslToRgb,
    rgbStr,
    mixFloralColors,
    adjustColor,
    INK,
    SPECIES,
    SPECIES_LIST,
    drawWatercolorBlob
  };
})(window);

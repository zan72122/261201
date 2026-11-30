window.HoshiBeach = window.HoshiBeach || {};

(function (HB) {
  'use strict';

  // Deterministic PRNG helper for organic hand-painted watercolor variations
  HB.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  HB.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };

  HB.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  HB.smoothstep = function (a, b, x) {
    const t = HB.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Watercolor & Ink palette closely harmonized to assets/m08.jpg
  HB.PALETTE = {
    ink: '#242938',
    inkSoft: 'rgba(36, 41, 56, 0.68)',
    inkWarm: '#3d3129',
    skyTop: '#0f2049',
    skyMid: '#1e3e7a',
    skyLow: '#486ca6',
    skyHorizon: '#6f92bf',
    moonCore: '#fff8de',
    moonMid: '#f2d99b',
    moonCrater: 'rgba(184, 152, 98, 0.34)',
    seaDeep: '#122f52',
    seaMid: '#21537c',
    seaShallow: '#3c7da0',
    seaFoam: '#ebf9ff',
    seaFoamTint: '#b4e8f7',
    sandDryLight: '#d8c6ab',
    sandDryMid: '#bfa88a',
    sandDryDark: '#9e886c',
    sandWetLight: '#85776b',
    sandWetDark: '#5b5b66',
    corkLight: '#d9a468',
    corkMid: '#b57b42',
    corkDark: '#7c4c24',
    driftwoodLight: '#917d68',
    driftwoodDark: '#5b4c3e',
    fireflyCore: '#fbff9e',
    fireflyGlow: '#b8f058'
  };

  // 8 jewel-tone watercolor star-sand colors matching the 7 iconic bottles + rare moon pearl
  HB.SAND_COLORS = [
    {
      id: 'lavender',
      light: '#d8b9f5',
      mid: '#a67dd8',
      dark: '#6f4b9e',
      glow: 'rgba(195, 155, 255, 0.72)',
      spark: '#f3e5ff',
      starFill: '#d2b8ff',
      noteHz: 587.33 // D5
    },
    {
      id: 'cerulean',
      light: '#9be4ff',
      mid: '#4a98d4',
      dark: '#225e94',
      glow: 'rgba(120, 224, 255, 0.78)',
      spark: '#dff8ff',
      starFill: '#9df5ff',
      noteHz: 659.25 // E5
    },
    {
      id: 'amber',
      light: '#ffe88a',
      mid: '#f0b63c',
      dark: '#c27a1c',
      glow: 'rgba(255, 214, 102, 0.76)',
      spark: '#fff7cc',
      starFill: '#ffe585',
      noteHz: 739.99 // F#5
    },
    {
      id: 'seafoam',
      light: '#b2f0c5',
      mid: '#64bc84',
      dark: '#357b52',
      glow: 'rgba(128, 238, 168, 0.74)',
      spark: '#e5ffed',
      starFill: '#9ef5be',
      noteHz: 880.00 // A5
    },
    {
      id: 'berry',
      light: '#ffbbe0',
      mid: '#db6eab',
      dark: '#993d75',
      glow: 'rgba(255, 150, 208, 0.76)',
      spark: '#ffe6f4',
      starFill: '#ffb3de',
      noteHz: 987.77 // B5
    },
    {
      id: 'indigo',
      light: '#a8b5ff',
      mid: '#5a68c7',
      dark: '#313a87',
      glow: 'rgba(138, 154, 255, 0.76)',
      spark: '#e3e8ff',
      starFill: '#a6beff',
      noteHz: 1174.66 // D6
    },
    {
      id: 'coral',
      light: '#ffd0a6',
      mid: '#eb9357',
      dark: '#b85c2b',
      glow: 'rgba(255, 174, 118, 0.76)',
      spark: '#fff0e0',
      starFill: '#ffc28f',
      noteHz: 1318.51 // E6
    },
    {
      id: 'pearl',
      light: '#fff9f0',
      mid: '#cdebf5',
      dark: '#95b7d4',
      glow: 'rgba(235, 252, 255, 0.85)',
      spark: '#ffffff',
      starFill: '#e8fcff',
      noteHz: 1479.98 // F#6
    }
  ];

  HB.SAND_BY_ID = {};
  HB.SAND_COLORS.forEach(function (c, i) {
    c.index = i;
    HB.SAND_BY_ID[c.id] = c;
  });

  // Subtle apothecary glass bottle silhouettes keeping strong visual harmony with assets/m08.jpg
  HB.BOTTLE_SHAPES = [
    { id: 'classic', widthMul: 1.0, heightMul: 1.0, shoulderY: 0.27, neckW: 0.34, bulge: 0.02 },
    { id: 'round', widthMul: 1.08, heightMul: 0.94, shoulderY: 0.30, neckW: 0.33, bulge: 0.08 },
    { id: 'tall', widthMul: 0.92, heightMul: 1.07, shoulderY: 0.24, neckW: 0.32, bulge: 0.01 }
  ];

  // Beach treasure shell & gem types washed up at low tide
  HB.TREASURE_TYPES = [
    { id: 'scallop_pink', kind: 'scallop', fill: '#f0cad0', shade: '#bd8590', rib: '#82555f', tint: 'berry' },
    { id: 'scallop_cream', kind: 'scallop', fill: '#eee3d1', shade: '#bfa98d', rib: '#7f6c56', tint: 'amber' },
    { id: 'conch_lav', kind: 'conch', fill: '#d8c8ee', shade: '#9279b8', rib: '#5b487a', tint: 'lavender' },
    { id: 'star_gem', kind: 'stargem', fill: '#aef8ff', shade: '#4ebad6', rib: '#ffffff', tint: 'cerulean' },
    { id: 'moon_pearl', kind: 'pearl', fill: '#fff8ec', shade: '#b7d4e8', rib: '#ffffff', tint: 'pearl' }
  ];

  // Diagonal shoreline geometry (normalized 0..1 coordinates matching assets/m08.jpg)
  // Wide luminous sandy beach strip between the bottles and the curling foreground surf
  HB.shoreBaseY = function (nx) {
    return 0.595 + nx * 0.365 + Math.sin(nx * Math.PI * 1.5) * 0.014;
  };

  // Upper edge of the sandy beach shelf (transition to dune/sea horizon)
  HB.beachTopY = function (nx) {
    if (nx < 0.52) {
      return 0.365 + nx * 0.088 + Math.sin(nx * 5.0) * 0.006;
    }
    return 0.411 + (nx - 0.52) * 0.165;
  };

  // The iconic 7 diagonal bottle spots matching assets/m08.jpg (lush, bold perspective row)
  HB.SHELF_SLOTS = [
    { nx: 0.310, ny: 0.548, scale: 0.84 },
    { nx: 0.382, ny: 0.568, scale: 0.89 },
    { nx: 0.456, ny: 0.590, scale: 0.95 },
    { nx: 0.533, ny: 0.614, scale: 1.01 },
    { nx: 0.613, ny: 0.640, scale: 1.08 },
    { nx: 0.696, ny: 0.668, scale: 1.15 },
    { nx: 0.784, ny: 0.700, scale: 1.23 }
  ];

  // Extra moonlit rock/dune shelf slots unlocked behind the left grass once all 7 main slots are filled
  HB.EXTRA_SLOTS = [
    { nx: 0.188, ny: 0.506, scale: 0.68 },
    { nx: 0.244, ny: 0.522, scale: 0.74 },
    { nx: 0.132, ny: 0.490, scale: 0.62 },
    { nx: 0.864, ny: 0.728, scale: 1.06 }
  ];
})(window.HoshiBeach);

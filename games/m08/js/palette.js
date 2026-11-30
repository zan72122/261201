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

  // 8 jewel-tone watercolor star-sand & liquid starlight colors matching assets/m08.jpg
  HB.SAND_COLORS = [
    {
      id: 'lavender',
      light: '#e2c5ff',
      mid: '#a67ad9',
      dark: '#664099',
      meniscus: '#f5e8ff',
      glow: 'rgba(195, 155, 255, 0.78)',
      spark: '#f7ecff',
      starFill: '#d8bfff',
      noteHz: 587.33 // D5
    },
    {
      id: 'cerulean',
      light: '#a4ebff',
      mid: '#4495d4',
      dark: '#1d568c',
      meniscus: '#e0faff',
      glow: 'rgba(115, 224, 255, 0.82)',
      spark: '#e5fbff',
      starFill: '#9df7ff',
      noteHz: 659.25 // E5
    },
    {
      id: 'amber',
      light: '#ffed94',
      mid: '#f0b232',
      dark: '#b87014',
      meniscus: '#fff8d1',
      glow: 'rgba(255, 214, 96, 0.80)',
      spark: '#fff9d6',
      starFill: '#ffe785',
      noteHz: 739.99 // F#5
    },
    {
      id: 'seafoam',
      light: '#b8f5cb',
      mid: '#5ab87c',
      dark: '#2c7349',
      meniscus: '#e4ffec',
      glow: 'rgba(122, 238, 164, 0.78)',
      spark: '#ebfff1',
      starFill: '#9ef7c0',
      noteHz: 880.00 // A5
    },
    {
      id: 'berry',
      light: '#ffc4e5',
      mid: '#db65a8',
      dark: '#91346c',
      meniscus: '#ffeaf6',
      glow: 'rgba(255, 145, 208, 0.80)',
      spark: '#ffebf6',
      starFill: '#ffb5e0',
      noteHz: 987.77 // B5
    },
    {
      id: 'indigo',
      light: '#b3bfff',
      mid: '#5462c4',
      dark: '#2b3380',
      meniscus: '#e4e9ff',
      glow: 'rgba(138, 154, 255, 0.80)',
      spark: '#e9edff',
      starFill: '#adc4ff',
      noteHz: 1174.66 // D6
    },
    {
      id: 'coral',
      light: '#ffd5ad',
      mid: '#eb8d4d',
      dark: '#b05220',
      meniscus: '#fff0e0',
      glow: 'rgba(255, 174, 112, 0.80)',
      spark: '#fff2e4',
      starFill: '#ffc48f',
      noteHz: 1318.51 // E6
    },
    {
      id: 'pearl',
      light: '#fffaf2',
      mid: '#c8e9f5',
      dark: '#8cb0d1',
      meniscus: '#ffffff',
      glow: 'rgba(235, 252, 255, 0.88)',
      spark: '#ffffff',
      starFill: '#ebfdff',
      noteHz: 1479.98 // F#6
    }
  ];

  HB.SAND_BY_ID = {};
  HB.SAND_COLORS.forEach(function (c, i) {
    c.index = i;
    HB.SAND_BY_ID[c.id] = c;
  });

  // Graceful apothecary glass bottle silhouettes harmonized tightly with assets/m08.jpg
  HB.BOTTLE_SHAPES = [
    { id: 'classic', widthMul: 1.0, heightMul: 1.0, shoulderY: 0.27, neckW: 0.34, bulge: 0.018 },
    { id: 'round', widthMul: 1.03, heightMul: 0.97, shoulderY: 0.29, neckW: 0.33, bulge: 0.038 },
    { id: 'tall', widthMul: 0.95, heightMul: 1.05, shoulderY: 0.25, neckW: 0.32, bulge: 0.012 }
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

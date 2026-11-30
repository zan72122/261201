(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});
  const U = ED.Utils;

  // Base egg shell palettes (first 3 directly mirror assets/m05.jpg!)
  const EGG_PALETTES = {
    lavender: {
      id: 'lavender',
      light: '#ece3f2',
      mid: '#cfc0dc',
      shadow: '#9584a8',
      rim: '#fff4e6',
      speckles: ['#8f79a6', '#b79ec9', '#d8b4c4', '#f4ece2', '#7a648f'],
      flowerColor: '#c7b2e0',
      dragonBase: 'wisteria',
    },
    mint: {
      id: 'mint',
      light: '#e4f0e8',
      mid: '#bfd7cb',
      shadow: '#839f92',
      rim: '#f8f5de',
      speckles: ['#7b9e8f', '#9bb8ab', '#d5c79e', '#f2f7f0', '#638075'],
      flowerColor: '#9fd0bd',
      dragonBase: 'mint',
    },
    peach: {
      id: 'peach',
      light: '#f8e6e2',
      mid: '#e8c4c3',
      shadow: '#ba8b8d',
      rim: '#fff5e4',
      speckles: ['#c4888b', '#daa9a4', '#e3c396', '#f9f0eb', '#a97278'],
      flowerColor: '#eab0bc',
      dragonBase: 'peach',
    },
    butter: {
      id: 'butter',
      light: '#fcf3da',
      mid: '#e8d49e',
      shadow: '#b89d64',
      rim: '#fffaf0',
      speckles: ['#c59f5c', '#dfb87d', '#e4b3a8', '#fff8e6', '#9f7f48'],
      flowerColor: '#f0d27a',
      dragonBase: 'butter',
    },
    sky: {
      id: 'sky',
      light: '#e3eff8',
      mid: '#b6d1e6',
      shadow: '#7c9cb8',
      rim: '#f7fbff',
      speckles: ['#6c8fb0', '#9ab8d4', '#cbb8dc', '#f0f7fc', '#587898'],
      flowerColor: '#9ec4e5',
      dragonBase: 'sky',
    },
    apricot: {
      id: 'apricot',
      light: '#fcebd9',
      mid: '#ecc29f',
      shadow: '#be8965',
      rim: '#fff6ea',
      speckles: ['#c5845d', '#dfa580', '#e5b8c2', '#fff4e8', '#a36846'],
      flowerColor: '#f0b68a',
      dragonBase: 'apricot',
    },
    lilacRose: {
      id: 'lilacRose',
      light: '#f5e4ee',
      mid: '#deb7cf',
      shadow: '#a87d9a',
      rim: '#fff3fa',
      speckles: ['#a87496', '#cb99b9', '#e6c89a', '#fcf2f7', '#895b7a'],
      flowerColor: '#e2a6cb',
      dragonBase: 'rose',
    },
    prism: {
      id: 'prism',
      light: '#f7f3fc',
      mid: '#d9e3f2',
      shadow: '#9da9c4',
      rim: '#fff8e8',
      speckles: ['#e0a6c2', '#9cc8c0', '#e6cb8a', '#b6a4d8', '#fffdf8'],
      flowerColor: '#d9bce8',
      dragonBase: 'prism',
    },
  };

  // Dragon color palettes (all soft, luminous storybook watercolor pastels)
  const DRAGON_PALETTES = {
    butter: {
      body: '#e6d89e',
      bodyLight: '#f6edd0',
      bodyShade: '#b8a468',
      belly: '#fbf4de',
      wing: '#f2d59f',
      wingShade: '#d4a66a',
      crest: '#dfbc79',
      cheek: '#eab3a4',
      ink: '#5f4d35',
      eye: '#263854',
      sparkle: '#ffd9e8',
    },
    mint: {
      body: '#b4dac6',
      bodyLight: '#dbf2e6',
      bodyShade: '#7aa58f',
      belly: '#eef8ef',
      wing: '#cde8d8',
      wingShade: '#8ebaa3',
      crest: '#8ec5ab',
      cheek: '#f0b6ba',
      ink: '#3c5448',
      eye: '#243c4f',
      sparkle: '#c8f7e4',
    },
    peach: {
      body: '#efb9bc',
      bodyLight: '#fae0df',
      bodyShade: '#c28188',
      belly: '#fdf1ec',
      wing: '#f6d2c9',
      wingShade: '#d59994',
      crest: '#e19aa2',
      cheek: '#eb8d99',
      ink: '#634144',
      eye: '#2d3556',
      sparkle: '#ffd4e5',
    },
    wisteria: {
      body: '#c8b6de',
      bodyLight: '#e6dcf4',
      bodyShade: '#8f7aa9',
      belly: '#f5eefb',
      wing: '#dcd0ee',
      wingShade: '#a692c4',
      crest: '#b399d4',
      cheek: '#eaadc4',
      ink: '#4d3e61',
      eye: '#293459',
      sparkle: '#e4d4ff',
    },
    sky: {
      body: '#aecde6',
      bodyLight: '#d8ebf8',
      bodyShade: '#7395b4',
      belly: '#eff7fc',
      wing: '#c7dff2',
      wingShade: '#87accb',
      crest: '#8cb6db',
      cheek: '#ebb4c0',
      ink: '#3b4e63',
      eye: '#223552',
      sparkle: '#cde8ff',
    },
    apricot: {
      body: '#f1c29b',
      bodyLight: '#fce2cb',
      bodyShade: '#c38c63',
      belly: '#fdf3e7',
      wing: '#f8d8b6',
      wingShade: '#d6a074',
      crest: '#e4a472',
      cheek: '#eb9c8d',
      ink: '#634634',
      eye: '#2f3a52',
      sparkle: '#ffe4c2',
    },
    rose: {
      body: '#e3b2cf',
      bodyLight: '#f6dce9',
      bodyShade: '#ae799b',
      belly: '#fcf0f6',
      wing: '#f0cde2',
      wingShade: '#c892b4',
      crest: '#d395bc',
      cheek: '#ec92ae',
      ink: '#5e3d52',
      eye: '#2c3456',
      sparkle: '#ffcce8',
    },
    prism: {
      body: '#d8d4ec',
      bodyLight: '#f5eefb',
      bodyShade: '#9a96ba',
      belly: '#fff9ed',
      wing: '#f2d9e4',
      wingShade: '#b4c6de',
      crest: '#edd09c',
      cheek: '#f2aec0',
      ink: '#4d4763',
      eye: '#28365c',
      sparkle: '#fff0c4',
    },
  };

  const SHELL_PATTERN_STYLES = ['speckles', 'constellation', 'rings', 'swirl', 'blossom'];
  const DRAGON_PATTERNS = ['speckles', 'stars', 'polka', 'stripes', 'petals', 'hearts'];
  const HORN_STYLES = ['ridge', 'antler', 'curved', 'crown', 'starTuft'];
  const WING_STYLES = ['scalloped', 'butterfly', 'feathered', 'fairy', 'leaf'];
  const TAIL_STYLES = ['spade', 'star', 'plume', 'ribbon'];
  const BREATH_TYPES = ['sparkles', 'bubbles', 'petals', 'motes', 'dandelion'];
  const PERSONALITIES = ['cheerful', 'curious', 'cuddly', 'playful'];

  const PALETTE_KEYS = Object.keys(EGG_PALETTES);

  function createEggSpec(paletteId, seed) {
    const s = seed || Math.floor(Math.random() * 1000000) + 1;
    const rng = U.createRng(s);
    const key = paletteId && EGG_PALETTES[paletteId]
      ? paletteId
      : U.pick(PALETTE_KEYS, rng);
    const base = EGG_PALETTES[key];
    return {
      seed: s,
      paletteId: key,
      palette: base,
      patternStyle: U.pick(SHELL_PATTERN_STYLES, rng),
      scaleX: 0.96 + rng() * 0.08,
      scaleY: 0.96 + rng() * 0.08,
    };
  }

  function computeDragonDNA(egg) {
    const rng = U.createRng(egg.seed * 31 + Math.floor(egg.tapCount * 17 + egg.rubTotal * 100));
    const h = egg.history;

    // 1. Preserve each egg's signature hue so different eggs ALWAYS hatch distinctly colored babies!
    const palKey = egg.spec.palette.dragonBase || 'butter';
    const basePal = DRAGON_PALETTES[palKey] || DRAGON_PALETTES.butter;

    // Feather / breeze / sun infuses contrasting wing, crest, and highlight accents!
    const accentTint =
      h.tuckedFeather === 'blue' ? '#8ec3ec' :
      h.tuckedFeather === 'blush' ? '#f5a9c0' :
      h.tuckedFeather === 'gold' ? '#f7d586' :
      h.breezeExposure > 0.35 ? '#a2daf0' :
      h.sunPollenExposure > 0.35 ? '#f9d792' :
      egg.spec.palette.speckles[0];
    const blendAmt = 0.08 + rng() * 0.1;
    const palette = {
      body: U.mixHex(basePal.body, egg.spec.palette.mid, blendAmt),
      bodyLight: U.mixHex(basePal.bodyLight, '#fffaf2', 0.08 + rng() * 0.1),
      bodyShade: U.mixHex(basePal.bodyShade, egg.spec.palette.shadow, blendAmt * 0.6),
      belly: basePal.belly,
      wing: U.mixHex(basePal.wing, accentTint, 0.24 + rng() * 0.14),
      wingShade: U.mixHex(basePal.wingShade, accentTint, 0.2),
      crest: U.mixHex(basePal.crest, accentTint, 0.32),
      cheek: basePal.cheek,
      ink: basePal.ink,
      eye: basePal.eye,
      sparkle: basePal.sparkle,
    };

    // 2. Rubbing zone distribution + egg palette bias drives unmistakable horns / wings / tail!
    const topR = h.rubTop;
    const midR = h.rubMid;
    const botR = h.rubBottom;
    const totalR = topR + midR + botR + 0.001;
    const topFrac = topR / totalR;
    const midFrac = midR / totalR;
    const botFrac = botR / totalR;

    const paletteHornDefault = {
      lavender: 'curved',
      mint: 'antler',
      peach: 'crown',
      butter: 'ridge',
      sky: 'starTuft',
      apricot: 'antler',
      lilacRose: 'crown',
      prism: 'starTuft',
    };
    const paletteWingDefault = {
      lavender: 'fairy',
      mint: 'butterfly',
      peach: 'feathered',
      butter: 'scalloped',
      sky: 'scalloped',
      apricot: 'leaf',
      lilacRose: 'butterfly',
      prism: 'fairy',
    };
    const palettePatternDefault = {
      lavender: 'stars',
      mint: 'polka',
      peach: 'hearts',
      butter: 'stripes',
      sky: 'stars',
      apricot: 'petals',
      lilacRose: 'hearts',
      prism: 'stars',
    };

    let hornStyle;
    if (topFrac > 0.48 && egg.rubTotal > 0.4) {
      hornStyle = rng() < 0.5 ? 'crown' : 'antler';
    } else if (h.breezeExposure > 0.35) {
      hornStyle = 'starTuft';
    } else if (h.tapCount >= 5 && egg.rubTotal < 0.3) {
      hornStyle = 'curved';
    } else {
      hornStyle = paletteHornDefault[egg.spec.paletteId] || U.pick(HORN_STYLES, rng);
    }

    let wingStyle;
    if (h.tuckedFeather && h.tuckedFeather !== 'none') {
      wingStyle = h.tuckedFeather === 'blue' ? 'fairy' : 'feathered';
    } else if (midFrac > 0.48 && egg.rubTotal > 0.4) {
      wingStyle = rng() < 0.5 ? 'butterfly' : 'fairy';
    } else if (h.sunPollenExposure > 0.35) {
      wingStyle = 'leaf';
    } else {
      wingStyle = paletteWingDefault[egg.spec.paletteId] || U.pick(WING_STYLES, rng);
    }

    let tailStyle;
    if (botFrac > 0.46 && egg.rubTotal > 0.4) {
      tailStyle = rng() < 0.5 ? 'plume' : 'star';
    } else {
      tailStyle = U.pick(TAIL_STYLES, rng);
    }

    // 3. Pattern driven by egg heritage + tap vs rub style + weather!
    let pattern;
    if (h.sunPollenExposure > 0.4) {
      pattern = rng() < 0.6 ? 'petals' : 'hearts';
    } else if (h.breezeExposure > 0.35) {
      pattern = 'stars';
    } else if (h.tapCount >= 5 && egg.rubTotal < 0.25) {
      pattern = egg.spec.paletteId === 'mint' ? 'polka' : 'stripes';
    } else {
      pattern = palettePatternDefault[egg.spec.paletteId] || U.pick(DRAGON_PATTERNS, rng);
    }

    // 4. Non-fire breath element driven by environment + care style
    let breathType;
    if (h.rainExposure > 0.25 || h.breezeExposure > 0.35) {
      breathType = 'bubbles';
    } else if (h.sunPollenExposure > 0.3) {
      breathType = rng() < 0.6 ? 'petals' : 'dandelion';
    } else if (h.tapCount >= 5) {
      breathType = 'motes';
    } else {
      breathType = U.pick(BREATH_TYPES, rng);
    }

    // 5. Personality
    let personality;
    if (h.tapCount >= 4) personality = 'playful';
    else if (h.breezeExposure > 0.35) personality = 'curious';
    else if (h.tuckedFeather !== 'none') personality = 'cuddly';
    else personality = U.pick(PERSONALITIES, rng);

    return {
      seed: egg.seed,
      paletteId: palKey,
      palette,
      pattern,
      hornStyle,
      wingStyle,
      tailStyle,
      breathType,
      personality,
      chubby: 0.94 + botFrac * 0.14 + rng() * 0.06,
      wingScale: 0.92 + midFrac * 0.26 + rng() * 0.1,
      voicePitch: 0.92 + rng() * 0.32,
      flowerColor: egg.spec.palette.flowerColor,
      shellPalette: egg.spec.palette,
    };
  }

  ED.Genetics = {
    EGG_PALETTES,
    DRAGON_PALETTES,
    PALETTE_KEYS,
    createEggSpec,
    computeDragonDNA,
  };
})(window);

// World data, voice metadata, sky themes, and responsive layout for Sound-Swap Hill

(function () {
  const VOICES = {
    rain: {
      id: 'rain',
      color: '#5EC8F2',
      light: '#C5EEFF',
      dark: '#2D8CB8',
      accent: '#FFF4A3',
    },
    meow: {
      id: 'meow',
      color: '#FF7EB6',
      light: '#FFD1E6',
      dark: '#C94480',
      accent: '#FFE066',
    },
    whistle: {
      id: 'whistle',
      color: '#FF785A',
      light: '#FFD0C2',
      dark: '#C7442A',
      accent: '#FFF6CC',
    },
    boing: {
      id: 'boing',
      color: '#A26BFF',
      light: '#E0CCFF',
      dark: '#673AB7',
      accent: '#7EF5B5',
    },
    harp: {
      id: 'harp',
      color: '#FFB833',
      light: '#FFECB3',
      dark: '#CC7A00',
      accent: '#FF85C0',
    },
    bloop: {
      id: 'bloop',
      color: '#3DD9B5',
      light: '#C2F9EC',
      dark: '#1C8C73',
      accent: '#FFE875',
    },
  };

  const VOICE_IDS = Object.keys(VOICES);

  const SKY_THEMES = [
    // 0: Morning Cream & Sky
    {
      skyTop: '#7CCBF7',
      skyBottom: '#FFF3D1',
      hillFar: '#B5E8B0',
      hillMid: '#8BD989',
      hillNear: '#6AC472',
      pondOuter: '#61D4E3',
      pondInner: '#A8F0FA',
      sunCore: '#FFE05C',
      sunRays: '#FFB732',
      starsAlpha: 0,
      fireflies: false,
    },
    // 1: Peach Sherbet Sunset
    {
      skyTop: '#FF9E8A',
      skyBottom: '#FFE7A3',
      hillFar: '#E3A7D4',
      hillMid: '#C58AD1',
      hillNear: '#9D73C4',
      pondOuter: '#FF98B5',
      pondInner: '#FFD1E1',
      sunCore: '#FFF18A',
      sunRays: '#FF8066',
      starsAlpha: 0.3,
      fireflies: false,
    },
    // 2: Candy Starlight Night
    {
      skyTop: '#242A66',
      skyBottom: '#6557A8',
      hillFar: '#4E7C9E',
      hillMid: '#3C6B8A',
      hillNear: '#2D5875',
      pondOuter: '#4AC7D9',
      pondInner: '#98F5FF',
      sunCore: '#FFF7B8',
      sunRays: '#C9D6FF',
      starsAlpha: 1.0,
      fireflies: true,
    },
    // 3: Pastel Cotton-Candy Dawn
    {
      skyTop: '#A8D8FF',
      skyBottom: '#FFD6EC',
      hillFar: '#C6F2D9',
      hillMid: '#9BE8C5',
      hillNear: '#79D6B0',
      pondOuter: '#7AD7F0',
      pondInner: '#D4F7FF',
      sunCore: '#FFF08F',
      sunRays: '#FF9EC7',
      starsAlpha: 0.15,
      fireflies: false,
    },
  ];

  const RESIDENT_DEFS = [
    {
      id: 'cloud',
      nativeVoice: 'rain',
      noteIndex: 5,
      nx: 0.21,
      ny: 0.28,
      cosmicNx: 0.155,
      cosmicNy: 0.27,
      baseRadius: 0.082,
      paradeOrder: 0,
    },
    {
      id: 'cat',
      nativeVoice: 'meow',
      noteIndex: 2,
      nx: 0.155,
      ny: 0.585,
      cosmicNx: 0.135,
      cosmicNy: 0.59,
      baseRadius: 0.078,
      paradeOrder: 1,
    },
    {
      id: 'kettle',
      nativeVoice: 'whistle',
      noteIndex: 4,
      nx: 0.385,
      ny: 0.515,
      cosmicNx: 0.335,
      cosmicNy: 0.625,
      baseRadius: 0.080,
      paradeOrder: 2,
    },
    {
      id: 'mushroom',
      nativeVoice: 'boing',
      noteIndex: 1,
      nx: 0.615,
      ny: 0.535,
      cosmicNx: 0.665,
      cosmicNy: 0.625,
      baseRadius: 0.080,
      paradeOrder: 3,
    },
    {
      id: 'flower',
      nativeVoice: 'harp',
      noteIndex: 6,
      nx: 0.79,
      ny: 0.31,
      cosmicNx: 0.845,
      cosmicNy: 0.28,
      baseRadius: 0.080,
      paradeOrder: 4,
    },
    {
      id: 'whale',
      nativeVoice: 'bloop',
      noteIndex: 3,
      nx: 0.845,
      ny: 0.615,
      cosmicNx: 0.865,
      cosmicNy: 0.60,
      baseRadius: 0.082,
      paradeOrder: 5,
    },
  ];

  const MODIFIER_DEFS = [
    {
      id: 'big',
      nx: 0.24,
      ny: 0.865,
      baseRadius: 0.078,
    },
    {
      id: 'wobble',
      nx: 0.50,
      ny: 0.875,
      baseRadius: 0.082,
    },
    {
      id: 'tiny',
      nx: 0.76,
      ny: 0.865,
      baseRadius: 0.076,
    },
  ];

  function createResident(def) {
    return {
      ...def,
      x: 0,
      y: 0,
      radius: 60,
      recipe: {
        voices: [def.nativeVoice],
        size: 'normal',
        wobble: false,
      },
      // Animation / spring state
      phase: Math.random() * Math.PI * 2,
      blinkTimer: 1.5 + Math.random() * 3.5,
      blinking: 0,
      singTimer: 0,
      singDuration: 0.65,
      squash: 0,      // >0 = tall stretch, <0 = wide squash
      squashVel: 0,
      jumpY: 0,
      jumpVel: 0,
      tilt: 0,
      tiltVel: 0,
      mouthOpen: 0,   // 0..1 anticipation or singing
      hoverGlow: 0,   // 0..1 when blob is dragged near
      sizeVisual: 1.0,
      wobbleVisual: 0,
      paradeGlow: 0,
      lookX: 0,
      lookY: 0,
      lastBlobTime: 0,
    };
  }

  function createModifier(def) {
    return {
      ...def,
      x: 0,
      y: 0,
      radius: 50,
      phase: Math.random() * Math.PI * 2,
      bounce: 0,
      bounceVel: 0,
      hoverGlow: 0,
      activeFlash: 0,
    };
  }

  function createWorldState() {
    const residents = RESIDENT_DEFS.map(createResident);
    const modifiers = MODIFIER_DEFS.map(createModifier);

    // Decorative background stars & grass tufts (normalized coordinates)
    const stars = [];
    for (let i = 0; i < 42; i++) {
      stars.push({
        nx: Math.random(),
        ny: 0.04 + Math.random() * 0.42,
        r: 1.5 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const grassTufts = [];
    for (let i = 0; i < 24; i++) {
      grassTufts.push({
        nx: 0.04 + Math.random() * 0.92,
        ny: 0.48 + Math.random() * 0.45,
        size: 0.65 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        wiggle: 0,
      });
    }

    const fireflies = [];
    for (let i = 0; i < 16; i++) {
      fireflies.push({
        nx: Math.random(),
        ny: 0.25 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.6,
      });
    }

    return {
      started: false,
      curtainProgress: 0, // 0 = sleeping title bell, 1 = wide open world
      time: 0,
      width: 1024,
      height: 768,
      unit: 768,

      themeIndex: 0,
      prevThemeIndex: 0,
      themeBlend: 1,

      residents,
      modifiers,
      blobs: [],
      particles: [],
      bubbles: [], // Interactive poppable soap bubbles!
      shockwaves: [],

      // Top bar interactive toys
      sun: { x: 0, y: 0, radius: 44, angle: 0, spinVel: 0.4, bounce: 0, playing: false },
      magicHat: { x: 0, y: 0, radius: 34, bounce: 0, tilt: 0 },
      resetBell: { x: 0, y: 0, radius: 34, bounce: 0, swing: 0 },

      // Parade / Jam sequencer state
      paradePlaying: false,
      paradeStep: 0,
      paradeTimer: 0,
      paradeWaveX: -1,

      // Discovery lanterns (6 buds flanking the sun; bloom on new weird recipes!)
      discoveredKeys: new Set(),
      lanternCount: 0,
      lanternAnimations: [0, 0, 0, 0, 0, 0],
      celebrationTimer: 0,
      cometX: -0.2,

      // First-time gentle non-verbal drag hint
      hasDraggedOnce: false,
      idleHintTimer: 0,

      // Multi-touch active pointers map: pointerId -> drag info
      pointers: new Map(),

      // Environment decor
      stars,
      grassTufts,
      fireflies,

      // Title wake bell animation
      wakeBell: { x: 0, y: 0, radius: 85, pulse: 0, swing: 0 },

      // Giant Sleeping Hill -> Cosmic Sound-Titan Awakening (< 60s jaw-drop twist!)
      hill: {
        energy: 0,          // 0..10 (3.2 -> Stage 1 Peek+Demo, 6.5 -> Stage 2 Wide Awake, 10 -> Stage 3 Cosmic Liftoff!)
        stage: 0,           // 0, 1, 2, 3
        liftProgress: 0,    // 0 = on ground, 1 = soaring in the Sound Cosmos!
        shake: 0,
        budAnims: [0, 0, 0],
        sleepX: 0,
        sleepY: 0,
        cosmosX: 0,
        cosmosY: 0,
        x: 0,
        y: 0,
        radius: 105,
        recipe: {
          voices: ['harp'],
          size: 'normal',
          wobble: false,
        },
        singTimer: 0,
        singDuration: 1.0,
        mouthOpen: 0,
        hoverGlow: 0,
        squash: 0,
        squashVel: 0,
        wingFlap: 0,
        blinkTimer: 2.5,
        blinking: 0,
        lookX: 0,
        lookY: 0,
        tapCount: 0,
        elapsedPlayTime: 0,
        awakenedAtSec: null,
        universeWeatherTimer: 0,
      },
      energySparks: [],  // Glowing music orbs flying from taps into the Sleeping Hill!
      autoSwaps: [],     // Playful demo blobs tossed by the Hill in Stages 1 & 2!
      cosmicEffects: [], // Giant sky-wide universe weather visuals!
      cosmicPlanets: [
        { nx: 0.12, ny: 0.18, r: 0.036, color: '#FF9AD5', ring: true, phase: 0.4 },
        { nx: 0.88, ny: 0.17, r: 0.032, color: '#8BF2E8', ring: false, phase: 2.1 },
        { nx: 0.30, ny: 0.16, r: 0.022, color: '#FFE066', ring: false, phase: 4.0 },
        { nx: 0.70, ny: 0.16, r: 0.024, color: '#C49BFF', ring: true, phase: 5.2 },
      ],
    };
  }

  function updateLayout(world, width, height) {
    world.width = width;
    world.height = height;
    const minDim = Math.min(width, height);
    world.unit = minDim;
    const isPortrait = height > width * 1.05;

    // Position top bar controls generously for iPad landscape
    const topY = Math.max(54, height * 0.098);
    world.sun.x = width * 0.5;
    world.sun.y = topY;
    world.sun.radius = Math.max(34, minDim * 0.058);

    world.magicHat.x = Math.max(58, width * 0.075);
    world.magicHat.y = topY;
    world.magicHat.radius = Math.max(28, minDim * 0.046);

    world.resetBell.x = Math.min(width - 58, width * 0.925);
    world.resetBell.y = topY;
    world.resetBell.radius = Math.max(28, minDim * 0.046);

    // Position 6 residents (adapts gracefully even if opened in portrait)
    const portraitSlots = [
      { nx: 0.27, ny: 0.24 },
      { nx: 0.25, ny: 0.45 },
      { nx: 0.74, ny: 0.44 },
      { nx: 0.27, ny: 0.66 },
      { nx: 0.73, ny: 0.25 },
      { nx: 0.74, ny: 0.66 },
    ];

    world.residents.forEach((res, idx) => {
      const slot = isPortrait ? portraitSlots[idx] : res;
      res.groundX = width * slot.nx;
      res.groundY = height * slot.ny;
      res.cosmicX = width * (isPortrait ? slot.nx : res.cosmicNx);
      res.cosmicY = height * (isPortrait ? slot.ny : res.cosmicNy);
      const tLift = world.hill ? world.hill.liftProgress : 0;
      res.x = res.groundX + (res.cosmicX - res.groundX) * tLift;
      res.y = res.groundY + (res.cosmicY - res.groundY) * tLift;
      res.radius = Math.max(42, minDim * res.baseRadius * (isPortrait ? 0.92 : 1.05));
    });

    // Position 3 modifier contraptions along bottom meadow
    world.modifiers.forEach((mod) => {
      mod.x = width * mod.nx;
      mod.y = height * mod.ny;
      mod.radius = Math.max(38, minDim * mod.baseRadius * (isPortrait ? 0.9 : 1.02));
    });

    // Position Sleeping Hill face & Cosmic Titan center stage
    if (world.hill) {
      world.hill.sleepX = width * 0.5;
      world.hill.sleepY = height * 0.675;
      world.hill.cosmosX = width * 0.5;
      world.hill.cosmosY = height * 0.385;
      world.hill.radius = Math.max(82, minDim * (isPortrait ? 0.135 : 0.155));
      const tLift = world.hill.liftProgress;
      world.hill.x = world.hill.sleepX + (world.hill.cosmosX - world.hill.sleepX) * tLift;
      world.hill.y = world.hill.sleepY + (world.hill.cosmosY - world.hill.sleepY) * tLift;
    }

    world.wakeBell.x = width * 0.5;
    world.wakeBell.y = height * 0.5;
    world.wakeBell.radius = Math.max(72, minDim * 0.14);
  }

  function recipeKey(residentId, recipe) {
    const v = [...recipe.voices].sort().join('+');
    return `${residentId}|${v}|${recipe.size}|${recipe.wobble ? 1 : 0}`;
  }

  function isWeirdRecipe(resident) {
    const r = resident.recipe;
    if (r.voices.length > 1) return true;
    if (r.voices[0] !== resident.nativeVoice) return true;
    if (r.size !== 'normal') return true;
    if (r.wobble) return true;
    return false;
  }

  window.World = {
    VOICES,
    VOICE_IDS,
    SKY_THEMES,
    createWorldState,
    updateLayout,
    recipeKey,
    isWeirdRecipe,
  };
})();

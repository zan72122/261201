// World state, realistic kitchen objects, resonators, and responsive iPad layout (あさ の だいどころ)

(function () {
  // Grounded natural acoustic palette for the 6 real kitchen sounds
  const VOICES = {
    chime: {
      id: 'chime',
      color: '#4DA6D6',
      light: '#D9F2FF',
      dark: '#22658C',
      accent: '#FFF6CC',
    },
    kettle: {
      id: 'kettle',
      color: '#D64C3B',
      light: '#FFDCD6',
      dark: '#8F261A',
      accent: '#FFF4DE',
    },
    pot: {
      id: 'pot',
      color: '#C78A3B',
      light: '#FBEAD0',
      dark: '#7A4F17',
      accent: '#FFE599',
    },
    glass: {
      id: 'glass',
      color: '#57B8B0',
      light: '#DCF7F5',
      dark: '#24736D',
      accent: '#FFFFFF',
    },
    faucet: {
      id: 'faucet',
      color: '#3B95D6',
      light: '#D4EEFF',
      dark: '#1A598A',
      accent: '#E8FAFF',
    },
    meow: {
      id: 'meow',
      color: '#D98E54',
      light: '#FCE6D2',
      dark: '#8C4E22',
      accent: '#FFE5A8',
    },
  };

  const VOICE_IDS = Object.keys(VOICES);

  const OBJECT_DEFS = [
    {
      id: 'chime',
      nativeVoice: 'chime',
      noteIndex: 6,
      nx: 0.20,
      ny: 0.27,
      baseRadius: 0.082,
      ensembleOrder: 0,
    },
    {
      id: 'kettle',
      nativeVoice: 'kettle',
      noteIndex: 4,
      nx: 0.22,
      ny: 0.605,
      baseRadius: 0.084,
      ensembleOrder: 1,
    },
    {
      id: 'pot',
      nativeVoice: 'pot',
      noteIndex: 1,
      nx: 0.445,
      ny: 0.575,
      baseRadius: 0.084,
      ensembleOrder: 2,
    },
    {
      id: 'faucet',
      nativeVoice: 'faucet',
      noteIndex: 3,
      nx: 0.67,
      ny: 0.56,
      baseRadius: 0.086,
      ensembleOrder: 3,
    },
    {
      id: 'glass',
      nativeVoice: 'glass',
      noteIndex: 5,
      nx: 0.77,
      ny: 0.275,
      baseRadius: 0.084,
      ensembleOrder: 4,
    },
    {
      id: 'meow',
      nativeVoice: 'meow',
      noteIndex: 2,
      nx: 0.875,
      ny: 0.565,
      baseRadius: 0.084,
      ensembleOrder: 5,
    },
  ];

  // 3 Real Kitchen Acoustic Resonators along front wooden counter
  const RESONATOR_DEFS = [
    {
      id: 'big',    // Big deep hollow stainless bowl -> deep & booming
      nx: 0.24,
      ny: 0.865,
      baseRadius: 0.078,
    },
    {
      id: 'wobble', // Clear glass bowl of water -> rippling watery echo
      nx: 0.50,
      ny: 0.865,
      baseRadius: 0.080,
    },
    {
      id: 'tiny',   // Tiny white porcelain espresso cup -> crisp & high
      nx: 0.76,
      ny: 0.865,
      baseRadius: 0.074,
    },
  ];

  function createKitchenObject(def) {
    return {
      ...def,
      x: 0,
      y: 0,
      radius: 64,
      recipe: {
        voices: [def.nativeVoice],
        size: 'normal',
        wobble: false,
      },
      // Real physical motion state
      phase: Math.random() * Math.PI * 2,
      activeTimer: 0,
      activeDur: 0.65,
      angle: 0,
      angleVel: 0,
      lidLift: 0,
      lidVel: 0,
      vibrate: 0,
      ripple: 0,
      hoverGlow: 0,
      ensembleGlow: 0,
      // Natural cat-only state (the single real living animal in the kitchen)
      blinkTimer: 2.0 + Math.random() * 3.5,
      blinking: 0,
      mouthOpen: 0,
      lookX: 0,
      lookY: 0,
      earTwitch: 0,
      lastOrbTime: 0,
    };
  }

  function createResonator(def) {
    return {
      ...def,
      x: 0,
      y: 0,
      radius: 56,
      vibrate: 0,
      ripple: 0,
      hoverGlow: 0,
      activeFlash: 0,
    };
  }

  function createWorldState() {
    const objects = OBJECT_DEFS.map(createKitchenObject);
    const resonators = RESONATOR_DEFS.map(createResonator);

    // Sunlit dust motes drifting lazily in diagonal window sunbeams
    const dustMotes = [];
    for (let i = 0; i < 36; i++) {
      dustMotes.push({
        nx: 0.05 + Math.random() * 0.9,
        ny: 0.06 + Math.random() * 0.72,
        r: 1.2 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.5,
      });
    }

    // Outside tree leaves swaying gently through the kitchen window
    const outsideLeaves = [];
    for (let i = 0; i < 18; i++) {
      outsideLeaves.push({
        ox: Math.random(),
        oy: Math.random() * 0.65,
        r: 12 + Math.random() * 18,
        shade: i % 3,
        phase: Math.random() * Math.PI * 2,
      });
    }

    return {
      started: false,
      openProgress: 0, // 0 = gentle morning curtain/bell start, 1 = active kitchen
      time: 0,
      width: 1180,
      height: 820,
      unit: 820,

      objects,
      resonators,
      orbs: [],        // Translucent acoustic Sound-Bubbles carried between objects
      bubbles: [],     // Real shimmering poppable dish-soap bubbles from the sink!
      steam: [],       // Realistic curling white steam wisps from the kettle
      droplets: [],    // Physical gravity water droplets from faucet & bowl splashes
      ripples: [],     // Expanding concentric acoustic / water rings
      autoDrifts: [],  // Natural soap-bubble demos drifting between items in Stages 1 & 2

      // Real wall fixtures & controls (zero text, real kitchen items!)
      windowRect: { x: 0, y: 0, w: 0, h: 0 },
      clock: { x: 0, y: 0, radius: 42, pendulumAngle: 0, bounce: 0 },
      mixBell: { x: 0, y: 0, radius: 30, swing: 0, bounce: 0 },
      resetCloth: { x: 0, y: 0, radius: 32, sway: 0, bounce: 0 },
      wakeChime: { x: 0, y: 0, radius: 84 },

      // Kitchen Ensemble (Wall Clock Rhythm)
      ensemblePlaying: false,
      ensembleStep: 0,
      ensembleTimer: 0,

      // ONE single, razor-sharp real-world transformation (< 60s!):
      // Shaded quiet Dawn (closed window, still curtains, dozing cat)
      //   -> Sunrise brightens behind window glass
      //   -> Window slides WIDE OPEN -> Crisp golden morning sunlight floods the room,
      //      curtain billows cleanly, cat wakes up in the sunbeam, and ONE clear left-to-right
      //      breeze wave plays each kitchen object one by one!
      kitchen: {
        dawnProgress: 0,     // 0..1 (reaches 1.0 well within 60s!)
        demoDone: false,     // ONE single quiet Sound-Swap demo around 0.42
        windowOpened: false, // false = BEFORE (shaded dawn), true = AFTER (wide-open bright sunlit morning!)
        windowOpen: 0,       // 0 = closed, 1 = wide open
        sunlight: 0,         // 0 = shaded calm dawn, 1 = bright crisp golden morning light!
        wind: 0,             // 0 = completely still, 0.25..1.0 = breeze blowing
        breezeWaveX: -1,     // -1 = inactive, 0..1.2 = visible single sweeping breeze front
        elapsedPlayTime: 0,
        openedAtSec: null,
      },

      // Non-verbal gentle first-time drag hint (only if user hasn't dragged yet)
      hasDraggedOnce: false,
      idleHintTimer: 0,

      // Multi-touch active pointer tracking
      pointers: new Map(),

      dustMotes,
      outsideLeaves,
    };
  }

  function updateLayout(world, width, height) {
    world.width = width;
    world.height = height;
    const minDim = Math.min(width, height);
    world.unit = minDim;
    const isPortrait = height > width * 1.05;

    // Kitchen window on upper-left wall
    world.windowRect = {
      x: width * 0.04,
      y: height * 0.055,
      w: width * (isPortrait ? 0.44 : 0.31),
      h: height * 0.39,
    };

    // Wall Analog Kitchen Clock (center top wall)
    world.clock.x = width * 0.50;
    world.clock.y = Math.max(66, height * 0.135);
    world.clock.radius = Math.max(36, minDim * 0.056);

    // Small Brass Kitchen Bell on bracket (playful sound shuffle)
    world.mixBell.x = width * (isPortrait ? 0.72 : 0.61);
    world.mixBell.y = Math.max(66, height * 0.135);
    world.mixBell.radius = Math.max(26, minDim * 0.038);

    // Folded Blue-Checkered Kitchen Towel on hook (calm reset)
    world.resetCloth.x = Math.min(width - 54, width * 0.93);
    world.resetCloth.y = Math.max(66, height * 0.135);
    world.resetCloth.radius = Math.max(28, minDim * 0.042);

    // 6 Real Kitchen Objects
    const portraitSlots = [
      { nx: 0.25, ny: 0.25 },
      { nx: 0.24, ny: 0.50 },
      { nx: 0.72, ny: 0.48 },
      { nx: 0.26, ny: 0.68 },
      { nx: 0.76, ny: 0.27 },
      { nx: 0.76, ny: 0.68 },
    ];

    world.objects.forEach((obj, i) => {
      const slot = isPortrait ? portraitSlots[i] : obj;
      obj.x = width * slot.nx;
      obj.y = height * slot.ny;
      obj.radius = Math.max(46, minDim * obj.baseRadius * (isPortrait ? 0.88 : 1.02));
    });

    // 3 Real Kitchen Resonators along front counter
    world.resonators.forEach((res) => {
      res.x = width * res.nx;
      res.y = height * res.ny;
      res.radius = Math.max(40, minDim * res.baseRadius * (isPortrait ? 0.88 : 1.0));
    });

    world.wakeChime.x = width * 0.5;
    world.wakeChime.y = height * 0.5;
    world.wakeChime.radius = Math.max(74, minDim * 0.135);
  }

  window.World = {
    VOICES,
    VOICE_IDS,
    createWorldState,
    updateLayout,
  };
})();

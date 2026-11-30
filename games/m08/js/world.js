window.HoshiBeach = window.HoshiBeach || {};

(function (HB) {
  'use strict';

  const MAX_LAYERS = 5;
  const WET_SAMPLES = 56;

  function World() {
    this.time = 0;
    this.width = 1280;
    this.height = 800;

    // Tide & wave state
    this.tidePhase = 0.2;           // Full cycle ~48s: oscillates low <-> high tide
    this.tideLevel = 0.5;           // 0 = low tide (shells), 1 = high tide (rare sand colors)
    this.wavePhase = 0;
    this.waveSurge = 0;             // Current forward reach 0..1
    this.waveStrength = 0.55;       // Shifts between gentle and strong surging waves
    this.lastWaveCrest = -1;
    this.wetness = new Float32Array(WET_SAMPLES);
    this.wetReach = new Float32Array(WET_SAMPLES);
    this.foamBubbles = [];

    // Interactive decaying sand drawings
    this.sandStrokes = [];          // Each stroke: { points: [{nx, ny, depth, width, blur}], age }

    // Glowing star-sand grains & 5-point star pieces on the shore
    this.starPieces = [];
    this.microSparkles = [];
    this.flyingStars = [];          // Glowing star-orbs arcing visibly from beach into bottles!

    // Washed-up beach treasures (shells, conches, star-gems, pearls)
    this.treasures = [];

    // Bottles on the diagonal beach shelf
    this.slots = [];
    this.extraUnlocked = false;
    this.nextBottleId = 1;
    this.selectedShapeIdx = 0;
    this.activeBottleId = null;
    this.completedCount = 0;
    this.totalLayersPoured = 0;

    // Driftwood bottle basket visual bounce
    this.basketBounce = 0;
    this.moonPulse = 0;
    this.auroraIntensity = 0.08;
    this.celebrationTimer = 0;

    // Active drag/scooping state
    this.scoop = {
      active: false,
      x: 0,
      y: 0,
      colorId: null,
      charge: 0,           // 0..1 gathered star-sand amount
      swirlParticles: [],
      draggingTreasure: null
    };

    // Living Ambient Sky & Sea Events
    this.twinkleStars = [];
    this.shootingStars = [];
    this.nextShootingStar = 7.5;
    this.fireflies = [];
    this.whale = {
      active: false,
      timer: 14.0,
      progress: 0,
      nx: 0.72,
      ny: 0.445,
      spoutParticles: [],
      singPulse: 0
    };
    this.jellyfish = [];
    this.turtle = {
      active: false,
      timer: 26.0,
      progress: 0,
      nx: 0.15,
      ny: 0.74,
      dir: 1,
      waveBob: 0
    };
    this.ambientParticles = []; // Ripples, sparkle bursts, pouring grains

    // Two permanent expressive resident characters: Kani (Crab) & Yado (Hermit Crab)
    this.crab = {
      nx: 0.24,
      ny: 0.62,
      targetNx: 0.24,
      targetNy: 0.62,
      facing: 1,
      emotion: 'idle',        // idle, happy, scared, grumpy, curious
      emotionTimer: 0,
      walkPhase: 0,
      hopY: 0,
      clawWave: 0,
      hideBlend: 0,           // 0 = out on beach, 1 = peeking from driftwood/grass
      blinkTimer: 2.5,
      blinking: false,
      bubbleIcon: null,       // 'heart', 'note', 'shock', 'grumpy', 'sparkle'
      bubbleTimer: 0,
      wanderTimer: 2.2
    };

    this.hermit = {
      nx: 0.41,
      ny: 0.59,
      targetNx: 0.41,
      targetNy: 0.59,
      facing: 1,
      emotion: 'idle',        // idle, shy, happy, admiring, sleepy
      emotionTimer: 0,
      walkPhase: 0,
      tuckBlend: 0,           // 0 = out walking, 1 = tucked inside spiral shell
      peekBlend: 0,           // 0..1 cute eyes peeking out of shell
      blinkTimer: 3.1,
      blinking: false,
      bubbleIcon: null,
      bubbleTimer: 0,
      wanderTimer: 3.0,
      admireSlotIdx: 0
    };

    // Swaying coastal grass tufts & flowers (deterministic layout matching assets/m08.jpg)
    this.grassTufts = [];
    this.flowerClusters = [];

    this._initScene();
  }

  World.prototype.resize = function (w, h) {
    this.width = w;
    this.height = h;
  };

  World.prototype._initScene = function () {
    const rand = HB.mulberry32(20261201);

    // Initialize the 7 iconic diagonal slots + 4 unlockable extra slots
    this.slots = [];
    HB.SHELF_SLOTS.forEach(function (s, i) {
      this.slots.push({
        index: i,
        nx: s.nx,
        ny: s.ny,
        scale: s.scale,
        extra: false,
        bottle: null,
        pulse: rand() * Math.PI * 2
      });
    }, this);

    HB.EXTRA_SLOTS.forEach(function (s, i) {
      this.slots.push({
        index: HB.SHELF_SLOTS.length + i,
        nx: s.nx,
        ny: s.ny,
        scale: s.scale,
        extra: true,
        bottle: null,
        pulse: rand() * Math.PI * 2
      });
    }, this);

    // Initial state echoing assets/m08.jpg's iconic lineup while inviting immediate collection:
    // Slot 0: 1 completed glowing lavender bottle (5/5, corked — shows permanent radiant goal!)
    const starterDone = this._createBottle(0, 0);
    const presetColors = ['indigo', 'lavender', 'berry', 'lavender', 'lavender'];
    for (let i = 0; i < MAX_LAYERS; i++) {
      starterDone.layers.push({
        colorId: presetColors[i],
        seed: 100 + i * 37,
        fill: 1,
        embed: i === 2 ? HB.TREASURE_TYPES[3] : null
      });
    }
    starterDone.corked = true;
    starterDone.corkAnim = 1;
    this.slots[0].bottle = starterDone;
    this.completedCount = 1;

    // Slot 1: Cerulean-blue bottle started at 2/5 (clearly shows rising glowing liquid/sand surface!)
    const starterBlue = this._createBottle(1, 0);
    starterBlue.layers.push({ colorId: 'cerulean', seed: 211, fill: 1, embed: null });
    starterBlue.layers.push({ colorId: 'cerulean', seed: 247, fill: 1, embed: null });
    starterBlue.placeAnim = 1;
    this.slots[1].bottle = starterBlue;

    // Slot 2: Golden-amber bottle started at 1/5 (clearly shows matching color bottle waiting to fill!)
    const starterAmber = this._createBottle(2, 0);
    starterAmber.layers.push({ colorId: 'amber', seed: 331, fill: 1, embed: null });
    starterAmber.placeAnim = 1;
    this.slots[2].bottle = starterAmber;

    // Slot 3: Empty clear glass bottle ready for any color star or custom sand scoop!
    const starterOpen = this._createBottle(3, 1);
    starterOpen.placeAnim = 1;
    this.slots[3].bottle = starterOpen;
    this.activeBottleId = starterBlue.id;

    // Initialize wetness baseline
    for (let i = 0; i < WET_SAMPLES; i++) {
      this.wetness[i] = 0.55;
      this.wetReach[i] = 0.04;
    }

    // Dense twinkling sky stars (matching assets/m08.jpg!)
    for (let i = 0; i < 145; i++) {
      this.twinkleStars.push({
        nx: rand(),
        ny: 0.015 + rand() * 0.36,
        size: 0.9 + rand() * 2.5,
        fourPoint: rand() < 0.24,
        phase: rand() * Math.PI * 2,
        speed: 1.2 + rand() * 2.5,
        warm: rand() < 0.42
      });
    }

    // Initial fireflies evenly spread across the starry sky & above the dune grass (like assets/m08.jpg!)
    for (let i = 0; i < 28; i++) {
      this._spawnFirefly(rand, i, 28);
    }

    // Initial beach star-sand pieces & sparkling shoreline grains
    this._seedInitialStarSand(rand);

    // Initial 4 seashells/pearls waiting on the dry/damp beach shelf
    this._spawnTreasure(0.255, 0.578, HB.TREASURE_TYPES[0]);
    this._spawnTreasure(0.555, 0.678, HB.TREASURE_TYPES[1]);
    this._spawnTreasure(0.740, 0.742, HB.TREASURE_TYPES[2]);
    this._spawnTreasure(0.880, 0.745, HB.TREASURE_TYPES[4]);

    // Initial bioluminescent moon jellyfish in the foreground surf
    this.jellyfish.push({
      nx: 0.14,
      ny: 0.84,
      vx: 0.008,
      vy: 0.002,
      size: 1.0,
      phase: 0.4,
      pulse: 0,
      colorId: 'cerulean'
    });
    this.jellyfish.push({
      nx: 0.34,
      ny: 0.91,
      vx: -0.006,
      vy: -0.001,
      size: 0.82,
      phase: 2.3,
      pulse: 0,
      colorId: 'berry'
    });

    // Rich coastal beach grass tufts & wildflowers filling both corners like assets/m08.jpg!
    const grassSpecs = [
      // Lush left dune bank & far-left corner flora
      { nx: 0.02, ny: 0.36, count: 16, h: 0.135, lean: 0.24, wheat: true },
      { nx: 0.06, ny: 0.40, count: 15, h: 0.115, lean: 0.18, wheat: false },
      { nx: 0.11, ny: 0.43, count: 13, h: 0.095, lean: 0.12, wheat: true },
      { nx: 0.17, ny: 0.46, count: 11, h: 0.082, lean: 0.08, wheat: false },
      // Dense grass & wildflowers hugging leftmost bottle (like assets/m08.jpg!)
      { nx: 0.245, ny: 0.552, count: 15, h: 0.098, lean: -0.18, wheat: true },
      { nx: 0.285, ny: 0.542, count: 12, h: 0.082, lean: 0.08, wheat: false },
      // Subtle seaside grass blades tucking behind the bottle row
      { nx: 0.575, ny: 0.625, count: 7, h: 0.056, lean: 0.12, wheat: false },
      { nx: 0.655, ny: 0.654, count: 8, h: 0.062, lean: -0.08, wheat: false },
      // Lush right-side sea oats & wild grass framing foreground bottle + driftwood + right edge
      { nx: 0.742, ny: 0.665, count: 10, h: 0.105, lean: -0.12, wheat: true },
      { nx: 0.845, ny: 0.715, count: 16, h: 0.145, lean: 0.14, wheat: true },
      { nx: 0.895, ny: 0.728, count: 14, h: 0.125, lean: 0.24, wheat: true },
      { nx: 0.958, ny: 0.760, count: 16, h: 0.125, lean: 0.18, wheat: true },
      { nx: 0.985, ny: 0.695, count: 11, h: 0.105, lean: -0.14, wheat: false }
    ];
    grassSpecs.forEach(function (sp) {
      const blades = [];
      for (let b = 0; b < sp.count; b++) {
        blades.push({
          dx: (rand() - 0.5) * 0.036,
          dy: (rand() - 0.5) * 0.014,
          len: sp.h * (0.62 + rand() * 0.52),
          curve: sp.lean + (rand() - 0.5) * 0.42,
          phase: rand() * Math.PI * 2,
          wheat: sp.wheat && rand() < 0.36,
          hueShift: rand()
        });
      }
      this.grassTufts.push({ nx: sp.nx, ny: sp.ny, blades: blades });
    }, this);

    // Small white 5-petal coastal blossoms framing both left & right grass clusters
    const flowerSpots = [
      { nx: 0.055, ny: 0.382, r: 4.8 },
      { nx: 0.082, ny: 0.398, r: 4.2 },
      { nx: 0.268, ny: 0.532, r: 5.4 },
      { nx: 0.281, ny: 0.544, r: 4.6 },
      { nx: 0.254, ny: 0.546, r: 4.3 },
      { nx: 0.842, ny: 0.655, r: 6.4 },
      { nx: 0.872, ny: 0.670, r: 5.6 },
      { nx: 0.916, ny: 0.695, r: 6.0 },
      { nx: 0.944, ny: 0.688, r: 5.0 },
      { nx: 0.930, ny: 0.710, r: 4.6 },
      { nx: 0.968, ny: 0.735, r: 5.2 }
    ];
    flowerSpots.forEach(function (f) {
      this.flowerClusters.push({
        nx: f.nx,
        ny: f.ny,
        r: f.r,
        phase: rand() * Math.PI * 2
      });
    }, this);
  };

  World.prototype._createBottle = function (slotIndex, shapeIndex) {
    const id = this.nextBottleId++;
    return {
      id: id,
      slotIndex: slotIndex,
      shapeIndex: shapeIndex % HB.BOTTLE_SHAPES.length,
      layers: [],
      corked: false,
      corkAnim: 0,
      readyToCork: false,
      autoCorkTimer: 0,
      neckCharm: null,
      glowMode: 0,
      placeAnim: 0,
      shakeTimer: 0,
      shakeDir: 1,
      bounceTimer: 0,
      sloshAmp: 0,
      sloshPhase: Math.random() * Math.PI * 2,
      splashTimer: 0,
      innerSwirl: 0,
      shimmerPhase: Math.random() * Math.PI * 2,
      pourStreams: [],
      bubbles: []
    };
  };

  World.prototype._spawnFirefly = function (randFn, idx, total) {
    const r = randFn || Math.random;
    // Stratified horizontal distribution when seeding initial flock so fireflies fill the whole sky evenly
    const nx = (typeof idx === 'number' && total)
      ? HB.clamp((idx + 0.15 + r() * 0.7) / total, 0.03, 0.97)
      : 0.04 + r() * 0.92;
    const ny = 0.06 + r() * 0.42;
    this.fireflies.push({
      nx: nx,
      ny: ny,
      baseNx: nx,
      baseNy: ny,
      vx: (r() - 0.5) * 0.018,
      vy: (r() - 0.5) * 0.014,
      size: 2.6 + r() * 2.8,
      phase: r() * Math.PI * 2,
      pulseSpeed: 1.4 + r() * 2.1,
      wingPhase: r() * Math.PI * 2,
      excitedTimer: 0,
      targetBottleId: null
    });
  };

  World.prototype._seedInitialStarSand = function (rand) {
    // Abundant chunky glowing 5-point star-sand pieces along the wide open foreground beach strip (clear of bottles!)
    const initialPalette = ['cerulean', 'amber', 'seafoam', 'berry', 'lavender', 'indigo', 'coral'];
    for (let i = 0; i < 60; i++) {
      const t = 0.06 + rand() * 0.84;
      const shoreY = HB.shoreBaseY(t);
      const clearTopY = Math.max(HB.beachTopY(t) + 0.16, shoreY - 0.105);
      const ny = HB.lerp(clearTopY, shoreY - 0.012, rand());
      // Group colors naturally across the beach with bright cyan/gold/pastel stars clearly visible for tapping & scooping
      const zoneIdx = Math.floor(t * initialPalette.length) % initialPalette.length;
      const colorId = rand() < 0.36 ? 'cerulean' : initialPalette[zoneIdx];
      this.starPieces.push({
        nx: t,
        ny: ny,
        colorId: colorId,
        size: 6.2 + rand() * 6.4,
        rot: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
        life: 1.0,
        fresh: 0
      });
    }

    // Lush sparkling milky-way star-sand carpet along the diagonal beach strip (matching assets/m08.jpg!)
    for (let i = 0; i < 440; i++) {
      const t = 0.01 + rand() * 0.98;
      const shoreY = HB.shoreBaseY(t);
      const bandOffset = (rand() - 0.58) * 0.16;
      const color = HB.SAND_COLORS[Math.floor(rand() * 7)];
      const pick = rand();
      this.microSparkles.push({
        nx: t,
        ny: HB.clamp(shoreY + bandOffset, HB.beachTopY(t) + 0.07, 0.96),
        colorId: pick < 0.44 ? 'cerulean' : pick < 0.68 ? 'amber' : color.id,
        size: 1.15 + rand() * 2.25,
        phase: rand() * Math.PI * 2,
        speed: 2.0 + rand() * 3.8
      });
    }
  };

  World.prototype._spawnTreasure = function (nx, ny, type) {
    if (this.treasures.length >= 9) return;
    this.treasures.push({
      id: 't_' + Math.floor(Math.random() * 1e9),
      nx: HB.clamp(nx, 0.10, 0.93),
      ny: HB.clamp(ny, 0.50, 0.88),
      type: type || HB.TREASURE_TYPES[Math.floor(Math.random() * HB.TREASURE_TYPES.length)],
      rot: (Math.random() - 0.5) * 0.8,
      scale: 0.88 + Math.random() * 0.28,
      pulse: Math.random() * Math.PI * 2,
      popAnim: 0
    });
  };

  // Current wave shoreline Y (normalized) at horizontal position nx
  World.prototype.getCurrentShoreY = function (nx) {
    const base = HB.shoreBaseY(nx);
    // Low tide pulls wave down (larger ny), high tide pushes wave up (smaller ny)
    // Kept gracefully below the diagonal bottle shelf so the luminous star-sand beach stays wide & clear!
    const tideShift = (this.tideLevel - 0.5) * -0.036;
    const ripple = Math.sin(nx * 10.5 - this.time * 1.4) * 0.008 + Math.sin(nx * 21 + this.time * 1.0) * 0.004;
    const surgeShift = -this.waveSurge * (0.038 + this.waveStrength * 0.034);
    return base + tideShift + surgeShift + ripple;
  };

  // Compute screen coordinates for a shelf slot
  World.prototype.getSlotScreenPos = function (slot) {
    return {
      x: slot.nx * this.width,
      y: slot.ny * this.height,
      bw: this.width * 0.065 * slot.scale,
      bh: this.height * 0.205 * slot.scale
    };
  };

  // Compute driftwood bottle basket position (bottom-right sandy nook beside driftwood, safely above surf)
  World.prototype.getBasketPos = function () {
    return {
      x: this.width * 0.918,
      y: this.height * 0.778,
      r: Math.min(this.width, this.height) * 0.068
    };
  };

  // Find the next empty unlocked slot along the diagonal shelf
  World.prototype.findNextEmptySlot = function () {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (s.extra && !this.extraUnlocked) continue;
      if (!s.bottle) return s;
    }
    return null;
  };

  // Place a new empty bottle on a specific slot or next open slot
  World.prototype.placeNewBottle = function (preferredSlot) {
    let slot = preferredSlot && !preferredSlot.bottle ? preferredSlot : this.findNextEmptySlot();
    if (!slot) {
      // All slots full! Unlock extras or gracefully refresh an extra dune slot so the child can keep creating forever
      if (!this.extraUnlocked) {
        this.extraUnlocked = true;
        slot = this.findNextEmptySlot();
      } else {
        // Rotate oldest extra slot (keeps the iconic 7 main bottles untouched!)
        const extraSlots = this.slots.filter(function (s) { return s.extra; });
        slot = extraSlots[Math.floor(Math.random() * extraSlots.length)];
        slot.bottle = null;
      }
    }
    if (!slot) return null;

    const bottle = this._createBottle(slot.index, this.selectedShapeIdx);
    this.selectedShapeIdx = (this.selectedShapeIdx + 1) % HB.BOTTLE_SHAPES.length;
    slot.bottle = bottle;
    this.activeBottleId = bottle.id;
    this.basketBounce = 1.0;

    // Sand puff & shimmer at bottle base
    const pos = this.getSlotScreenPos(slot);
    this._emitBurst(pos.x / this.width, pos.y / this.height, 'pearl', 10);
    HB.sound.playBottlePlace();

    // Crab gets curious!
    this._setCrabEmotion('curious', 3.2, 'sparkle');
    this.crab.targetNx = HB.clamp(slot.nx - 0.05, 0.12, 0.86);
    this.crab.targetNy = HB.clamp(slot.ny + 0.065, 0.56, 0.82);

    return bottle;
  };

  // Choose the clearest matching uncorked bottle for a tapped star of colorId:
  // 1) An open bottle already containing that color (so tapping a blue star visibly raises the blue bottle!)
  // 2) An empty open bottle (so a brand-new color starts a fresh bottle!)
  // 3) Auto-place a new glass bottle onto the next open diagonal slot if available!
  // 4) Otherwise, pour into the least-full open bottle (making colorful striped bottles!)
  World.prototype.findTargetBottleForColor = function (colorId) {
    let colorMatch = null;
    let emptyOpen = null;
    let leastFullOpen = null;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (slot.extra && !this.extraUnlocked) continue;
      const b = slot.bottle;
      if (!b || b.corked || b.readyToCork) continue;

      // Count how many pending flying stars are already heading to this bottle
      let incoming = 0;
      for (let f = 0; f < this.flyingStars.length; f++) {
        if (this.flyingStars[f].targetBottleId === b.id) incoming++;
      }
      if (b.layers.length + incoming >= MAX_LAYERS) continue;

      if (b.layers.length === 0) {
        if (!emptyOpen) emptyOpen = b;
      } else {
        const lastColor = b.layers[b.layers.length - 1].colorId;
        const firstColor = b.layers[0].colorId;
        if ((lastColor === colorId || firstColor === colorId) && !colorMatch) {
          colorMatch = b;
        }
        if (!leastFullOpen || b.layers.length < leastFullOpen.layers.length) {
          leastFullOpen = b;
        }
      }
    }

    if (colorMatch) return colorMatch;
    if (emptyOpen) return emptyOpen;

    // Place a fresh glass bottle on the next open diagonal slot for this new color!
    const openSlot = this.findNextEmptySlot();
    if (openSlot) {
      return this.placeNewBottle(openSlot);
    }

    if (leastFullOpen) return leastFullOpen;
    return this.placeNewBottle(null);
  };

  // Launch a glowing tapped star from the beach directly in a luminous arc into its matching bottle!
  World.prototype.collectStarToBottle = function (starPiece) {
    if (!starPiece) return false;
    const colorId = starPiece.colorId;
    const targetBottle = this.findTargetBottleForColor(colorId);
    if (!targetBottle) return false;

    const slot = this.slots[targetBottle.slotIndex];
    const col = HB.SAND_BY_ID[colorId] || HB.SAND_COLORS[1];

    // Remove picked star from beach & emit crisp pickup burst
    const idx = this.starPieces.indexOf(starPiece);
    if (idx !== -1) this.starPieces.splice(idx, 1);
    this._emitBurst(starPiece.nx, starPiece.ny, colorId, 12);
    HB.sound.playSandScoop(true, col.noteHz);

    // Launch visible glowing comet-star arcing gracefully into the bottle mouth!
    const ctrlNx = (starPiece.nx + slot.nx) * 0.5 + (starPiece.nx < slot.nx ? -0.04 : 0.04);
    const ctrlNy = Math.min(starPiece.ny, slot.ny - 0.19 * slot.scale) - 0.11;
    this.flyingStars.push({
      startNx: starPiece.nx,
      startNy: starPiece.ny,
      ctrlNx: ctrlNx,
      ctrlNy: ctrlNy,
      endNx: slot.nx,
      endNy: slot.ny - 0.185 * slot.scale,
      colorId: colorId,
      targetBottleId: targetBottle.id,
      progress: 0,
      speed: 2.35, // ~0.42s snappy, unmistakable arc into bottle mouth!
      trail: []
    });

    // Kani watches the flying star with sparkling curiosity!
    if (this.crab.emotion !== 'scared' && this.crab.emotion !== 'happy') {
      this._setCrabEmotion('curious', 2.2, 'sparkle');
    }
    return true;
  };

  // Pour a scooped layer of colored star-sand/liquid starlight into a bottle (bold +20% surface jump!)
  World.prototype.pourIntoBottle = function (bottle, colorId) {
    if (!bottle || bottle.corked || bottle.layers.length >= MAX_LAYERS) return false;
    const slot = this.slots[bottle.slotIndex];
    const color = HB.SAND_BY_ID[colorId] || HB.SAND_COLORS[0];

    bottle.layers.push({
      colorId: color.id,
      seed: Math.floor(Math.random() * 10000),
      fill: 0.08,
      embed: null
    });
    this.totalLayersPoured++;
    this.activeBottleId = bottle.id;

    // Dramatic juicy feedback: sloshing liquid meniscus + mouth splash glow + bottle bounce + rising bubbles!
    bottle.sloshAmp = 1.0;
    bottle.splashTimer = 1.0;
    bottle.bounceTimer = 1.0;
    bottle.innerSwirl = Math.max(bottle.innerSwirl, 0.85);

    // Rising luminous champagne-like starlight bubbles inside the bottle!
    for (let i = 0; i < 10; i++) {
      bottle.bubbles.push({
        xFrac: (Math.random() - 0.5) * 0.68,
        yFrac: Math.random() * 0.25,
        speed: 0.45 + Math.random() * 0.55,
        r: 1.6 + Math.random() * 2.4,
        life: 1.0
      });
    }

    // Falling shimmering stream inside the bottle neck
    for (let i = 0; i < 20; i++) {
      bottle.pourStreams.push({
        progress: -i * 0.04,
        colorId: color.id,
        jitterX: (Math.random() - 0.5) * 0.16,
        size: 1.8 + Math.random() * 2.4
      });
    }

    HB.sound.playSandPour(bottle.layers.length, color.noteHz);
    this._emitBurst(slot.nx, slot.ny - 0.17 * slot.scale, color.id, 16);

    // Crab watches excitedly
    if (this.crab.emotion !== 'scared') {
      this._setCrabEmotion('curious', 2.4, 'sparkle');
      this.crab.targetNx = HB.clamp(slot.nx + (Math.random() < 0.5 ? -0.06 : 0.06), 0.12, 0.88);
      this.crab.targetNy = HB.clamp(slot.ny + 0.06, 0.55, 0.83);
    }

    // Check if bottle is now full (5/5) -> ready to cork & shine permanently!
    if (bottle.layers.length >= MAX_LAYERS) {
      bottle.readyToCork = true;
      bottle.autoCorkTimer = 1.15;
    }

    return true;
  };

  // Cork a full bottle -> completes it, celebrates, increases beach magic!
  World.prototype.corkBottle = function (bottle) {
    if (!bottle || bottle.corked) return false;
    bottle.corked = true;
    bottle.readyToCork = false;
    bottle.corkAnim = 0.01;
    bottle.innerSwirl = 1.0;
    this.completedCount++;

    const slot = this.slots[bottle.slotIndex];
    // Build unique musical arpeggio chord from the bottle's actual layered colors!
    const chord = [];
    for (let i = 0; i < bottle.layers.length; i++) {
      const c = HB.SAND_BY_ID[bottle.layers[i].colorId];
      if (c && chord.indexOf(c.noteHz) === -1) chord.push(c.noteHz);
    }
    HB.sound.playCorkPop(chord);

    // Radiant celebration sparkle burst
    const topColor = bottle.layers.length ? bottle.layers[bottle.layers.length - 1].colorId : 'amber';
    this._emitBurst(slot.nx, slot.ny - 0.15 * slot.scale, topColor, 26);

    // Spawn 2 new fireflies as the beach becomes brighter and livelier!
    if (this.fireflies.length < 44) {
      this._spawnFirefly();
      this._spawnFirefly();
      const ff = this.fireflies[this.fireflies.length - 1];
      ff.targetBottleId = bottle.id;
      ff.excitedTimer = 6.0;
    }

    // Crab jumps and waves claws in joy!
    this._setCrabEmotion('happy', 4.6, 'heart');
    HB.sound.playCrabEmotion('happy');

    // Hermit crab strolls over to admire the new bottle!
    this.hermit.admireSlotIdx = slot.index;
    this.hermit.targetNx = HB.clamp(slot.nx + 0.035, 0.14, 0.88);
    this.hermit.targetNy = HB.clamp(slot.ny + 0.035, 0.53, 0.78);
    this._setHermitEmotion('admiring', 5.0, 'note');

    // Check if all 7 main slots are completed -> Grand Moonlit Celebration!
    let mainCompleted = 0;
    for (let i = 0; i < 7; i++) {
      if (this.slots[i].bottle && this.slots[i].bottle.corked) mainCompleted++;
    }
    if (mainCompleted >= 7 && !this.extraUnlocked) {
      this.extraUnlocked = true;
      this.celebrationTimer = 7.0;
      this.triggerShootingStar(true);
      this.triggerWhale(true);
    }

    // If no open bottle exists and there is an empty main slot, lightly pulse the basket
    this.basketBounce = 0.75;
    return true;
  };

  // Embed a dragged treasure (shell/pearl/star-gem) inside an open bottle OR decorate a corked bottle's neck!
  World.prototype.applyTreasureToBottle = function (treasure, bottle) {
    if (!bottle || !treasure) return false;
    const slot = this.slots[bottle.slotIndex];

    if (!bottle.corked) {
      // Embed inside the sand layers!
      if (bottle.layers.length === 0) {
        // Add a soft cushion of the treasure's tinted star-sand with the shell nestled in it
        bottle.layers.push({
          colorId: treasure.type.tint || 'pearl',
          seed: Math.floor(Math.random() * 10000),
          fill: 0.1,
          embed: treasure.type
        });
        this.totalLayersPoured++;
      } else {
        // Nestle directly on top of the current top layer!
        bottle.layers[bottle.layers.length - 1].embed = treasure.type;
      }
      bottle.innerSwirl = 0.85;
      HB.sound.playShellClink(true);
      this._emitBurst(slot.nx, slot.ny - 0.10 * slot.scale, treasure.type.tint || 'pearl', 16);
      this._setCrabEmotion('happy', 3.0, 'sparkle');
      return true;
    } else {
      // Decorate finished bottle's neck with the shell charm!
      bottle.neckCharm = treasure.type;
      bottle.shakeTimer = 0.55;
      bottle.innerSwirl = 1.0;
      HB.sound.playShellClink(true);
      this._emitBurst(slot.nx, slot.ny - 0.16 * slot.scale, treasure.type.tint || 'pearl', 16);
      this._setHermitEmotion('happy', 3.5, 'heart');
      return true;
    }
  };

  // Tap a bottle -> shake, shimmer inner sand, play tuned glass harp note, dance fireflies!
  World.prototype.tapBottle = function (bottle) {
    if (!bottle) return;
    const slot = this.slots[bottle.slotIndex];

    if (bottle.readyToCork && !bottle.corked) {
      this.corkBottle(bottle);
      return;
    }

    bottle.shakeTimer = 0.65;
    bottle.shakeDir = Math.random() < 0.5 ? 1 : -1;
    bottle.innerSwirl = 1.0;
    if (bottle.corked) {
      bottle.glowMode = (bottle.glowMode + 1) % 4;
    } else {
      this.activeBottleId = bottle.id;
    }

    // Compute pitch from dominant color or slot index
    const topLayer = bottle.layers.length ? bottle.layers[bottle.layers.length - 1] : null;
    const color = topLayer ? HB.SAND_BY_ID[topLayer.colorId] : HB.SAND_COLORS[slot.index % 7];
    HB.sound.playBottleTap(color.noteHz, bottle.glowMode);
    this._emitBurst(slot.nx, slot.ny - 0.10 * slot.scale, color.id, 10);

    // Nearby fireflies dance toward this bottle!
    for (let i = 0; i < this.fireflies.length; i++) {
      const ff = this.fireflies[i];
      const dist = Math.hypot(ff.nx - slot.nx, ff.ny - (slot.ny - 0.12));
      if (dist < 0.34) {
        ff.targetBottleId = bottle.id;
        ff.excitedTimer = 4.0;
      }
    }

    // Hermit crab perks up if nearby
    if (Math.hypot(this.hermit.nx - slot.nx, this.hermit.ny - slot.ny) < 0.18 && this.hermit.emotion !== 'shy') {
      this._setHermitEmotion('happy', 2.8, 'note');
    }
  };

  // Trigger a shooting star across the indigo sky (drops glowing stars onto the beach!)
  World.prototype.triggerShootingStar = function (burst) {
    const count = burst ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const startNx = 0.12 + Math.random() * 0.55;
      const startNy = 0.04 + Math.random() * 0.14;
      const dropNx = HB.clamp(startNx + 0.16 + Math.random() * 0.24, 0.14, 0.90);
      const dropNy = HB.lerp(HB.beachTopY(dropNx) + 0.09, HB.shoreBaseY(dropNx) - 0.02, Math.random());
      this.shootingStars.push({
        startNx: startNx,
        startNy: startNy,
        endNx: startNx + 0.24 + Math.random() * 0.16,
        endNy: startNy + 0.16 + Math.random() * 0.12,
        dropNx: dropNx,
        dropNy: dropNy,
        progress: -i * 0.35,
        speed: 0.72 + Math.random() * 0.25,
        dropped: false,
        colorId: HB.SAND_COLORS[Math.floor(Math.random() * HB.SAND_COLORS.length)].id
      });
    }
    HB.sound.playShootingStar();
  };

  // Trigger distant moonlit whale spout on the ocean horizon
  World.prototype.triggerWhale = function (fromTap) {
    if (this.whale.active) {
      if (fromTap) {
        this.whale.singPulse = 1.0;
        HB.sound.playWhaleSong();
        this._spawnWaveStarSand(true);
      }
      return;
    }
    this.whale.active = true;
    this.whale.progress = 0;
    this.whale.nx = 0.62 + Math.random() * 0.26;
    this.whale.ny = 0.435 + Math.random() * 0.035;
    this.whale.spoutParticles = [];
    this.whale.singPulse = fromTap ? 1.0 : 0.4;
    HB.sound.playWhaleSong();
  };

  // Emit sparkling particles at normalized position
  World.prototype._emitBurst = function (nx, ny, colorId, count) {
    const color = HB.SAND_BY_ID[colorId] || HB.SAND_COLORS[1];
    for (let i = 0; i < count; i++) {
      if (this.ambientParticles.length > 260) this.ambientParticles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.025 + Math.random() * 0.095;
      this.ambientParticles.push({
        nx: nx,
        ny: ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.03,
        size: 1.8 + Math.random() * 3.4,
        color: Math.random() < 0.45 ? color.spark : color.light,
        star: Math.random() < 0.38,
        life: 0.55 + Math.random() * 0.65,
        maxLife: 1.2
      });
    }
  };

  World.prototype._setCrabEmotion = function (emotion, duration, icon) {
    this.crab.emotion = emotion;
    this.crab.emotionTimer = duration;
    if (icon) {
      this.crab.bubbleIcon = icon;
      this.crab.bubbleTimer = Math.min(duration, 2.8);
    }
  };

  World.prototype._setHermitEmotion = function (emotion, duration, icon) {
    this.hermit.emotion = emotion;
    this.hermit.emotionTimer = duration;
    if (icon) {
      this.hermit.bubbleIcon = icon;
      this.hermit.bubbleTimer = Math.min(duration, 2.8);
    }
  };

  // Wave washes in fresh glowing star-sand (variety changes with tide strength!)
  World.prototype._spawnWaveStarSand = function (bonusRare) {
    const maxStars = 64;
    // Choose colors based on tide level & wave strength
    let pool;
    if (bonusRare || this.tideLevel > 0.62 || this.waveStrength > 0.65) {
      // High/strong tide brings rich vivid colors & moon-pearl star-sand!
      pool = ['amber', 'berry', 'indigo', 'coral', 'seafoam', 'lavender', 'pearl'];
    } else {
      pool = ['cerulean', 'lavender', 'seafoam', 'amber', 'berry'];
    }

    const addCount = bonusRare ? 8 : Math.round(3 + this.waveStrength * 4);
    for (let i = 0; i < addCount; i++) {
      if (this.starPieces.length >= maxStars) {
        this.starPieces.shift();
      }
      const nx = 0.07 + Math.random() * 0.87;
      const shore = this.getCurrentShoreY(nx);
      const ny = HB.clamp(shore - 0.015 - Math.random() * 0.065, HB.beachTopY(nx) + 0.07, 0.90);
      const colorId = pool[Math.floor(Math.random() * pool.length)];
      this.starPieces.push({
        nx: nx,
        ny: ny,
        colorId: colorId,
        size: 5.2 + Math.random() * 5.8,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        life: 1.0,
        fresh: 1.0
      });
    }

    // At low tide, leave behind a pretty seashell or pearl on the wet flat!
    if ((this.tideLevel < 0.45 || bonusRare) && this.treasures.length < 7 && Math.random() < 0.62) {
      const nx = 0.14 + Math.random() * 0.76;
      const shore = this.getCurrentShoreY(nx);
      const ny = HB.clamp(shore - 0.025 - Math.random() * 0.05, HB.beachTopY(nx) + 0.08, 0.86);
      this._spawnTreasure(nx, ny);
    }
  };

  // Start or continue carving a sand drawing / scooping star-sand at (nx, ny)
  World.prototype.addSandDragPoint = function (nx, ny, isStart) {
    // Only draw on the sandy beach area (between beachTopY and just into wet surf)
    const topY = HB.beachTopY(nx) + 0.03;
    const shoreY = this.getCurrentShoreY(nx) + 0.035;
    if (ny < topY || ny > Math.min(0.95, shoreY)) return;

    if (isStart || this.sandStrokes.length === 0) {
      this.sandStrokes.push({
        points: [{ nx: nx, ny: ny, depth: 1.0, blur: 0, width: 1.0 }],
        age: 0
      });
      if (this.sandStrokes.length > 26) this.sandStrokes.shift();
    } else {
      const cur = this.sandStrokes[this.sandStrokes.length - 1];
      const prev = cur.points[cur.points.length - 1];
      const dist = Math.hypot(nx - prev.nx, ny - prev.ny);
      if (dist > 0.0085 && cur.points.length < 90) {
        cur.points.push({ nx: nx, ny: ny, depth: 1.0, blur: 0, width: 0.9 + Math.min(0.5, dist * 8) });
      }
    }

    // Check if dragging right over Kani the crab -> grumpy pouty reaction!
    if (Math.hypot(nx - this.crab.nx, ny - this.crab.ny) < 0.048 && this.crab.emotion !== 'grumpy' && this.crab.emotion !== 'scared') {
      this._setCrabEmotion('grumpy', 2.6, 'grumpy');
      HB.sound.playCrabEmotion('grumpy');
      this.crab.targetNx = HB.clamp(this.crab.nx + (this.crab.nx < 0.5 ? 0.08 : -0.08), 0.14, 0.85);
    }

    // Scoop nearby glowing star-sand pieces!
    let scoopedColor = null;
    for (let i = this.starPieces.length - 1; i >= 0; i--) {
      const sp = this.starPieces[i];
      const d = Math.hypot(sp.nx - nx, sp.ny - ny);
      if (d < 0.058) {
        scoopedColor = sp.colorId;
        this.scoop.colorId = sp.colorId;
        this.scoop.charge = Math.min(1.0, this.scoop.charge + 0.38);
        this.starPieces.splice(i, 1);
        this._emitBurst(sp.nx, sp.ny, sp.colorId, 5);
        break;
      }
    }

    // Even if dragging through micro-sparkles on wet/glowing sand, pick up gentle shimmer sand!
    if (!scoopedColor && ny > HB.beachTopY(nx) + 0.08) {
      // Find nearest sparkle color
      let nearest = null;
      let bestD = 0.065;
      for (let i = 0; i < this.microSparkles.length; i++) {
        const ms = this.microSparkles[i];
        const d = Math.hypot(ms.nx - nx, ms.ny - ny);
        if (d < bestD) {
          bestD = d;
          nearest = ms;
        }
      }
      if (nearest) {
        if (!this.scoop.colorId) this.scoop.colorId = nearest.colorId;
        this.scoop.charge = Math.min(1.0, this.scoop.charge + 0.055);
        scoopedColor = this.scoop.colorId;
      }
    }

    const colorObj = scoopedColor ? HB.SAND_BY_ID[scoopedColor] : null;
    HB.sound.playSandScoop(!!scoopedColor, colorObj ? colorObj.noteHz : null);
  };

  // Main continuous simulation tick (dt in seconds)
  World.prototype.update = function (dt) {
    this.time += dt;

    // 1. Tide & Wave Physics
    this.tidePhase += dt * ((Math.PI * 2) / 46.0);
    this.tideLevel = 0.5 + 0.5 * Math.sin(this.tidePhase);

    // Wave cycle (~5.8 seconds per swell) with organic strength modulation
    const prevWave = Math.sin(this.wavePhase);
    this.wavePhase += dt * 1.08;
    const rawWave = Math.sin(this.wavePhase);
    // Asymmetric ocean surf curve: brisk surge inward, gentle lingering recession
    this.waveSurge = Math.pow(Math.max(0, (rawWave + 1) * 0.5), 1.45);
    this.waveStrength = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 0.19 + 0.7));

    // Detect wave crest peak -> replenish star-sand, spawn foam lace, startle crab on strong surge!
    if (prevWave > 0.92 && rawWave <= prevWave && this.time - this.lastWaveCrest > 3.5) {
      this.lastWaveCrest = this.time;
      this._spawnWaveStarSand(false);

      // Spawn delicate clinging foam bubbles along the diagonal wet sand
      for (let i = 0; i < 24; i++) {
        if (this.foamBubbles.length > 90) this.foamBubbles.shift();
        const nx = 0.02 + Math.random() * 0.96;
        const shoreY = this.getCurrentShoreY(nx);
        this.foamBubbles.push({
          nx: nx,
          ny: shoreY + (Math.random() - 0.5) * 0.028,
          r: 2.2 + Math.random() * 6.5,
          life: 1.0,
          decay: 0.18 + Math.random() * 0.25
        });
      }

      // On strong high surge, Kani the crab gets startled and scuttles to hide behind the grass/driftwood!
      if (this.waveStrength > 0.72 && this.crab.emotion !== 'happy') {
        this._setCrabEmotion('scared', 4.0, 'shock');
        HB.sound.playCrabEmotion('scared');
      }
    }

    // Update wetness field & sand drawing liquid erosion
    let totalFoam = 0;
    for (let i = 0; i < WET_SAMPLES; i++) {
      const nx = i / (WET_SAMPLES - 1);
      const curY = this.getCurrentShoreY(nx);
      const baseY = HB.shoreBaseY(nx);
      const reach = Math.max(0, baseY - curY);
      if (reach > this.wetReach[i]) {
        this.wetReach[i] = reach;
        this.wetness[i] = 1.0;
      } else {
        // Slowly dries out over ~10 seconds with receding damp sheen!
        this.wetness[i] = Math.max(0.22, this.wetness[i] - dt * 0.085);
        this.wetReach[i] = Math.max(0.02, this.wetReach[i] - dt * 0.008);
      }
    }

    // Update dissolving foam bubbles
    for (let i = this.foamBubbles.length - 1; i >= 0; i--) {
      const fb = this.foamBubbles[i];
      fb.life -= dt * fb.decay;
      fb.ny += dt * 0.004; // Slides gently back down slope toward sea
      totalFoam += Math.max(0, fb.life);
      if (fb.life <= 0) this.foamBubbles.splice(i, 1);
    }

    HB.sound.updateOcean(this.waveSurge * this.waveStrength, Math.min(1, totalFoam / 26));

    // 2. Erode & Melt Hand-Drawn Sand Patterns when Waves Wash Over Them (Liquid/Collapse!)
    for (let s = this.sandStrokes.length - 1; s >= 0; s--) {
      const stroke = this.sandStrokes[s];
      stroke.age += dt;
      let maxDepth = 0;
      for (let p = 0; p < stroke.points.length; p++) {
        const pt = stroke.points[p];
        const shoreY = this.getCurrentShoreY(pt.nx);
        // Gentle dry-sand natural wind slumping
        pt.depth -= dt * 0.008;
        // Rapid watery melting/erosion whenever surf washes over the groove!
        if (pt.ny >= shoreY - 0.022) {
          pt.depth -= dt * (0.28 + this.waveStrength * 0.25);
          pt.blur = Math.min(1.0, pt.blur + dt * 0.55);
          pt.width = Math.min(2.2, pt.width + dt * 0.35);
        }
        if (pt.depth > maxDepth) maxDepth = pt.depth;
      }
      if (maxDepth <= 0.03) {
        this.sandStrokes.splice(s, 1);
      }
    }

    // 3. Star-Sand Fresh Glow & Micro-Sparkles
    for (let i = 0; i < this.starPieces.length; i++) {
      const sp = this.starPieces[i];
      sp.phase += dt * 2.2;
      if (sp.fresh > 0) sp.fresh = Math.max(0, sp.fresh - dt * 0.6);
    }
    // Keep star-sand abundant even during rapid collection or long idle periods
    if (this.starPieces.length < 34 && Math.random() < dt * 2.2) {
      this._spawnWaveStarSand(false);
    }

    // 4. Treasures Pop-in & Gentle Bob
    for (let i = 0; i < this.treasures.length; i++) {
      const tr = this.treasures[i];
      tr.pulse += dt * 2.0;
      tr.popAnim = Math.min(1, tr.popAnim + dt * 3.5);
    }

    // 4b. Update Flying Star-Orbs arcing visibly from beach into bottles!
    for (let i = this.flyingStars.length - 1; i >= 0; i--) {
      const fs = this.flyingStars[i];
      fs.progress += dt * fs.speed;
      const p = HB.clamp(fs.progress, 0, 1);
      const omt = 1 - p;
      const curNx = omt * omt * fs.startNx + 2 * omt * p * fs.ctrlNx + p * p * fs.endNx;
      const curNy = omt * omt * fs.startNy + 2 * omt * p * fs.ctrlNy + p * p * fs.endNy;
      fs.curNx = curNx;
      fs.curNy = curNy;
      fs.trail.push({ nx: curNx, ny: curNy, life: 1.0 });
      if (fs.trail.length > 14) fs.trail.shift();
      for (let tIdx = 0; tIdx < fs.trail.length; tIdx++) {
        fs.trail[tIdx].life = Math.max(0, fs.trail[tIdx].life - dt * 3.8);
      }

      if (fs.progress >= 1.0) {
        // Find target bottle and pour!
        let poured = false;
        for (let s = 0; s < this.slots.length; s++) {
          const b = this.slots[s].bottle;
          if (b && b.id === fs.targetBottleId && !b.corked && b.layers.length < MAX_LAYERS) {
            poured = this.pourIntoBottle(b, fs.colorId);
            break;
          }
        }
        if (!poured) {
          const fallback = this.findTargetBottleForColor(fs.colorId);
          if (fallback) this.pourIntoBottle(fallback, fs.colorId);
        }
        this.flyingStars.splice(i, 1);
      }
    }

    // 5. Bottles Animation (placement pop, layer fill settling, liquid slosh, bubbles, pouring stream, auto-cork, shake)
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      slot.pulse += dt * 1.9;
      const b = slot.bottle;
      if (!b) continue;

      b.placeAnim = Math.min(1, b.placeAnim + dt * 3.6);
      b.shimmerPhase += dt * (1.8 + b.glowMode * 0.65);

      if (b.shakeTimer > 0) b.shakeTimer = Math.max(0, b.shakeTimer - dt);
      if (b.bounceTimer > 0) b.bounceTimer = Math.max(0, b.bounceTimer - dt * 2.4);
      if (b.splashTimer > 0) b.splashTimer = Math.max(0, b.splashTimer - dt * 1.9);
      if (b.sloshAmp > 0) {
        b.sloshAmp = Math.max(0, b.sloshAmp - dt * 0.72);
        b.sloshPhase += dt * 9.5;
      } else {
        b.sloshPhase += dt * 2.2;
      }
      if (b.innerSwirl > 0) b.innerSwirl = Math.max(0, b.innerSwirl - dt * 0.55);

      // Update rising starlight bubbles inside the bottle
      for (let bi = b.bubbles.length - 1; bi >= 0; bi--) {
        const bb = b.bubbles[bi];
        bb.yFrac += dt * bb.speed;
        bb.life -= dt * 0.9;
        if (bb.life <= 0 || bb.yFrac >= 1) b.bubbles.splice(bi, 1);
      }

      // Settle newly poured layers briskly so the rise is immediate and unmistakable!
      for (let l = 0; l < b.layers.length; l++) {
        if (b.layers[l].fill < 1) {
          b.layers[l].fill = Math.min(1, b.layers[l].fill + dt * 2.8);
        }
      }

      // Pouring sand grains falling down the bottle neck
      for (let p = b.pourStreams.length - 1; p >= 0; p--) {
        const ps = b.pourStreams[p];
        ps.progress += dt * 2.6;
        if (ps.progress >= 1.0) b.pourStreams.splice(p, 1);
      }

      // Cork pop-in animation or auto-cork countdown
      if (b.corked && b.corkAnim < 1) {
        b.corkAnim = Math.min(1, b.corkAnim + dt * 4.2);
      } else if (b.readyToCork && !b.corked) {
        b.autoCorkTimer -= dt;
        if (b.autoCorkTimer <= 0) {
          this.corkBottle(b);
        }
      }
    }

    // Basket & Moon & Aurora animations
    if (this.basketBounce > 0) this.basketBounce = Math.max(0, this.basketBounce - dt * 2.6);
    if (this.moonPulse > 0) this.moonPulse = Math.max(0, this.moonPulse - dt * 0.8);
    if (this.celebrationTimer > 0) this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
    const targetAurora = Math.min(0.68, 0.06 + (this.completedCount - 1) * 0.095 + (this.celebrationTimer > 0 ? 0.25 : 0));
    this.auroraIntensity = HB.lerp(this.auroraIntensity, targetAurora, dt * 0.5);

    // 6. Scoop Swirl Particles following finger while dragging star-sand
    if (this.scoop.active && this.scoop.charge > 0.05) {
      const color = HB.SAND_BY_ID[this.scoop.colorId] || HB.SAND_COLORS[1];
      if (this.scoop.swirlParticles.length < 30) {
        this.scoop.swirlParticles.push({
          angle: Math.random() * Math.PI * 2,
          radius: 8 + Math.random() * 24,
          speed: 3.5 + Math.random() * 4.0,
          size: 1.8 + Math.random() * 3.0,
          color: Math.random() < 0.45 ? color.spark : color.light,
          star: Math.random() < 0.35
        });
      }
      for (let i = 0; i < this.scoop.swirlParticles.length; i++) {
        const sp = this.scoop.swirlParticles[i];
        sp.angle += dt * sp.speed;
      }
    } else if (this.scoop.swirlParticles.length > 0) {
      this.scoop.swirlParticles.length = 0;
    }

    // 7. World Director: Shooting Stars, Whale, Jellyfish, Baby Sea Turtle, Fireflies
    this._updateWorldEvents(dt);

    // 8. Resident Characters AI: Kani (Crab) & Yado (Hermit Crab)
    this._updateCrab(dt);
    this._updateHermit(dt);

    // 9. Ambient Burst Particles
    for (let i = this.ambientParticles.length - 1; i >= 0; i--) {
      const ap = this.ambientParticles[i];
      ap.nx += ap.vx * dt;
      ap.ny += ap.vy * dt;
      ap.vy += 0.045 * dt;
      ap.life -= dt;
      if (ap.life <= 0) this.ambientParticles.splice(i, 1);
    }
  };

  World.prototype._updateWorldEvents = function (dt) {
    // Shooting stars schedule
    this.nextShootingStar -= dt;
    if (this.nextShootingStar <= 0) {
      this.triggerShootingStar(false);
      this.nextShootingStar = 15 + Math.random() * 11;
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.progress += dt * ss.speed;
      if (!ss.dropped && ss.progress >= 0.92) {
        ss.dropped = true;
        // Drop a cluster of bright 5-point glowing star-sand right onto the beach!
        for (let k = 0; k < 4; k++) {
          if (this.starPieces.length >= 64) this.starPieces.shift();
          this.starPieces.push({
            nx: HB.clamp(ss.dropNx + (Math.random() - 0.5) * 0.09, 0.09, 0.92),
            ny: HB.clamp(ss.dropNy + (Math.random() - 0.5) * 0.06, HB.beachTopY(ss.dropNx) + 0.06, 0.89),
            colorId: k === 0 ? ss.colorId : HB.SAND_COLORS[Math.floor(Math.random() * HB.SAND_COLORS.length)].id,
            size: 6.4 + Math.random() * 5.0,
            rot: Math.random() * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            life: 1.0,
            fresh: 1.0
          });
        }
        this._emitBurst(ss.dropNx, ss.dropNy, ss.colorId, 16);
      }
      if (ss.progress >= 1.35) this.shootingStars.splice(i, 1);
    }

    // Distant Moonlit Whale
    if (!this.whale.active) {
      this.whale.timer -= dt;
      if (this.whale.timer <= 0) {
        this.triggerWhale(false);
        this.whale.timer = 26 + Math.random() * 14;
      }
    } else {
      this.whale.progress += dt * 0.14; // ~7 seconds graceful breach & spout
      if (this.whale.singPulse > 0) this.whale.singPulse = Math.max(0, this.whale.singPulse - dt * 0.5);

      // Emit glistening moonlit spout droplets during peak rise (progress 0.22..0.62)
      if (this.whale.progress > 0.22 && this.whale.progress < 0.62 && Math.random() < dt * 28) {
        this.whale.spoutParticles.push({
          dx: (Math.random() - 0.5) * 0.004,
          dy: -0.012,
          vx: (Math.random() - 0.5) * 0.032,
          vy: -0.065 - Math.random() * 0.045,
          life: 1.0,
          size: 1.5 + Math.random() * 2.4
        });
      }
      for (let i = this.whale.spoutParticles.length - 1; i >= 0; i--) {
        const sp = this.whale.spoutParticles[i];
        sp.dx += sp.vx * dt;
        sp.dy += sp.vy * dt;
        sp.vy += 0.12 * dt;
        sp.life -= dt * 0.95;
        if (sp.life <= 0) this.whale.spoutParticles.splice(i, 1);
      }
      if (this.whale.progress >= 1.0) {
        this.whale.active = false;
      }
    }

    // Bioluminescent Moon Jellyfish drifting softly in foreground ocean waves
    for (let i = 0; i < this.jellyfish.length; i++) {
      const jf = this.jellyfish[i];
      jf.phase += dt * 1.9;
      if (jf.pulse > 0) jf.pulse = Math.max(0, jf.pulse - dt * 1.2);
      jf.nx += (jf.vx + Math.sin(jf.phase * 0.5) * 0.005) * dt;
      jf.ny += Math.cos(jf.phase) * 0.008 * dt;
      // Keep gently inside foreground surf water
      const minY = this.getCurrentShoreY(jf.nx) + 0.065;
      if (jf.ny < minY) jf.ny = HB.lerp(jf.ny, minY + 0.02, dt * 2);
      if (jf.ny > 0.95) jf.ny = 0.95;
      if (jf.nx < 0.05) { jf.nx = 0.05; jf.vx = Math.abs(jf.vx); }
      if (jf.nx > 0.54) { jf.nx = 0.54; jf.vx = -Math.abs(jf.vx); }
    }

    // Cute Baby Sea Turtle visiting the shallow water edge periodically
    if (!this.turtle.active) {
      this.turtle.timer -= dt;
      if (this.turtle.timer <= 0) {
        this.turtle.active = true;
        this.turtle.progress = 0;
        this.turtle.dir = Math.random() < 0.5 ? 1 : -1;
        this.turtle.nx = this.turtle.dir > 0 ? 0.04 : 0.62;
        this.turtle.timer = 32 + Math.random() * 16;
      }
    } else {
      this.turtle.progress += dt * 0.085;
      this.turtle.waveBob += dt * 4.2;
      this.turtle.nx += this.turtle.dir * dt * 0.052;
      this.turtle.ny = this.getCurrentShoreY(HB.clamp(this.turtle.nx, 0.05, 0.95)) + 0.045 + Math.sin(this.turtle.waveBob) * 0.008;
      if (this.turtle.progress >= 1 || this.turtle.nx < -0.04 || this.turtle.nx > 0.72) {
        this.turtle.active = false;
      }
    }

    // Fireflies drifting, twinkling & occasionally visiting glowing bottles
    for (let i = 0; i < this.fireflies.length; i++) {
      const ff = this.fireflies[i];
      ff.phase += dt * ff.pulseSpeed;
      ff.wingPhase += dt * 28;
      if (ff.excitedTimer > 0) ff.excitedTimer = Math.max(0, ff.excitedTimer - dt);

      let goalNx = ff.baseNx + Math.sin(this.time * 0.35 + ff.phase) * 0.06;
      let goalNy = ff.baseNy + Math.cos(this.time * 0.42 + ff.phase * 1.3) * 0.045;

      if (ff.targetBottleId && ff.excitedTimer > 0) {
        for (let s = 0; s < this.slots.length; s++) {
          const sl = this.slots[s];
          if (sl.bottle && sl.bottle.id === ff.targetBottleId) {
            goalNx = sl.nx + Math.cos(this.time * 2.2 + i) * 0.035;
            goalNy = sl.ny - 0.14 * sl.scale + Math.sin(this.time * 2.8 + i) * 0.025;
            break;
          }
        }
      }

      const pull = ff.excitedTimer > 0 ? 2.4 : 0.65;
      ff.vx += (goalNx - ff.nx) * pull * dt;
      ff.vy += (goalNy - ff.ny) * pull * dt;
      ff.vx *= Math.pow(0.28, dt);
      ff.vy *= Math.pow(0.28, dt);
      ff.nx = HB.clamp(ff.nx + ff.vx * dt, 0.02, 0.98);
      ff.ny = HB.clamp(ff.ny + ff.vy * dt, 0.04, 0.66);
    }
  };

  World.prototype._updateCrab = function (dt) {
    const c = this.crab;
    // Blinking
    c.blinkTimer -= dt;
    if (c.blinkTimer <= 0) {
      c.blinking = !c.blinking;
      c.blinkTimer = c.blinking ? 0.14 : 2.2 + Math.random() * 2.8;
    }

    if (c.bubbleTimer > 0) {
      c.bubbleTimer = Math.max(0, c.bubbleTimer - dt);
      if (c.bubbleTimer <= 0) c.bubbleIcon = null;
    }

    if (c.emotionTimer > 0) {
      c.emotionTimer -= dt;
      if (c.emotionTimer <= 0) {
        c.emotion = 'idle';
      }
    }

    if (c.emotion === 'scared') {
      // Scuttle toward the left grass/dune shelter and peek out!
      c.targetNx = 0.255;
      c.targetNy = 0.545;
      c.hideBlend = Math.min(1, c.hideBlend + dt * 2.4);
      c.clawWave = Math.sin(this.time * 18) * 0.45;
    } else {
      c.hideBlend = Math.max(0, c.hideBlend - dt * 2.0);
      if (c.emotion === 'happy') {
        c.hopY = Math.abs(Math.sin(this.time * 10.5)) * 12;
        c.clawWave = Math.sin(this.time * 14) * 0.75;
      } else if (c.emotion === 'grumpy') {
        c.hopY = Math.abs(Math.sin(this.time * 14)) * 3;
        c.clawWave = Math.sin(this.time * 22) * 0.5;
      } else {
        c.hopY = HB.lerp(c.hopY, 0, dt * 8);
        c.clawWave = Math.sin(this.time * 2.6) * 0.14;
      }
    }

    // Autonomous cute patrolling along the beach when idle
    if (c.emotion === 'idle') {
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) {
        c.wanderTimer = 3.2 + Math.random() * 3.6;
        const pickNx = 0.16 + Math.random() * 0.66;
        const shore = this.getCurrentShoreY(pickNx);
        c.targetNx = pickNx;
        c.targetNy = HB.clamp(shore - 0.045 - Math.random() * 0.04, HB.beachTopY(pickNx) + 0.07, 0.80);
      }
    }

    // Move sideways like a real cute beach crab!
    const dx = c.targetNx - c.nx;
    const dy = c.targetNy - c.ny;
    const dist = Math.hypot(dx, dy);
    const speed = c.emotion === 'scared' ? 0.16 : c.emotion === 'grumpy' ? 0.095 : 0.055;
    if (dist > 0.005) {
      c.nx += (dx / dist) * Math.min(dist, speed * dt);
      c.ny += (dy / dist) * Math.min(dist, speed * dt);
      c.facing = dx >= 0 ? 1 : -1;
      c.walkPhase += dt * (c.emotion === 'scared' ? 22 : 12);
    }
  };

  World.prototype._updateHermit = function (dt) {
    const h = this.hermit;
    h.blinkTimer -= dt;
    if (h.blinkTimer <= 0) {
      h.blinking = !h.blinking;
      h.blinkTimer = h.blinking ? 0.15 : 2.5 + Math.random() * 3.0;
    }

    if (h.bubbleTimer > 0) {
      h.bubbleTimer = Math.max(0, h.bubbleTimer - dt);
      if (h.bubbleTimer <= 0) h.bubbleIcon = null;
    }

    if (h.emotionTimer > 0) {
      h.emotionTimer -= dt;
      if (h.emotionTimer <= 0) {
        h.emotion = 'idle';
      }
    }

    if (h.emotion === 'shy') {
      // Pull into spiral shell, then slowly peek eyes out before emerging!
      h.tuckBlend = Math.min(1, h.tuckBlend + dt * 5.0);
      if (h.emotionTimer < 1.35) {
        h.peekBlend = Math.min(1, h.peekBlend + dt * 2.5);
      } else {
        h.peekBlend = Math.max(0, h.peekBlend - dt * 4.0);
      }
      return;
    } else {
      h.tuckBlend = Math.max(0, h.tuckBlend - dt * 3.2);
      h.peekBlend = Math.max(0, h.peekBlend - dt * 4.0);
    }

    // Stroll between completed bottles on the shelf to admire them!
    if (h.emotion === 'idle') {
      h.wanderTimer -= dt;
      if (h.wanderTimer <= 0) {
        h.wanderTimer = 4.5 + Math.random() * 4.5;
        const filledSlots = this.slots.filter(function (s) { return s.bottle && (!s.extra || this.extraUnlocked); }, this);
        if (filledSlots.length > 0 && Math.random() < 0.78) {
          const pick = filledSlots[Math.floor(Math.random() * filledSlots.length)];
          h.targetNx = HB.clamp(pick.nx + (Math.random() < 0.5 ? -0.032 : 0.032), 0.18, 0.86);
          h.targetNy = HB.clamp(pick.ny + 0.025, 0.52, 0.75);
          h.admireSlotIdx = pick.index;
        } else {
          // Cozy sleepy moment near the driftwood
          h.targetNx = 0.81;
          h.targetNy = 0.69;
          if (Math.random() < 0.35) {
            this._setHermitEmotion('sleepy', 4.5, 'sleep');
          }
        }
      }
    }

    const dx = h.targetNx - h.nx;
    const dy = h.targetNy - h.ny;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.004) {
      const spd = 0.034;
      h.nx += (dx / dist) * Math.min(dist, spd * dt);
      h.ny += (dy / dist) * Math.min(dist, spd * dt);
      h.facing = dx >= 0 ? 1 : -1;
      h.walkPhase += dt * 7.5;
    } else if (h.emotion === 'admiring' && Math.random() < dt * 0.5) {
      // Softly admires the bottle with a tiny sparkle
      const sl = this.slots[h.admireSlotIdx];
      if (sl && sl.bottle) {
        sl.bottle.innerSwirl = Math.max(sl.bottle.innerSwirl, 0.35);
      }
    }
  };

  HB.World = World;
  HB.MAX_LAYERS = MAX_LAYERS;
})(window.HoshiBeach);

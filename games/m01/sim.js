// Continuous Physics, Chemistry, Character & World Simulation for Magic Soup Cauldron
(function (global) {
  'use strict';

  const WORLD = {
    W: 1200,
    H: 800,
    POT_CX: 600,
    POT_RIM_Y: 266,
    POT_OUTER_RX: 328,
    POT_OUTER_RY: 122,
    SOUP_RX: 284,
    SOUP_RY: 96,
    FIRE_CX: 600,
    FIRE_CY: 584
  };

  const INGREDIENTS = [
    {
      id: 'carrot',
      x: 112,
      y: 292,
      r: 38,
      color: { r: 242, g: 126, b: 46 },
      accent: { r: 255, g: 186, b: 96 },
      thick: 0.08,
      tags: ['sweet', 'hearty', 'veg']
    },
    {
      id: 'potato',
      x: 188,
      y: 342,
      r: 38,
      color: { r: 246, g: 214, b: 108 },
      accent: { r: 255, g: 242, b: 186 },
      thick: 0.13,
      tags: ['hearty', 'creamy', 'veg']
    },
    {
      id: 'broccoli',
      x: 102,
      y: 396,
      r: 38,
      color: { r: 78, g: 168, b: 74 },
      accent: { r: 146, g: 214, b: 104 },
      thick: 0.07,
      tags: ['fresh', 'hearty', 'veg']
    },
    {
      id: 'sausage',
      x: 178,
      y: 448,
      r: 36,
      color: { r: 238, g: 122, b: 136 },
      accent: { r: 255, g: 196, b: 192 },
      thick: 0.09,
      tags: ['savory', 'cute', 'sweet']
    },
    {
      id: 'cheese',
      x: 1090,
      y: 292,
      r: 38,
      color: { r: 250, g: 202, b: 64 },
      accent: { r: 255, g: 234, b: 138 },
      thick: 0.22,
      tags: ['cheesy', 'creamy', 'hearty']
    },
    {
      id: 'mushroom',
      x: 1014,
      y: 342,
      r: 38,
      color: { r: 206, g: 152, b: 104 },
      accent: { r: 245, g: 226, b: 196 },
      thick: 0.1,
      tags: ['savory', 'hearty', 'veg']
    },
    {
      id: 'spice',
      x: 1098,
      y: 396,
      r: 36,
      color: { r: 232, g: 76, b: 74 },
      accent: { r: 255, g: 156, b: 92 },
      thick: 0.04,
      tags: ['spicy', 'warm']
    },
    {
      id: 'rainbow',
      x: 1022,
      y: 448,
      r: 38,
      color: { r: 198, g: 136, b: 248 },
      accent: { r: 130, g: 232, b: 244 },
      thick: 0.06,
      tags: ['magic', 'sweet', 'rainbow']
    }
  ];

  const BONUS_INGREDIENTS = {
    honey: {
      id: 'honey',
      color: { r: 252, g: 198, b: 68 },
      accent: { r: 255, g: 245, b: 170 },
      thick: 0.12,
      tags: ['sweet', 'magic', 'creamy']
    },
    moonleaf: {
      id: 'moonleaf',
      color: { r: 112, g: 218, b: 214 },
      accent: { r: 210, g: 252, b: 255 },
      thick: 0.05,
      tags: ['magic', 'fresh', 'rainbow']
    }
  };

  const SEATS = [
    { id: 0, x: 172, y: 650, facing: 1, bowlDx: 76, bowlDy: -14, entryX: -120 },
    { id: 1, x: 386, y: 682, facing: 1, bowlDx: 68, bowlDy: -10, entryX: -140 },
    { id: 2, x: 996, y: 662, facing: -1, bowlDx: -84, bowlDy: -12, entryX: 1320 }
  ];

  const SPECIES_PROFILES = {
    bunny: {
      species: 'bunny',
      scarfColor: '#56945c',
      scarfAccent: '#d9a45b',
      scarfPattern: 'acorn',
      bowlColor: '#8ec5d1',
      bowlTrim: '#f2e8cf',
      favorites: ['carrot', 'rainbow', 'honey', 'sausage'],
      dislikesHot: true,
      wantsHearty: false
    },
    bear: {
      species: 'bear',
      scarfColor: '#e0a938',
      scarfAccent: '#a96e1c',
      scarfPattern: 'rib',
      bowlColor: '#9e683e',
      bowlTrim: '#c98e58',
      favorites: ['cheese', 'potato', 'mushroom', 'honey'],
      dislikesHot: false,
      wantsHearty: true
    },
    fox: {
      species: 'fox',
      scarfColor: '#5c8fc9',
      scarfAccent: '#e6f2ff',
      scarfPattern: 'snowflake',
      bowlColor: '#6fa89c',
      bowlTrim: '#f0e2be',
      favorites: ['spice', 'broccoli', 'mushroom', 'rainbow', 'moonleaf'],
      dislikesHot: false,
      wantsHearty: false
    },
    cat: {
      species: 'cat',
      scarfColor: '#e27b88',
      scarfAccent: '#fff0d8',
      scarfPattern: 'stripe',
      bowlColor: '#f0c6c8',
      bowlTrim: '#fff7ea',
      favorites: ['cheese', 'sausage', 'rainbow', 'honey'],
      dislikesHot: true,
      wantsHearty: false
    },
    hedgehog: {
      species: 'hedgehog',
      scarfColor: '#9c7cc4',
      scarfAccent: '#f5e4ff',
      scarfPattern: 'dot',
      bowlColor: '#c9a679',
      bowlTrim: '#f5e8cf',
      favorites: ['mushroom', 'carrot', 'broccoli', 'moonleaf', 'rainbow'],
      dislikesHot: false,
      wantsHearty: true
    }
  };

  const LANTERN_SPECS = [
    { x: 52, y: 108, len: 26, kind: 'bulb', scale: 0.78, side: 'left' },
    { x: 150, y: 112, len: 42, kind: 'paper', scale: 1.15, side: 'left' },
    { x: 248, y: 74, len: 22, kind: 'bulb', scale: 0.72, side: 'left' },
    { x: 332, y: 80, len: 30, kind: 'iron_small', scale: 0.85, side: 'left' },
    { x: 1006, y: 76, len: 36, kind: 'cylinder', scale: 0.96, side: 'right' },
    { x: 1080, y: 72, len: 22, kind: 'bulb', scale: 0.74, side: 'right' },
    { x: 1128, y: 152, len: 62, kind: 'oil', scale: 1.18, side: 'right' }
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  // Pure smooth color lerp (safe for per-frame diffusion without saturation runaway)
  function mixColor(base, target, amount) {
    const t = clamp(amount, 0, 1);
    return {
      r: lerp(base.r, target.r, t),
      g: lerp(base.g, target.g, t),
      b: lerp(base.b, target.b, t)
    };
  }

  // One-shot appetizing pigment blend when a new ingredient enters the broth
  function blendPigment(base, add, amount) {
    const t = clamp(amount, 0, 1);
    let r = lerp(base.r, add.r, t);
    let g = lerp(base.g, add.g, t);
    let b = lerp(base.b, add.b, t);
    // Keep broth rich, warm, and natural — never neon-clipped, never muddy gray
    const avg = (r + g + b) / 3;
    const boost = 1.04;
    r = clamp(avg + (r - avg) * boost, 52, 232);
    g = clamp(avg + (g - avg) * boost, 48, 224);
    b = clamp(avg + (b - avg) * boost, 44, 218);
    return { r, g, b };
  }

  class MagicSoupSim {
    constructor(sound) {
      this.sound = sound;
      this.time = 0;
      this.idleSeconds = 0;
      this.timeOfDay = 0.16; // Starts warm golden sunlit forest like concept art
      this.wind = 0;
      this.windTarget = 0;
      this.windTimer = 8;

      // Soup state — starts as a warm savory golden-herb forest broth (matching concept art's rich depth!)
      this.soup = {
        color: { r: 162, g: 138, b: 92 },
        targetColor: { r: 162, g: 138, b: 92 },
        fillLevel: 0.34,
        thickness: 0.16,
        cheeseMelt: 0,
        spiceEnergy: 0,
        rainbowPower: 0.08, // faint magical sheen at start, blossoms brightly as you cook!
        heat: 0.5,
        swirlVel: 0.24,
        swirlPhase: 0,
        stirProgress: 0.45,
        totalAdded: 0,
        distinctKinds: new Set(),
        flavorCounts: {},
        chunks: [],
        ribbons: [],
        ripples: [],
        bubbles: [],
        steam: []
      };

      // Seed 3 initial gentle floating starter bits (like a young simmering herb broth ready to blossom)
      this._seedStarterSoup();

      // Cauldron persistent accumulation
      this.cauldron = {
        simmerRings: [
          { yOffset: 10, color: { r: 214, g: 184, b: 112 }, alpha: 0.22 }
        ],
        drips: [],
        stains: [],
        runeGlow: 0.22,
        runePulse: 0,
        mossBloom: 0.15,
        simmerAccum: 0
      };

      // Campfire state
      this.fire = {
        intensity: 0.52,
        targetIntensity: 0.52,
        sparks: [],
        flames: []
      };
      for (let i = 0; i < 14; i++) {
        this.fire.flames.push({
          xOff: rand(-82, 82),
          phase: rand(0, Math.PI * 2),
          speed: rand(4.5, 8.2),
          height: rand(34, 62),
          width: rand(16, 30)
        });
      }

      // Ingredient station visual states (bounce/rustle when picked)
      this.stations = INGREDIENTS.map((spec) => ({
        ...spec,
        bounce: 0,
        regrow: 1,
        hover: 0
      }));

      // Active thrown/hopping ingredients in flight (from tap or release)
      this.flyingItems = [];

      // Dragged item state (ingredient or ladle)
      this.drag = null;

      // Wooden ladle state
      this.ladle = {
        restX: 848,
        restY: 248,
        x: 848,
        y: 248,
        vx: 0,
        vy: 0,
        angle: -0.58,
        inSoup: false,
        dragging: false,
        scoop: null, // { color, thickness, cheeseMelt, spiceEnergy, rainbowPower, heat, stirProgress, chunkCount, garnish, flavorCounts }
        pourTarget: null, // guest seat index
        autoPourTimer: 0,
        pourStreams: [],
        cheeseStrand: { active: false, anchorX: 600, anchorY: 270, stretch: 0, alpha: 0 }
      };

      // Hanging lanterns with pendulum physics
      this.lanterns = LANTERN_SPECS.map((spec, idx) => ({
        ...spec,
        index: idx,
        angle: rand(-0.04, 0.04),
        angVel: rand(-0.08, 0.08),
        glowBoost: 0
      }));

      // Animal guests (3 seats)
      this.guests = [
        this._createGuest('bunny', 0, false),
        this._createGuest('bear', 1, false),
        this._createGuest('fox', 2, false)
      ];
      this.guestSwapTimer = 34;

      // Persistent served bowls lined up along foreground mossy stones & folded cloth
      this.servedBowls = [];
      this.totalServed = 0;

      // World particles & autonomous events
      this.fireflies = [];
      for (let i = 0; i < 38; i++) {
        this.fireflies.push(this._makeFirefly());
      }
      this.sparkles = [];
      this.leaves = [];
      this.floatingBubbles = [];
      this.butterflies = [];
      this.butterflyTimer = 9;
      this.giantBubbleTimer = 11;
      this.breezeTimer = 14;
      this.synergyFlash = 0;
      this.lastSynergy = null;

      // Pointer tracking for animal eye-gaze
      this.gaze = { x: WORLD.POT_CX, y: WORLD.POT_RIM_Y, active: false };
    }

    _seedStarterSoup() {
      // A few light starter herb/veggie morsels so soup already feels alive on frame 1,
      // yet clearly has huge room to grow richer and more colorful as the player plays!
      const starters = [
        { id: 'carrot', r: 0.62, angle: 0.5, color: { r: 242, g: 126, b: 46 }, accent: { r: 255, g: 186, b: 96 } },
        { id: 'broccoli', r: 0.58, angle: 2.6, color: { r: 78, g: 168, b: 74 }, accent: { r: 146, g: 214, b: 104 } },
        { id: 'potato', r: 0.48, angle: 4.5, color: { r: 246, g: 214, b: 108 }, accent: { r: 255, g: 242, b: 186 } }
      ];
      starters.forEach((s) => {
        this.soup.chunks.push({
          id: s.id,
          r: s.r,
          angle: s.angle,
          vr: 0,
          depth: 0.16,
          vDepth: 0,
          rot: rand(0, Math.PI * 2),
          vRot: rand(-0.3, 0.3),
          scale: 0.88,
          age: 2,
          melt: 0,
          dissolve: 0,
          color: { ...s.color },
          accent: { ...s.accent },
          pigmentLeft: 0.2
        });
      });

      // Soft warm starting swirl ribbons
      for (let i = 0; i < 6; i++) {
        this.soup.ribbons.push({
          angle: (i / 6) * Math.PI * 2,
          radius: rand(0.18, 0.78),
          length: rand(0.7, 1.4),
          width: rand(7, 15),
          color: i % 2 === 0 ? { r: 248, g: 226, b: 158 } : { r: 196, g: 216, b: 146 },
          alpha: 0.32,
          life: 1,
          rainbow: false
        });
      }
    }

    _makeFirefly(x, y, burst = false) {
      return {
        x: x !== undefined ? x : rand(40, WORLD.W - 40),
        y: y !== undefined ? y : rand(40, WORLD.H - 120),
        vx: burst ? rand(-55, 55) : rand(-14, 14),
        vy: burst ? rand(-35, 35) : rand(-12, 12),
        phase: rand(0, Math.PI * 2),
        size: rand(2.2, 5.2),
        hue: Math.random() < 0.18 ? 'mint' : 'gold',
        life: burst ? rand(3.5, 6.5) : 9999
      };
    }

    _createGuest(species, seatIndex, walkingIn) {
      const seat = SEATS[seatIndex];
      const profile = SPECIES_PROFILES[species];
      return {
        seatIndex,
        species,
        profile,
        x: walkingIn ? seat.entryX : seat.x,
        y: seat.y,
        targetX: seat.x,
        targetY: seat.y,
        facing: seat.facing,
        state: walkingIn ? 'entering' : 'waiting',
        stateTimer: 0,
        walkPhase: rand(0, Math.PI * 2),
        breathPhase: rand(0, Math.PI * 2),
        blinkTimer: rand(2.0, 5.5),
        blinkProgress: 0,
        earWiggle: 0,
        tailWag: 0,
        headTilt: 0,
        hopY: 0,
        emotion: 'neutral', // neutral, eager, joy, satisfied, hot, pout, awe, surprised, sleepy
        emotionTimer: 0,
        emotionParticles: [],
        bowlFill: 0,
        bowlSoup: null,
        bowlSteamTimer: 0,
        servedCount: 0,
        coolPuffs: 0,
        petBounce: 0
      };
    }

    getSoupCenterY() {
      return WORLD.POT_RIM_Y + 14 - this.soup.fillLevel * 18;
    }

    isPointInSoup(x, y, margin = 0) {
      const cy = this.getSoupCenterY();
      const dx = (x - WORLD.POT_CX) / (WORLD.SOUP_RX + margin);
      const dy = (y - cy) / (WORLD.SOUP_RY + margin);
      return dx * dx + dy * dy <= 1;
    }

    soupPolarToScreen(r, angle) {
      const cy = this.getSoupCenterY();
      return {
        x: WORLD.POT_CX + Math.cos(angle) * r * (WORLD.SOUP_RX - 22),
        y: cy + Math.sin(angle) * r * (WORLD.SOUP_RY - 14)
      };
    }

    screenToSoupPolar(x, y) {
      const cy = this.getSoupCenterY();
      const nx = (x - WORLD.POT_CX) / (WORLD.SOUP_RX - 22);
      const ny = (y - cy) / (WORLD.SOUP_RY - 14);
      return {
        r: Math.min(0.95, Math.hypot(nx, ny)),
        angle: Math.atan2(ny, nx)
      };
    }

    markInteraction(x, y) {
      this.idleSeconds = 0;
      if (x !== undefined && y !== undefined) {
        this.gaze.x = x;
        this.gaze.y = y;
        this.gaze.active = true;
      }
    }

    // Drop an ingredient physically into the cauldron at world coordinates (x, y)
    addIngredientToSoup(spec, dropX, dropY) {
      const soup = this.soup;
      const polar = this.screenToSoupPolar(dropX, dropY);
      const r = clamp(polar.r, 0.08, 0.84);
      const angle = polar.angle;
      const pos = this.soupPolarToScreen(r, angle);

      soup.totalAdded += 1;
      soup.distinctKinds.add(spec.id);
      soup.flavorCounts[spec.id] = (soup.flavorCounts[spec.id] || 0) + 1;

      // Soup fills & thickens
      soup.fillLevel = clamp(soup.fillLevel + 0.048, 0.25, 1.0);
      soup.thickness = clamp(soup.thickness + (spec.thick || 0.08), 0.14, 1.0);

      // Dropping a fresh ingredient temporarily lowers stirProgress slightly so unmixed vs mixed contrast is visible!
      soup.stirProgress = clamp(soup.stirProgress - 0.16, 0.08, 1.0);

      // Update target soup color with appetizing pigment blend
      const pigmentWeight = spec.id === 'rainbow' ? 0.26 : 0.22;
      soup.targetColor = blendPigment(soup.targetColor, spec.color, pigmentWeight);
      // Immediate partial tint on splash
      soup.color = blendPigment(soup.color, spec.color, pigmentWeight * 0.32);

      // Special ingredient effects
      if (spec.id === 'cheese') {
        soup.cheeseMelt = clamp(soup.cheeseMelt + 0.34, 0, 1);
      } else if (spec.id === 'spice') {
        soup.spiceEnergy = clamp(soup.spiceEnergy + 0.38, 0, 1);
        soup.heat = clamp(soup.heat + 0.14, 0.35, 1.0);
        this.fire.targetIntensity = clamp(this.fire.targetIntensity + 0.12, 0.35, 1.0);
      } else if (spec.id === 'rainbow' || spec.id === 'moonleaf') {
        soup.rainbowPower = clamp(soup.rainbowPower + (spec.id === 'rainbow' ? 0.42 : 0.28), 0, 1);
        this.cauldron.runePulse = 1.0;
        this._spawnSparkleBurst(pos.x, pos.y, 18, true);
      } else if (spec.id === 'honey') {
        soup.cheeseMelt = clamp(soup.cheeseMelt + 0.18, 0, 1);
        soup.rainbowPower = clamp(soup.rainbowPower + 0.15, 0, 1);
        this._spawnSparkleBurst(pos.x, pos.y, 14, false);
      }

      // Synergy combos! (Reward experimentation!)
      this._checkSynergies(pos.x, pos.y);

      // Spawn the physical floating/melting chunk
      soup.chunks.push({
        id: spec.id,
        r,
        angle,
        vr: rand(-0.08, 0.08),
        depth: -0.85,
        vDepth: -1.8,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-1.5, 1.5),
        scale: rand(0.92, 1.12),
        age: 0,
        melt: 0,
        dissolve: 0,
        color: { ...spec.color },
        accent: { ...spec.accent },
        pigmentLeft: 1.0
      });

      // Keep chunks well-curated: oldest deeply-simmered chunk dissolves gently into broth glaze
      if (soup.chunks.length > 26) {
        const oldest = soup.chunks.shift();
        if (oldest) {
          this._bakeSimmerRing(oldest.color);
        }
      }

      // Spawn unmixed pigment swirl ribbons at impact point
      const ribbonCount = spec.id === 'rainbow' ? 7 : 3;
      for (let i = 0; i < ribbonCount; i++) {
        const rc =
          spec.id === 'rainbow'
            ? this._rainbowColorAt(i / ribbonCount)
            : i === 0
              ? { ...spec.color }
              : { ...spec.accent };
        soup.ribbons.push({
          angle: angle + rand(-0.5, 0.5) + i * 0.45,
          radius: clamp(r + rand(-0.14, 0.14), 0.1, 0.85),
          length: rand(0.55, 1.35),
          width: rand(10, 20),
          color: rc,
          alpha: 0.68,
          life: 1.0,
          rainbow: spec.id === 'rainbow'
        });
      }

      // Splash ripples & droplets
      soup.ripples.push({
        x: pos.x,
        y: pos.y,
        r: 8,
        maxR: 62 + soup.thickness * 18,
        alpha: 0.85,
        color: { ...spec.accent }
      });

      // Push nearby chunks outward gently
      for (const ch of soup.chunks) {
        const cp = this.soupPolarToScreen(ch.r, ch.angle);
        const dx = cp.x - pos.x;
        const dy = cp.y - pos.y;
        const d = Math.hypot(dx, dy);
        if (d > 2 && d < 95) {
          ch.vr += ((1 - d / 95) * 0.25) * (ch.r > r ? 1 : -1);
          ch.vDepth -= 0.45 * (1 - d / 95);
        }
      }

      // Spawn flying splash droplets — some land on the cauldron rim and drip down the outside!
      for (let i = 0; i < 6; i++) {
        this._spawnSparkle(pos.x + rand(-18, 18), pos.y - rand(4, 18), spec.color, true);
      }
      if (Math.random() < 0.72) {
        this._spawnCauldronDrip(
          clamp(pos.x + rand(-60, 60), WORLD.POT_CX - 250, WORLD.POT_CX + 250),
          spec.color
        );
      }

      // Bake a subtle inner simmer ring every couple of ingredients
      if (soup.totalAdded % 2 === 0) {
        this._bakeSimmerRing(soup.color);
      }
      this.cauldron.mossBloom = clamp(this.cauldron.mossBloom + 0.055, 0, 1);
      this.cauldron.runeGlow = clamp(this.cauldron.runeGlow + 0.045, 0.2, 1);

      // Animals react with curiosity/excitement to the drop!
      for (const g of this.guests) {
        if (g.state === 'waiting') {
          g.earWiggle = 1.0;
          if (g.profile.favorites.includes(spec.id)) {
            g.hopY = -12;
            g.tailWag = 1.2;
          }
        }
      }

      this.sound.playPlop(soup.thickness, spec.id);
    }

    _checkSynergies(x, y) {
      const s = this.soup;
      const fc = s.flavorCounts;
      // 1. Rainbow Vortex Unlock (4+ distinct colors or rainbow berry + stirred)
      if ((s.distinctKinds.size >= 4 && s.rainbowPower < 0.55) || (fc.rainbow >= 1 && s.distinctKinds.size >= 3)) {
        s.rainbowPower = clamp(s.rainbowPower + 0.22, 0, 1);
      }
      // 2. Cheesy Spice Lava Fondue
      if (fc.cheese >= 1 && fc.spice >= 1 && this.lastSynergy !== 'fondue') {
        this.lastSynergy = 'fondue';
        this.synergyFlash = 1.0;
        this.cauldron.runePulse = 1.0;
        this._spawnSparkleBurst(x, y, 20, false);
        this.sound.playMagicShimmer(0.85);
      }
      // 3. Forest Feast (5+ ingredients)
      if (s.totalAdded === 5 || s.totalAdded === 10) {
        this.synergyFlash = 1.0;
        this.cauldron.runePulse = 1.0;
        this._spawnSparkleBurst(WORLD.POT_CX, this.getSoupCenterY(), 24, true);
        this.sound.playMagicShimmer(1.0);
        // Celebrate with firefly surge
        for (let i = 0; i < 6; i++) {
          this.fireflies.push(this._makeFirefly(WORLD.POT_CX + rand(-180, 180), WORLD.POT_RIM_Y + rand(-40, 40), true));
        }
      }
    }

    _bakeSimmerRing(color) {
      const rings = this.cauldron.simmerRings;
      const yOffset = clamp(4 + (1 - this.soup.fillLevel) * 26 + rand(-3, 3), 2, 34);
      rings.push({
        yOffset,
        color: { r: Math.round(color.r), g: Math.round(color.g), b: Math.round(color.b) },
        alpha: 0.34
      });
      if (rings.length > 16) rings.shift();
    }

    _spawnCauldronDrip(x, color) {
      const dx = (x - WORLD.POT_CX) / WORLD.POT_OUTER_RX;
      const clampedDx = clamp(dx, -0.82, 0.82);
      const rimY = WORLD.POT_RIM_Y + Math.sqrt(Math.max(0.05, 1 - clampedDx * clampedDx)) * WORLD.POT_OUTER_RY;
      this.cauldron.drips.push({
        x: WORLD.POT_CX + clampedDx * WORLD.POT_OUTER_RX,
        startY: rimY - 2,
        y: rimY - 2,
        vy: rand(14, 28),
        maxDist: rand(34, 98),
        color: { ...color },
        radius: rand(3.5, 6.2),
        alpha: 0.88
      });
      if (this.cauldron.drips.length > 18) this.cauldron.drips.shift();
    }

    _spawnSparkle(x, y, color, isDrop = false) {
      this.sparkles.push({
        x,
        y,
        vx: rand(-55, 55),
        vy: isDrop ? rand(-115, -55) : rand(-65, -18),
        gravity: isDrop ? 280 : -12,
        size: isDrop ? rand(2.5, 5) : rand(3, 7),
        color: color || { r: 255, g: 238, b: 158 },
        alpha: 1,
        life: rand(0.6, 1.35),
        maxLife: 1.35,
        isDrop,
        twinkle: rand(0, Math.PI * 2)
      });
    }

    _spawnSparkleBurst(x, y, count, rainbow = false) {
      for (let i = 0; i < count; i++) {
        const col = rainbow ? this._rainbowColorAt(i / count) : { r: 255, g: 236, b: 148 };
        this._spawnSparkle(x + rand(-24, 24), y + rand(-18, 12), col, false);
      }
    }

    _rainbowColorAt(t) {
      const palette = [
        { r: 255, g: 142, b: 148 }, // rose peach
        { r: 255, g: 204, b: 102 }, // warm gold
        { r: 232, g: 244, b: 132 }, // lemon cream
        { r: 128, g: 224, b: 168 }, // mint
        { r: 122, g: 206, b: 248 }, // sky cyan
        { r: 186, g: 152, b: 248 }, // lavender
        { r: 248, g: 162, b: 214 }  // blossom pink
      ];
      const idx = ((t % 1) + 1) % 1 * palette.length;
      const i0 = Math.floor(idx) % palette.length;
      const i1 = (i0 + 1) % palette.length;
      const f = idx - Math.floor(idx);
      return {
        r: lerp(palette[i0].r, palette[i1].r, f),
        g: lerp(palette[i0].g, palette[i1].g, f),
        b: lerp(palette[i0].b, palette[i1].b, f)
      };
    }

    // Tap actions
    tapIngredientStation(station) {
      station.bounce = 1.0;
      station.regrow = 0.2;
      const targetX = WORLD.POT_CX + rand(-165, 165);
      const targetY = this.getSoupCenterY() + rand(-42, 42);
      this.flyingItems.push({
        spec: station,
        startX: station.x,
        startY: station.y,
        x: station.x,
        y: station.y,
        targetX,
        targetY,
        t: 0,
        dur: 0.56,
        arcHeight: rand(145, 195),
        rot: 0,
        vRot: rand(-5, 5)
      });
      this.sound.playPickup(0.95 + Math.random() * 0.25);
    }

    tapCampfire() {
      // Cycles cozy -> lively -> roaring golden embers (never dangerous!)
      if (this.fire.targetIntensity < 0.65) {
        this.fire.targetIntensity = 0.78;
      } else if (this.fire.targetIntensity < 0.92) {
        this.fire.targetIntensity = 1.0;
      } else {
        this.fire.targetIntensity = 0.54;
      }
      this.soup.heat = clamp(this.soup.heat + 0.16, 0.4, 1.0);
      for (let i = 0; i < 16; i++) {
        this.fire.sparks.push({
          x: WORLD.FIRE_CX + rand(-75, 75),
          y: WORLD.FIRE_CY + rand(-12, 10),
          vx: rand(-45, 45),
          vy: rand(-130, -55),
          size: rand(2.2, 5.2),
          alpha: 1,
          life: rand(0.9, 1.9)
        });
      }
      this.sound.playFireStoke(this.fire.targetIntensity);
    }

    tapLantern(lantern) {
      lantern.angVel += (Math.random() < 0.5 ? 1 : -1) * rand(2.6, 3.8);
      lantern.glowBoost = 1.0;
      for (let i = 0; i < 5; i++) {
        this.fireflies.push(this._makeFirefly(lantern.x, lantern.y + lantern.len, true));
      }
      if (this.fireflies.length > 62) {
        this.fireflies.splice(0, this.fireflies.length - 62);
      }
      this._spawnSparkleBurst(lantern.x, lantern.y + lantern.len, 8, false);
      this.sound.playLanternChime(lantern.index);
    }

    tapSoup(x, y) {
      const soup = this.soup;
      // Pop nearby bubbles and create playful splash ripples!
      let popped = false;
      for (let i = soup.bubbles.length - 1; i >= 0; i--) {
        const b = soup.bubbles[i];
        if (Math.hypot(b.x - x, b.y - y) < b.r + 36) {
          this._popBubble(b, true);
          soup.bubbles.splice(i, 1);
          popped = true;
        }
      }
      soup.ripples.push({
        x,
        y,
        r: 6,
        maxR: 72,
        alpha: 0.9,
        color: { r: 255, g: 248, b: 224 }
      });
      // Nudge swirl & push chunks gently
      soup.swirlVel += (x < WORLD.POT_CX ? -0.35 : 0.35);
      for (const ch of soup.chunks) {
        const cp = this.soupPolarToScreen(ch.r, ch.angle);
        const d = Math.hypot(cp.x - x, cp.y - y);
        if (d < 85) {
          ch.vDepth -= 0.7;
          ch.vRot += rand(-2, 2);
        }
      }
      this._spawnSparkle(x, y - 6, soup.color, true);
      if (!popped) {
        this.sound.playBubble(1.1, 60, false);
      }
    }

    tapCauldronBody(x, y) {
      this.cauldron.runePulse = 1.0;
      this.soup.swirlVel += 0.45;
      this._spawnSparkleBurst(x, y, 10, this.soup.rainbowPower > 0.35);
      this.sound.playCauldronBell();
    }

    tapGuest(guest) {
      guest.petBounce = 1.0;
      guest.earWiggle = 1.0;
      guest.tailWag = 1.0;
      if (guest.bowlFill > 0.3 && guest.bowlSoup) {
        // Re-taste or blow on hot soup when tapped!
        this._triggerGuestReaction(guest, guest.bowlSoup);
      } else {
        guest.hopY = -14;
        guest.emotion = 'joy';
        guest.emotionTimer = 2.0;
        this._spawnGuestParticle(guest, 'heart');
        this.sound.playAnimalVoice(guest.species, 'greet');
      }
    }

    tapFloatingBubble(idx) {
      const fb = this.floatingBubbles[idx];
      if (!fb) return;
      this._spawnSparkleBurst(fb.x, fb.y, 12, true);
      this.floatingBubbles.splice(idx, 1);
      this.sound.playBubble(1.3, 180, false);
    }

    tapButterfly(idx) {
      const bf = this.butterflies[idx];
      if (!bf) return;
      this._spawnSparkleBurst(bf.x, bf.y, 14, true);
      this.sound.playMagicShimmer(0.75);
      if (bf.carrying) {
        const bonus = BONUS_INGREDIENTS[bf.carrying];
        bf.carrying = null;
        this.flyingItems.push({
          spec: bonus,
          startX: bf.x,
          startY: bf.y,
          x: bf.x,
          y: bf.y,
          targetX: WORLD.POT_CX + rand(-110, 110),
          targetY: this.getSoupCenterY() + rand(-28, 28),
          t: 0,
          dur: 0.72,
          arcHeight: 70,
          rot: 0,
          vRot: 3
        });
      }
      bf.boost = 1.2;
    }

    // Ladle stirring & scooping called during pointer drag
    moveLadleTo(x, y, dt) {
      const ladle = this.ladle;
      const prevX = ladle.x;
      const prevY = ladle.y;
      const dx = x - prevX;
      const dy = y - prevY;
      ladle.vx = dt > 0 ? dx / dt : 0;
      ladle.vy = dt > 0 ? dy / dt : 0;
      ladle.x = x;
      ladle.y = y;

      const wasInSoup = ladle.inSoup;
      const nowInSoup = this.isPointInSoup(x, y, 16);
      ladle.inSoup = nowInSoup;

      if (nowInSoup) {
        // Stirring physics!
        const cy = this.getSoupCenterY();
        const rx = x - WORLD.POT_CX;
        const ry = (y - cy) * (WORLD.SOUP_RX / WORLD.SOUP_RY);
        const speed = Math.hypot(dx, dy);

        // Cross product gives angular direction of stir
        const cross = rx * dy - ry * dx;
        const radius = Math.max(35, Math.hypot(rx, ry));
        const torque = (cross / (radius * 75));

        if (speed > 1.2) {
          this.soup.swirlVel = clamp(this.soup.swirlVel + torque * 0.65, -4.6, 4.6);
          // Stirring blends pigment colors & raises stirProgress!
          const stirStep = clamp(speed * 0.0028, 0, 0.08);
          this.soup.stirProgress = clamp(this.soup.stirProgress + stirStep, 0, 1);
          this.soup.color = mixColor(this.soup.color, this.soup.targetColor, stirStep * 1.4);

          // If multiple colors exist, stirring deepens rainbow swirl beauty
          if (this.soup.distinctKinds.size >= 3) {
            this.soup.rainbowPower = clamp(this.soup.rainbowPower + stirStep * 0.25, 0, 1);
          }

          // Wake swirl ribbon trailing behind the ladle!
          if (Math.random() < 0.45) {
            const pol = this.screenToSoupPolar(x, y);
            const isRainbow = this.soup.rainbowPower > 0.25 && Math.random() < this.soup.rainbowPower;
            const ribColor = isRainbow
              ? this._rainbowColorAt((this.time * 0.4 + pol.angle / (Math.PI * 2)) % 1)
              : {
                  r: clamp(this.soup.color.r + 36, 0, 255),
                  g: clamp(this.soup.color.g + 32, 0, 255),
                  b: clamp(this.soup.color.b + 28, 0, 255)
                };
            this.soup.ribbons.push({
              angle: pol.angle,
              radius: clamp(pol.r, 0.08, 0.88),
              length: rand(0.8, 1.8),
              width: rand(7, 16),
              color: ribColor,
              alpha: 0.52,
              life: 1.0,
              rainbow: isRainbow
            });
          }

          // Push nearby chunks with ladle
          for (const ch of this.soup.chunks) {
            const cp = this.soupPolarToScreen(ch.r, ch.angle);
            const dist = Math.hypot(cp.x - x, cp.y - y);
            if (dist < 62) {
              ch.angle += (torque * 0.16) + rand(-0.04, 0.04);
              ch.vRot += torque * 1.5;
              ch.r = clamp(ch.r + rand(-0.025, 0.025), 0.12, 0.85);
            }
          }

          this.sound.playStir(speed / 12, this.soup.thickness);
        }

        // Constantly refresh ladle scoop while dipped in soup!
        ladle.scoop = this._captureSoupScoop();
        ladle.cheeseStrand.active = false;
        ladle.cheeseStrand.alpha = 0;
        ladle.pourTarget = null;
      } else {
        // Just lifted out of the soup!
        if (wasInSoup) {
          ladle.scoop = this._captureSoupScoop();
          this.soup.fillLevel = clamp(this.soup.fillLevel - 0.025, 0.22, 1.0);
          if (this.soup.cheeseMelt > 0.14) {
            ladle.cheeseStrand.active = true;
            ladle.cheeseStrand.anchorX = clamp(prevX, WORLD.POT_CX - 200, WORLD.POT_CX + 200);
            ladle.cheeseStrand.anchorY = clamp(prevY, this.getSoupCenterY() - 55, this.getSoupCenterY() + 55);
            ladle.cheeseStrand.alpha = 1.0;
            this.sound.playCheeseStretch(this.soup.cheeseMelt);
          }
        }

        // Update stretchy golden cheese strand
        if (ladle.cheeseStrand.active) {
          const dist = Math.hypot(ladle.x - ladle.cheeseStrand.anchorX, ladle.y - ladle.cheeseStrand.anchorY);
          ladle.cheeseStrand.stretch = dist;
          if (dist > 225) {
            ladle.cheeseStrand.active = false;
            this._spawnSparkle(ladle.x, ladle.y + 12, { r: 252, g: 214, b: 86 }, true);
          }
        }

        // Check if ladle is hovering over any animal guest or their bowl to pour!
        ladle.pourTarget = null;
        if (ladle.scoop) {
          for (const g of this.guests) {
            if (g.state === 'entering' || g.state === 'leaving') continue;
            const bx = g.x + g.profile.bowlDx * 0 + SEATS[g.seatIndex].bowlDx;
            const by = g.y + SEATS[g.seatIndex].bowlDy;
            const distBowl = Math.hypot(ladle.x - bx, ladle.y - (by - 45));
            const distBody = Math.hypot(ladle.x - g.x, ladle.y - (g.y - 35));
            if (distBowl < 105 || distBody < 98) {
              ladle.pourTarget = g.seatIndex;
              break;
            }
          }
        }
      }
    }

    _captureSoupScoop() {
      const s = this.soup;
      const garnish = [];
      for (let i = s.chunks.length - 1; i >= 0 && garnish.length < 3; i--) {
        garnish.push({ id: s.chunks[i].id, color: { ...s.chunks[i].color } });
      }
      return {
        color: { ...s.color },
        thickness: s.thickness,
        cheeseMelt: s.cheeseMelt,
        spiceEnergy: s.spiceEnergy,
        rainbowPower: s.rainbowPower,
        heat: s.heat,
        stirProgress: s.stirProgress,
        totalAdded: s.totalAdded,
        distinctCount: s.distinctKinds.size,
        chunkCount: s.chunks.length,
        garnish,
        flavorCounts: { ...s.flavorCounts }
      };
    }

    releaseLadle() {
      const ladle = this.ladle;
      ladle.dragging = false;
      // If released near a guest while carrying soup, keep pouring cleanly until full!
      if (ladle.pourTarget !== null && ladle.scoop) {
        ladle.autoPourTimer = 0.85;
      } else {
        ladle.pourTarget = null;
      }
    }

    _triggerGuestReaction(guest, soup) {
      const profile = guest.profile;
      const isHot = soup.heat > 0.78 || soup.spiceEnergy > 0.62;
      const isEmptyOrRaw = soup.totalAdded === 0 || (soup.stirProgress < 0.25 && soup.totalAdded <= 1);
      const isRainbowMagic = soup.rainbowPower > 0.45;
      const hasFavorite = profile.favorites.some((fav) => (soup.flavorCounts[fav] || 0) > 0);
      const isHearty = soup.chunkCount >= 6 || soup.thickness > 0.45;

      let emotion = 'joy';
      if (isEmptyOrRaw && (profile.wantsHearty || Math.random() < 0.72)) {
        // Cute grumpy pout if served unseasoned / unmixed water!
        emotion = 'pout';
      } else if (isHot && (profile.dislikesHot || Math.random() < 0.65)) {
        // "Atsui atsui!" fanning paws & blowing cool air puffs!
        emotion = 'hot';
        guest.coolPuffs = 4;
      } else if (isRainbowMagic && Math.random() < 0.65) {
        // Deeply moved / enchanted awe with shimmering happy tears!
        emotion = 'awe';
      } else if (soup.spiceEnergy > 0.32 && !profile.dislikesHot) {
        // Playful surprised bubbly joy!
        emotion = 'surprised';
      } else if (isHearty && (profile.wantsHearty || Math.random() < 0.55)) {
        // Warm tummy-rubbing deeply satisfied!
        emotion = 'satisfied';
      } else if (hasFavorite || soup.totalAdded >= 2) {
        emotion = 'joy';
      } else {
        emotion = 'satisfied';
      }

      guest.state = 'reacting';
      guest.stateTimer = 0;
      guest.emotion = emotion;
      guest.emotionTimer = emotion === 'hot' ? 4.6 : 4.2;
      guest.servedCount += 1;

      if (emotion === 'joy' || emotion === 'surprised') {
        guest.hopY = -22;
        guest.earWiggle = 1.2;
        guest.tailWag = 1.5;
        this._spawnGuestParticle(guest, 'star');
        this._spawnGuestParticle(guest, 'music');
      } else if (emotion === 'satisfied') {
        guest.tailWag = 1.0;
        this._spawnGuestParticle(guest, 'heart');
      } else if (emotion === 'awe') {
        guest.earWiggle = 0.8;
        this._spawnGuestParticle(guest, 'star');
        this._spawnGuestParticle(guest, 'sparkle');
      } else if (emotion === 'hot') {
        guest.hopY = -10;
        guest.earWiggle = 1.4;
        this._spawnGuestParticle(guest, 'puff');
      } else if (emotion === 'pout') {
        guest.headTilt = -0.22 * guest.facing;
        this._spawnGuestParticle(guest, 'pout');
      }

      this.sound.playAnimalVoice(guest.species, emotion);
    }

    _spawnGuestParticle(guest, kind) {
      guest.emotionParticles.push({
        kind,
        x: guest.x + rand(-26, 26),
        y: guest.y - rand(68, 92),
        vx: kind === 'puff' ? guest.facing * rand(28, 52) : rand(-18, 18),
        vy: kind === 'puff' ? rand(-18, -4) : rand(-42, -22),
        size: rand(10, 16),
        alpha: 1,
        life: rand(1.1, 1.9),
        maxLife: 1.9,
        phase: rand(0, Math.PI * 2)
      });
    }

    _recordServedBowl(guest) {
      if (!guest.bowlSoup) return;
      this.totalServed += 1;
      const idx = this.servedBowls.length;
      // Neatly arrange miniature painted souvenir bowls along foreground mossy stones & beside folded cloth!
      const slotPositions = [
        { x: 560, y: 762 }, { x: 608, y: 766 }, { x: 656, y: 764 },
        { x: 704, y: 760 }, { x: 752, y: 756 }, { x: 800, y: 754 },
        { x: 848, y: 758 }, { x: 512, y: 768 }, { x: 468, y: 764 },
        { x: 292, y: 760 }, { x: 244, y: 764 }, { x: 896, y: 764 },
        { x: 632, y: 742 }, { x: 682, y: 740 }
      ];
      const slot = slotPositions[idx % slotPositions.length];
      const entry = {
        x: slot.x + rand(-4, 4),
        y: slot.y + rand(-3, 3),
        bowlColor: guest.profile.bowlColor,
        bowlTrim: guest.profile.bowlTrim,
        soupColor: { ...guest.bowlSoup.color },
        rainbowPower: guest.bowlSoup.rainbowPower,
        garnish: guest.bowlSoup.garnish.slice(0, 2),
        scale: 0,
        targetScale: 1
      };
      if (this.servedBowls.length < slotPositions.length) {
        this.servedBowls.push(entry);
      } else {
        this.servedBowls[idx % slotPositions.length] = entry;
      }
      this.cauldron.runeGlow = clamp(this.cauldron.runeGlow + 0.08, 0.2, 1);
      this.cauldron.mossBloom = clamp(this.cauldron.mossBloom + 0.08, 0, 1);
    }

    _popBubble(b, byPlayer) {
      this.soup.ripples.push({
        x: b.x,
        y: b.y,
        r: b.r * 0.7,
        maxR: b.r * 3.1 + 12,
        alpha: 0.72,
        color: { r: 255, g: 248, b: 224 }
      });
      if (byPlayer || b.r > 12) {
        this._spawnSparkle(b.x, b.y - 4, this.soup.color, true);
      }
      if (byPlayer || Math.random() < 0.28) {
        this.sound.playBubble(b.r / 12, byPlayer ? 90 : 0, !byPlayer);
      }
    }

    // Main continuous update step (called every rAF with clamped dt)
    update(dt) {
      this.time += dt;
      this.idleSeconds += dt;
      this.timeOfDay = (this.timeOfDay + dt / 95) % 1;

      this._updateWindAndEvents(dt);
      this._updateFire(dt);
      this._updateSoup(dt);
      this._updateCauldron(dt);
      this._updateStationsAndFlights(dt);
      this._updateLadle(dt);
      this._updateLanterns(dt);
      this._updateGuests(dt);
      this._updateParticles(dt);

      this.sound.updateAmbient(this.soup.heat, Math.abs(this.soup.swirlVel), this.soup.thickness);
    }

    _updateWindAndEvents(dt) {
      // Gentle forest breeze gusts
      this.breezeTimer -= dt;
      if (this.breezeTimer <= 0) {
        this.windTarget = (Math.random() < 0.65 ? 1 : -1) * rand(0.45, 1.0);
        this.breezeTimer = rand(12, 22);
        // Spawn a cluster of drifting autumn leaves & petals!
        for (let i = 0; i < 6; i++) {
          this.leaves.push({
            x: this.windTarget > 0 ? rand(-40, 260) : rand(WORLD.W - 260, WORLD.W + 40),
            y: rand(-20, 220),
            vx: this.windTarget * rand(38, 80),
            vy: rand(18, 42),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-2.2, 2.2),
            phase: rand(0, Math.PI * 2),
            size: rand(7, 13),
            color: ['#d97b38', '#e8a842', '#7da852', '#c85e46', '#f2cad0'][Math.floor(Math.random() * 5)],
            life: rand(7, 13)
          });
        }
      }
      this.windTarget *= Math.pow(0.84, dt);
      this.wind = lerp(this.wind, this.windTarget, dt * 1.4);

      // Periodic glowing butterfly / moth bringing magical bonus drops!
      this.butterflyTimer -= dt;
      if (this.butterflyTimer <= 0 && this.butterflies.length < 2) {
        this.butterflyTimer = rand(15, 25);
        const fromLeft = Math.random() < 0.5;
        this.butterflies.push({
          x: fromLeft ? -40 : WORLD.W + 40,
          y: rand(100, 240),
          vx: (fromLeft ? 1 : -1) * rand(54, 78),
          baseY: rand(115, 225),
          phase: rand(0, Math.PI * 2),
          wingPhase: 0,
          color: Math.random() < 0.5 ? '#ffe68c' : '#a8e8f8',
          carrying: Math.random() < 0.5 ? 'honey' : 'moonleaf',
          droppedOverPot: false,
          boost: 0
        });
      }

      for (let i = this.butterflies.length - 1; i >= 0; i--) {
        const bf = this.butterflies[i];
        bf.phase += dt * 2.4;
        bf.wingPhase += dt * (15 + bf.boost * 10);
        bf.boost = Math.max(0, bf.boost - dt * 1.2);
        bf.x += bf.vx * (1 + bf.boost * 0.6) * dt;
        bf.y = bf.baseY + Math.sin(bf.phase) * 32 - bf.boost * 24;

        // When butterfly crosses above the cauldron, sprinkle magic sparkles (and occasionally drop its treat automatically!)
        if (!bf.droppedOverPot && Math.abs(bf.x - WORLD.POT_CX) < 55) {
          bf.droppedOverPot = true;
          this._spawnSparkleBurst(bf.x, bf.y + 10, 8, true);
          if (bf.carrying && this.idleSeconds > 10) {
            const bonus = BONUS_INGREDIENTS[bf.carrying];
            bf.carrying = null;
            this.flyingItems.push({
              spec: bonus,
              startX: bf.x,
              startY: bf.y,
              x: bf.x,
              y: bf.y,
              targetX: WORLD.POT_CX + rand(-90, 90),
              targetY: this.getSoupCenterY() + rand(-24, 24),
              t: 0,
              dur: 0.78,
              arcHeight: 40,
              rot: 0,
              vRot: 2.5
            });
          }
        }
        if (Math.random() < dt * 7) {
          this._spawnSparkle(bf.x, bf.y + 8, { r: 255, g: 242, b: 175 }, false);
        }
        if (bf.x < -90 || bf.x > WORLD.W + 90) {
          this.butterflies.splice(i, 1);
        }
      }

      // Giant iridescent floating soup bubble rising out of the pot!
      this.giantBubbleTimer -= dt;
      if (this.giantBubbleTimer <= 0 && this.floatingBubbles.length < 3) {
        this.giantBubbleTimer = rand(9, 17);
        this.floatingBubbles.push({
          x: WORLD.POT_CX + rand(-160, 160),
          y: this.getSoupCenterY() - 10,
          vx: rand(-12, 12),
          vy: rand(-26, -42),
          r: rand(15, 26),
          phase: rand(0, Math.PI * 2),
          color: { ...this.soup.color },
          life: rand(6.5, 11)
        });
      }
      for (let i = this.floatingBubbles.length - 1; i >= 0; i--) {
        const fb = this.floatingBubbles[i];
        fb.phase += dt * 2.5;
        fb.x += (fb.vx + Math.sin(fb.phase) * 18 + this.wind * 25) * dt;
        fb.y += fb.vy * dt;
        fb.life -= dt;
        if (fb.life <= 0 || fb.y < -40) {
          this._spawnSparkleBurst(fb.x, fb.y, 6, true);
          this.floatingBubbles.splice(i, 1);
        }
      }

      if (this.synergyFlash > 0) {
        this.synergyFlash = Math.max(0, this.synergyFlash - dt * 0.7);
      }
    }

    _updateFire(dt) {
      const f = this.fire;
      // Gently relax roaring fire back toward cozy medium-warm simmer over ~35s
      f.targetIntensity = lerp(f.targetIntensity, 0.54, dt * 0.025);
      f.intensity = lerp(f.intensity, f.targetIntensity, dt * 3.0);

      for (const fl of f.flames) {
        fl.phase += dt * fl.speed * (0.8 + f.intensity * 0.6);
      }

      // Emit rising campfire embers continuously
      if (Math.random() < dt * (5 + f.intensity * 10)) {
        f.sparks.push({
          x: WORLD.FIRE_CX + rand(-88, 88),
          y: WORLD.FIRE_CY + rand(-8, 12),
          vx: rand(-18, 18) + this.wind * 18,
          vy: rand(-78, -32) * (0.7 + f.intensity * 0.6),
          size: rand(1.8, 4.2),
          alpha: 0.95,
          life: rand(0.9, 2.2)
        });
      }
      for (let i = f.sparks.length - 1; i >= 0; i--) {
        const sp = f.sparks[i];
        sp.x += (sp.vx + Math.sin(this.time * 4 + i) * 14) * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        sp.alpha = clamp(sp.life, 0, 1);
        if (sp.life <= 0) f.sparks.splice(i, 1);
      }
    }

    _updateSoup(dt) {
      const s = this.soup;
      // Heat follows fire intensity
      s.heat = lerp(s.heat, clamp(0.32 + this.fire.intensity * 0.62 + s.spiceEnergy * 0.14, 0.35, 1.0), dt * 0.25);

      // Persistent gentle thermal swirl + viscous damping of player stirring
      const ambientSwirl = 0.22 + s.heat * 0.18 + s.rainbowPower * 0.18;
      const damp = 0.45 + s.thickness * 0.55;
      s.swirlVel = lerp(s.swirlVel, ambientSwirl, dt * damp * 0.45);
      s.swirlPhase += s.swirlVel * dt;

      // Slow natural diffusion of colors (faster when stirred!)
      const diffuseRate = 0.08 + s.stirProgress * 0.22;
      s.color = mixColor(s.color, s.targetColor, dt * diffuseRate);

      // Update floating, bobbing, melting & pigment-bleeding chunks
      for (let i = s.chunks.length - 1; i >= 0; i--) {
        const ch = s.chunks[i];
        ch.age += dt;
        // Orbit around the vortex (inner pieces spin slightly faster like real fluid!)
        const angSpeed = s.swirlVel * (0.34 + (1 - ch.r) * 0.42);
        ch.angle += angSpeed * dt;
        ch.r = clamp(ch.r + ch.vr * dt, 0.14, 0.85);
        ch.vr *= Math.pow(0.18, dt);

        // Buoyancy vertical bobbing
        const targetDepth = 0.14 + Math.sin(this.time * 2.2 + ch.angle * 2) * 0.06;
        ch.vDepth += (targetDepth - ch.depth) * 18 * dt;
        ch.vDepth *= Math.pow(0.08, dt);
        ch.depth = clamp(ch.depth + ch.vDepth * dt, -0.95, 0.42);
        ch.rot += ch.vRot * dt;
        ch.vRot *= Math.pow(0.35, dt);

        // Continuous pigment bleeding while simmering!
        if (ch.pigmentLeft > 0) {
          ch.pigmentLeft = Math.max(0, ch.pigmentLeft - dt * 0.14);
          if (Math.random() < dt * 1.4) {
            s.ribbons.push({
              angle: ch.angle,
              radius: ch.r,
              length: rand(0.35, 0.85),
              width: rand(6, 13),
              color: { ...ch.color },
              alpha: 0.34 * ch.pigmentLeft + 0.12,
              life: 1.0,
              rainbow: ch.id === 'rainbow'
            });
          }
        }

        // Melting & dissolving behaviors (liquid/decay realism!)
        if (ch.id === 'cheese') {
          ch.melt = clamp(ch.melt + dt * (0.07 + s.heat * 0.08), 0, 1);
          if (ch.melt >= 0.99 && ch.age > 14) {
            s.chunks.splice(i, 1);
            continue;
          }
        } else if (ch.id === 'spice' || ch.id === 'rainbow' || ch.id === 'honey') {
          ch.dissolve = clamp(ch.dissolve + dt * 0.11, 0, 1);
          if (ch.dissolve >= 0.99) {
            s.chunks.splice(i, 1);
            continue;
          }
        }
      }

      // Advect & fade swirl ribbons
      for (let i = s.ribbons.length - 1; i >= 0; i--) {
        const rb = s.ribbons[i];
        rb.angle += s.swirlVel * (0.45 + (1 - rb.radius) * 0.5) * dt;
        rb.length = Math.min(2.6, rb.length + Math.abs(s.swirlVel) * dt * 0.25);
        rb.life -= dt * (0.045 + s.stirProgress * 0.03);
        if (rb.life <= 0) s.ribbons.splice(i, 1);
      }
      if (s.ribbons.length > 42) s.ribbons.splice(0, s.ribbons.length - 42);

      // Keep shimmering rainbow ribbons replenished when rainbowPower > 0.22
      if (s.rainbowPower > 0.2 && s.ribbons.length < 18 && Math.random() < dt * 3.5) {
        s.ribbons.push({
          angle: rand(0, Math.PI * 2),
          radius: rand(0.14, 0.78),
          length: rand(0.8, 1.7),
          width: rand(7, 14),
          color: this._rainbowColorAt(Math.random()),
          alpha: 0.42 * s.rainbowPower,
          life: 1.0,
          rainbow: true
        });
      }

      // Simmering bubbles
      const bubbleRate = 2.8 + s.heat * 5.2 + s.spiceEnergy * 5.0;
      if (Math.random() < dt * bubbleRate && s.bubbles.length < 28) {
        const br = Math.sqrt(Math.random()) * 0.84;
        const ba = rand(0, Math.PI * 2);
        const bp = this.soupPolarToScreen(br, ba);
        const maxR = (7 + s.spiceEnergy * 9 + s.thickness * 4) * rand(0.65, 1.35);
        s.bubbles.push({
          x: bp.x,
          y: bp.y,
          polarR: br,
          polarA: ba,
          r: 2,
          maxR,
          growSpeed: (10 + s.heat * 10 - s.thickness * 5) * rand(0.8, 1.3),
          wobble: rand(0, Math.PI * 2)
        });
      }
      for (let i = s.bubbles.length - 1; i >= 0; i--) {
        const b = s.bubbles[i];
        b.polarA += s.swirlVel * 0.28 * dt;
        const bp = this.soupPolarToScreen(b.polarR, b.polarA);
        b.x = bp.x;
        b.y = bp.y;
        b.r += b.growSpeed * dt;
        b.wobble += dt * 8;
        if (b.r >= b.maxR) {
          this._popBubble(b, false);
          s.bubbles.splice(i, 1);
        }
      }

      // Expanding surface ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 48 * dt;
        rp.alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.85;
        if (rp.r >= rp.maxR) s.ripples.splice(i, 1);
      }

      // Billowing continuous steam plumes (tinted subtly by soup color & rainbow shimmer!)
      const steamRate = 5.5 + s.heat * 9.5;
      if (Math.random() < dt * steamRate && s.steam.length < 52) {
        const sx = WORLD.POT_CX + rand(-215, 215);
        const sy = this.getSoupCenterY() + rand(-48, 36);
        const tint = s.rainbowPower > 0.35 && Math.random() < 0.45
          ? this._rainbowColorAt(Math.random())
          : s.color;
        s.steam.push({
          x: sx,
          y: sy,
          vx: rand(-10, 10),
          vy: rand(-44, -24) * (0.75 + s.heat * 0.5),
          r: rand(16, 32),
          grow: rand(12, 24),
          alpha: 0,
          maxAlpha: rand(0.14, 0.28) * (0.7 + s.heat * 0.45),
          life: 0,
          maxLife: rand(3.2, 5.6),
          wobble: rand(0, Math.PI * 2),
          tint: {
            r: lerp(252, tint.r, 0.25),
            g: lerp(248, tint.g, 0.25),
            b: lerp(236, tint.b, 0.25)
          }
        });
      }
      for (let i = s.steam.length - 1; i >= 0; i--) {
        const st = s.steam[i];
        st.life += dt;
        st.wobble += dt * 1.4;
        st.x += (st.vx + Math.sin(st.wobble) * 14 + this.wind * 32) * dt;
        st.y += st.vy * dt;
        st.r += st.grow * dt;
        const p = st.life / st.maxLife;
        st.alpha = p < 0.2 ? (p / 0.2) * st.maxAlpha : (1 - (p - 0.2) / 0.8) * st.maxAlpha;
        if (st.life >= st.maxLife) s.steam.splice(i, 1);
      }

      // Slowly accumulate inner simmer patina as soup cooks over time
      this.cauldron.simmerAccum += dt * (0.5 + s.heat);
      if (this.cauldron.simmerAccum > 18) {
        this.cauldron.simmerAccum = 0;
        this._bakeSimmerRing(s.color);
      }
    }

    _updateCauldron(dt) {
      const c = this.cauldron;
      if (c.runePulse > 0) c.runePulse = Math.max(0, c.runePulse - dt * 0.9);

      // Update exterior wet drips sliding down the curved pot wall
      for (let i = c.drips.length - 1; i >= 0; i--) {
        const d = c.drips[i];
        const dist = d.y - d.startY;
        if (dist < d.maxDist) {
          d.y += d.vy * dt;
          d.vy = Math.max(4, d.vy * Math.pow(0.45, dt));
        } else {
          // Leave a soft dried patina stain on the pot!
          d.alpha -= dt * 0.08;
          if (d.alpha <= 0.24 && !d.baked) {
            d.baked = true;
            c.stains.push({
              x: d.x,
              startY: d.startY,
              endY: d.y,
              color: { ...d.color },
              alpha: 0.22
            });
            if (c.stains.length > 16) c.stains.shift();
          }
          if (d.alpha <= 0) c.drips.splice(i, 1);
        }
      }
    }

    _updateStationsAndFlights(dt) {
      for (const st of this.stations) {
        if (st.bounce > 0) st.bounce = Math.max(0, st.bounce - dt * 3.5);
        if (st.regrow < 1) st.regrow = Math.min(1, st.regrow + dt * 2.4);
      }
      for (let i = this.flyingItems.length - 1; i >= 0; i--) {
        const f = this.flyingItems[i];
        f.t += dt / f.dur;
        const p = clamp(f.t, 0, 1);
        f.x = lerp(f.startX, f.targetX, p);
        f.y = lerp(f.startY, f.targetY, p) - Math.sin(p * Math.PI) * f.arcHeight;
        f.rot += f.vRot * dt;
        if (Math.random() < dt * 18) {
          this._spawnSparkle(f.x, f.y, f.spec.accent || f.spec.color, false);
        }
        if (f.t >= 1) {
          this.addIngredientToSoup(f.spec, f.targetX, f.targetY);
          this.flyingItems.splice(i, 1);
        }
      }
    }

    _updateLadle(dt) {
      const ladle = this.ladle;

      // Active pouring (either while dragging over a guest or during auto-pour completion)
      if (ladle.pourTarget !== null && ladle.scoop) {
        const guest = this.guests[ladle.pourTarget];
        const seat = SEATS[ladle.pourTarget];
        const bx = guest.x + seat.bowlDx;
        const by = guest.y + seat.bowlDy;

        if (!ladle.dragging && ladle.autoPourTimer > 0) {
          ladle.autoPourTimer -= dt;
          // Hover neatly above the guest's bowl while pouring
          const targetX = bx + (seat.facing > 0 ? 18 : -18);
          const targetY = by - 78;
          ladle.x = lerp(ladle.x, targetX, dt * 8);
          ladle.y = lerp(ladle.y, targetY, dt * 8);
        }

        // Tilt ladle toward bowl
        const pourTilt = seat.facing > 0 ? -1.18 : 0.62;
        ladle.angle = lerp(ladle.angle, pourTilt, dt * 10);

        if (guest.state === 'waiting' || guest.state === 'savoring' || guest.state === 'reacting') {
          guest.state = 'receiving';
          guest.emotion = 'eager';
        }

        // Fill guest's bowl smoothly & spawn glossy pouring stream droplets!
        guest.bowlSoup = ladle.scoop;
        guest.bowlFill = clamp(guest.bowlFill + dt * 1.15, 0, 1);

        if (Math.random() < dt * 28) {
          ladle.pourStreams.push({
            x: ladle.x + (seat.facing > 0 ? -18 : 18) + rand(-3, 3),
            y: ladle.y + 8,
            targetX: bx + rand(-10, 10),
            targetY: by - 4,
            t: 0,
            color: { ...ladle.scoop.color },
            size: rand(3.5, 6.5) + ladle.scoop.thickness * 3
          });
        }
        this.sound.playPour(guest.bowlFill);

        if (guest.bowlFill >= 0.98) {
          this._triggerGuestReaction(guest, ladle.scoop);
          ladle.scoop = null;
          ladle.pourTarget = null;
          ladle.autoPourTimer = 0;
          this._spawnSparkleBurst(bx, by - 12, 10, guest.bowlSoup.rainbowPower > 0.35);
        } else if (!ladle.dragging && ladle.autoPourTimer <= 0) {
          if (guest.bowlFill > 0.35) {
            this._triggerGuestReaction(guest, ladle.scoop);
          }
          ladle.scoop = null;
          ladle.pourTarget = null;
        }
      } else if (!ladle.dragging) {
        // Glide smoothly back to resting spot on right cauldron rim
        ladle.x = lerp(ladle.x, ladle.restX, dt * 5.2);
        ladle.y = lerp(ladle.y, ladle.restY, dt * 5.2);
        const bobAngle = -0.58 + Math.sin(this.time * 1.8) * 0.035;
        ladle.angle = lerp(ladle.angle, bobAngle, dt * 5.2);
        ladle.inSoup = false;
        ladle.cheeseStrand.active = false;
        if (Math.hypot(ladle.x - ladle.restX, ladle.y - ladle.restY) < 25) {
          ladle.scoop = null;
        }
      } else {
        // Gentle tilt while being dragged
        const desiredAngle = ladle.inSoup ? -0.35 + clamp(ladle.vx * 0.0005, -0.25, 0.25) : -0.22;
        ladle.angle = lerp(ladle.angle, desiredAngle, dt * 8);
      }

      // Update pouring liquid stream droplets
      for (let i = ladle.pourStreams.length - 1; i >= 0; i--) {
        const ps = ladle.pourStreams[i];
        ps.t += dt * 4.4;
        if (ps.t >= 1) {
          ladle.pourStreams.splice(i, 1);
        }
      }
    }

    _updateLanterns(dt) {
      for (const l of this.lanterns) {
        // Damped harmonic pendulum driven by forest breeze
        const restAngle = this.wind * 0.26 + Math.sin(this.time * 0.9 + l.index * 1.3) * 0.025;
        const accel = -14.5 * (l.angle - restAngle) - 1.35 * l.angVel;
        l.angVel += accel * dt;
        l.angle = clamp(l.angle + l.angVel * dt, -0.75, 0.75);
        if (l.glowBoost > 0) l.glowBoost = Math.max(0, l.glowBoost - dt * 0.6);
      }
    }

    _updateGuests(dt) {
      // Periodic autonomous guest rotation (keeps the clearing lively & full of surprises!)
      this.guestSwapTimer -= dt;
      if (this.guestSwapTimer <= 0) {
        this.guestSwapTimer = rand(26, 38);
        // Pick a guest who is waiting or finished savoring to wave goodbye & invite a new forest friend!
        const candidates = this.guests.filter((g) => g.state === 'waiting' || g.state === 'savoring');
        if (candidates.length > 0) {
          const chosen = candidates[Math.floor(Math.random() * candidates.length)];
          if (chosen.bowlFill > 0.3 && chosen.bowlSoup) {
            this._recordServedBowl(chosen);
            chosen.bowlFill = 0;
            chosen.bowlSoup = null;
          }
          chosen.state = 'leaving';
          chosen.stateTimer = 0;
          chosen.emotion = 'joy';
          chosen.targetX = SEATS[chosen.seatIndex].entryX;
        }
      }

      for (const g of this.guests) {
        g.breathPhase += dt * 2.2;
        g.stateTimer += dt;

        // Blinking
        g.blinkTimer -= dt;
        if (g.blinkTimer <= 0) {
          g.blinkProgress += dt * 7.5;
          if (g.blinkProgress >= Math.PI) {
            g.blinkProgress = 0;
            g.blinkTimer = rand(2.2, 5.6);
          }
        }

        // Spring decays
        g.earWiggle = Math.max(0, g.earWiggle - dt * 1.8);
        g.tailWag = Math.max(0, g.tailWag - dt * 1.2);
        g.petBounce = Math.max(0, g.petBounce - dt * 3.0);
        g.hopY = lerp(g.hopY, 0, dt * 8.5);
        g.headTilt = lerp(g.headTilt, 0, dt * 3.2);

        if (g.state === 'entering') {
          g.walkPhase += dt * 10;
          const dir = Math.sign(g.targetX - g.x);
          g.facing = dir || SEATS[g.seatIndex].facing;
          g.x += dir * 135 * dt;
          g.hopY = -Math.abs(Math.sin(g.walkPhase)) * 12;
          if (Math.abs(g.targetX - g.x) < 6) {
            g.x = g.targetX;
            g.facing = SEATS[g.seatIndex].facing;
            g.state = 'waiting';
            g.stateTimer = 0;
            g.emotion = 'joy';
            g.emotionTimer = 1.4;
            g.earWiggle = 1.0;
            this.sound.playAnimalVoice(g.species, 'greet');
          }
        } else if (g.state === 'leaving') {
          g.walkPhase += dt * 9.5;
          const dir = Math.sign(g.targetX - g.x);
          g.facing = dir || -SEATS[g.seatIndex].facing;
          g.x += dir * 125 * dt;
          g.hopY = -Math.abs(Math.sin(g.walkPhase)) * 10;
          if (Math.abs(g.targetX - g.x) < 12) {
            // Spawn a fresh forest friend not currently seated!
            const activeSpecies = new Set(this.guests.map((o) => o.species));
            const allSpecies = Object.keys(SPECIES_PROFILES);
            const pool = allSpecies.filter((sp) => !activeSpecies.has(sp));
            const nextSp = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : allSpecies[Math.floor(Math.random() * allSpecies.length)];
            const replacement = this._createGuest(nextSp, g.seatIndex, true);
            this.guests[g.seatIndex] = replacement;
            continue;
          }
        } else if (g.state === 'reacting') {
          g.emotionTimer -= dt;
          if (g.emotion === 'hot') {
            if (g.coolPuffs > 0 && Math.random() < dt * 2.2) {
              g.coolPuffs -= 1;
              this._spawnGuestParticle(g, 'puff');
            }
          } else if (g.emotion === 'joy' || g.emotion === 'awe' || g.emotion === 'surprised') {
            if (Math.random() < dt * 2.4) {
              this._spawnGuestParticle(g, g.emotion === 'awe' ? 'sparkle' : 'star');
            }
            if (g.emotion === 'joy' && Math.sin(this.time * 10) > 0.85) {
              g.hopY = -10;
            }
          } else if (g.emotion === 'satisfied') {
            if (Math.random() < dt * 1.3) {
              this._spawnGuestParticle(g, 'heart');
            }
          } else if (g.emotion === 'pout') {
            g.headTilt = -0.22 * g.facing;
            if (Math.random() < dt * 1.1) {
              this._spawnGuestParticle(g, 'pout');
            }
          }

          if (g.emotionTimer <= 0) {
            if (g.emotion === 'hot') {
              // After blowing on hot soup, takes a relieved happy sip!
              g.emotion = 'satisfied';
              g.emotionTimer = 2.6;
              this._spawnGuestParticle(g, 'heart');
              this.sound.playAnimalVoice(g.species, 'satisfied');
            } else {
              g.state = 'savoring';
              g.stateTimer = 0;
              g.emotion = 'neutral';
            }
          }
        } else if (g.state === 'savoring') {
          // Gradually sips the bowl down, then adds souvenir bowl to the table row!
          g.bowlFill = Math.max(0, g.bowlFill - dt * 0.085);
          if (g.bowlFill <= 0.02) {
            this._recordServedBowl(g);
            g.bowlFill = 0;
            g.bowlSoup = null;
            g.state = 'waiting';
            g.stateTimer = 0;
            g.emotion = 'satisfied';
            g.emotionTimer = 1.6;
          }
        } else if (g.state === 'waiting') {
          if (g.emotionTimer > 0) {
            g.emotionTimer -= dt;
            if (g.emotionTimer <= 0) g.emotion = 'neutral';
          } else if (this.idleSeconds > 16 && this.timeOfDay > 0.55 && Math.random() < dt * 0.08) {
            g.emotion = 'sleepy';
            g.emotionTimer = 5.0;
          }
        }

        // Update emotion particles
        for (let i = g.emotionParticles.length - 1; i >= 0; i--) {
          const ep = g.emotionParticles[i];
          ep.life -= dt;
          ep.x += ep.vx * dt;
          ep.y += ep.vy * dt;
          ep.alpha = clamp(ep.life / ep.maxLife, 0, 1);
          if (ep.life <= 0) g.emotionParticles.splice(i, 1);
        }
      }

      // Smooth scale-in for souvenir bowls
      for (const sb of this.servedBowls) {
        sb.scale = lerp(sb.scale, sb.targetScale, dt * 6);
      }
    }

    _updateParticles(dt) {
      // Fireflies drifting gently across the enchanted forest
      const nightFactor = Math.sin(this.timeOfDay * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      const targetCount = Math.round(32 + nightFactor * 22 + this.soup.rainbowPower * 12);
      if (this.fireflies.length < targetCount && Math.random() < dt * 2.5) {
        this.fireflies.push(this._makeFirefly());
      }
      for (let i = this.fireflies.length - 1; i >= 0; i--) {
        const ff = this.fireflies[i];
        ff.phase += dt * 2.2;
        ff.vx += (Math.sin(ff.phase * 0.7) * 10 + this.wind * 12) * dt;
        ff.vy += (Math.cos(ff.phase * 0.9) * 10 - 2) * dt;
        ff.vx = clamp(ff.vx, -36, 36);
        ff.vy = clamp(ff.vy, -32, 32);
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        ff.life -= dt;
        if (ff.x < -30) ff.x = WORLD.W + 20;
        if (ff.x > WORLD.W + 30) ff.x = -20;
        if (ff.y < -20) ff.y = WORLD.H - 90;
        if (ff.y > WORLD.H - 60) ff.y = 40;
        if (ff.life <= 0) this.fireflies.splice(i, 1);
      }

      // Sparkles & splash drops
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life -= dt;
        sp.vy += sp.gravity * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.twinkle += dt * 11;
        sp.alpha = clamp(sp.life / sp.maxLife, 0, 1);
        if (sp.life <= 0) this.sparkles.splice(i, 1);
      }

      // Drifting autumn leaves
      for (let i = this.leaves.length - 1; i >= 0; i--) {
        const lf = this.leaves[i];
        lf.life -= dt;
        lf.phase += dt * 3.1;
        lf.x += (lf.vx + Math.sin(lf.phase) * 24 + this.wind * 35) * dt;
        lf.y += (lf.vy + Math.cos(lf.phase) * 12) * dt;
        lf.rot += lf.vRot * dt;
        if (lf.life <= 0 || lf.y > WORLD.H + 30) this.leaves.splice(i, 1);
      }
    }
  }

  global.WORLD = WORLD;
  global.INGREDIENTS = INGREDIENTS;
  global.SEATS = SEATS;
  global.MagicSoupSim = MagicSoupSim;
})(window);

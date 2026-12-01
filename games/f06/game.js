(function () {
  'use strict';

  const { audio, art } = window.Pokkari;
  const TAU = Math.PI * 2;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const appEl = document.getElementById('app');
  const gaugeEl = document.getElementById('pressure-gauge');
  const roomBtns = Array.from(document.querySelectorAll('.room-btn'));
  const pocketBtns = Array.from(document.querySelectorAll('.hole-pocket'));
  const soundBtn = document.getElementById('btn-sound');
  const tidyBtn = document.getElementById('btn-tidy');

  const MIN_HOLE_R = 44;
  const MAX_HOLE_R = 132;
  const DEFAULT_HOLE_R = 74;
  const PRESSURE_MAX = 5;

  const STAGE_OBJECTS = [
    ['wateringcan', 'ball', 'cat', 'marble', 'acorn'],
    ['bucket', 'duck', 'leafboat', 'marble', 'pinecone'],
    ['duck', 'bathcup', 'sponge', 'soap', 'pingpong']
  ];

  const OBJ_PROPS = {
    wateringcan: { r: 34, buoyant: false, rolls: false, bounce: 0.25 },
    ball:        { r: 34, buoyant: true,  rolls: true,  bounce: 0.72 },
    cat:         { r: 34, buoyant: false, rolls: false, bounce: 0.18, animal: true },
    marble:      { r: 24, buoyant: false, rolls: true,  bounce: 0.45 },
    acorn:       { r: 22, buoyant: false, rolls: true,  bounce: 0.38 },
    dandelion:   { r: 26, buoyant: true,  rolls: false, bounce: 0.22 },
    sparrow:     { r: 24, buoyant: false, rolls: false, bounce: 0.25, animal: true },
    bucket:      { r: 30, buoyant: true,  rolls: false, bounce: 0.28 },
    duck:        { r: 30, buoyant: true,  rolls: false, bounce: 0.34 },
    leafboat:    { r: 30, buoyant: true,  rolls: false, bounce: 0.2 },
    pinecone:    { r: 24, buoyant: true,  rolls: true,  bounce: 0.32 },
    scoop:       { r: 28, buoyant: true,  rolls: false, bounce: 0.28 },
    bubblebottle:{ r: 28, buoyant: true,  rolls: false, bounce: 0.28 },
    bathcup:     { r: 26, buoyant: true,  rolls: false, bounce: 0.3 },
    sponge:      { r: 28, buoyant: true,  rolls: false, bounce: 0.22 },
    soap:        { r: 26, buoyant: false, rolls: false, bounce: 0.26 },
    pingpong:    { r: 22, buoyant: true,  rolls: true,  bounce: 0.76 },
    basin:       { r: 34, buoyant: true,  rolls: false, bounce: 0.28 }
  };

  const state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    time: 0,
    started: false,
    curtainOpen: 0,
    curtainOpening: false,
    playElapsed: 0,

    roomIdx: 0, // 0: Garden, 1: Park Sandbox, 2: Bathroom
    holes: [],
    objects: [],
    peeks: [],
    props: [],      // real bubbles, dandelion seeds, real butterflies
    particles: [],  // real water splashes, sand grains, soil specks, petals
    ripples: [],    // real concentric water ripples on the flooded pond
    flowers: [],    // real blooming tulips, daisies & dandelions
    transitQueue: [],

    // Causal Water-Pressure -> Great Gusher Spectacle (< 60s guaranteed!)
    pressure: 0,
    gusherReady: false,
    gusherReadyTimer: 0,
    gusherActive: false,
    gusherCount: 0,
    gusher: null,        // { hole, x, y, power, emitTimer }
    floodLevel: 0,       // 0..1 rising pond / sandbox stream / bath foam
    rainbowAlpha: 0,     // 0..1 sunlit rainbow in water mist
    faucetFlow: 0,       // 0..1 visible stream pouring from the real faucet
    lastChargeTime: -10,
    idleWaterTimer: 0,
    waterOrbs: [],

    activePointers: new Map()
  };

  // =========================================================
  // HUD GAUGE & DOCK
  // =========================================================
  function initGauge() {
    gaugeEl.innerHTML = '';
    for (let i = 0; i < PRESSURE_MAX; i++) {
      const slot = document.createElement('span');
      slot.className = 'drop-slot';
      gaugeEl.appendChild(slot);
    }
    updateGaugeUI();
  }

  function updateGaugeUI() {
    const slots = gaugeEl.querySelectorAll('.drop-slot');
    slots.forEach((slot, i) => {
      slot.classList.toggle('filled', i < state.pressure || state.gusherActive);
      slot.classList.toggle('gushing', state.gusherActive || state.gusherReady);
    });
  }

  function updateDockUI() {
    pocketBtns.forEach((btn) => {
      const kind = btn.dataset.hole;
      const active = state.holes.some((h) => h.kind === kind);
      btn.classList.toggle('in-room', active);
    });
  }

  // =========================================================
  // LAYOUT & ENTITY CREATION
  // =========================================================
  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    canvas.style.width = state.w + 'px';
    canvas.style.height = state.h + 'px';
    state.holes.forEach(clampHole);
    state.objects.forEach(clampObject);
  }

  function groundBounds() {
    return {
      groundTop: state.h * 0.63,
      groundBottom: state.h - 104,
      floorY: state.h * 0.79,
      left: 64,
      right: state.w - 64
    };
  }

  function waterSurfaceY(x, t) {
    if (state.roomIdx === 2) {
      const originX = state.gusher ? state.gusher.x : state.w * 0.31;
      const dist = Math.abs(x - originX) / (state.w * 0.48);
      const peakLift = Math.max(0, 1 - dist * dist) * 52 * state.floodLevel;
      return state.h * (0.94 - state.floodLevel * 0.34) - peakLift + Math.sin(x * 0.02 + t * 1.5) * 2.5;
    }
    const base = state.h * (0.94 - state.floodLevel * 0.27);
    return base + Math.sin(x * 0.014 + t * 2.2) * 3.8 + Math.cos(x * 0.028 - t * 1.6) * 1.8;
  }

  function clampHole(h) {
    const b = groundBounds();
    h.x = Math.max(b.left + 32, Math.min(b.right - 32, h.x));
    h.y = Math.max(b.groundTop + 18, Math.min(b.groundBottom, h.y));
  }

  function clampObject(obj) {
    const b = groundBounds();
    const r = obj.baseR;
    obj.x = Math.max(26 + r, Math.min(state.w - 26 - r, obj.x));
    obj.y = Math.max(76 + r * 0.5, Math.min(b.groundBottom + 24, obj.y));
  }

  function createHole(kind, x, y, r = DEFAULT_HOLE_R) {
    return {
      id: Math.random().toString(36).slice(2),
      kind,
      x,
      y,
      r,
      bounceScale: 0.4,
      bounceVel: 0,
      seed: Math.random() * 100,
      dragging: false,
      resizing: false
    };
  }

  function createObject(type, x, y) {
    const cfg = OBJ_PROPS[type] || { r: 28, buoyant: false, rolls: false, bounce: 0.3 };
    return {
      id: Math.random().toString(36).slice(2),
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      baseR: cfg.r,
      buoyant: !!cfg.buoyant,
      rolls: !!cfg.rolls,
      bounce: cfg.bounce,
      animal: !!cfg.animal,
      sx: 1,
      sy: 1,
      svx: 0,
      svy: 0,
      angle: 0,
      vAngle: 0,
      shadowY: y,
      wetTimer: 0,
      pourTimer: 0,
      seed: Math.random() * 100,
      dragging: false,
      fallState: null
    };
  }

  function setupStage(roomIdx) {
    state.roomIdx = roomIdx;
    state.objects = [];
    state.peeks = [];
    state.props = [];
    state.particles = [];
    state.ripples = [];
    state.flowers = [];
    state.transitQueue = [];
    state.waterOrbs = [];

    state.pressure = 0;
    state.gusherReady = false;
    state.gusherReadyTimer = 0;
    state.gusherActive = false;
    state.gusher = null;
    state.floodLevel = 0;
    state.rainbowAlpha = 0;
    state.faucetFlow = 0;
    state.idleWaterTimer = 0;

    // 2 clean initial real holes embedded naturally in the ground!
    // Stage 0 (Garden): Water + Soil | Stage 1 (Sandbox): Water + Sand | Stage 2 (Bathroom): Foam + Water
    const primaryKind = roomIdx === 2 ? 'foam' : 'water';
    const secondKind = roomIdx === 0 ? 'soil' : roomIdx === 1 ? 'sand' : 'water';
    const wHole = createHole(primaryKind, state.w * 0.32, state.h * 0.72, 72);
    const sHole = createHole(secondKind, state.w * 0.72, state.h * 0.73, 82);
    wHole.bounceScale = 1;
    sHole.bounceScale = 1;
    state.holes = [wHole, sHole];

    // Place 5 uncluttered real objects with generous breathing room
    const list = STAGE_OBJECTS[roomIdx];
    const span = Math.min(state.w * 0.72, list.length * 168);
    const startX = (state.w - span) * 0.5 + span / (list.length * 2);
    list.forEach((type, i) => {
      const ox = startX + (span * i) / list.length;
      const isCat = type === 'cat';
      const oy = isCat ? state.h * 0.59 : state.h * (0.68 + (i % 2) * 0.09);
      const obj = createObject(type, ox, oy);
      obj.shadowY = oy;
      state.objects.push(obj);
    });

    updateGaugeUI();
    updateDockUI();
  }

  // =========================================================
  // REAL PARTICLES, FLOWERS, BUTTERFLIES, BUBBLES
  // =========================================================
  function spawnWaterSplash(x, y, count = 14, speed = 220) {
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 220) state.particles.shift();
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = speed * (0.4 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: 2.5 + Math.random() * 4.2,
        color: i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(120, 214, 246, 0.85)',
        life: 0.55 + Math.random() * 0.45,
        grav: 620
      });
    }
  }

  function spawnEarthSpecks(x, y, kind = 'sand', count = 10) {
    const cols =
      kind === 'soil'
        ? ['#6B4D32', '#4D3520', '#8F6A47']
        : ['#E5CA9B', '#C49F69', '#9C7847'];
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 220) state.particles.shift();
      const a = -Math.PI + Math.random() * Math.PI;
      const spd = 65 + Math.random() * 110;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2 + Math.random() * 2.8,
        color: cols[i % cols.length],
        life: 0.45 + Math.random() * 0.35,
        grav: 540
      });
    }
  }

  function spawnSoapBubbles(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      if (state.props.length > 34) state.props.shift();
      state.props.push({
        kind: 'bubble',
        x: x + (Math.random() - 0.5) * 34,
        y: y - 10,
        vx: 16 + (Math.random() - 0.3) * 45,
        vy: -55 - Math.random() * 55,
        r: 14 + Math.random() * 16,
        life: 9 + Math.random() * 4,
        seed: Math.random() * 100
      });
    }
  }

  function spawnDandelionSeeds(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      if (state.props.length > 34) state.props.shift();
      state.props.push({
        kind: 'seed',
        x: x + (Math.random() - 0.5) * 20,
        y: y - 12,
        vx: 28 + Math.random() * 42,
        vy: -35 - Math.random() * 40,
        r: 12,
        life: 8 + Math.random() * 4,
        seed: Math.random() * 100
      });
    }
  }

  function spawnButterfly(x, y) {
    if (state.props.length > 36) state.props.shift();
    state.props.push({
      kind: 'butterfly',
      x,
      y,
      vx: (Math.random() < 0.5 ? -1 : 1) * (45 + Math.random() * 45),
      vy: (Math.random() - 0.5) * 35,
      r: 18,
      color: Math.random() < 0.6 ? '#FFFDF5' : '#FCE274',
      life: 16 + Math.random() * 8,
      seed: Math.random() * 100
    });
  }

  function spawnFlower(x, y, initialGrowth = 0.05) {
    if (state.flowers.length > 42) return;
    const kinds = ['tulip', 'daisy', 'dandelion'];
    const tulipCols = ['#E85A6B', '#F29C38', '#F4C948', '#E07A9A'];
    state.flowers.push({
      x,
      y,
      kind: kinds[Math.floor(Math.random() * kinds.length)],
      color: tulipCols[Math.floor(Math.random() * tulipCols.length)],
      height: 24 + Math.random() * 24,
      growth: initialGrowth,
      seed: Math.random() * 100
    });
  }

  function spawnRipple(x, y) {
    if (state.ripples.length > 14) state.ripples.shift();
    state.ripples.push({ x, y, r: 8, maxR: 85 + Math.random() * 45, progress: 0 });
  }

  // =========================================================
  // ONE CLEAR BIG CHANGE PER STAGE (< 60s GUARANTEED!)
  // Stage 0 (Garden):   ONE towering clear Water Pillar balancing the Red Ball
  // Stage 1 (Sandbox):  ONE calm clear Pool of Water floating Duck, Boat & Bucket
  // Stage 2 (Bathroom): ONE snowy-white Mountain of Bath Foam lifting Rubber Duck
  // =========================================================
  function getMainWaterHole() {
    const primaryKind = state.roomIdx === 2 ? 'foam' : 'water';
    return state.holes.find((h) => h.kind === primaryKind) || state.holes[0] || null;
  }

  function addWaterPressure(fromX, fromY, useFaucet = false, force = false) {
    if (!state.started || state.gusherActive) return;

    const target = getMainWaterHole();
    if (!target) return;

    if (state.gusherReady) {
      if (force || state.gusherReadyTimer > 0.3) {
        triggerGusher(target);
      }
      return;
    }

    if (!force && state.time - state.lastChargeTime < 0.28) return;
    state.lastChargeTime = state.time;
    state.idleWaterTimer = 0;

    if (useFaucet) {
      state.faucetFlow = 0.85;
    }

    // Direct, calm, unmistakably legible +1 step right inside the target hole!
    state.pressure = Math.min(PRESSURE_MAX, state.pressure + 1);
    target.bounceScale = 1.14;
    if (target.kind === 'foam') {
      audio.playBubblePop(0.95);
    } else {
      spawnWaterSplash(target.x, target.y, 6 + state.pressure, 120 + state.pressure * 18);
      audio.playGurgle(state.pressure);
    }
    updateGaugeUI();

    if (state.pressure >= PRESSURE_MAX && !state.gusherReady) {
      state.gusherReady = true;
      state.gusherReadyTimer = 0;
      updateGaugeUI();
    }
  }

  function triggerGusher(hole) {
    if (state.gusherActive || !hole) return;
    const primaryKind = state.roomIdx === 2 ? 'foam' : 'water';
    hole.kind = primaryKind;
    hole.r = Math.max(72, Math.min(92, hole.r));
    state.gusherReady = false;
    state.gusherReadyTimer = 0;
    state.gusherActive = true;
    state.gusherCount++;
    state.faucetFlow = 0.7;
    state.waterOrbs = [];

    state.gusher = {
      hole,
      x: hole.x,
      y: hole.y,
      power: 0.04,
      emitTimer: 0
    };

    audio.playGusherStart(state.roomIdx);
    updateGaugeUI();
    updateDockUI();

    if (state.roomIdx === 0) {
      // STAGE 0 (GARDEN): ONLY ONE towering Water Pillar shooting to the sky!
      // Gently lift the Red Rubber Ball right onto the fountain jet so it dances on top!
      spawnWaterSplash(hole.x, hole.y, 16, 280);
      const ball = state.objects.find((o) => o.type === 'ball');
      if (ball && !ball.dragging) {
        ball.x = hole.x;
        ball.y = hole.y - 16;
        ball.vx = 0;
        ball.vy = -440;
      }
    } else if (state.roomIdx === 1) {
      // STAGE 1 (PARK SANDBOX): ONLY ONE calm, clear rising Water Pool!
      spawnWaterSplash(hole.x, hole.y, 12, 180);
      spawnRipple(hole.x, hole.y);
    } else {
      // STAGE 2 (BATHROOM): ONLY ONE snowy-white Mountain of Bath Foam!
      audio.playBubblePop(0.8);
    }
  }

  // =========================================================
  // UNDERGROUND TUNNEL TRANSIT (Real Nozzle Pressure Physics!)
  // =========================================================
  function dropObjectIntoHole(obj, entryHole) {
    obj.dragging = false;
    obj.fallState = {
      hole: entryHole,
      progress: 0,
      startX: obj.x,
      startY: obj.y
    };
    entryHole.bounceScale = 1.12;

    if (entryHole.kind === 'water') {
      audio.playSplash(1.0);
      spawnWaterSplash(entryHole.x, entryHole.y, 16, 220);
      obj.wetTimer = 4;
    } else if (entryHole.kind === 'foam') {
      audio.playBubblePop(0.9);
      spawnSoapBubbles(entryHole.x, entryHole.y, 5);
      obj.wetTimer = 3;
    } else if (entryHole.kind === 'soil') {
      audio.playDig();
      spawnEarthSpecks(entryHole.x, entryHole.y, 'soil', 12);
      // Dropping an acorn or watering can into garden soil makes real flowers sprout!
      spawnFlower(entryHole.x + (Math.random() - 0.5) * 60, Math.min(state.h * 0.66, entryHole.y - 10), 0.04);
      audio.playBloom();
    } else {
      audio.playDig();
      spawnEarthSpecks(entryHole.x, entryHole.y, 'sand', 14);
    }

    addWaterPressure(entryHole.x, entryHole.y, false);
  }

  function queueTunnelExit(obj, entryHole) {
    const others = state.holes.filter((h) => h !== entryHole);
    let exitHole = entryHole;
    if (others.length > 0) {
      others.sort((a, b) => {
        const da = Math.hypot(a.x - entryHole.x, a.y - entryHole.y);
        const db = Math.hypot(b.x - entryHole.x, b.y - entryHole.y);
        return db - da;
      });
      exitHole = others[0];
    }

    // Real nozzle-pressure feel: narrower exit hole sprays object HIGHER & FASTER!
    const pressureRatio = Math.max(0.7, Math.min(1.7, entryHole.r / Math.max(40, exitHole.r)));
    const totalTimer = exitHole === entryHole ? 0.25 : 0.42;

    audio.playTunnelRumble();
    state.transitQueue.push({
      obj,
      exitHole,
      pressureRatio,
      startX: entryHole.x,
      startY: entryHole.y,
      endX: exitHole.x,
      endY: exitHole.y,
      timer: totalTimer,
      totalTimer
    });
  }

  function launchFromTunnel(item) {
    const { obj, pressureRatio } = item;
    let hole = item.exitHole;
    if (!state.holes.includes(hole)) {
      hole = state.holes[0] || { x: state.w * 0.5, y: state.h * 0.72, kind: 'water', bounceScale: 1 };
    }

    obj.fallState = null;
    obj.x = hole.x;
    obj.y = hole.y - 8;
    obj.sx = 0.8;
    obj.sy = 1.24;

    const dir = Math.sign(state.w * 0.5 - hole.x) || (Math.random() < 0.5 ? -1 : 1);
    obj.vx = dir * (155 + Math.random() * 110) * pressureRatio;
    obj.vy = (-320 - Math.random() * 120) * pressureRatio;
    obj.vAngle = (Math.random() - 0.5) * 6;

    if (hole.bounceScale != null) hole.bounceScale = 1.22;
    audio.playTunnelLaunch(pressureRatio);

    if (hole.kind === 'water') {
      obj.wetTimer = 5;
      spawnWaterSplash(hole.x, hole.y, 18, 260 * pressureRatio);
    } else if (hole.kind === 'foam') {
      obj.wetTimer = 4;
      spawnSoapBubbles(hole.x, hole.y, 6);
    } else if (hole.kind === 'soil') {
      spawnEarthSpecks(hole.x, hole.y, 'soil', 12);
      spawnFlower(hole.x + (Math.random() - 0.5) * 55, Math.min(state.h * 0.65, hole.y - 12), 0.05);
    } else {
      spawnEarthSpecks(hole.x, hole.y, 'sand', 14);
    }

    state.objects.push(obj);
  }

  // =========================================================
  // MERGING TWO HOLES (Real Breakthrough Splash / Bloom!)
  // =========================================================
  function mergeTwoHoles(h1, h2) {
    const mx = (h1.x + h2.x) * 0.5;
    const my = (h1.y + h2.y) * 0.5;

    // Pop them slightly wider and splash dramatically where the two pits break through!
    h1.x = Math.max(95, mx - 88);
    h2.x = Math.min(state.w - 95, mx + 88);
    h1.y = my;
    h2.y = my;
    h1.bounceScale = 1.26;
    h2.bounceScale = 1.26;
    clampHole(h1);
    clampHole(h2);

    const hasWater = h1.kind === 'water' || h2.kind === 'water';
    const hasFoam = h1.kind === 'foam' || h2.kind === 'foam';
    const hasSoil = h1.kind === 'soil' || h2.kind === 'soil';

    if (hasWater) {
      audio.playSplash(1.4);
      spawnWaterSplash(mx, my, 26, 300);
      addWaterPressure(mx, my, false, true);
    }
    if (hasFoam) {
      audio.playBubblePop(0.8);
      spawnSoapBubbles(mx, my, 9);
    }
    if (hasSoil) {
      audio.playBloom();
      for (let i = 0; i < 4; i++) {
        spawnFlower(mx + (Math.random() - 0.5) * 140, state.h * (0.58 + Math.random() * 0.08), 0.04);
      }
      spawnButterfly(mx, my - 40);
    }
    if (!hasWater && !hasFoam && !hasSoil) {
      audio.playDig();
      spawnEarthSpecks(mx, my, 'sand', 20);
    }
  }

  // =========================================================
  // PEEK-BURROWS (Real Frog, Sparrow, Squirrel, Sprout!)
  // =========================================================
  function spawnPeekBurrow(x, y) {
    const b = groundBounds();
    const px = Math.max(52, Math.min(state.w - 52, x));
    const py = Math.max(b.groundTop, Math.min(b.groundBottom, y));
    const kinds = state.roomIdx === 2 ? ['frog'] : ['frog', 'sparrow', 'squirrel', 'sprout'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (state.peeks.length > 5) state.peeks.shift();
    state.peeks.push({
      x: px,
      y: py,
      r: 30 + Math.random() * 8,
      kind,
      elapsed: 0,
      duration: 2.4,
      progress: 0
    });
    if (kind === 'frog') audio.playFrog();
    else if (kind === 'sparrow') audio.playSparrow();
    else if (kind === 'sprout') audio.playBloom();
    else audio.playDig();

    spawnEarthSpecks(px, py, state.roomIdx === 1 ? 'sand' : 'soil', 8);
    addWaterPressure(px, py, true);
  }

  // =========================================================
  // MULTI-TOUCH POINTER INPUT
  // =========================================================
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function findPropAt(x, y) {
    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.r + 22) return p;
    }
    return null;
  }

  function interactProp(prop) {
    const idx = state.props.indexOf(prop);
    if (idx === -1) return;
    if (prop.kind === 'bubble') {
      state.props.splice(idx, 1);
      audio.playBubblePop(prop.r / 20);
      spawnWaterSplash(prop.x, prop.y, 7, 130);
    } else if (prop.kind === 'butterfly') {
      prop.vy = -90 - Math.random() * 60;
      prop.vx = (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 55);
      audio.playSoftWind();
    } else {
      prop.vy = -70;
      prop.vx += 45;
      audio.playSoftWind();
    }
    addWaterPressure(prop.x, prop.y, true);
  }

  function handlePointerDown(e) {
    e.preventDefault();
    audio.unlock();
    const pos = getCanvasPos(e);

    // 1. Opening Window Curtain
    if (!state.started) {
      if (!state.curtainOpening) {
        state.curtainOpening = true;
        audio.playOpenCurtain();
      }
      return;
    }

    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }

    // 1b. If Water Hole is 5/5 READY to erupt, tapping it (or tapping after 0.3s) fires the Great Gusher!
    if (state.gusherReady) {
      const wh = getMainWaterHole();
      if (wh) {
        const nearHole = Math.hypot(pos.x - wh.x, pos.y - wh.y) <= wh.r + 42;
        if (nearHole || state.gusherReadyTimer > 0.3) {
          triggerGusher(wh);
          return;
        }
      }
    }

    // 2. Check left-side Real Faucet tap -> pours a lively stream into the Water Hole!
    const noz = art.getFaucetNozzle(state.w, state.h, state.roomIdx);
    if (Math.hypot(pos.x - noz.x, pos.y - noz.y) <= 58) {
      state.faucetFlow = 1.0;
      audio.playPour();
      spawnWaterSplash(noz.x, noz.y + 38, 12, 160);
      addWaterPressure(noz.x, noz.y, true, true);
      return;
    }

    // 3. Check Hole Resize Handles (generous 32px touch zone!)
    for (let i = state.holes.length - 1; i >= 0; i--) {
      const hole = state.holes[i];
      const hp = art.getHoleHandlePos(hole);
      if (Math.hypot(pos.x - hp.x, pos.y - hp.y) <= 32) {
        hole.resizing = true;
        state.activePointers.set(e.pointerId, {
          kind: 'resize',
          target: hole,
          moved: false
        });
        canvas.classList.add('dragging');
        audio.playDig();
        return;
      }
    }

    // 4. Check 2-finger pinch resize on an already-held Hole
    for (const [otherPid, info] of state.activePointers.entries()) {
      if (info.kind === 'hole') {
        const hole = info.target;
        if (Math.hypot(pos.x - hole.x, pos.y - hole.y) <= hole.r + 36) {
          const initialDist = Math.max(20, Math.hypot(pos.x - info.lastX, pos.y - info.lastY));
          info.kind = 'pinch';
          info.partnerPid = e.pointerId;
          info.initialDist = initialDist;
          info.initialR = hole.r;
          hole.resizing = true;
          state.activePointers.set(e.pointerId, {
            kind: 'pinch',
            target: hole,
            partnerPid: otherPid,
            initialDist,
            initialR: hole.r,
            lastX: pos.x,
            lastY: pos.y
          });
          return;
        }
      }
    }

    // 5. Check Real Objects & Animals (topmost first!)
    for (let i = state.objects.length - 1; i >= 0; i--) {
      const obj = state.objects[i];
      if (obj.fallState) continue;
      if (Math.hypot(pos.x - obj.x, pos.y - obj.y) <= Math.max(44, obj.baseR * 1.25)) {
        state.objects.splice(i, 1);
        state.objects.push(obj);
        obj.dragging = true;
        obj.vx = 0;
        obj.vy = 0;
        obj.sx = 1.08;
        obj.sy = 0.93;
        state.activePointers.set(e.pointerId, {
          kind: 'obj',
          target: obj,
          offsetX: obj.x - pos.x,
          offsetY: obj.y - pos.y,
          startX: pos.x,
          startY: pos.y,
          lastX: pos.x,
          lastY: pos.y,
          moved: false
        });
        canvas.classList.add('dragging');
        return;
      }
    }

    // 6. Check Holes (elliptical hit test with generous padding!)
    for (let i = state.holes.length - 1; i >= 0; i--) {
      const hole = state.holes[i];
      const dx = (pos.x - hole.x) / (hole.r + 14);
      const dy = (pos.y - hole.y) / (hole.r * 0.68 + 14);
      if (dx * dx + dy * dy <= 1) {
        state.holes.splice(i, 1);
        state.holes.push(hole);
        hole.dragging = true;
        hole.bounceScale = 1.05;
        state.activePointers.set(e.pointerId, {
          kind: 'hole',
          target: hole,
          offsetX: hole.x - pos.x,
          offsetY: hole.y - pos.y,
          startX: pos.x,
          startY: pos.y,
          lastX: pos.x,
          lastY: pos.y,
          moved: false
        });
        canvas.classList.add('dragging');
        return;
      }
    }

    // 7. Check Interactive Props (soap bubbles, butterflies, dandelion seeds)
    const prop = findPropAt(pos.x, pos.y);
    if (prop) {
      interactProp(prop);
      return;
    }

    // 8. If sandbox pool or bath foam is active and she taps the water/foam -> clean ripple/splash!
    if (state.roomIdx !== 0 && state.floodLevel > 0.15 && pos.y >= waterSurfaceY(pos.x, state.time) - 18) {
      if (state.roomIdx === 2) {
        audio.playBubblePop(0.95);
        spawnSoapBubbles(pos.x, pos.y, 2);
      } else {
        audio.playSplash(0.85);
        spawnRipple(pos.x, pos.y);
        spawnWaterSplash(pos.x, pos.y, 10, 180);
      }
      return;
    }

    // 9. Tapping the Stage 0 Garden Fountain jet directly -> crisp splash!
    if (state.roomIdx === 0 && state.gusherActive && state.gusher && Math.abs(pos.x - state.gusher.x) < 55) {
      audio.playSplash(0.95);
      spawnWaterSplash(pos.x, pos.y, 12, 220);
      return;
    }

    // 10. Tapping quiet sky/wall -> calm natural response + gentle faucet fill
    if (pos.y < state.h * 0.62) {
      if (state.roomIdx === 2) audio.playWaterDrop(1.1);
      else audio.playSparrow();
      addWaterPressure(pos.x, pos.y, true);
      return;
    }

    // 10. Tapping empty ground/sand -> digs a quick real peek-burrow!
    spawnPeekBurrow(pos.x, pos.y);
  }

  function handlePointerMove(e) {
    const info = state.activePointers.get(e.pointerId);
    const pos = getCanvasPos(e);

    if (!info && e.buttons > 0) {
      const prop = findPropAt(pos.x, pos.y);
      if (prop && prop.kind === 'bubble') interactProp(prop);
      return;
    }
    if (!info) return;
    e.preventDefault();

    if (info.kind === 'pinch') {
      info.lastX = pos.x;
      info.lastY = pos.y;
      const partner = state.activePointers.get(info.partnerPid);
      if (partner) {
        const curDist = Math.max(20, Math.hypot(pos.x - partner.lastX, pos.y - partner.lastY));
        const nextR = Math.max(MIN_HOLE_R, Math.min(MAX_HOLE_R, info.initialR * (curDist / info.initialDist)));
        if (Math.abs(nextR - info.target.r) > 4) audio.playDig();
        info.target.r = nextR;
      }
      return;
    }

    if (info.kind === 'resize') {
      const hole = info.target;
      const dist = Math.hypot(pos.x - hole.x, (pos.y - hole.y) / 0.68);
      const nextR = Math.max(MIN_HOLE_R, Math.min(MAX_HOLE_R, dist));
      if (Math.abs(nextR - hole.r) > 5) {
        audio.playDig();
        spawnEarthSpecks(hole.x + hole.r * 0.8, hole.y, hole.kind === 'soil' ? 'soil' : 'sand', 2);
      }
      hole.r = nextR;
      info.moved = true;
      return;
    }

    if (Math.hypot(pos.x - info.startX, pos.y - info.startY) > 12) info.moved = true;
    const dx = pos.x - info.lastX;
    const dy = pos.y - info.lastY;
    info.lastX = pos.x;
    info.lastY = pos.y;

    if (info.kind === 'obj') {
      const obj = info.target;
      obj.x = pos.x + info.offsetX;
      obj.y = pos.y + info.offsetY;
      obj.vx = dx * 18;
      obj.vy = dy * 18;
      if (obj.type === 'wateringcan' || obj.type === 'bathcup') {
        obj.angle = -0.35; // tilts naturally as if pouring!
        if (Math.random() < 0.32) {
          spawnWaterSplash(obj.x - 42, obj.y - 6, 2, 95);
        }
      } else if (!obj.animal) {
        obj.angle = Math.max(-0.4, Math.min(0.4, dx * 0.015));
      }
      clampObject(obj);
    } else if (info.kind === 'hole') {
      const hole = info.target;
      hole.x = pos.x + info.offsetX;
      hole.y = pos.y + info.offsetY;
      clampHole(hole);
      if (state.gusher && state.gusher.hole === hole) {
        state.gusher.x = hole.x;
        state.gusher.y = hole.y;
      }
      if (Math.hypot(dx, dy) > 4) {
        audio.playDig();
        if (hole.kind === 'water') spawnWaterSplash(hole.x, hole.y, 1, 90);
        else spawnEarthSpecks(hole.x, hole.y, hole.kind === 'soil' ? 'soil' : 'sand', 2);
      }
    }
  }

  function handlePointerUp(e) {
    const info = state.activePointers.get(e.pointerId);
    if (!info) return;
    state.activePointers.delete(e.pointerId);
    if (state.activePointers.size === 0) canvas.classList.remove('dragging');

    if (info.kind === 'pinch') {
      info.target.resizing = false;
      info.target.dragging = false;
      const partner = state.activePointers.get(info.partnerPid);
      if (partner) {
        partner.kind = 'hole';
        partner.offsetX = info.target.x - partner.lastX;
        partner.offsetY = info.target.y - partner.lastY;
      }
      return;
    }

    if (info.kind === 'resize') {
      info.target.resizing = false;
      if (info.moved) addWaterPressure(info.target.x, info.target.y, true);
      return;
    }

    if (info.kind === 'obj') {
      const obj = info.target;
      obj.dragging = false;

      // Check if dropped INTO a Hole!
      let targetHole = null;
      let bestD = Infinity;
      for (const h of state.holes) {
        const d = Math.hypot(obj.x - h.x, (obj.y - h.y) / 0.72);
        if (d < h.r + 22 && d < bestD) {
          bestD = d;
          targetHole = h;
        }
      }
      if (targetHole && info.moved) {
        dropObjectIntoHole(obj, targetHole);
        return;
      }

      if (!info.moved) {
        // Real tactile response when tapping each everyday object/animal!
        audio.playObjectSound(obj.type, 1);
        obj.sx = 1.15;
        obj.sy = 0.86;
        if (obj.type === 'wateringcan' || obj.type === 'bathcup') {
          obj.pourTimer = 0.65;
          spawnWaterSplash(obj.x - 42, obj.y - 6, 12, 160);
          addWaterPressure(obj.x - 40, obj.y, false);
        } else if (obj.type === 'dandelion') {
          obj.vy = -140;
          spawnDandelionSeeds(obj.x, obj.y, 9);
          addWaterPressure(obj.x, obj.y, true);
        } else if (obj.type === 'bubblebottle' || obj.type === 'soap') {
          obj.vy = -160;
          spawnSoapBubbles(obj.x, obj.y - 12, 6);
          addWaterPressure(obj.x, obj.y, true);
        } else if (obj.type === 'ball' || obj.type === 'pingpong') {
          obj.vy = -340;
          obj.vx = (Math.random() - 0.5) * 240;
          addWaterPressure(obj.x, obj.y, true);
        } else if (obj.type === 'marble' || obj.type === 'acorn' || obj.type === 'pinecone') {
          obj.vy = -160;
          obj.vx = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 140);
          addWaterPressure(obj.x, obj.y, true);
        } else if (obj.type === 'sparrow') {
          obj.vy = -270;
          obj.vx = (Math.random() < 0.5 ? -1 : 1) * 160;
          addWaterPressure(obj.x, obj.y, true);
        } else {
          obj.vy = -210;
          obj.vx = (Math.random() - 0.5) * 100;
          addWaterPressure(obj.x, obj.y, true);
        }
      } else {
        obj.vx = Math.max(-560, Math.min(560, obj.vx));
        obj.vy = Math.max(-520, Math.min(440, obj.vy));
        addWaterPressure(obj.x, obj.y, true);
      }
    } else if (info.kind === 'hole') {
      const hole = info.target;
      hole.dragging = false;

      // Check if dragged onto another Hole -> breakthrough merge splash!
      for (const other of state.holes) {
        if (other === hole) continue;
        const d = Math.hypot(hole.x - other.x, (hole.y - other.y) / 0.72);
        if (d < (hole.r + other.r) * 0.62) {
          mergeTwoHoles(hole, other);
          return;
        }
      }

      if (!info.moved) {
        hole.bounceScale = 1.14;
        if (hole.kind === 'water') {
          audio.playSplash(0.9);
          spawnWaterSplash(hole.x, hole.y, 14, 210);
          addWaterPressure(hole.x, hole.y, true);
        } else if (hole.kind === 'foam') {
          audio.playBubblePop(0.95);
          spawnSoapBubbles(hole.x, hole.y, 5);
          addWaterPressure(hole.x, hole.y, true);
        } else if (hole.kind === 'soil') {
          audio.playBloom();
          spawnEarthSpecks(hole.x, hole.y, 'soil', 10);
          spawnFlower(hole.x + (Math.random() - 0.5) * 70, state.h * (0.58 + Math.random() * 0.08), 0.05);
          addWaterPressure(hole.x, hole.y, true);
        } else {
          audio.playDig();
          spawnEarthSpecks(hole.x, hole.y, 'sand', 14);
          addWaterPressure(hole.x, hole.y, true);
        }
      } else {
        addWaterPressure(hole.x, hole.y, true);
      }
    }
  }

  // =========================================================
  // HUD & DOCK BINDINGS
  // =========================================================
  function bindUI() {
    roomBtns.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        audio.unlock();
        const idx = Number(btn.dataset.room);
        roomBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.room) === idx));
        audio.playWaterDrop(1.1 + idx * 0.12);
        setupStage(idx);
      });
    });

    soundBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      const muted = audio.toggleMute();
      soundBtn.querySelector('.icon-sound-on').style.display = muted ? 'none' : 'block';
      soundBtn.querySelector('.icon-sound-off').style.display = muted ? 'block' : 'none';
      if (!muted) audio.playWaterDrop(1.2);
    });

    tidyBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      audio.playDrain();
      setupStage(state.roomIdx);
    });

    pocketBtns.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        audio.unlock();
        if (!state.started) return;

        const kind = btn.dataset.hole;
        const existingIdx = state.holes.findIndex((h) => h.kind === kind);
        if (existingIdx !== -1) {
          // Don't remove the actively gushing fountain hole!
          if (state.gusher && state.gusher.hole === state.holes[existingIdx]) {
            audio.playSplash(1);
            spawnWaterSplash(state.gusher.x, state.gusher.y, 12, 240);
            return;
          }
          const removed = state.holes.splice(existingIdx, 1)[0];
          spawnEarthSpecks(removed.x, removed.y, kind === 'soil' ? 'soil' : 'sand', 10);
          audio.playDig();
          updateDockUI();
          return;
        }

        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = Math.min(groundBounds().groundBottom, rect.top - 52);
        const hole = createHole(kind, cx, cy, DEFAULT_HOLE_R);
        hole.dragging = true;
        state.holes.push(hole);
        updateDockUI();
        audio.playDig();

        state.activePointers.set(e.pointerId, {
          kind: 'hole',
          target: hole,
          offsetX: 0,
          offsetY: -36,
          startX: cx,
          startY: rect.top + rect.height * 0.5,
          lastX: cx,
          lastY: rect.top + rect.height * 0.5,
          moved: true
        });
        canvas.classList.add('dragging');
      });
    });

    canvas.addEventListener('pointerdown', handlePointerDown, { passive: false });
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp, { passive: false });
    window.addEventListener('pointercancel', handlePointerUp, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  }

  // =========================================================
  // REALISTIC SIMULATION LOOP
  // =========================================================
  function update(dt) {
    state.time += dt;

    if (state.curtainOpening && !state.started) {
      state.curtainOpen += dt * 1.5;
      if (state.curtainOpen >= 1) {
        state.curtainOpen = 1;
        state.started = true;
        appEl.classList.add('started');
      }
    }

    if (state.started) {
      state.playElapsed += dt;
    }

    // Smooth faucet stream fade
    if (state.faucetFlow > 0 && !state.gusherActive) {
      state.faucetFlow = Math.max(0, state.faucetFlow - dt * 1.4);
    }

    // Update Water Stream Orbs arcing from faucet/touch into the Water Hole!
    for (let i = state.waterOrbs.length - 1; i >= 0; i--) {
      const orb = state.waterOrbs[i];
      orb.progress += dt / 0.45;
      if (orb.targetHole && state.holes.includes(orb.targetHole)) {
        orb.tx = orb.targetHole.x;
        orb.ty = orb.targetHole.y;
      }
      if (orb.progress >= 1) {
        state.waterOrbs.splice(i, 1);
        const hole = state.holes.includes(orb.targetHole) ? orb.targetHole : getMainWaterHole();
        if (hole && !state.gusherActive) {
          state.pressure = Math.min(PRESSURE_MAX, state.pressure + 1);
          hole.bounceScale = 1.16;
          spawnWaterSplash(hole.x, hole.y, 10 + state.pressure * 2, 165 + state.pressure * 22);
          audio.playGurgle(state.pressure);
          updateGaugeUI();

          if (state.pressure >= PRESSURE_MAX && !state.gusherReady) {
            state.gusherReady = true;
            state.gusherReadyTimer = 0;
            updateGaugeUI();
          }
        }
      }
    }

    // Guaranteed < 60s Natural Faucet Fill (even with 0 touches after starting!)
    if (state.started && !state.gusherActive) {
      if (state.gusherReady) {
        state.gusherReadyTimer += dt;
        const wh = getMainWaterHole();
        if (wh) {
          if (Math.random() < 0.25) spawnWaterSplash(wh.x, wh.y - 12, 2, 180);
          if (state.gusherReadyTimer >= 2.6) {
            triggerGusher(wh);
          }
        }
      } else if (state.gusherCount === 0) {
        state.idleWaterTimer += dt;
        if (state.idleWaterTimer >= 6.6) {
          state.idleWaterTimer = 0;
          const primaryKind = state.roomIdx === 2 ? 'foam' : 'water';
          if (!state.holes.some((h) => h.kind === primaryKind)) {
            const wh = createHole(primaryKind, state.w * 0.32, state.h * 0.72, 72);
            wh.bounceScale = 1;
            state.holes.push(wh);
            updateDockUI();
          }
          addWaterPressure(0, 0, true, true);
        }
      }
    }

    // Update Active Single-Focus Big Change!
    if (state.gusherActive && state.gusher) {
      const g = state.gusher;
      g.x = g.hole.x;
      g.y = g.hole.y;
      if (state.roomIdx === 0) {
        // STAGE 0 (GARDEN): ONLY the tall water pillar rises (no flood, no rainbow, no flower spam!)
        g.power = Math.min(1, g.power + dt * 1.45);
        g.emitTimer -= dt;
        if (g.emitTimer <= 0) {
          g.emitTimer = 0.14;
          spawnWaterSplash(g.x + (Math.random() - 0.5) * 18, g.y - state.h * 0.52 * g.power, 2, 165);
        }
      } else {
        // STAGE 1 (SANDBOX POOL) & STAGE 2 (BATHROOM FOAM MOUNTAIN): smooth unmistakable level rise!
        g.power = 0;
        state.floodLevel = Math.min(1, state.floodLevel + dt * 0.58);
      }
    }

    // Update Blooming Flowers
    for (const fl of state.flowers) {
      if (fl.growth < 1) {
        fl.growth = Math.min(1, fl.growth + dt * (state.gusherActive ? 0.55 : 0.32));
      }
    }

    // Update Water Ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.progress += dt / 1.4;
      rp.r = 8 + rp.maxR * rp.progress;
      if (rp.progress >= 1) state.ripples.splice(i, 1);
    }

    // Update Holes
    for (const h of state.holes) {
      const f = (1 - h.bounceScale) * 130;
      h.bounceVel = (h.bounceVel + f * dt) * Math.pow(0.08, dt);
      h.bounceScale += h.bounceVel * dt;
    }

    // Update Underground Tunnel Transit Queue
    for (let i = state.transitQueue.length - 1; i >= 0; i--) {
      const item = state.transitQueue[i];
      item.timer -= dt;
      if (item.timer <= 0) {
        state.transitQueue.splice(i, 1);
        launchFromTunnel(item);
      }
    }

    // Update Real Objects & Animals (True Gravity, Rolling, Buoyancy, Fountain Juggling!)
    const b = groundBounds();
    for (let i = state.objects.length - 1; i >= 0; i--) {
      const obj = state.objects[i];
      if (obj.wetTimer > 0) obj.wetTimer = Math.max(0, obj.wetTimer - dt);

      obj.svx = (obj.svx + (1 - obj.sx) * 150 * dt) * Math.pow(0.05, dt);
      obj.svy = (obj.svy + (1 - obj.sy) * 150 * dt) * Math.pow(0.05, dt);
      obj.sx += obj.svx * dt;
      obj.sy += obj.svy * dt;

      if (obj.pourTimer > 0) {
        obj.pourTimer = Math.max(0, obj.pourTimer - dt);
        obj.angle = -0.38 * Math.sin((obj.pourTimer / 0.65) * Math.PI);
        if (Math.random() < 0.45) spawnWaterSplash(obj.x - 42, obj.y - 6, 2, 110);
      }

      if (obj.fallState) {
        const fs = obj.fallState;
        fs.progress += dt / 0.22;
        const u = Math.min(1, fs.progress);
        obj.x = fs.startX + (fs.hole.x - fs.startX) * u * u;
        obj.y = fs.startY + (fs.hole.y - fs.startY) * u * u;
        obj.sx = Math.max(0.15, 1 - u * 0.85);
        obj.sy = Math.max(0.15, 1 - u * 0.85);
        if (fs.progress >= 1) {
          obj.sx = 1;
          obj.sy = 1;
          state.objects.splice(i, 1);
          queueTunnelExit(obj, fs.hole);
        }
        continue;
      }

      if (!obj.dragging) {
        const restFloorY = obj.type === 'cat' ? state.h * 0.62 : b.floorY;
        const surfY = waterSurfaceY(obj.x, state.time);
        const inWater = state.floodLevel > 0.14 && obj.y + obj.baseR * 0.35 > surfY;

        // Fountain Jet Balance & Juggling (Stage 0 Garden Water Pillar!)
        if (state.roomIdx === 0 && state.gusherActive && state.gusher && state.gusher.power > 0.35) {
          const g = state.gusher;
          const crownY = g.y - state.h * 0.56 * g.power - 16;
          if (Math.abs(obj.x - g.x) < 46 && obj.y <= g.y + 18 && obj.y >= crownY - 60) {
            if (obj.type === 'ball') {
              // Classic real-world Bernoulli water-jet balance: ball dances & spins right on top of the jet!
              const dy = crownY - obj.y;
              obj.vy += (dy * 18 - obj.vy * 4.5 + Math.sin(state.time * 7) * 55) * dt;
              obj.vx += ((g.x - obj.x) * 10 - obj.vx * 3.5) * dt;
              obj.angle += dt * 4.2;
              obj.wetTimer = 4;
            } else {
              obj.vy -= 1420 * dt;
              obj.vx += (obj.x - g.x) * 4 * dt;
              obj.wetTimer = 4;
            }
          }
        }

        if (inWater && obj.buoyant) {
          // Real Buoyancy! Floats and bobs smoothly on the animated water waves!
          const submerge = obj.y - (surfY - obj.baseR * 0.12);
          obj.vy += (680 - submerge * 28) * dt;
          obj.vy *= Math.pow(0.09, dt);
          obj.vx *= Math.pow(0.45, dt);
          // Gentle river current drift in sandbox!
          if (state.roomIdx === 1) obj.vx += 24 * dt;
          // Tilt slightly with the wave slope
          const waveSlope = Math.cos(obj.x * 0.015 + state.time * 2.8) * 0.12;
          obj.angle += (waveSlope - obj.angle) * Math.min(1, dt * 6);
          obj.wetTimer = Math.max(obj.wetTimer, 1.5);
          obj.shadowY = surfY + 12;
        } else {
          // True Gravity (softened underwater for sinking heavy objects)
          const grav = inWater ? 240 : 880;
          obj.vy += grav * dt;
          obj.vx *= Math.pow(inWater ? 0.2 : obj.rolls ? 0.62 : 0.24, dt);
          if (inWater) obj.vy *= Math.pow(0.45, dt);

          // Real rolling rotation based on horizontal speed!
          if (obj.rolls) {
            obj.angle += (obj.vx * dt) / Math.max(16, obj.baseR);
          } else if (obj.pourTimer <= 0) {
            obj.angle *= Math.pow(0.05, dt);
          }
          obj.shadowY = restFloorY;
        }

        obj.x += obj.vx * dt;
        obj.y += obj.vy * dt;

        // Ground collision with realistic material bounce
        if (obj.y > restFloorY) {
          obj.y = restFloorY;
          if (obj.vy > 130) {
            obj.vy = -obj.vy * obj.bounce;
            obj.sx = 1 + Math.min(0.22, obj.bounce * 0.25);
            obj.sy = 1 - Math.min(0.18, obj.bounce * 0.2);
            if (obj.type === 'ball' || obj.type === 'pingpong') audio.playRubberBounce(Math.min(1, Math.abs(obj.vy) / 280));
            else if (obj.type === 'marble') audio.playMarbleClink();
          } else {
            obj.vy = 0;
          }
        }
        if (obj.y < 84 + obj.baseR * 0.5) {
          obj.y = 84 + obj.baseR * 0.5;
          obj.vy = Math.abs(obj.vy) * 0.4;
        }
        const pad = 26 + obj.baseR;
        if (obj.x < pad) {
          obj.x = pad;
          obj.vx = Math.abs(obj.vx) * 0.65;
        } else if (obj.x > state.w - pad) {
          obj.x = state.w - pad;
          obj.vx = -Math.abs(obj.vx) * 0.65;
        }
      } else {
        obj.shadowY = obj.type === 'cat' ? state.h * 0.62 : b.floorY;
      }
    }

    // Update Peek-Burrows
    for (let i = state.peeks.length - 1; i >= 0; i--) {
      const pk = state.peeks[i];
      pk.elapsed += dt;
      pk.progress = pk.elapsed / pk.duration;
      if (pk.elapsed >= pk.duration) state.peeks.splice(i, 1);
    }

    // Update Ambient Props (Bubbles, Dandelion Seeds, Real Butterflies)
    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.props.splice(i, 1);
        continue;
      }
      if (p.kind === 'bubble') {
        p.x += (p.vx + 14 + Math.sin(state.time * 2.2 + p.seed) * 18) * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.5, dt);
        p.vy = Math.max(-72, p.vy - 12 * dt);
        if (p.y < -40 || p.x > state.w + 40) state.props.splice(i, 1);
      } else if (p.kind === 'seed') {
        p.x += (p.vx + Math.sin(state.time * 1.8 + p.seed) * 14) * dt;
        p.y += (p.vy + Math.cos(state.time * 2.1 + p.seed) * 16) * dt;
        p.vy *= Math.pow(0.5, dt);
        if (p.x > state.w + 40 || p.y < -40) state.props.splice(i, 1);
      } else if (p.kind === 'butterfly') {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(state.time * 6 + p.seed) * 32) * dt;
        if (p.x < 40 || p.x > state.w - 40) p.vx = -p.vx;
        if (p.y < 90 || p.y > state.h * 0.62) p.vy = -p.vy;
      }
    }

    // Update Water & Earth Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.vy += (pt.grav || 580) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  // =========================================================
  // RENDER FRAME
  // =========================================================
  function render() {
    ctx.save();
    ctx.scale(state.dpr, state.dpr);

    const w = state.w;
    const h = state.h;
    const t = state.time;

    // 1. Real Location Stage (Garden / Park Sandbox / Bathroom)
    art.drawStage(ctx, w, h, state.roomIdx, t, state.faucetFlow);

    // 2. Blooming Flowers (only if player specifically planted into soil hole!)
    art.drawBloomedFlowers(ctx, state.flowers, t);

    // 3. Real Physical Holes embedded in the ground/sand/bath floor
    const mainWaterHole = getMainWaterHole();
    for (const hole of state.holes) {
      const pInfo =
        hole === mainWaterHole && !state.gusherActive
          ? { level: state.pressure, max: PRESSURE_MAX, ready: state.gusherReady }
          : null;
      art.drawHole(ctx, hole, t, state.roomIdx, pInfo);
    }

    // 4. Underground Tunnel Rumbling Mounds
    for (const tr of state.transitQueue) {
      art.drawTunnelRumble(ctx, tr, t);
    }

    // 5. Peek-Burrows
    for (const pk of state.peeks) {
      art.drawPeekHole(ctx, pk, t);
    }

    // 6. Stage 0 ONE Big Change: Tall Crystal-Clear Water Pillar (Garden only!)
    if (state.roomIdx === 0) {
      art.drawGusherFountain(ctx, state.gusher, w, h, t);
    }

    // 7. Submerged / Heavy Objects & Dry-Land Animals
    const lookTarget =
      state.objects.find((o) => o.dragging) ||
      state.objects.find((o) => o.type === 'ball' || o.type === 'marble') ||
      null;
    for (const obj of state.objects) {
      if (!obj.dragging && !obj.buoyant) art.drawObject(ctx, obj, t, lookTarget);
    }

    // 8. Stage 1 ONE Big Change (Calm Sandbox Pool) / Stage 2 ONE Big Change (Snowy Foam Mountain)
    if (state.roomIdx !== 0) {
      const originX = state.gusher ? state.gusher.x : w * 0.32;
      art.drawFloodSurface(ctx, w, h, state.roomIdx, state.floodLevel, t, state.ripples, originX);
    }

    // 9. Buoyant Objects (Duck, Leaf Boat, Ball, Sponge, Bucket bobbing cleanly ON TOP!)
    for (const obj of state.objects) {
      if (!obj.dragging && obj.buoyant) art.drawObject(ctx, obj, t, lookTarget);
    }

    // 10. Actively Dragged Objects on top
    for (const obj of state.objects) {
      if (obj.dragging) art.drawObject(ctx, obj, t, lookTarget);
    }

    // 11. Arcing Water Stream Orbs from Faucet/Touch into Water Hole
    for (const orb of state.waterOrbs) {
      art.drawWaterStreamOrb(ctx, orb);
    }

    // 12. Real Soap Bubbles, Dandelion Seeds, Fluttering Butterflies
    for (const p of state.props) {
      art.drawProp(ctx, p, t);
    }

    // 13. Water Splash & Earth Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / 0.35));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 14. Opening Sunlit Frosted Window Curtain
    if (!state.started) {
      art.drawStartCurtain(ctx, w, h, t, state.curtainOpen);
    }

    ctx.restore();
  }

  // =========================================================
  // BOOTSTRAP
  // =========================================================
  let lastTs = 0;
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function init() {
    initGauge();
    resize();
    setupStage(0);
    bindUI();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  init();
  window.Pokkari.state = state;
})();

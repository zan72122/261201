(function () {
  'use strict';

  const { audio, art } = window.Pokkari;
  const TAU = Math.PI * 2;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const appEl = document.getElementById('app');
  const garlandEl = document.getElementById('discovery-garland');
  const roomBtns = Array.from(document.querySelectorAll('.room-btn'));
  const pocketBtns = Array.from(document.querySelectorAll('.hole-pocket'));
  const soundBtn = document.getElementById('btn-sound');
  const tidyBtn = document.getElementById('btn-tidy');

  const MIN_HOLE_R = 42;
  const MAX_HOLE_R = 148;
  const DEFAULT_HOLE_R = 76;

  const ROOM_TOYS = [
    ['cake', 'teapot', 'cat', 'flower', 'clock'],
    ['bunny', 'umbrella', 'wateringcan', 'apple', 'duck'],
    ['bear', 'crown', 'train', 'balloon', 'doll']
  ];

  const BONUS_TOYS = ['donut', 'wand', 'ball', 'paperboat'];

  const COMBOS = [
    { key: 'ocean+star', color: 'linear-gradient(135deg, #5EE6DC, #6E62D6)' },
    { key: 'cloud+ocean', color: 'linear-gradient(135deg, #5EE6DC, #FFB5C9)' },
    { key: 'music+ocean', color: 'linear-gradient(135deg, #5EE6DC, #FFE066)' },
    { key: 'cloud+star', color: 'linear-gradient(135deg, #7A6CE0, #FFD6A5)' },
    { key: 'music+star', color: 'linear-gradient(135deg, #6E62D6, #FF8A75)' },
    { key: 'cloud+music', color: 'linear-gradient(135deg, #FFB5C9, #FFE066)' }
  ];

  const PEEK_KINDS = ['eyes', 'bunny', 'frog', 'bird', 'moon', 'octo', 'daisy'];

  const state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(2, window.devicePixelRatio || 1),
    time: 0,
    started: false,
    curtainOpen: 0,
    curtainOpening: false,
    hasMovedHole: false,
    hintAlpha: 1,

    roomIdx: 0,
    worldDim: 'room', // 'room' | 'ocean' | 'star' | 'cloud' | 'music'
    worldFlipCount: 0,
    playElapsed: 0,
    flipCharge: 0,
    FLIP_MAX: 5,
    flipTargetHoleId: null,
    flipReady: false,
    flipReadyTimer: 0,
    lastChargeTime: -10,
    idleChargeTimer: 0,
    chargeOrbs: [],
    worldFlip: null,

    holes: [],
    toys: [],
    peeks: [],
    props: [],
    particles: [],
    fusions: [],
    transitQueue: [],

    discoveredCombos: new Set(),
    unlockedBonusCount: 0,
    activePointers: new Map()
  };

  // =========================================================
  // DISCOVERY GARLAND UI
  // =========================================================
  function initGarland() {
    garlandEl.innerHTML = '';
    COMBOS.forEach((c) => {
      const slot = document.createElement('span');
      slot.className = 'gem-slot';
      slot.dataset.combo = c.key;
      garlandEl.appendChild(slot);
    });
  }

  function markComboDiscovered(key) {
    const isNew = !state.discoveredCombos.has(key);
    state.discoveredCombos.add(key);
    const combo = COMBOS.find((c) => c.key === key);
    const slot = garlandEl.querySelector(`[data-combo="${key}"]`);
    if (slot && combo) {
      slot.style.background = combo.color;
      slot.classList.add('found');
      slot.classList.remove('pop');
      void slot.offsetWidth;
      slot.classList.add('pop');
    }
    return isNew;
  }

  function updateDockUI() {
    pocketBtns.forEach((btn) => {
      const dim = btn.dataset.hole;
      const active =
        state.worldDim === dim ||
        state.holes.some((h) => h.dim === dim) ||
        state.fusions.some((f) => f.dimA === dim || f.dimB === dim);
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

    // Keep holes & toys safely inside resized viewport
    state.holes.forEach(clampHole);
    state.toys.forEach(clampToy);
  }

  function safeBounds() {
    return {
      left: 52,
      right: state.w - 52,
      top: 86,
      bottom: state.h - 102,
      floorY: state.h * 0.78
    };
  }

  function clampHole(h) {
    const b = safeBounds();
    const pad = Math.min(h.r * 0.5, 44);
    h.x = Math.max(b.left + pad * 0.3, Math.min(b.right - pad * 0.3, h.x));
    h.y = Math.max(b.top + pad * 0.3, Math.min(b.bottom - pad * 0.3, h.y));
  }

  function clampToy(toy) {
    const b = safeBounds();
    const rad = toy.baseR * toy.scale * 0.7;
    toy.x = Math.max(24 + rad, Math.min(state.w - 24 - rad, toy.x));
    toy.y = Math.max(76 + rad * 0.5, Math.min(b.bottom + 14, toy.y));
  }

  function createHole(dim, x, y, r = DEFAULT_HOLE_R) {
    return {
      id: Math.random().toString(36).slice(2),
      dim,
      x,
      y,
      vx: 0,
      vy: 0,
      r,
      targetR: r,
      bounceScale: 0.25,
      bounceVel: 0,
      slurpPulse: 0,
      seed: Math.random() * 100,
      dragging: false,
      resizing: false,
      fusionHold: 0
    };
  }

  function createToy(type, x, y) {
    return {
      id: Math.random().toString(36).slice(2),
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      baseR: 42,
      scale: 1.15,
      targetScale: 1.15,
      sx: 1,
      sy: 1,
      svx: 0,
      svy: 0,
      angle: 0,
      vAngle: 0,
      dim: null,
      seed: Math.random() * 100,
      dragging: false,
      happyTimer: 0,
      xrayTimer: 0,
      xrayDim: null,
      slurpState: null // { hole, progress, startX, startY, startScale }
    };
  }

  function setupRoomToys(roomIdx, includeUnlockedBonus = true) {
    state.toys = [];
    state.transitQueue = [];
    const list = ROOM_TOYS[roomIdx].slice();
    if (includeUnlockedBonus) {
      for (let i = 0; i < state.unlockedBonusCount && i < BONUS_TOYS.length; i++) {
        list.push(BONUS_TOYS[i]);
      }
    }
    const count = list.length;
    const span = Math.min(state.w * 0.78, count * 155);
    const startX = (state.w - span) * 0.5 + span / (count * 2);
    const floorY = state.h * 0.74;

    list.forEach((type, i) => {
      const tx = startX + (span * i) / count;
      // Place Mochi-Cat / center toy slightly up on first room so it peeks through start curtain!
      const isCenter = i === Math.floor(count / 2);
      const ty = isCenter && !state.started ? state.h * 0.51 : floorY - (i % 2) * 28;
      const toy = createToy(type, tx, ty);
      if (type === 'balloon') toy.y = state.h * 0.42;
      state.toys.push(toy);
    });
  }

  function setupInitialHoles() {
    // Start with 2 holes at DIFFERENT sizes so size-scaling magic is immediately discoverable!
    const smallR = Math.max(52, Math.min(60, state.w * 0.056));
    const bigR = Math.max(82, Math.min(96, state.w * 0.088));
    state.holes = [
      createHole('ocean', state.w * 0.24, state.h * 0.36, smallR),
      createHole('star', state.w * 0.76, state.h * 0.38, bigR)
    ];
    state.holes.forEach((h) => {
      h.bounceScale = 1;
    });
    updateDockUI();
  }

  // =========================================================
  // PARTICLES & INTERACTIVE PROPS
  // =========================================================
  function spawnParticles(x, y, count, colors, shape = 'circle', speed = 170) {
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 200) state.particles.shift();
      const a = Math.random() * TAU;
      const spd = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 4 + Math.random() * 6,
        color: colors[i % colors.length],
        shape,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
        rot: Math.random() * TAU,
        vRot: (Math.random() - 0.5) * 6
      });
    }
  }

  function spawnDimBurst(x, y, dim, count = 14) {
    const map = {
      ocean: { cols: ['#6CE8DF', '#A8F9FF', '#FFFDF7', '#FFE066'], shape: 'circle' },
      star: { cols: ['#FFE472', '#FFF9C4', '#B8D4FF', '#FF9EC7'], shape: 'star' },
      cloud: { cols: ['#FFFDF7', '#FFB5C9', '#FFD6A5', '#A0E8AF'], shape: 'circle' },
      music: { cols: ['#FF7B9C', '#FFE066', '#6CE8DF', '#9BB8FF'], shape: 'star' }
    };
    const cfg = map[dim] || map.star;
    spawnParticles(x, y, count, cfg.cols, cfg.shape, 210);
  }

  function spawnPropsFromHole(hole, count = 3) {
    const maxProps = 26;
    for (let i = 0; i < count; i++) {
      if (state.props.length >= maxProps) state.props.shift();
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 110 + Math.random() * 140;
      const seed = Math.random() * 100;

      if (hole.dim === 'ocean') {
        state.props.push({
          kind: 'bubble',
          x: hole.x + (Math.random() - 0.5) * hole.r * 0.7,
          y: hole.y + (Math.random() - 0.5) * hole.r * 0.5,
          vx: (Math.random() - 0.5) * 90,
          vy: -60 - Math.random() * 75,
          r: 18 + Math.random() * 16,
          life: 9 + Math.random() * 4,
          seed
        });
      } else if (hole.dim === 'star') {
        const cols = ['#FFE472', '#B8D4FF', '#FFC2DC', '#A8F5DF'];
        state.props.push({
          kind: 'starmarble',
          x: hole.x,
          y: hole.y,
          vx: Math.cos(a) * spd * 1.4,
          vy: Math.sin(a) * spd * 1.3 - 60,
          r: 18 + Math.random() * 8,
          color: cols[i % cols.length],
          angle: 0,
          vAngle: (Math.random() - 0.5) * 6,
          life: 10 + Math.random() * 4,
          seed
        });
      } else if (hole.dim === 'cloud') {
        if (i === 0) {
          state.props.push({
            kind: 'cushion',
            x: hole.x + (Math.random() - 0.5) * 40,
            y: hole.y,
            vx: (Math.random() - 0.5) * 70,
            vy: -40 - Math.random() * 50,
            r: 32,
            life: 11,
            seed
          });
        }
      } else if (hole.dim === 'music') {
        const cols = ['#FF6E91', '#6C9BFF', '#5BC8AF', '#FFB347'];
        state.props.push({
          kind: 'note',
          x: hole.x,
          y: hole.y,
          vx: Math.cos(a) * spd,
          vy: -80 - Math.random() * 90,
          r: 18 + Math.random() * 6,
          color: cols[i % cols.length],
          life: 7.5,
          seed
        });
      } else if (hole.dim === 'room') {
        spawnParticles(hole.x, hole.y, 4, ['#FF8FA3', '#FFE066', '#FFFDF7'], 'heart', 150);
      }
    }

    hole.bounceScale = 1.24;
    if (hole.dim === 'ocean') audio.playBubblePop(0.9);
    else if (hole.dim === 'star') audio.playStarChime();
    else if (hole.dim === 'cloud') audio.playCloudPuff();
    else if (hole.dim === 'music') audio.playMusicNote();
    else if (hole.dim === 'room') audio.playRoomSwitch(state.roomIdx);
  }

  // =========================================================
  // WORLD-FLIP CHARGE ORBS & INSIDE-OUT WORLD FLIP! (< 60s MAGIC!)
  // =========================================================
  function getFlipTargetHole(preferredHole = null) {
    if (preferredHole && state.holes.includes(preferredHole) && preferredHole.dim !== state.worldDim) {
      if (!state.flipReady) {
        state.flipTargetHoleId = preferredHole.id;
      }
      return preferredHole;
    }
    const existing = state.holes.find((h) => h.id === state.flipTargetHoleId && h.dim !== state.worldDim);
    if (existing) return existing;
    const candidate = state.holes.find((h) => h.dim !== state.worldDim) || null;
    state.flipTargetHoleId = candidate ? candidate.id : null;
    return candidate;
  }

  function sendFlipCharge(fromX, fromY, preferredHole = null, force = false) {
    if (!state.started || state.worldFlip) return;

    // If a hole is already 5/5 READY, a player touch immediately launches the World Flip!
    if (state.flipReady) {
      const target = getFlipTargetHole(preferredHole);
      if (target && (force || state.flipReadyTimer > 0.35 || preferredHole === target)) {
        triggerWorldFlip(target);
      }
      return;
    }

    if (!force && state.time - state.lastChargeTime < 0.22) return;

    const target = getFlipTargetHole(preferredHole);
    if (!target) return;

    state.lastChargeTime = state.time;
    state.idleChargeTimer = 0;

    const colors = ['#FF8FA3', '#FFE066', '#6CE8DF', '#9BB8FF', '#D1A6FF'];
    const color = colors[(state.flipCharge + state.chargeOrbs.length) % colors.length];
    const mx = (fromX + target.x) * 0.5 + (Math.random() - 0.5) * 90;
    const my = Math.min(fromY, target.y) - 70;

    state.chargeOrbs.push({
      sx: fromX,
      sy: fromY,
      mx,
      my,
      tx: target.x,
      ty: target.y,
      targetHole: target,
      color,
      progress: 0
    });
  }

  function triggerWorldFlip(hole) {
    if (state.worldFlip || !hole) return;
    const oldWorld = state.worldDim;
    const newWorld = hole.dim === oldWorld ? 'room' : hole.dim;

    // Release any held pointers cleanly so nothing sticks mid-flip
    state.activePointers.clear();
    canvas.classList.remove('dragging');
    state.holes.forEach((h) => {
      h.dragging = false;
      h.resizing = false;
    });
    state.toys.forEach((t) => {
      t.dragging = false;
    });

    state.flipReady = false;
    state.flipReadyTimer = 0;
    state.flipCharge = 0;
    state.chargeOrbs = [];

    audio.playWorldFlip(newWorld);
    spawnDimBurst(hole.x, hole.y, newWorld === 'room' ? 'star' : newWorld, 28);

    state.worldFlip = {
      x: hole.x,
      y: hole.y,
      startR: hole.r,
      oldWorld,
      newWorld,
      hole,
      elapsed: 0,
      duration: 1.15,
      progress: 0,
      swapped: false
    };
  }

  function applyWorldFlipSwap(flip) {
    state.worldDim = flip.newWorld;
    state.worldFlipCount++;
    state.hasMovedHole = true;
    state.idleChargeTimer = 0;
    state.flipTargetHoleId = null;

    // THE INSIDE-OUT TWIST: the hole that swallowed the screen now holds the PREVIOUS world!
    flip.hole.dim = flip.oldWorld;
    flip.hole.r = Math.max(76, Math.min(92, state.w * 0.08));
    flip.hole.targetR = flip.hole.r;
    flip.hole.x = Math.max(150, Math.min(state.w - 150, flip.x));
    flip.hole.y = Math.max(155, Math.min(state.h - 175, flip.y));
    flip.hole.bounceScale = 1.38;

    // Remove any duplicate hole showing the world we're now inside
    state.holes = state.holes.filter((h) => h === flip.hole || h.dim !== state.worldDim);
    if (!state.holes.includes(flip.hole)) {
      state.holes.push(flip.hole);
    }

    // Ensure at least 2 holes exist so portal play & further flips stay immediately inviting!
    if (state.holes.length < 2) {
      const nextDim = ['ocean', 'star', 'cloud', 'music'].find(
        (d) => d !== state.worldDim && !state.holes.some((h) => h.dim === d)
      );
      if (nextDim) {
        const ox = flip.hole.x < state.w * 0.5 ? state.w * 0.74 : state.w * 0.26;
        const extra = createHole(nextDim, ox, state.h * 0.36, 82);
        extra.bounceScale = 1.25;
        state.holes.push(extra);
      }
    }

    // Every toy in the room leaps happily and transforms into the new full-screen world!
    const nextToyDim = flip.newWorld === 'room' ? null : flip.newWorld;
    state.toys.forEach((toy) => {
      toy.dim = nextToyDim;
      toy.happyTimer = 3.2;
      toy.vy = -240 - Math.random() * 140;
      toy.vx = (Math.random() - 0.5) * 140;
      toy.sx = 1.3;
      toy.sy = 0.72;
    });

    // Welcome shower of interactive full-screen props!
    if (flip.newWorld === 'ocean') {
      for (let i = 0; i < 6; i++) {
        state.props.push({
          kind: i < 4 ? 'bubble' : 'jelly',
          x: state.w * (0.14 + i * 0.14),
          y: state.h * (0.65 - (i % 2) * 0.18),
          vx: (Math.random() - 0.5) * 90,
          vy: -65 - Math.random() * 45,
          r: i < 4 ? 22 + Math.random() * 14 : 24,
          color: i === 4 ? '#C8A8FF' : '#FFB3DA',
          life: 10,
          seed: Math.random() * 100
        });
      }
    } else if (flip.newWorld === 'star') {
      const cols = ['#FFE472', '#B8D4FF', '#FFC2DC', '#A8F5DF'];
      for (let i = 0; i < 5; i++) {
        state.props.push({
          kind: 'starmarble',
          x: state.w * (0.16 + i * 0.17),
          y: state.h * 0.3,
          vx: (Math.random() - 0.5) * 160,
          vy: -110 - Math.random() * 80,
          r: 20 + Math.random() * 6,
          color: cols[i % cols.length],
          angle: 0,
          vAngle: 4,
          life: 10,
          seed: Math.random() * 100
        });
      }
    } else if (flip.newWorld === 'cloud') {
      for (let i = 0; i < 3; i++) {
        state.props.push({
          kind: 'cushion',
          x: state.w * (0.24 + i * 0.26),
          y: state.h * 0.55,
          vx: (Math.random() - 0.5) * 40,
          vy: -60,
          r: 34,
          life: 12,
          seed: Math.random() * 100
        });
      }
    } else if (flip.newWorld === 'music') {
      const cols = ['#FF6E91', '#6C9BFF', '#5BC8AF', '#FFE066'];
      for (let i = 0; i < 6; i++) {
        state.props.push({
          kind: 'note',
          x: state.w * (0.15 + i * 0.14),
          y: state.h * 0.55,
          vx: (Math.random() - 0.5) * 90,
          vy: -90 - Math.random() * 60,
          r: 20,
          color: cols[i % cols.length],
          life: 8.5,
          seed: Math.random() * 100
        });
      }
    }

    spawnParticles(state.w * 0.5, state.h * 0.42, 26, ['#FFE066', '#FF8FA3', '#6CE8DF', '#C3A6FF'], 'star', 290);
    updateDockUI();
  }

  // =========================================================
  // HOLE x HOLE FUSION FIESTA!
  // =========================================================
  function triggerFusion(h1, h2) {
    // If either hole is the Cozy Room Hole, fusing flips the world gracefully!
    if (h1.dim === 'room' || h2.dim === 'room') {
      const roomHole = h1.dim === 'room' ? h1 : h2;
      triggerWorldFlip(roomHole);
      return;
    }

    const dims = [h1.dim, h2.dim].sort();
    const key = dims.join('+');
    const comboIdx = Math.max(0, COMBOS.findIndex((c) => c.key === key));

    const fx = (h1.x + h2.x) * 0.5;
    const fy = (h1.y + h2.y) * 0.5;

    // Remove both holes from active list temporarily; store them inside the fusion!
    state.holes = state.holes.filter((h) => h !== h1 && h !== h2);
    // Cancel any pointers holding h1 or h2
    for (const [pid, info] of state.activePointers.entries()) {
      if (info.target === h1 || info.target === h2) {
        state.activePointers.delete(pid);
      }
    }

    const isNew = markComboDiscovered(key);
    audio.playFusion(comboIdx);
    spawnDimBurst(fx, fy, h1.dim, 18);
    spawnDimBurst(fx, fy, h2.dim, 18);

    const fusion = {
      key,
      dimA: h1.dim,
      dimB: h2.dim,
      h1,
      h2,
      x: Math.max(130, Math.min(state.w - 130, fx)),
      y: Math.max(135, Math.min(state.h - 155, fy)),
      maxR: Math.min(138, Math.min(state.w, state.h) * 0.2),
      elapsed: 0,
      duration: 3.7,
      progress: 0,
      emitTimer: 0,
      shouldSpawnBonus: isNew && state.unlockedBonusCount < BONUS_TOYS.length
    };

    state.fusions.push(fusion);

    // Make every toy in the room bounce in celebration!
    state.toys.forEach((toy) => {
      toy.happyTimer = 3.5;
      toy.vy = -180 - Math.random() * 110;
      toy.sx = 1.26;
      toy.sy = 0.76;
    });
  }

  function emitFusionSpectacle(f) {
    const maxProps = 32;
    if (state.props.length >= maxProps) state.props.shift();
    const a = Math.random() * TAU;

    if (f.key === 'ocean+star') {
      // Glowing pastel star-jellyfish swimming across the room!
      const cols = ['#C8A8FF', '#8FF5EE', '#FFB3DA', '#FFE488'];
      state.props.push({
        kind: 'jelly',
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * (85 + Math.random() * 75),
        vy: Math.sin(a) * (65 + Math.random() * 65) - 30,
        r: 22 + Math.random() * 10,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 8.5,
        seed: Math.random() * 100
      });
    } else if (f.key === 'cloud+ocean') {
      // Giant rainbow bubbles & fluffy cloud cushions!
      state.props.push({
        kind: Math.random() < 0.75 ? 'bubble' : 'cushion',
        x: f.x + (Math.random() - 0.5) * 70,
        y: f.y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 140,
        vy: -90 - Math.random() * 90,
        r: 26 + Math.random() * 18,
        life: 8.5,
        seed: Math.random() * 100
      });
    } else if (f.key === 'music+ocean') {
      // Whale fountain of musical notes & bubbles!
      const cols = ['#FF6E91', '#FFE066', '#6CE8DF', '#9BB8FF'];
      state.props.push({
        kind: Math.random() < 0.55 ? 'note' : 'bubble',
        x: f.x,
        y: f.y - f.maxR * 0.4,
        vx: (Math.random() - 0.5) * 210,
        vy: -170 - Math.random() * 100,
        r: 19 + Math.random() * 8,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 7,
        seed: Math.random() * 100
      });
    } else if (f.key === 'cloud+star') {
      // Cotton-candy comets!
      const cols = ['#FFD6E0', '#FFE8A3', '#C9F5E8', '#D6C4FF'];
      state.props.push({
        kind: 'comet',
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * (170 + Math.random() * 110),
        vy: Math.sin(a) * (120 + Math.random() * 90),
        r: 18 + Math.random() * 7,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 6.5,
        seed: Math.random() * 100
      });
    } else if (f.key === 'music+star') {
      // Disco-moon star & note shower!
      const cols = ['#FFE472', '#FF7B9C', '#7FE3D3', '#C3A6FF'];
      state.props.push({
        kind: Math.random() < 0.5 ? 'starmarble' : 'note',
        x: f.x,
        y: f.y,
        vx: Math.cos(a) * 180,
        vy: Math.sin(a) * 140 - 80,
        r: 18 + Math.random() * 6,
        color: cols[Math.floor(Math.random() * cols.length)],
        angle: 0,
        vAngle: 5,
        life: 7.5,
        seed: Math.random() * 100
      });
    } else {
      // cloud+music: Confetti balloon fiesta!
      const cols = ['#FF9BB5', '#FFE066', '#7CE3C4', '#9BB8FF', '#D1B3FF'];
      state.props.push({
        kind: 'balloonprop',
        x: f.x + (Math.random() - 0.5) * 60,
        y: f.y,
        vx: (Math.random() - 0.5) * 110,
        vy: -85 - Math.random() * 70,
        r: 22 + Math.random() * 9,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 8.5,
        seed: Math.random() * 100
      });
    }
  }

  // =========================================================
  // PORTAL SLURP & SIZE-SCALING LAUNCH
  // =========================================================
  function startSlurpToy(toy, entryHole) {
    toy.dragging = false;
    toy.slurpState = {
      hole: entryHole,
      progress: 0,
      startX: toy.x,
      startY: toy.y,
      startScale: toy.scale
    };
    entryHole.slurpPulse = 1.0;
    entryHole.bounceScale = 1.18;
    audio.playSlurp();
    spawnDimBurst(entryHole.x, entryHole.y, entryHole.dim, 10);
  }

  function queuePortalExit(toy, entryHole) {
    // Pick exit hole (prefer another active hole in the room!)
    const others = state.holes.filter((h) => h !== entryHole);
    let exitHole = entryHole;
    if (others.length > 0) {
      // Pick the farthest other hole for the funniest cross-room launch!
      others.sort((a, b) => {
        const da = Math.hypot(a.x - entryHole.x, a.y - entryHole.y);
        const db = Math.hypot(b.x - entryHole.x, b.y - entryHole.y);
        return db - da;
      });
      exitHole = others[0];
    }

    // Calculate awesome size-scaling ratio!
    let nextScale;
    if (exitHole !== entryHole) {
      const ratio = exitHole.r / Math.max(36, entryHole.r);
      nextScale = toy.scale * Math.pow(ratio, 0.95);
    } else {
      nextScale = (exitHole.r / DEFAULT_HOLE_R) * 1.15;
    }
    nextScale = Math.max(0.56, Math.min(2.05, nextScale));

    state.transitQueue.push({
      toy,
      exitHole,
      nextScale,
      nextDim: exitHole.dim,
      timer: 0.28
    });
  }

  function launchToyFromHole(item) {
    const { toy, nextScale, nextDim } = item;
    // In case exitHole was put away during transit, fallback to any hole or center
    let hole = item.exitHole;
    if (!state.holes.includes(hole)) {
      hole = state.holes[0] || { x: state.w * 0.5, y: state.h * 0.4, dim: nextDim, bounceScale: 1 };
    }

    toy.slurpState = null;
    toy.x = hole.x;
    toy.y = hole.y;
    toy.scale = nextScale;
    toy.dim = nextDim === 'room' ? null : nextDim;
    toy.happyTimer = 1.9;
    toy.sx = 0.65;
    toy.sy = 1.42;

    // Launch gracefully across the room so the toy arcs clear of the exit hole!
    const dirToCenter = Math.sign(state.w * 0.5 - hole.x) || (Math.random() < 0.5 ? -1 : 1);
    const speedBoost = (nextDim === 'ocean' || nextDim === 'star') ? 1.45 : 1.15;
    toy.vx = (dirToCenter * (210 + Math.random() * 110) + (Math.random() - 0.5) * 60) * speedBoost;
    toy.vy = (-260 - Math.random() * 110) * (nextDim === 'star' ? 0.85 : 1);
    toy.vAngle = (Math.random() - 0.5) * 4;

    if (hole.bounceScale != null) {
      hole.bounceScale = 1.32;
      hole.slurpPulse = 0.9;
    }

    audio.playLaunch(nextScale);
    if (nextDim === 'room') {
      audio.playRoomSwitch(state.roomIdx);
      spawnParticles(hole.x, hole.y, 16, ['#FF8FA3', '#FFE066', '#FFFDF7'], 'heart', 200);
    } else {
      audio.playTransform(nextDim);
      spawnDimBurst(hole.x, hole.y, nextDim, 18);
    }
    state.toys.push(toy);
    sendFlipCharge(hole.x, hole.y, hole);
  }

  // =========================================================
  // PEEK-HOLES (Tap anywhere on empty room!)
  // =========================================================
  function spawnPeekHole(x, y) {
    const b = safeBounds();
    const px = Math.max(46, Math.min(state.w - 46, x));
    const py = Math.max(b.top, Math.min(b.bottom, y));
    const kind = PEEK_KINDS[Math.floor(Math.random() * PEEK_KINDS.length)];
    if (state.peeks.length > 7) state.peeks.shift();
    state.peeks.push({
      x: px,
      y: py,
      r: 34 + Math.random() * 10,
      kind,
      elapsed: 0,
      duration: 2.3,
      progress: 0,
      seed: Math.random() * 100
    });
    audio.playPeek(kind);
    spawnParticles(px, py, 7, ['#FFE066', '#FF9BB5', '#7FE3D3', '#FFFDF7'], 'star', 110);

    // Frog blows a cute floating soap bubble!
    if (kind === 'frog') {
      state.props.push({
        kind: 'bubble',
        x: px,
        y: py - 10,
        vx: (Math.random() - 0.5) * 40,
        vy: -75,
        r: 18,
        life: 7,
        seed: Math.random() * 100
      });
    } else if (kind === 'bird') {
      state.props.push({
        kind: 'note',
        x: px,
        y: py - 14,
        vx: (Math.random() - 0.5) * 50,
        vy: -85,
        r: 15,
        color: '#6C9BFF',
        life: 5,
        seed: Math.random() * 100
      });
    }
    sendFlipCharge(px, py);
  }

  // =========================================================
  // INPUT HANDLING (Multi-Touch Pointer Events!)
  // =========================================================
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function findPropAt(x, y) {
    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.r + 22) return p;
    }
    return null;
  }

  function popProp(prop) {
    const idx = state.props.indexOf(prop);
    if (idx === -1) return;

    if (prop.kind === 'cushion') {
      // Cloud cushion squishes & bounces instead of vanishing!
      prop.vy = -170;
      prop.vx += (Math.random() - 0.5) * 120;
      audio.playCloudPuff();
      spawnParticles(prop.x, prop.y, 8, ['#FFFDF7', '#FFB5C9', '#FFE066'], 'circle', 130);
      return;
    }

    if (prop.kind === 'starmarble') {
      prop.vy = -260;
      prop.vx = (Math.random() - 0.5) * 260;
      prop.vAngle = (Math.random() - 0.5) * 10;
      audio.playStarChime();
      spawnParticles(prop.x, prop.y, 8, ['#FFE472', '#FFFDF7', '#B8D4FF'], 'star', 140);
      return;
    }

    state.props.splice(idx, 1);
    if (prop.kind === 'bubble') {
      audio.playBubblePop(prop.r / 24);
      spawnParticles(prop.x, prop.y, 9, ['#A8F9FF', '#FFFDF7', '#FFB8E2'], 'circle', 150);
    } else if (prop.kind === 'note') {
      audio.playMusicNote();
      spawnParticles(prop.x, prop.y, 8, [prop.color || '#FF6E91', '#FFE066'], 'star', 140);
    } else if (prop.kind === 'jelly') {
      audio.playStarChime();
      audio.playBubblePop(1.1);
      spawnParticles(prop.x, prop.y, 12, [prop.color || '#C8A8FF', '#FFE472', '#FFFDF7'], 'star', 170);
    } else if (prop.kind === 'balloonprop') {
      audio.playPoko(1.3);
      spawnParticles(prop.x, prop.y, 12, [prop.color || '#FF9BB5', '#FFE066', '#FFFDF7'], 'circle', 190);
    } else {
      audio.playStarChime();
      spawnParticles(prop.x, prop.y, 10, ['#FFE472', '#FFB5C9', '#FFFDF7'], 'star', 160);
    }
  }

  function handlePointerDown(e) {
    e.preventDefault();
    audio.unlock();
    const pos = getCanvasPos(e);

    // 1. Start Curtain: any tap opens the magic peephole into the room!
    if (!state.started) {
      if (!state.curtainOpening) {
        state.curtainOpening = true;
        audio.playOpenCurtain();
        spawnParticles(state.w * 0.5, state.h * 0.5, 22, ['#FFE066', '#FF8FA3', '#6CE8DF', '#C3A6FF'], 'star', 260);
      }
      return;
    }

    if (state.worldFlip) return;

    // 1b. If a Hole is 5/5 READY to flip the world, tapping it (or tapping anywhere after 0.35s) launches the Inside-Out Flip!
    if (state.flipReady) {
      const readyHole = getFlipTargetHole();
      if (readyHole) {
        const hitReady = Math.hypot(pos.x - readyHole.x, pos.y - readyHole.y) <= readyHole.r + 36;
        if (hitReady || state.flipReadyTimer > 0.35) {
          triggerWorldFlip(readyHole);
          return;
        }
      }
    }

    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }

    // 2. Check Hole Stretch Handles first (generous 32px radius!)
    for (let i = state.holes.length - 1; i >= 0; i--) {
      const hole = state.holes[i];
      const hp = art.getHoleHandlePos(hole);
      if (Math.hypot(pos.x - hp.x, pos.y - hp.y) <= 32) {
        hole.resizing = true;
        state.hasMovedHole = true;
        state.activePointers.set(e.pointerId, {
          kind: 'resize',
          target: hole,
          startX: pos.x,
          startY: pos.y,
          moved: false
        });
        canvas.classList.add('dragging');
        audio.playPoko(1.2);
        return;
      }
    }

    // 3. Check 2-finger pinch on an already-dragged Hole!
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

    // 4. Check Toys (topmost first, generous hitbox!)
    for (let i = state.toys.length - 1; i >= 0; i--) {
      const toy = state.toys[i];
      if (toy.slurpState) continue;
      const hitR = Math.max(46, toy.baseR * toy.scale * 1.15);
      if (Math.hypot(pos.x - toy.x, pos.y - toy.y) <= hitR) {
        // Bring toy to top
        state.toys.splice(i, 1);
        state.toys.push(toy);
        toy.dragging = true;
        toy.vx = 0;
        toy.vy = 0;
        toy.sx = 1.16;
        toy.sy = 0.86;
        state.activePointers.set(e.pointerId, {
          kind: 'toy',
          target: toy,
          offsetX: toy.x - pos.x,
          offsetY: toy.y - pos.y,
          startX: pos.x,
          startY: pos.y,
          lastX: pos.x,
          lastY: pos.y,
          moved: false
        });
        canvas.classList.add('dragging');
        audio.playPoko(1.05);
        return;
      }
    }

    // 5. Check Holes (topmost first!)
    for (let i = state.holes.length - 1; i >= 0; i--) {
      const hole = state.holes[i];
      if (Math.hypot(pos.x - hole.x, pos.y - hole.y) <= hole.r + 14) {
        state.holes.splice(i, 1);
        state.holes.push(hole);
        hole.dragging = true;
        hole.bounceScale = 1.08;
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
        audio.playPoko(0.92);
        return;
      }
    }

    // 6. Check Interactive Props (bubbles, star marbles, cushions, jellyfish, notes!)
    const prop = findPropAt(pos.x, pos.y);
    if (prop) {
      popProp(prop);
      sendFlipCharge(pos.x, pos.y);
      return;
    }

    // 7. Check existing Peek-Holes (tap an open peek-hole to giggle & sparkle!)
    for (const pk of state.peeks) {
      if (Math.hypot(pos.x - pk.x, pos.y - pk.y) <= pk.r + 16) {
        pk.elapsed = Math.min(pk.elapsed, 0.4);
        audio.playPeek(pk.kind);
        spawnParticles(pk.x, pk.y, 10, ['#FFE066', '#FF8FA3', '#6CE8DF'], 'star', 160);
        sendFlipCharge(pk.x, pk.y);
        return;
      }
    }

    // 8. Empty background tap -> Pop open a cute Peek-Hole!
    spawnPeekHole(pos.x, pos.y);
  }

  function handlePointerMove(e) {
    const info = state.activePointers.get(e.pointerId);
    const pos = getCanvasPos(e);

    // Bonus delight: gliding a finger across floating bubbles pops them!
    if (!info && e.buttons > 0) {
      const prop = findPropAt(pos.x, pos.y);
      if (prop && prop.kind === 'bubble') popProp(prop);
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
        if (Math.abs(nextR - info.target.r) > 2) {
          audio.playStretchTick((nextR - MIN_HOLE_R) / (MAX_HOLE_R - MIN_HOLE_R));
        }
        info.target.r = nextR;
        info.target.targetR = nextR;
      }
      return;
    }

    if (info.kind === 'resize') {
      const hole = info.target;
      const dist = Math.hypot(pos.x - hole.x, pos.y - hole.y);
      const nextR = Math.max(MIN_HOLE_R, Math.min(MAX_HOLE_R, dist - 4));
      if (Math.abs(nextR - hole.r) > 3) {
        audio.playStretchTick((nextR - MIN_HOLE_R) / (MAX_HOLE_R - MIN_HOLE_R));
      }
      hole.r = nextR;
      hole.targetR = nextR;
      info.moved = true;
      return;
    }

    const distMoved = Math.hypot(pos.x - info.startX, pos.y - info.startY);
    if (distMoved > 12) info.moved = true;

    const dx = pos.x - info.lastX;
    const dy = pos.y - info.lastY;
    info.lastX = pos.x;
    info.lastY = pos.y;

    if (info.kind === 'toy') {
      const toy = info.target;
      toy.x = pos.x + info.offsetX;
      toy.y = pos.y + info.offsetY;
      toy.vx = dx * 18;
      toy.vy = dy * 18;
      toy.angle = Math.max(-0.45, Math.min(0.45, dx * 0.018));
      clampToy(toy);
    } else if (info.kind === 'hole') {
      const hole = info.target;
      hole.x = pos.x + info.offsetX;
      hole.y = pos.y + info.offsetY;
      hole.vx = dx;
      hole.vy = dy;
      if (info.moved) state.hasMovedHole = true;
      clampHole(hole);
    }
  }

  function handlePointerUp(e) {
    const info = state.activePointers.get(e.pointerId);
    if (!info) return;
    state.activePointers.delete(e.pointerId);
    if (state.activePointers.size === 0) {
      canvas.classList.remove('dragging');
    }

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
      info.target.bounceScale = 1.12;
      if (info.moved) sendFlipCharge(info.target.x, info.target.y, info.target);
      return;
    }

    if (info.kind === 'toy') {
      const toy = info.target;
      toy.dragging = false;

      // Check if dropped INTO a Hole!
      let targetHole = null;
      let bestDist = Infinity;
      for (const h of state.holes) {
        const d = Math.hypot(toy.x - h.x, toy.y - h.y);
        if (d < h.r + 24 && d < bestDist) {
          bestDist = d;
          targetHole = h;
        }
      }

      if (targetHole && info.moved) {
        startSlurpToy(toy, targetHole);
        return;
      }

      // Quick tap on a Toy -> Happy jump, voice, and cute particles!
      if (!info.moved) {
        toy.vy = -255;
        toy.vx = (Math.random() - 0.5) * 80;
        toy.sx = 1.3;
        toy.sy = 0.72;
        toy.happyTimer = 1.25;
        audio.playToyVoice(toy.type, toy.dim, toy.scale);

        if (toy.dim) {
          spawnDimBurst(toy.x, toy.y - 14, toy.dim, 10);
        } else {
          spawnParticles(toy.x, toy.y - 16, 8, ['#FF8FA3', '#FFE066', '#6CE8DF'], 'heart', 135);
        }

        // Special cute tap bonuses per toy!
        if (toy.type === 'teapot' || toy.type === 'wateringcan' || toy.type === 'train') {
          state.props.push({
            kind: toy.dim === 'star' ? 'starmarble' : toy.dim === 'music' ? 'note' : 'bubble',
            x: toy.x - 28 * toy.scale,
            y: toy.y - 22 * toy.scale,
            vx: -50 - Math.random() * 40,
            vy: -95 - Math.random() * 50,
            r: 16,
            color: '#FFE066',
            life: 6.5,
            seed: Math.random() * 100
          });
        }
        sendFlipCharge(toy.x, toy.y);
      } else {
        // Clamp toss velocity gently
        toy.vx = Math.max(-520, Math.min(520, toy.vx));
        toy.vy = Math.max(-520, Math.min(420, toy.vy));
        sendFlipCharge(toy.x, toy.y);
      }
    } else if (info.kind === 'hole') {
      const hole = info.target;
      hole.dragging = false;
      hole.vx = 0;
      hole.vy = 0;

      // Check if dropped ONTO another Hole -> FUSION FIESTA!!
      for (const other of state.holes) {
        if (other === hole) continue;
        const d = Math.hypot(hole.x - other.x, hole.y - other.y);
        if (d < (hole.r + other.r) * 0.62) {
          triggerFusion(hole, other);
          return;
        }
      }

      // Quick tap on a Hole -> Puff out surprise dimension props!
      if (!info.moved) {
        spawnPropsFromHole(hole, hole.dim === 'cloud' ? 1 : 3);
      }
      sendFlipCharge(hole.x, hole.y, hole);
    }
  }

  // =========================================================
  // HUD & DOCK CONTROLS
  // =========================================================
  function bindUI() {
    roomBtns.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        audio.unlock();
        const idx = Number(btn.dataset.room);
        const returningFromInsideOut = state.worldDim !== 'room';
        if (idx === state.roomIdx && !returningFromInsideOut) {
          audio.playRoomSwitch(idx);
          return;
        }
        state.roomIdx = idx;
        state.worldDim = 'room';
        state.worldFlip = null;
        state.flipCharge = 0;
        state.flipReady = false;
        state.chargeOrbs = [];
        roomBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.room) === idx));
        state.peeks = [];
        state.props = [];
        if (returningFromInsideOut) {
          setupInitialHoles();
        }
        setupRoomToys(idx, true);
        audio.playRoomSwitch(idx);
        spawnParticles(state.w * 0.5, state.h * 0.5, 18, ['#FFE066', '#FF8FA3', '#6CE8DF', '#C3A6FF'], 'star', 240);
      });
    });

    soundBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      const muted = audio.toggleMute();
      soundBtn.querySelector('.icon-sound-on').style.display = muted ? 'none' : 'block';
      soundBtn.querySelector('.icon-sound-off').style.display = muted ? 'block' : 'none';
      if (!muted) audio.playPoko(1.1);
    });

    tidyBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      audio.unlock();
      audio.playTidy();
      state.worldDim = 'room';
      state.worldFlip = null;
      state.flipCharge = 0;
      state.flipReady = false;
      state.flipReadyTimer = 0;
      state.chargeOrbs = [];
      state.peeks = [];
      state.props = [];
      state.fusions = [];
      setupRoomToys(state.roomIdx, true);
      setupInitialHoles();
      spawnParticles(state.w * 0.5, state.h * 0.45, 26, ['#FFE066', '#FFFDF7', '#FF9BB5', '#6CE8DF'], 'star', 290);
    });

    // Hole Pockets: Tap to summon/recall OR Drag straight out into the room!
    pocketBtns.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        audio.unlock();
        if (!state.started || state.worldFlip) return;

        const dim = btn.dataset.hole;
        if (state.worldDim === dim) {
          // Already inside this full-screen world! Puff joyful sparkles & props!
          spawnPropsFromHole({ x: state.w * 0.5, y: state.h * 0.65, r: 90, dim, bounceScale: 1 }, 3);
          return;
        }

        const existingIdx = state.holes.findIndex((h) => h.dim === dim);
        const inFusion = state.fusions.some((f) => f.dimA === dim || f.dimB === dim);
        if (inFusion) return;

        if (existingIdx !== -1) {
          // Recall hole gently back into pocket!
          const removed = state.holes.splice(existingIdx, 1)[0];
          spawnDimBurst(removed.x, removed.y, dim, 10);
          audio.playPoko(0.8);
          updateDockUI();
          return;
        }

        // Spawn hole right above the pocket and attach to this pointer so she can drag it straight out!
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top - 54;
        const hole = createHole(dim, cx, cy, DEFAULT_HOLE_R);
        hole.bounceScale = 0.4;
        hole.dragging = true;
        state.holes.push(hole);
        state.hasMovedHole = true;
        updateDockUI();
        audio.playPoko(1.18);
        spawnDimBurst(cx, cy, dim, 12);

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

    // Global pointer handlers so dragging out of dock works seamlessly on iPad!
    canvas.addEventListener('pointerdown', handlePointerDown, { passive: false });
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp, { passive: false });
    window.addEventListener('pointercancel', handlePointerUp, { passive: false });

    // Prevent iOS Safari pinch-zoom gestures
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
  }

  // =========================================================
  // SIMULATION STEP
  // =========================================================
  function update(dt) {
    state.time += dt;

    // Opening curtain animation
    if (state.curtainOpening && !state.started) {
      state.curtainOpen += dt * 1.45;
      if (state.curtainOpen >= 1) {
        state.curtainOpen = 1;
        state.started = true;
        appEl.classList.add('started');
        // Gently nudge center toy down to table after reveal
        const midToy = state.toys[Math.floor(state.toys.length / 2)];
        if (midToy) midToy.vy = -120;
      }
    }

    // Fade out first-time visual drag hint once player moves a hole
    if (state.started) {
      state.playElapsed += dt;
      if (state.hasMovedHole) {
        state.hintAlpha = Math.max(0, state.hintAlpha - dt * 2.2);
      }
    }

    // Update World Flip Iris Transition
    if (state.worldFlip) {
      const f = state.worldFlip;
      f.elapsed += dt;
      f.progress = Math.min(1, f.elapsed / f.duration);
      if (!f.swapped && f.progress >= 0.52) {
        f.swapped = true;
        applyWorldFlipSwap(f);
      }
      if (f.elapsed >= f.duration) {
        state.worldFlip = null;
      }
    }

    // Update Charge Orbs arcing into the target Hole!
    for (let i = state.chargeOrbs.length - 1; i >= 0; i--) {
      const orb = state.chargeOrbs[i];
      orb.progress += dt / 0.44;
      if (orb.targetHole && state.holes.includes(orb.targetHole)) {
        orb.tx = orb.targetHole.x;
        orb.ty = orb.targetHole.y;
      }
      if (orb.progress >= 1) {
        state.chargeOrbs.splice(i, 1);
        const hole = state.holes.includes(orb.targetHole) ? orb.targetHole : getFlipTargetHole();
        if (hole && !state.worldFlip) {
          state.flipCharge = Math.min(state.FLIP_MAX, state.flipCharge + 1);
          hole.bounceScale = 1.24;
          hole.slurpPulse = 0.7;
          hole.r = Math.min(MAX_HOLE_R, hole.r + 6);
          hole.targetR = hole.r;
          audio.playChargeOrb(state.flipCharge, state.FLIP_MAX);
          spawnParticles(hole.x, hole.y, 10, [orb.color, '#FFE066', '#FFFDF7'], 'star', 165);

          if (state.flipCharge >= state.FLIP_MAX && !state.flipReady) {
            state.flipReady = true;
            state.flipReadyTimer = 0;
            hole.bounceScale = 1.32;
            audio.playHoleReadyPulse();
            spawnDimBurst(hole.x, hole.y, hole.dim === 'room' ? 'star' : hole.dim, 18);
          }
        }
      }
    }

    // Guaranteed < 60s First World Flip Helper + Ready-Hole Anticipation
    if (state.started && !state.worldFlip) {
      if (state.flipReady) {
        state.flipReadyTimer += dt;
        const readyHole = getFlipTargetHole();
        if (readyHole) {
          if (!readyHole.dragging) {
            // Gently float toward a prominent spotlight position so a 5-year-old can't miss it!
            readyHole.y += (state.h * 0.41 - readyHole.y) * Math.min(1, dt * 1.4);
          }
          if (state.flipReadyTimer >= 2.8) {
            triggerWorldFlip(readyHole);
          }
        } else {
          state.flipReady = false;
          state.flipCharge = 0;
        }
      } else if (state.worldFlipCount === 0 && state.fusions.length === 0) {
        state.idleChargeTimer += dt;
        if (state.idleChargeTimer >= 6.8 && state.chargeOrbs.length === 0) {
          state.idleChargeTimer = 0;
          if (state.holes.length === 0) {
            const summoned = createHole('ocean', state.w * 0.32, state.h * 0.38, 66);
            state.holes.push(summoned);
            updateDockUI();
          }
          // A friendly toy in the room hops excitedly and sends a rainbow sparkle orb into the Hole!
          const toy = state.toys[Math.floor(Math.random() * state.toys.length)];
          if (toy) {
            toy.vy = -190;
            toy.sx = 1.24;
            toy.sy = 0.78;
            toy.happyTimer = 1.1;
            sendFlipCharge(toy.x, toy.y, null, true);
          } else {
            sendFlipCharge(state.w * 0.5, state.h * 0.72, null, true);
          }
        }
      }
    }

    // Update Holes
    for (let i = 0; i < state.holes.length; i++) {
      const h = state.holes[i];
      // Spring bounceScale back to 1
      const force = (1 - h.bounceScale) * 140;
      h.bounceVel = (h.bounceVel + force * dt) * Math.pow(0.08, dt);
      h.bounceScale += h.bounceVel * dt;
      h.slurpPulse = Math.max(0, h.slurpPulse - dt * 2.4);

      if (!h.dragging) {
        h.vx *= Math.pow(0.05, dt);
        h.vy *= Math.pow(0.05, dt);
      }
    }

    // Check two-hand held fusion (two holes held overlapping simultaneously!)
    for (let i = 0; i < state.holes.length; i++) {
      for (let j = i + 1; j < state.holes.length; j++) {
        const a = state.holes[i];
        const b = state.holes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < (a.r + b.r) * 0.56) {
          if (a.dragging && b.dragging) {
            a.fusionHold += dt;
            if (a.fusionHold > 0.32) {
              triggerFusion(a, b);
              break;
            }
          } else if (!a.dragging && !b.dragging) {
            // Gently separate non-dragged holes if they ever rest on top of each other
            const nx = (a.x - b.x) / (d || 1);
            const ny = (a.y - b.y) / (d || 1);
            a.x += nx * 70 * dt;
            a.y += ny * 70 * dt;
            b.x -= nx * 70 * dt;
            b.y -= ny * 70 * dt;
            clampHole(a);
            clampHole(b);
          }
        } else {
          a.fusionHold = 0;
        }
      }
    }

    // Update Fusions
    for (let i = state.fusions.length - 1; i >= 0; i--) {
      const f = state.fusions[i];
      f.elapsed += dt;
      f.progress = Math.min(1, f.elapsed / f.duration);
      f.emitTimer -= dt;
      if (f.emitTimer <= 0 && f.progress < 0.85) {
        f.emitTimer = 0.24;
        emitFusionSpectacle(f);
      }

      if (f.elapsed >= f.duration) {
        state.fusions.splice(i, 1);
        // Pop both holes happily apart!
        f.h1.x = f.x - 105;
        f.h1.y = f.y;
        f.h1.bounceScale = 1.3;
        f.h1.fusionHold = 0;
        f.h2.x = f.x + 105;
        f.h2.y = f.y;
        f.h2.bounceScale = 1.3;
        f.h2.fusionHold = 0;
        clampHole(f.h1);
        clampHole(f.h2);
        state.holes.push(f.h1, f.h2);
        audio.playPoko(1.15);

        // Reward a brand new surprise Bonus Toy on first discovery!
        if (f.shouldSpawnBonus && state.unlockedBonusCount < BONUS_TOYS.length) {
          const bonusType = BONUS_TOYS[state.unlockedBonusCount++];
          const newToy = createToy(bonusType, f.x, f.y);
          newToy.vy = -260;
          newToy.vx = (Math.random() - 0.5) * 140;
          newToy.happyTimer = 2.5;
          newToy.sx = 0.6;
          newToy.sy = 1.4;
          state.toys.push(newToy);
          audio.playLaunch(1);
          spawnParticles(f.x, f.y, 24, ['#FFE066', '#FF8FA3', '#6CE8DF', '#C3A6FF'], 'star', 260);
        }
        updateDockUI();
      }
    }

    // Update Portal Transit Queue
    for (let i = state.transitQueue.length - 1; i >= 0; i--) {
      const item = state.transitQueue[i];
      item.timer -= dt;
      if (item.timer <= 0) {
        state.transitQueue.splice(i, 1);
        launchToyFromHole(item);
      }
    }

    // Update Toys
    const b = safeBounds();
    for (let i = state.toys.length - 1; i >= 0; i--) {
      const toy = state.toys[i];
      if (toy.happyTimer > 0) toy.happyTimer = Math.max(0, toy.happyTimer - dt);

      // Squash & stretch spring recovery
      toy.svx = (toy.svx + (1 - toy.sx) * 160 * dt) * Math.pow(0.05, dt);
      toy.svy = (toy.svy + (1 - toy.sy) * 160 * dt) * Math.pow(0.05, dt);
      toy.sx += toy.svx * dt;
      toy.sy += toy.svy * dt;

      // Slurp-into-hole animation!
      if (toy.slurpState) {
        const s = toy.slurpState;
        s.progress += dt / 0.24;
        const t = Math.min(1, s.progress);
        const ease = t * t;
        toy.x = s.startX + (s.hole.x - s.startX) * ease;
        toy.y = s.startY + (s.hole.y - s.startY) * ease;
        toy.scale = s.startScale * Math.max(0.08, 1 - ease * 0.92);
        toy.angle += dt * 10;
        if (s.progress >= 1) {
          toy.scale = s.startScale;
          toy.angle = 0;
          state.toys.splice(i, 1);
          queuePortalExit(toy, s.hole);
        }
        continue;
      }

      // Hole X-Ray Hover Infusion: sliding a hole over a toy transforms it gently!
      let overlappedHole = null;
      if (!toy.dragging && state.started) {
        for (const h of state.holes) {
          if (Math.hypot(toy.x - h.x, toy.y - h.y) < h.r * 0.92 + toy.baseR * toy.scale * 0.35) {
            overlappedHole = h;
            break;
          }
        }
      }
      if (overlappedHole && toy.dim !== (overlappedHole.dim === 'room' ? null : overlappedHole.dim)) {
        if (toy.xrayDim === overlappedHole.dim) {
          toy.xrayTimer += dt;
          if (toy.xrayTimer >= 0.52) {
            toy.dim = overlappedHole.dim === 'room' ? null : overlappedHole.dim;
            toy.xrayTimer = 0;
            toy.happyTimer = 1.6;
            toy.sx = 1.32;
            toy.sy = 0.72;
            toy.vy = -165;
            if (toy.dim) {
              audio.playTransform(toy.dim);
              spawnDimBurst(toy.x, toy.y, toy.dim, 14);
            } else {
              audio.playRoomSwitch(state.roomIdx);
              spawnParticles(toy.x, toy.y, 12, ['#FF8FA3', '#FFE066', '#FFFDF7'], 'heart', 170);
            }
          }
        } else {
          toy.xrayDim = overlappedHole.dim;
          toy.xrayTimer = 0;
        }
      } else {
        toy.xrayTimer = 0;
        toy.xrayDim = null;
      }

      if (!toy.dragging) {
        // Dimension-specific playful physics!
        let grav = 640;
        if (toy.dim === 'ocean') grav = 85;
        else if (toy.dim === 'star') grav = 55;
        else if (toy.type === 'balloon') grav = -70;
        else if (toy.type === 'umbrella' && toy.vy > 0) grav = 160;

        if (!state.started) grav = 0;

        toy.vy += grav * dt;
        toy.vx *= Math.pow(toy.dim === 'ocean' || toy.dim === 'star' ? 0.32 : 0.2, dt);
        if (toy.dim === 'ocean' || toy.dim === 'star') {
          toy.vy *= Math.pow(0.45, dt);
        }

        toy.x += toy.vx * dt;
        toy.y += toy.vy * dt;
        toy.angle += toy.vAngle * dt;
        toy.vAngle *= Math.pow(0.08, dt);
        toy.angle *= Math.pow(0.08, dt);

        // Soft floor bounce
        const floorY = b.floorY - toy.baseR * toy.scale * 0.25;
        if (toy.y > floorY && state.started) {
          toy.y = floorY;
          if (toy.vy > 110) {
            toy.vy = -toy.vy * (toy.dim === 'cloud' ? 0.62 : 0.42);
            toy.sx = 1.24;
            toy.sy = 0.78;
          } else {
            toy.vy = 0;
          }
        }
        // Soft ceiling (for balloons / star toys!)
        const ceilY = b.top + toy.baseR * toy.scale * 0.55;
        if (toy.y < ceilY) {
          toy.y = ceilY;
          toy.vy = Math.abs(toy.vy) * 0.45;
        }
        // Soft side walls
        const sidePad = 24 + toy.baseR * toy.scale * 0.7;
        if (toy.x < sidePad) {
          toy.x = sidePad;
          toy.vx = Math.abs(toy.vx) * 0.55;
        } else if (toy.x > state.w - sidePad) {
          toy.x = state.w - sidePad;
          toy.vx = -Math.abs(toy.vx) * 0.55;
        }

        // Bounce off fluffy Cloud Cushions!
        for (const p of state.props) {
          if (p.kind === 'cushion') {
            const d = Math.hypot(toy.x - p.x, toy.y - p.y);
            if (d < p.r + toy.baseR * toy.scale * 0.75 && toy.vy > -40) {
              toy.vy = -310;
              toy.sx = 1.28;
              toy.sy = 0.74;
              audio.playCloudPuff();
            }
          }
        }
      }
    }

    // Update Peek-Holes
    for (let i = state.peeks.length - 1; i >= 0; i--) {
      const pk = state.peeks[i];
      pk.elapsed += dt;
      pk.progress = pk.elapsed / pk.duration;
      if (pk.elapsed >= pk.duration) {
        state.peeks.splice(i, 1);
      }
    }

    // Update Interactive Props
    for (let i = state.props.length - 1; i >= 0; i--) {
      const p = state.props[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.props.splice(i, 1);
        continue;
      }

      if (p.kind === 'bubble' || p.kind === 'balloonprop') {
        p.x += (p.vx + Math.sin(state.time * 2.4 + p.seed) * 28) * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.4, dt);
        p.vy = Math.max(-95, p.vy - 18 * dt);
        if (p.y < -50) state.props.splice(i, 1);
      } else if (p.kind === 'starmarble') {
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;
        if (p.y > b.floorY) {
          p.y = b.floorY;
          p.vy = -Math.abs(p.vy) * 0.76;
          p.vx *= 0.9;
        }
        if (p.x < 24 || p.x > state.w - 24) p.vx = -p.vx * 0.85;
      } else if (p.kind === 'cushion') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.25, dt);
        p.vy += (state.h * 0.62 - p.y) * 1.4 * dt;
        p.vy *= Math.pow(0.25, dt);
      } else if (p.kind === 'note') {
        p.x += (p.vx + Math.sin(state.time * 5 + p.seed) * 40) * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.5, dt);
      } else if (p.kind === 'jelly') {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(state.time * 3 + p.seed) * 22) * dt;
        if (p.x < 30 || p.x > state.w - 30) p.vx = -p.vx;
        if (p.y < 80 || p.y > b.bottom) p.vy = -p.vy;
      } else if (p.kind === 'comet') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (Math.random() < 0.35) {
          spawnParticles(p.x, p.y, 1, ['#FFE472', '#FFB5C9', '#FFFDF7'], 'star', 35);
        }
        if (p.x < 20 || p.x > state.w - 20) p.vx = -p.vx;
        if (p.y < 76 || p.y > b.bottom) p.vy = -p.vy;
      }
    }

    // Update Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.vy += 190 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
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

    // 1. Storybook Room OR Inside-Out Dimension World Background
    if (state.worldFlip) {
      art.drawWorldBackground(ctx, w, h, state.worldFlip.oldWorld, state.roomIdx, t);
      art.drawWorldFlipOverlay(ctx, state.worldFlip, w, h, state.roomIdx, t);
    } else {
      art.drawWorldBackground(ctx, w, h, state.worldDim, state.roomIdx, t);
    }

    // 2. Peek-Holes on the wall/floor
    for (const pk of state.peeks) {
      art.drawPeekHole(ctx, pk, t);
    }

    // 3. Stationary/Non-dragged Toys (behind holes so holes can cut X-ray windows across them!)
    for (const toy of state.toys) {
      if (!toy.dragging && !toy.slurpState) {
        art.drawToy(ctx, toy, t);
      }
    }

    // 4. Portable Holes (with live parallax alternate dimensions, X-ray cutouts & World-Flip charge halo!)
    const flipTarget = getFlipTargetHole();
    for (const hole of state.holes) {
      if (state.worldFlip && !state.worldFlip.swapped && hole === state.worldFlip.hole) continue;
      const overlappingToys = state.toys.filter(
        (toy) =>
          !toy.dragging &&
          !toy.slurpState &&
          Math.hypot(toy.x - hole.x, toy.y - hole.y) < hole.r + toy.baseR * toy.scale * 0.45
      );
      const isNearPartner = state.holes.some(
        (other) => other !== hole && Math.hypot(other.x - hole.x, other.y - hole.y) < (hole.r + other.r) * 0.92
      );
      const chargeInfo =
        hole === flipTarget && !state.worldFlip && (state.flipCharge > 0 || state.flipReady)
          ? { charge: state.flipCharge, maxCharge: state.FLIP_MAX, ready: state.flipReady }
          : null;
      art.drawHole(ctx, hole, w, h, t, overlappingToys, isNearPartner, state.roomIdx, chargeInfo);
    }

    // 4b. Glowing Charge Orbs flying into the growing Hole!
    for (const orb of state.chargeOrbs) {
      art.drawChargeOrb(ctx, orb, t);
    }

    // 5. Fusion Vortices!
    for (const f of state.fusions) {
      art.drawFusionVortex(ctx, f, w, h, t);
    }

    // 6. Slurping & Actively Dragged Toys (on top of holes!)
    for (const toy of state.toys) {
      if (toy.dragging || toy.slurpState) {
        art.drawToy(ctx, toy, t);
      }
    }

    // 7. Interactive Ambient Props (bubbles, star marbles, cloud cushions, notes, jellyfish!)
    for (const p of state.props) {
      art.drawProp(ctx, p, t);
    }

    // 8. Celebration Particles
    for (const pt of state.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        art.drawStar4(ctx, pt.x, pt.y, pt.r * 1.35, pt.rot);
      } else if (pt.shape === 'heart') {
        art.drawHeart(ctx, pt.x, pt.y, pt.r * 1.25);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Gentle Zero-Text First-Drag Hint (guides hole onto center toy, fades away forever once moved!)
    if (state.started && state.hintAlpha > 0.01 && state.holes.length > 0 && state.toys.length > 0) {
      const h0 = state.holes[0];
      const t0 = state.toys[0];
      art.drawDragHint(ctx, h0.x, h0.y, t0.x, t0.y, t, state.hintAlpha * 0.85);
    }

    // 10. Start Curtain Peephole (before first tap!)
    if (!state.started) {
      art.drawStartCurtain(ctx, w, h, t, state.curtainOpen);
    }

    ctx.restore();
  }

  // =========================================================
  // BOOTSTRAP & MAIN LOOP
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
    initGarland();
    resize();
    setupInitialHoles();
    setupRoomToys(0, false);
    bindUI();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  init();

  // Expose lightweight debug hook for automated verification
  window.Pokkari.state = state;
})();

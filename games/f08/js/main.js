(function () {
  'use strict';

  const TL = window.TimeLens;
  const Audio = TL.Audio;
  const Art = TL.Art;
  const Worlds = TL.Worlds;

  const LOGICAL_W = 1200;
  const LOGICAL_H = 760;

  const ALL_TIMES = ['morning', 'noon', 'evening', 'night'];
  const MAX_DIAL = 5;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const welcomeOverlay = document.getElementById('welcome-overlay');
  const btnSound = document.getElementById('btn-sound');
  const btnBubbles = document.getElementById('btn-bubbles');
  const btnSize = document.getElementById('btn-size');
  const worldBtns = Array.from(document.querySelectorAll('.hud-world'));

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stageScale = 1;
  let stageOffsetX = 0;
  let stageOffsetY = 0;
  let visLeft = 0;
  let visRight = LOGICAL_W;
  let visTop = 0;
  let visBottom = LOGICAL_H;

  let started = false;
  let hasDraggedLens = false;
  let startTime = performance.now();
  let lastFrame = startTime;
  let currentWorldId = 'garden';
  let bigLensMode = false;
  let transition = { active: false, progress: 0, targetWorld: null, switched: false };

  // Per-world persistent BEFORE -> AFTER state so each stage delivers crisp, one-at-a-time events!
  const worldProgress = {
    garden:  { baseState: 'noon', eventIdx: 0, completed: {} },
    kitchen: { baseState: 'noon', eventIdx: 0, completed: {} },
    bath:    { baseState: 'noon', eventIdx: 0, completed: {} }
  };

  // 5-Bead Brass Sky-Dial buildup (guaranteed to trigger within 60s!)
  const dial = {
    charge: 0,
    pending: 0,
    bounce: 0,
    ready: false,
    readyTimer: 0,
    autoTimer: 0,
    lastSparkAt: -10
  };
  const dialGlints = [];

  // ONE-AT-A-TIME Focal Big Event State Machine
  const bigEvent = {
    phase: 'idle', // 'idle' | 'clear' | 'action' | 'after' | 'return'
    t: 0,
    count: 0,
    def: null,
    foamBubblesSpawned: false,
    lensSaved: []
  };

  // Entity poke reaction decay (0..1)
  const entityPoke = {};
  const lensInsideMap = {
    morning: new Set(),
    noon: new Set(),
    evening: new Set(),
    night: new Set()
  };
  const prevPairOverlap = new Set();

  // 3 Optical Magnifying Lenses showing the 3 OTHER times of day
  const BASE_R = 128;
  const BIG_R = 188;
  const lenses = [
    { kind: 'morning', x: 295, y: 440, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 1.1, homeX: 295, homeY: 440, shakeAcc: 0, lastDirX: 0 },
    { kind: 'evening', x: 900, y: 435, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 2.7, homeX: 900, homeY: 435, shakeAcc: 0, lastDirX: 0 },
    { kind: 'night',   x: 600, y: 265, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 4.3, homeX: 600, homeY: 265, shakeAcc: 0, lastDirX: 0 }
  ];

  // Floating realistic soap bubbles (mini time-windows)
  const bubbles = [];
  // Subtle foreground physical particles
  const particles = [];
  // Multi-touch pointer tracking
  const pointers = new Map();

  function curWP() {
    return worldProgress[currentWorldId];
  }

  function getBaseState() {
    return curWP().baseState;
  }

  function getNextFocalEventDef() {
    const world = Worlds[currentWorldId];
    const list = world.focalEvents;
    return list[curWP().eventIdx % list.length];
  }

  function getDialPreviewKind() {
    const ev = getNextFocalEventDef();
    if (ev.shiftsBase) return ev.shiftsBase;
    // Preview shows the warm active time-progression accent
    const base = getBaseState();
    return base === 'noon' ? 'evening' : base === 'night' ? 'morning' : 'noon';
  }

  function getLensKindsForBase(state) {
    return ALL_TIMES.filter((s) => s !== state);
  }

  function syncLensesToBase() {
    const kinds = getLensKindsForBase(getBaseState());
    lenses.forEach((l, i) => {
      l.kind = kinds[i];
    });
  }

  function getDialPos() {
    return {
      x: LOGICAL_W * 0.5,
      y: Math.max(66, visTop + 56)
    };
  }

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';

    const aspect = viewW / Math.max(1, viewH);
    if (aspect >= 1.15) {
      stageScale = Math.max(viewW / LOGICAL_W, viewH / LOGICAL_H);
    } else {
      stageScale = Math.min(viewW / LOGICAL_W, viewH / LOGICAL_H);
    }
    stageOffsetX = (viewW - LOGICAL_W * stageScale) * 0.5;
    stageOffsetY = (viewH - LOGICAL_H * stageScale) * 0.5;

    visLeft = Math.max(0, -stageOffsetX / stageScale);
    visRight = Math.min(LOGICAL_W, (viewW - stageOffsetX) / stageScale);
    visTop = Math.max(0, -stageOffsetY / stageScale);
    visBottom = Math.min(LOGICAL_H, (viewH - stageOffsetY) / stageScale);

    if (bigEvent.phase === 'idle') lenses.forEach(clampLens);
  }

  function clientToLogical(cx, cy) {
    return {
      x: (cx - stageOffsetX) / stageScale,
      y: (cy - stageOffsetY) / stageScale
    };
  }

  function clampLens(lens) {
    const pad = Math.min(lens.r * 0.65, 95);
    const minX = visLeft + pad;
    const maxX = visRight - pad;
    const minY = visTop + pad;
    const maxY = visBottom - pad;
    if (minX < maxX) lens.x = Math.max(minX, Math.min(maxX, lens.x));
    if (minY < maxY) lens.y = Math.max(minY, Math.min(maxY, lens.y));
  }

  function spawnRealParticles(x, y, kind, count) {
    const n = count || 8;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.6;
      const spd = 40 + Math.random() * 100;
      if (kind === 'petal') {
        particles.push({
          kind: 'petal',
          x: x + (Math.random() - 0.5) * 35,
          y: y + (Math.random() - 0.5) * 25,
          vx: 50 + Math.random() * 95,
          vy: 16 + Math.random() * 40,
          size: 7 + Math.random() * 3.5,
          life: 2.2 + Math.random() * 1.5,
          maxLife: 3.7,
          color: Math.random() > 0.35 ? '#fad0dc' : '#f2b3c6',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3,
          gravity: 10,
          sway: Math.random() * 6
        });
      } else if (kind === 'fluff') {
        particles.push({
          kind: 'fluff',
          x: x + (Math.random() - 0.5) * 30,
          y: y + (Math.random() - 0.5) * 18,
          vx: 45 + Math.random() * 90,
          vy: -24 - Math.random() * 28,
          size: 11 + Math.random() * 4,
          life: 2.8 + Math.random() * 1.6,
          maxLife: 4.4,
          rot: (Math.random() - 0.5) * 0.4,
          vrot: (Math.random() - 0.5) * 0.5,
          gravity: -3,
          sway: Math.random() * 6
        });
      } else if (kind === 'steam') {
        particles.push({
          kind: 'steam',
          x: x + (Math.random() - 0.5) * 20,
          y,
          vx: (Math.random() - 0.5) * 24,
          vy: -42 - Math.random() * 38,
          size: 15 + Math.random() * 14,
          life: 1.2 + Math.random() * 0.7,
          maxLife: 1.9,
          rot: 0,
          vrot: 0,
          gravity: -6,
          sway: Math.random() * 6
        });
      } else if (kind === 'droplet') {
        particles.push({
          kind: 'droplet',
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 3.2 + Math.random() * 3,
          life: 0.5 + Math.random() * 0.3,
          maxLife: 0.8,
          color: '#b8e4f7',
          rot: 0,
          vrot: 0,
          gravity: 250,
          sway: 0
        });
      } else {
        particles.push({
          kind: 'glint',
          x, y,
          vx: Math.cos(ang) * spd * 0.65,
          vy: Math.sin(ang) * spd * 0.65 - 18,
          size: 3 + Math.random() * 3,
          life: 0.5 + Math.random() * 0.3,
          maxLife: 0.8,
          color: '#fff6d6',
          rot: 0,
          vrot: 0,
          gravity: 16,
          sway: 0
        });
      }
    }
  }

  function spawnBubble(x, y, kind, vx, vy) {
    if (bubbles.length >= 8) bubbles.shift();
    const activeKinds = getLensKindsForBase(getBaseState());
    bubbles.push({
      x, y,
      r: 48 + Math.random() * 20,
      kind: kind || activeKinds[Math.floor(Math.random() * activeKinds.length)],
      vx: vx != null ? vx : (42 + Math.random() * 48),
      vy: vy != null ? vy : (-26 - Math.random() * 28),
      seed: Math.random() * 10,
      life: 10 + Math.random() * 4
    });
  }

  function blowBubbleBurst() {
    Audio.playBubbleBlow();
    const activeKinds = getLensKindsForBase(getBaseState());
    for (let i = 0; i < 3; i++) {
      const startX = visLeft + 95 + i * 26;
      const startY = visBottom - 105 - i * 24;
      spawnBubble(
        startX,
        startY,
        activeKinds[i % activeKinds.length],
        85 + Math.random() * 65,
        -50 - Math.random() * 45
      );
    }
    spawnRealParticles(visLeft + 90, visBottom - 95, 'droplet', 6);
    addDialGlint(visLeft + 110, visBottom - 100, false);
  }

  // ==================== 5-BEAD SKY-DIAL & ONE-AT-A-TIME FOCAL EVENT ====================
  function addDialGlint(fromX, fromY, ignoreThrottle) {
    if (!started || bigEvent.phase !== 'idle' || dial.ready) return;
    const nowSec = (performance.now() - startTime) / 1000;
    if (!ignoreThrottle && nowSec - dial.lastSparkAt < 0.52) return;
    if (dial.charge + dial.pending >= MAX_DIAL) return;

    dial.lastSparkAt = nowSec;
    dial.autoTimer = 0;
    dial.pending += 1;

    const target = getDialPos();
    const midX = (fromX + target.x) * 0.5 + (fromX < target.x ? -65 : 65);
    const midY = Math.min(fromY, target.y) - 55;

    dialGlints.push({
      sx: fromX, sy: fromY,
      cx: midX, cy: midY,
      tx: target.x, ty: target.y,
      p: 0
    });
  }

  function startBigEvent() {
    if (bigEvent.phase !== 'idle') return;
    pointers.clear();
    canvas.classList.remove('dragging');
    dial.ready = false;
    dial.readyTimer = 0;
    dial.autoTimer = 0;
    dial.pending = 0;
    dialGlints.length = 0;
    bubbles.length = 0; // Clear stray bubbles so the stage is calm and crystal-clear!

    bigEvent.def = getNextFocalEventDef();
    bigEvent.phase = 'clear';
    bigEvent.t = 0;
    bigEvent.foamBubblesSpawned = false;
    bigEvent.lensSaved = lenses.map((l) => ({ x: l.x, y: l.y, r: l.r }));

    Audio.playBigEventGather();
  }

  function applyCompletedFocalEvent(def) {
    const wp = curWP();
    if (def.id === 'petals') wp.completed.petalsFallen = true;
    else if (def.id === 'dandelion') wp.completed.fluffBlown = true;
    else if (def.id === 'toast') wp.completed.toastPopped = true;
    else if (def.id === 'kettle') wp.completed.kettleBoiled = true;
    else if (def.id === 'fill_tub') wp.completed.tubFilled = true;
    else if (def.id === 'foam') wp.completed.foamGrown = true;
    else if (def.id === 'fog_mirror') wp.completed.mirrorFogged = true;

    if (def.resetsCompleted) {
      wp.completed = {};
    }
    if (def.shiftsBase) {
      wp.baseState = def.shiftsBase;
      syncLensesToBase();
    }
    wp.eventIdx = (wp.eventIdx + 1) % Worlds[currentWorldId].focalEvents.length;
  }

  function getTimeStateAt(x, y) {
    const hitLenses = [];
    if (bigEvent.phase === 'idle') {
      for (let i = lenses.length - 1; i >= 0; i--) {
        const l = lenses[i];
        if (Math.hypot(x - l.x, y - l.y) <= l.r) hitLenses.push(l);
      }
    }
    if (hitLenses.length >= 1) return hitLenses[0].kind;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (Math.hypot(x - b.x, y - b.y) <= b.r) return b.kind;
    }
    return getBaseState();
  }

  function handlePoke(x, y) {
    const world = Worlds[currentWorldId];
    const hitState = getTimeStateAt(x, y);

    let best = null;
    let bestDist = Infinity;
    for (const e of world.entities) {
      const nx = (x - e.x) / (e.rx * 1.15);
      const ny = (y - e.y) / (e.ry * 1.15);
      const d = nx * nx + ny * ny;
      if (d <= 1.0 && d < bestDist) {
        best = e;
        bestDist = d;
      }
    }

    if (best) {
      entityPoke[best.id] = 1.0;
      Audio.playPoke(hitState, best.id, currentWorldId);

      if (best.id === 'tree') spawnRealParticles(x, y, 'petal', 6);
      else if (best.id === 'dandelion') spawnRealParticles(best.x, best.y - 35, 'fluff', 5);
      else if (best.id === 'kettle' || best.id === 'pancake') spawnRealParticles(best.x, best.y - 25, 'steam', 4);
      else if (best.id === 'tub' || best.id === 'shower' || best.id === 'duck' || best.id === 'glass' || best.id === 'sparrow') {
        spawnRealParticles(x, y, 'droplet', 7);
      } else if (best.id === 'soap') {
        spawnBubble(best.x + 25, best.y - 18, null, 40, -52);
      } else {
        spawnRealParticles(x, y, 'glint', 5);
      }
      addDialGlint(best.x, best.y, false);
    } else {
      Audio.playSkyTap(hitState);
      spawnRealParticles(x, y, 'glint', 4);
      addDialGlint(x, y, false);
    }
  }

  // ==================== INPUT HANDLING ====================
  function onPointerDown(ev) {
    if (!started) return;
    Audio.unlock();
    const pos = clientToLogical(ev.clientX, ev.clientY);

    // 0. Tap on the top-center 5-Bead Sky-Dial
    if (bigEvent.phase === 'idle') {
      const dp = getDialPos();
      if (Math.hypot(pos.x - dp.x, pos.y - dp.y) <= 56) {
        if (dial.ready) {
          startBigEvent();
        } else {
          dial.bounce = 1.0;
          addDialGlint(dp.x, dp.y + 42, true);
        }
        return;
      }
    }

    // 1. Tap on floating soap bubbles -> pop!
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (Math.hypot(pos.x - b.x, pos.y - b.y) <= b.r * 1.15) {
        bubbles.splice(i, 1);
        Audio.playBubblePop();
        spawnRealParticles(b.x, b.y, 'droplet', 8);
        addDialGlint(b.x, b.y, false);
        return;
      }
    }

    if (bigEvent.phase !== 'idle') {
      // Allow gentle poking during 'after', stay calm during 'clear'/'action'
      if (bigEvent.phase === 'after') handlePoke(pos.x, pos.y);
      return;
    }

    // 2. Grab an optical lens (topmost first)
    let grabbed = null;
    for (let i = lenses.length - 1; i >= 0; i--) {
      const l = lenses[i];
      const inCircle = Math.hypot(pos.x - l.x, pos.y - l.y) <= l.r + 16;
      const inBadge = Math.hypot(pos.x - l.x, pos.y - (l.y + l.r - 1)) <= 30;
      if (inCircle || inBadge) {
        let taken = false;
        pointers.forEach((p) => { if (p.lens === l) taken = true; });
        if (!taken) {
          grabbed = l;
          break;
        }
      }
    }

    try {
      canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId);
    } catch (_) {}

    pointers.set(ev.pointerId, {
      id: ev.pointerId,
      lens: grabbed,
      startX: pos.x,
      startY: pos.y,
      lastX: pos.x,
      lastY: pos.y,
      offX: grabbed ? grabbed.x - pos.x : 0,
      offY: grabbed ? grabbed.y - pos.y : 0,
      moved: false
    });
  }

  function onPointerMove(ev) {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    const pos = clientToLogical(ev.clientX, ev.clientY);
    const totalMove = Math.hypot(pos.x - p.startX, pos.y - p.startY);

    if (p.lens && bigEvent.phase === 'idle') {
      if (!p.moved && totalMove > 11) {
        p.moved = true;
        hasDraggedLens = true;
        canvas.classList.add('dragging');
        const idx = lenses.indexOf(p.lens);
        if (idx >= 0 && idx !== lenses.length - 1) {
          lenses.splice(idx, 1);
          lenses.push(p.lens);
        }
      }
      if (p.moved) {
        const dx = pos.x - p.lastX;
        const dy = pos.y - p.lastY;
        p.lens.x = pos.x + p.offX;
        p.lens.y = pos.y + p.offY;
        clampLens(p.lens);
        p.lens.vx = p.lens.vx * 0.55 + dx * 0.45;
        p.lens.vy = p.lens.vy * 0.55 + dy * 0.45;

        if (Math.abs(dx) > 12) {
          const dir = Math.sign(dx);
          if (p.lens.lastDirX && dir !== p.lens.lastDirX) {
            p.lens.shakeAcc += 1;
            if (p.lens.shakeAcc >= 3) {
              p.lens.shakeAcc = 0;
              spawnBubble(
                p.lens.x + (Math.random() - 0.5) * 40,
                p.lens.y + (Math.random() - 0.5) * 40,
                p.lens.kind,
                (Math.random() - 0.5) * 100,
                -50 - Math.random() * 40
              );
              Audio.playBubblePop();
              addDialGlint(p.lens.x, p.lens.y, false);
            }
          }
          p.lens.lastDirX = dir;
        }
      }
    } else {
      if (totalMove > 10) p.moved = true;
      if (p.moved) {
        const dx = pos.x - p.lastX;
        const dy = pos.y - p.lastY;
        if (Math.hypot(dx, dy) > 4) {
          Audio.playDustTinkle(Math.max(0, Math.min(1, pos.x / LOGICAL_W)));
          for (const b of bubbles) {
            if (Math.hypot(b.x - pos.x, b.y - pos.y) < 140) {
              b.vx += dx * 1.4;
              b.vy += dy * 1.4;
            }
          }
        }
      }
    }

    p.lastX = pos.x;
    p.lastY = pos.y;
  }

  function onPointerUp(ev) {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    pointers.delete(ev.pointerId);
    if (pointers.size === 0) canvas.classList.remove('dragging');
    if (!p.moved) {
      handlePoke(p.startX, p.startY);
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // ==================== HUD BUTTONS ====================
  function startExperience() {
    if (started) return;
    started = true;
    Audio.unlock();
    Audio.playWelcome();
    welcomeOverlay.classList.add('hidden');
    welcomeOverlay.setAttribute('aria-hidden', 'true');
  }

  welcomeOverlay.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    startExperience();
  });
  welcomeOverlay.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') startExperience();
  });

  btnSound.addEventListener('click', () => {
    Audio.unlock();
    const next = !Audio.isMuted();
    Audio.setMuted(next);
    btnSound.classList.toggle('muted', next);
  });

  btnBubbles.addEventListener('click', () => {
    Audio.unlock();
    if (!started) startExperience();
    btnBubbles.classList.remove('pop-bounce');
    void btnBubbles.offsetWidth;
    btnBubbles.classList.add('pop-bounce');
    blowBubbleBurst();
  });

  btnSize.addEventListener('click', () => {
    Audio.unlock();
    if (!started) startExperience();
    bigLensMode = !bigLensMode;
    btnSize.classList.toggle('is-big', bigLensMode);
    btnSize.classList.remove('pop-bounce');
    void btnSize.offsetWidth;
    btnSize.classList.add('pop-bounce');
    Audio.playSizeToggle(bigLensMode);
    const nr = bigLensMode ? BIG_R : BASE_R;
    lenses.forEach((l) => { l.targetR = nr; });
  });

  worldBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.unlock();
      if (!started) startExperience();
      const target = btn.getAttribute('data-world');
      if (!target || target === currentWorldId || transition.active) return;
      // Cleanly cancel any mid-flight focal event if switching rooms
      if (bigEvent.phase !== 'idle') {
        bigEvent.phase = 'idle';
        bigEvent.def = null;
        lenses.forEach((l) => { l.x = l.homeX; l.y = l.homeY; l.r = bigLensMode ? BIG_R : BASE_R; });
      }
      Audio.playWorldSwitch();
      worldBtns.forEach((b) => b.classList.toggle('active', b === btn));
      transition = { active: true, progress: 0, targetWorld: target, switched: false };
    });
  });

  // ==================== UPDATE SIMULATION ====================
  function updateBigEvent(dt) {
    bigEvent.t += dt;
    const def = bigEvent.def;
    if (!def) { bigEvent.phase = 'idle'; return; }

    if (bigEvent.phase === 'clear') {
      // Smoothly tuck the 3 lenses gently below the bottom edge so the whole stage is 100% clear!
      const p = Math.min(1, bigEvent.t / 0.65);
      const ease = p * p * (3 - 2 * p);
      lenses.forEach((l, i) => {
        const st = bigEvent.lensSaved[i] || l;
        l.x = st.x;
        l.y = st.y + (visBottom + 165 - st.y) * ease;
        l.r = st.r * (1 - ease * 0.35);
      });
      if (p >= 1) {
        bigEvent.phase = 'action';
        bigEvent.t = 0;
        Audio.playFocalEvent(def.id);
      }
    } else if (bigEvent.phase === 'action') {
      const p = Math.min(1, bigEvent.t / def.dur);
      // For 'foam', lift 3 clean glossy bubbles calmly off the top of the foam mountain
      if (def.id === 'foam' && !bigEvent.foamBubblesSpawned && p >= 0.72) {
        bigEvent.foamBubblesSpawned = true;
        spawnBubble(275, 345, null, 38, -42);
        spawnBubble(305, 325, null, 58, -55);
        spawnBubble(250, 330, null, 22, -48);
      }
      if (p >= 1) {
        // Lock the sharp persistent AFTER state in place!
        applyCompletedFocalEvent(def);
        bigEvent.count += 1;
        bigEvent.phase = 'after';
        bigEvent.t = 0;
        dial.charge = 0;
        dial.pending = 0;
        dial.ready = false;
        dial.readyTimer = 0;
        dial.autoTimer = 0;
      }
    } else if (bigEvent.phase === 'after') {
      // Calm 1.35s admiration beat so the child clearly registers BEFORE -> AFTER!
      if (bigEvent.t >= 1.35) {
        bigEvent.phase = 'return';
        bigEvent.t = 0;
        Audio.playTimeShiftSettle();
      }
    } else if (bigEvent.phase === 'return') {
      const p = Math.min(1, bigEvent.t / 0.75);
      const ease = 1 - Math.pow(1 - p, 3);
      const targetR = bigLensMode ? BIG_R : BASE_R;
      lenses.forEach((l, i) => {
        const st = bigEvent.lensSaved[i] || { x: l.homeX, y: l.homeY };
        l.x = st.x;
        l.y = (visBottom + 165) + (st.y - (visBottom + 165)) * ease;
        l.r = targetR * (0.65 + ease * 0.35);
        clampLens(l);
      });
      if (p >= 1) {
        bigEvent.phase = 'idle';
        bigEvent.def = null;
        bigEvent.t = 0;
      }
    }
  }

  function update(dt, t) {
    for (const k in entityPoke) {
      if (entityPoke[k] > 0) entityPoke[k] = Math.max(0, entityPoke[k] - dt * 1.6);
    }
    if (dial.bounce > 0) dial.bounce = Math.max(0, dial.bounce - dt * 3.2);

    // Update flying sunlit glints into the 5-Bead Sky-Dial
    for (let i = dialGlints.length - 1; i >= 0; i--) {
      const cm = dialGlints[i];
      cm.p += dt * 2.3;
      const u = Math.min(1, cm.p);
      const inv = 1 - u;
      cm.x = inv * inv * cm.sx + 2 * inv * u * cm.cx + u * u * cm.tx;
      cm.y = inv * inv * cm.sy + 2 * inv * u * cm.cy + u * u * cm.ty;

      if (cm.p >= 1) {
        dialGlints.splice(i, 1);
        dial.pending = Math.max(0, dial.pending - 1);
        if (bigEvent.phase === 'idle' && dial.charge < MAX_DIAL) {
          dial.charge += 1;
          dial.bounce = 1.0;
          Audio.playDialStep(dial.charge);
          spawnRealParticles(cm.tx, cm.ty, 'glint', 5);
          if (dial.charge >= MAX_DIAL) {
            dial.ready = true;
            dial.readyTimer = 0;
          }
        }
      }
    }

    // Guaranteed fast 1st event (<30s even with zero clicks, ~10-18s with touches)!
    // 2nd+ events stay at the relaxed natural pace (5.8s / bead).
    if (started && bigEvent.phase === 'idle') {
      const isFirst = bigEvent.count === 0;
      const readyWait = isFirst ? 1.2 : 2.2;
      const autoStep = isFirst ? 3.8 : 5.8;

      if (dial.ready) {
        dial.readyTimer += dt;
        if (dial.readyTimer >= readyWait) {
          startBigEvent();
        }
      } else {
        dial.autoTimer += dt;
        if (dial.autoTimer >= autoStep) {
          dial.autoTimer = 0;
          const world = Worlds[currentWorldId];
          const ent = world.entities[Math.floor(Math.random() * world.entities.length)];
          addDialGlint(ent.x, ent.y, true);
        }
      }
    }

    if (bigEvent.phase !== 'idle') {
      updateBigEvent(dt);
    }

    // Smooth room switch
    if (transition.active) {
      transition.progress += dt * 2.4;
      if (!transition.switched && transition.progress >= 0.5) {
        transition.switched = true;
        currentWorldId = transition.targetWorld;
        syncLensesToBase();
        bubbles.length = 0;
        particles.length = 0;
        dial.charge = 0;
        dial.pending = 0;
        dial.ready = false;
        dial.autoTimer = 0;
        for (const k in entityPoke) entityPoke[k] = 0;
      }
      if (transition.progress >= 1) transition.active = false;
    }

    const draggedSet = new Set();
    pointers.forEach((p) => { if (p.lens && p.moved) draggedSet.add(p.lens); });

    if (bigEvent.phase === 'idle') {
      lenses.forEach((l, idx) => {
        l.r += (l.targetR - l.r) * Math.min(1, dt * 10);
        l.shakeAcc = Math.max(0, l.shakeAcc - dt * 2.2);

        if (!started) {
          l.x = l.homeX + Math.sin(t * 0.55 + idx * 2.1) * 68;
          l.y = l.homeY + Math.cos(t * 0.7 + idx * 1.7) * 40;
        } else if (!draggedSet.has(l)) {
          l.x += l.vx * 0.55;
          l.y += l.vy * 0.55;
          l.vx *= Math.pow(0.05, dt);
          l.vy *= Math.pow(0.05, dt);
          clampLens(l);
        }
      });

      if (started) {
        const world = Worlds[currentWorldId];
        for (const l of lenses) {
          const prev = lensInsideMap[l.kind] || new Set();
          const next = new Set();
          for (const e of world.entities) {
            if (Math.hypot(l.x - e.x, l.y - e.y) < l.r + Math.min(e.rx, e.ry) * 0.55) {
              next.add(e.id);
              if (!prev.has(e.id) && draggedSet.has(l)) {
                Audio.playLensCross(l.kind);
                addDialGlint(e.x, e.y, false);
              }
            }
          }
          lensInsideMap[l.kind] = next;
        }

        const currPairs = new Set();
        for (let i = 0; i < lenses.length; i++) {
          for (let j = i + 1; j < lenses.length; j++) {
            const a = lenses[i], b = lenses[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 14) {
              const key = a.kind < b.kind ? a.kind + ':' + b.kind : b.kind + ':' + a.kind;
              currPairs.add(key);
              if (!prevPairOverlap.has(key)) {
                Audio.playOverlap();
                addDialGlint((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, false);
              }
            }
          }
        }
        prevPairOverlap.clear();
        currPairs.forEach((k) => prevPairOverlap.add(k));
      }
    }

    // Update floating soap bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      b.x += (b.vx + Math.sin(t * 2 + b.seed) * 18) * dt;
      b.y += (b.vy + Math.cos(t * 1.5 + b.seed) * 12) * dt;
      b.vx *= Math.pow(0.75, dt);
      b.vy *= Math.pow(0.75, dt);
      b.vx += 10 * dt;
      b.vy -= 7 * dt;

      if (b.y < visTop + b.r) { b.y = visTop + b.r; b.vy = Math.abs(b.vy) * 0.5 + 10; }
      if (b.y > visBottom - b.r) { b.y = visBottom - b.r; b.vy = -Math.abs(b.vy) * 0.5 - 10; }
      if (b.x < visLeft + b.r) { b.x = visLeft + b.r; b.vx = Math.abs(b.vx) * 0.5 + 18; }
      if (b.x > visRight - b.r) { b.x = visRight - b.r; b.vx = -Math.abs(b.vx) * 0.5 - 18; }

      if (b.life <= 0) {
        spawnRealParticles(b.x, b.y, 'droplet', 4);
        bubbles.splice(i, 1);
      }
    }

    // Update foreground particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0 || pt.x > LOGICAL_W + 90 || pt.y > LOGICAL_H + 90 || pt.y < -120) {
        particles.splice(i, 1);
        continue;
      }
      const windSway = pt.sway ? Math.sin(t * 3 + pt.sway) * 20 : 0;
      pt.x += (pt.vx + windSway) * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.gravity || 0) * dt;
      if (pt.kind === 'glint' || pt.kind === 'droplet') pt.vx *= Math.pow(0.35, dt);
      pt.rot += pt.vrot * dt;
    }
  }

  function drawWorldPass(state, t, clipBounds, ev) {
    const world = Worlds[currentWorldId];
    world.drawBackdrop(ctx, state, t, LOGICAL_W, LOGICAL_H, ev);

    for (const e of world.entities) {
      if (clipBounds) {
        if (
          e.x + e.rx + 50 < clipBounds.minX ||
          e.x - e.rx - 50 > clipBounds.maxX ||
          e.y + e.ry + 50 < clipBounds.minY ||
          e.y - e.ry - 50 > clipBounds.maxY
        ) {
          continue;
        }
      }
      const poke = entityPoke[e.id] || 0;
      world.drawEntity(ctx, e, state, t, poke, ev);
    }
  }

  function drawParticles() {
    for (const pt of particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / Math.min(0.6, pt.maxLife * 0.45)));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'petal') {
        Art.drawCherryPetal(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color);
      } else if (pt.kind === 'fluff') {
        Art.drawDandelionFluff(ctx, pt.x, pt.y, pt.size, pt.rot);
      } else if (pt.kind === 'steam') {
        Art.drawSteamPuff(ctx, pt.x, pt.y, pt.size * (1.35 - 0.35 * alpha), 0.32 * alpha);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawDialGlints() {
    for (const cm of dialGlints) {
      if (cm.x == null) continue;
      ctx.save();
      const g = ctx.createRadialGradient(cm.x, cm.y, 2, cm.x, cm.y, 14);
      g.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
      g.addColorStop(0.55, 'rgba(255, 212, 102, 0.50)');
      g.addColorStop(1, 'rgba(255, 212, 102, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cm.x, cm.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cm.x, cm.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Subtle, natural visual focus vignette during a single focal event so the child's
   * eye goes straight to the ONE thing changing — zero flashy noise!
   */
  function drawGentleSpotlight(def, alpha) {
    if (!def || alpha <= 0.01 || def.focusR > 500) return;
    ctx.save();
    const g = ctx.createRadialGradient(def.focusX, def.focusY, def.focusR * 0.55, def.focusX, def.focusY, def.focusR * 1.6);
    g.addColorStop(0, 'rgba(20, 18, 15, 0)');
    g.addColorStop(1, `rgba(20, 18, 15, ${0.22 * alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    ctx.restore();
  }

  // ==================== RENDER LOOP ====================
  function render(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#eae4d8';
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(stageOffsetX, stageOffsetY);
    ctx.scale(stageScale, stageScale);

    const wp = curWP();
    const baseState = wp.baseState;
    const isAction = bigEvent.phase === 'action' && bigEvent.def;
    const baseEv = {
      activeId: isAction ? bigEvent.def.id : null,
      p: isAction ? Math.min(1, bigEvent.t / bigEvent.def.dur) : 0,
      completed: wp.completed,
      useCompleted: true
    };

    // 1. Base Stage World (shows persistent AFTER states cleanly!)
    drawWorldPass(baseState, t, null, baseEv);

    // 2. Gentle focus vignette ONLY during 'action' & fading out during 'after'
    if (bigEvent.phase === 'action' && bigEvent.def) {
      drawGentleSpotlight(bigEvent.def, Math.min(1, bigEvent.t * 2.5));
    } else if (bigEvent.phase === 'after' && bigEvent.def) {
      drawGentleSpotlight(bigEvent.def, Math.max(0, 1 - bigEvent.t / 1.1));
    }

    // 3. Floating Soap Bubbles (calm mini time-windows)
    for (const b of bubbles) {
      ctx.save();
      Art.buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx * 0.06, b.vy * 0.06);
      ctx.clip();
      drawWorldPass(b.kind, t, {
        minX: b.x - b.r, maxX: b.x + b.r,
        minY: b.y - b.r, maxY: b.y + b.r
      }, { activeId: null, p: 0, completed: wp.completed, useCompleted: b.kind !== 'morning' });
      ctx.restore();
      Art.drawSoapBubbleRim(ctx, b, t);
    }

    // 4. Optical Magnifying Lenses (tucked smoothly away during 'action'/'after' for 100% clear view!)
    const showLenses = bigEvent.phase === 'idle' || bigEvent.phase === 'clear' || bigEvent.phase === 'return';
    if (showLenses) {
      for (const l of lenses) {
        ctx.save();
        Art.buildLensPath(ctx, l.x, l.y, l.r, t, l.seed, l.vx, l.vy);
        ctx.clip();
        // Peeking through the Morning lens ALWAYS shows the clean BEFORE state (great contrast!)
        drawWorldPass(l.kind, t, {
          minX: l.x - l.r, maxX: l.x + l.r,
          minY: l.y - l.r, maxY: l.y + l.r
        }, { activeId: null, p: 0, completed: wp.completed, useCompleted: l.kind !== 'morning' && l.kind !== 'noon' });
        Art.drawLensInteriorTint(ctx, l);
        ctx.restore();
      }

      // Calm overlapping lens contrast (no strobe — shows Night cleanly if Morning+Evening overlap!)
      if (bigEvent.phase === 'idle') {
        for (let i = 0; i < lenses.length; i++) {
          for (let j = i + 1; j < lenses.length; j++) {
            const a = lenses[i], b = lenses[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 6) {
              const pairKinds = new Set([a.kind, b.kind]);
              const overlapKind = !pairKinds.has('night') ? 'night' : !pairKinds.has('evening') ? 'evening' : 'morning';
              ctx.save();
              Art.buildLensPath(ctx, a.x, a.y, a.r, t, a.seed, a.vx, a.vy);
              ctx.clip();
              Art.buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx, b.vy);
              ctx.clip();
              drawWorldPass(overlapKind, t, {
                minX: Math.max(a.x - a.r, b.x - b.r),
                maxX: Math.min(a.x + a.r, b.x + b.r),
                minY: Math.max(a.y - a.r, b.y - b.r),
                maxY: Math.min(a.y + a.r, b.y + b.r)
              }, { activeId: null, p: 0, completed: wp.completed, useCompleted: overlapKind !== 'morning' });
              ctx.restore();
            }
          }
        }
      }

      const draggedSet = new Set();
      pointers.forEach((p) => { if (p.lens && p.moved) draggedSet.add(p.lens); });
      const showHint = started && !hasDraggedLens && bigEvent.phase === 'idle' && (t > 2.2);
      for (const l of lenses) {
        Art.drawOpticalLensFrame(ctx, l, t, draggedSet.has(l) && bigEvent.phase === 'idle', showHint && l === lenses[0]);
      }
    }

    // 5. 5-Bead Brass Sky-Dial at Top-Center
    if (started && bigEvent.phase === 'idle') {
      const dp = getDialPos();
      Art.drawSkyDial(ctx, dp.x, dp.y, dial.charge, MAX_DIAL, t, dial.bounce, dial.ready, getDialPreviewKind());
    }

    // 6. Subtle Foreground Particles & Paper Texture
    drawDialGlints();
    drawParticles();
    Art.drawSubtleTexture(ctx, LOGICAL_W, LOGICAL_H);

    // 7. Smooth World Switch Iris Curtain
    if (transition.active) {
      const p = transition.progress;
      const amt = p < 0.5 ? p * 2 : (1 - p) * 2;
      const maxR = Math.hypot(LOGICAL_W, LOGICAL_H) * 0.65;
      const holeR = Math.max(0, maxR * (1 - amt));
      ctx.save();
      ctx.fillStyle = '#f2ece1';
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.arc(LOGICAL_W * 0.5, LOGICAL_H * 0.5, holeR, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = (now - startTime) / 1000;
    update(dt, t);
    render(t);
    requestAnimationFrame(loop);
  }

  TL.getState = function () {
    const wp = curWP();
    return {
      started,
      worldId: currentWorldId,
      baseState: wp.baseState,
      completed: Object.assign({}, wp.completed),
      nextEventId: getNextFocalEventDef().id,
      dialCharge: dial.charge,
      dialReady: dial.ready,
      bigEventPhase: bigEvent.phase,
      bigEventId: bigEvent.def ? bigEvent.def.id : null,
      bigEventCount: bigEvent.count,
      lensKinds: lenses.map((l) => l.kind)
    };
  };

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);
})();

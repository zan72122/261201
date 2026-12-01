(function () {
  'use strict';

  const TL = window.TimeLens;
  const Audio = TL.Audio;
  const Art = TL.Art;
  const Worlds = TL.Worlds;

  const LOGICAL_W = 1200;
  const LOGICAL_H = 760;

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
  let skyPulse = 0;
  let transition = { active: false, progress: 0, targetWorld: null, switched: false };

  // Entity poke decay values (0..1)
  const entityPoke = {};
  // Track which entities each lens is currently overlapping for chime-on-enter
  const lensInsideMap = { past: new Set(), future: new Set(), silly: new Set() };
  // Track overlap states so chimes play freshly when lenses join
  const prevPairOverlap = new Set();
  let prevTripleOverlap = false;

  // The 3 tactile Time-Lenses
  const BASE_R = 132;
  const BIG_R = 192;
  const lenses = [
    { kind: 'past',   x: 315, y: 430, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 1.1, homeX: 300, homeY: 440, shakeAcc: 0, lastDirX: 0 },
    { kind: 'future', x: 885, y: 420, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 2.7, homeX: 895, homeY: 430, shakeAcc: 0, lastDirX: 0 },
    { kind: 'silly',  x: 600, y: 265, r: BASE_R, targetR: BASE_R, vx: 0, vy: 0, seed: 4.3, homeX: 600, homeY: 255, shakeAcc: 0, lastDirX: 0 }
  ];

  // Floating mini Time-Bubbles
  const bubbles = [];
  // Sparkle / heart / note / confetti particles
  const particles = [];
  // Multi-touch pointer tracking
  const pointers = new Map();

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(viewW * dpr));
    canvas.height = Math.max(1, Math.floor(viewH * dpr));
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';

    // Full-bleed landscape cover, graceful fit on very narrow portrait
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

    lenses.forEach(clampLens);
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

  function spawnParticles(x, y, state, count) {
    const n = count || 12;
    const palettes = {
      present: ['#ffe066', '#ff9ec2', '#8ce0ff', '#a8f08c'],
      past:    ['#ffd56b', '#ffba73', '#fff2b8', '#a8e68c'],
      future:  ['#8cf5ff', '#c2b5ff', '#ffe875', '#ffffff'],
      silly:   ['#ff85c0', '#ffe066', '#7cf2d4', '#98a6ff'],
      dream:   ['#ff9ed2', '#ffe875', '#8cf5ff', '#d4a6ff'],
      triple:  ['#ff7eb6', '#ffe866', '#7cf5ff', '#a8f58c', '#ffffff']
    };
    const cols = palettes[state] || palettes.present;
    const shapes =
      state === 'dream' || state === 'triple' ? ['star', 'note', 'sparkle', 'heart'] :
      state === 'future' ? ['star', 'sparkle'] :
      state === 'silly' ? ['dot', 'star', 'heart'] :
      ['sparkle', 'heart', 'dot'];

    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      const spd = 70 + Math.random() * 170;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 7 + Math.random() * 9,
        life: 0.65 + Math.random() * 0.5,
        maxLife: 1.15,
        color: cols[i % cols.length],
        shape: shapes[i % shapes.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6
      });
    }
  }

  function spawnDust(x, y) {
    const cols = ['#fff6a6', '#ffd1e8', '#b5f3ff', '#ffffff'];
    particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 28,
      vy: -24 - Math.random() * 24,
      size: 6 + Math.random() * 6,
      life: 0.55 + Math.random() * 0.3,
      maxLife: 0.85,
      color: cols[Math.floor(Math.random() * cols.length)],
      shape: 'sparkle',
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 4
    });
  }

  function spawnBubble(x, y, kind, vx, vy) {
    if (bubbles.length >= 9) bubbles.shift();
    const kinds = ['past', 'future', 'silly'];
    bubbles.push({
      x, y,
      r: 56 + Math.random() * 26,
      kind: kind || kinds[Math.floor(Math.random() * kinds.length)],
      vx: vx != null ? vx : (52 + Math.random() * 55),
      vy: vy != null ? vy : (-32 - Math.random() * 32),
      seed: Math.random() * 10,
      life: 11 + Math.random() * 5
    });
  }

  function blowBubbleBurst() {
    Audio.playBubbleBlow();
    const kinds = ['past', 'future', 'silly', 'future'];
    for (let i = 0; i < 4; i++) {
      const startX = visLeft + 95 + i * 26;
      const startY = visBottom - 105 - i * 22;
      spawnBubble(
        startX,
        startY,
        kinds[i],
        105 + Math.random() * 75,
        -60 - Math.random() * 55
      );
    }
    spawnParticles(visLeft + 90, visBottom - 90, 'dream', 10);
  }

  function getTimeStateAt(x, y) {
    const hitLenses = [];
    for (let i = lenses.length - 1; i >= 0; i--) {
      const l = lenses[i];
      if (Math.hypot(x - l.x, y - l.y) <= l.r) {
        hitLenses.push(l);
      }
    }
    if (hitLenses.length >= 3) return 'triple';
    if (hitLenses.length === 2) return 'dream';
    if (hitLenses.length === 1) return hitLenses[0].kind;

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (Math.hypot(x - b.x, y - b.y) <= b.r) return b.kind;
    }
    return 'present';
  }

  function handlePoke(x, y) {
    const world = Worlds[currentWorldId];
    const hitState = getTimeStateAt(x, y);

    // Check entities (generous forgiving hitboxes for 5-year-old hands!)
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
      Audio.playPoke(hitState, best.soundIdx);
      spawnParticles(x, y, hitState, hitState === 'triple' ? 20 : 14);
    } else {
      skyPulse = 1.0;
      Audio.playSkyTap(hitState);
      spawnParticles(x, y, hitState, 10);
    }
  }

  // ==================== INPUT HANDLING (MULTI-TOUCH POINTER EVENTS) ====================
  function onPointerDown(ev) {
    if (!started) return;
    Audio.unlock();
    const pos = clientToLogical(ev.clientX, ev.clientY);

    // 1. Check floating bubbles first — tapping pops them immediately!
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (Math.hypot(pos.x - b.x, pos.y - b.y) <= b.r * 1.12) {
        bubbles.splice(i, 1);
        Audio.playBubblePop(b.kind);
        spawnParticles(b.x, b.y, b.kind, 16);
        return;
      }
    }

    // 2. Check lenses (topmost first)
    let grabbed = null;
    for (let i = lenses.length - 1; i >= 0; i--) {
      const l = lenses[i];
      const inCircle = Math.hypot(pos.x - l.x, pos.y - l.y) <= l.r + 16;
      const inBadge = Math.hypot(pos.x - l.x, pos.y - (l.y + l.r - 2)) <= 32;
      if (inCircle || inBadge) {
        // Ensure another finger isn't already dragging this exact lens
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
    } catch (_) {
      // Synthetic or unsupported pointer capture can be safely ignored
    }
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

    if (p.lens) {
      if (!p.moved && totalMove > 11) {
        p.moved = true;
        hasDraggedLens = true;
        canvas.classList.add('dragging');
        // Bring lens to top of z-order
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

        // Shake-to-blow-bubbles detector!
        if (Math.abs(dx) > 12) {
          const dir = Math.sign(dx);
          if (p.lens.lastDirX && dir !== p.lens.lastDirX) {
            p.lens.shakeAcc += 1;
            if (p.lens.shakeAcc >= 3) {
              p.lens.shakeAcc = 0;
              spawnBubble(
                p.lens.x + (Math.random() - 0.5) * 50,
                p.lens.y + (Math.random() - 0.5) * 50,
                p.lens.kind,
                (Math.random() - 0.5) * 140,
                -60 - Math.random() * 55
              );
              Audio.playBubblePop(p.lens.kind);
              spawnParticles(p.lens.x, p.lens.y, p.lens.kind, 8);
            }
          }
          p.lens.lastDirX = dir;
        }
      }
    } else {
      // Swiping empty background creates magical fairy-dust trail & blows nearby bubbles!
      if (totalMove > 10) p.moved = true;
      if (p.moved) {
        const dx = pos.x - p.lastX;
        const dy = pos.y - p.lastY;
        if (Math.hypot(dx, dy) > 4) {
          spawnDust(pos.x, pos.y);
          Audio.playDustTinkle(Math.max(0, Math.min(1, pos.x / LOGICAL_W)));
          // Gently push nearby floating bubbles like a breeze
          for (const b of bubbles) {
            const d = Math.hypot(b.x - pos.x, b.y - pos.y);
            if (d < 140) {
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
    spawnParticles(LOGICAL_W * 0.5, LOGICAL_H * 0.5, 'triple', 24);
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
    lenses.forEach((l) => {
      l.targetR = nr;
      spawnParticles(l.x, l.y, l.kind, 6);
    });
  });

  worldBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.unlock();
      if (!started) startExperience();
      const target = btn.getAttribute('data-world');
      if (!target || target === currentWorldId || transition.active) return;
      Audio.playWorldSwitch();
      worldBtns.forEach((b) => b.classList.toggle('active', b === btn));
      transition = { active: true, progress: 0, targetWorld: target, switched: false };
    });
  });

  // ==================== UPDATE SIMULATION ====================
  function update(dt, t) {
    // Decay pokes & sky pulse
    for (const k in entityPoke) {
      if (entityPoke[k] > 0) {
        entityPoke[k] = Math.max(0, entityPoke[k] - dt * 1.65);
      }
    }
    if (skyPulse > 0) skyPulse = Math.max(0, skyPulse - dt * 1.8);

    // World switch curtain transition
    if (transition.active) {
      transition.progress += dt * 2.3;
      if (!transition.switched && transition.progress >= 0.5) {
        transition.switched = true;
        currentWorldId = transition.targetWorld;
        bubbles.length = 0;
        for (const k in entityPoke) entityPoke[k] = 0;
      }
      if (transition.progress >= 1) {
        transition.active = false;
      }
    }

    // Update lenses
    const draggedSet = new Set();
    pointers.forEach((p) => { if (p.lens && p.moved) draggedSet.add(p.lens); });

    lenses.forEach((l, idx) => {
      // Smooth radius spring
      l.r += (l.targetR - l.r) * Math.min(1, dt * 10);
      l.shakeAcc = Math.max(0, l.shakeAcc - dt * 2.2);

      if (!started) {
        // Gentle inviting showcase orbit before first tap!
        l.x = l.homeX + Math.sin(t * 0.7 + idx * 2.1) * 95;
        l.y = l.homeY + Math.cos(t * 0.9 + idx * 1.7) * 58;
        l.vx = Math.cos(t * 0.7 + idx * 2.1) * 2;
        l.vy = -Math.sin(t * 0.9 + idx * 1.7) * 2;
      } else if (!draggedSet.has(l)) {
        // Soft coasting & gentle idle breathing
        l.x += l.vx * 0.6;
        l.y += l.vy * 0.6;
        l.vx *= Math.pow(0.06, dt);
        l.vy *= Math.pow(0.06, dt);
        clampLens(l);
      }
    });

    // Check lens crossing entities -> delicate chime + sparkles!
    if (started) {
      const world = Worlds[currentWorldId];
      for (const l of lenses) {
        const prev = lensInsideMap[l.kind];
        const next = new Set();
        for (const e of world.entities) {
          if (Math.hypot(l.x - e.x, l.y - e.y) < l.r + Math.min(e.rx, e.ry) * 0.55) {
            next.add(e.id);
            if (!prev.has(e.id) && draggedSet.has(l)) {
              Audio.playLensCross(l.kind);
              spawnParticles(e.x, e.y, l.kind, 6);
            }
          }
        }
        lensInsideMap[l.kind] = next;
      }

      // Check lens pair & triple overlaps for Dream / Cosmic Party chimes!
      const currPairs = new Set();
      let pairCount = 0;
      for (let i = 0; i < lenses.length; i++) {
        for (let j = i + 1; j < lenses.length; j++) {
          const a = lenses[i], b = lenses[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 12) {
            const key = a.kind < b.kind ? a.kind + ':' + b.kind : b.kind + ':' + a.kind;
            currPairs.add(key);
            pairCount++;
            if (!prevPairOverlap.has(key)) {
              Audio.playOverlap(false);
              spawnParticles((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 'dream', 12);
            }
          }
        }
      }
      prevPairOverlap.clear();
      currPairs.forEach((k) => prevPairOverlap.add(k));

      const isTripleNow = pairCount === 3 && hasTripleIntersection();
      if (isTripleNow && !prevTripleOverlap) {
        Audio.playOverlap(true);
        const cx = (lenses[0].x + lenses[1].x + lenses[2].x) / 3;
        const cy = (lenses[0].y + lenses[1].y + lenses[2].y) / 3;
        spawnParticles(cx, cy, 'triple', 24);
      }
      prevTripleOverlap = isTripleNow;
    }

    // Update floating bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      b.x += (b.vx + Math.sin(t * 2 + b.seed) * 22) * dt;
      b.y += (b.vy + Math.cos(t * 1.7 + b.seed) * 16) * dt;
      b.vx *= Math.pow(0.7, dt);
      b.vy *= Math.pow(0.7, dt);
      // Gentle buoyancy drift right-and-up
      b.vx += 18 * dt;
      b.vy -= 8 * dt;

      // Soft bounce off top/bottom/sides so bubbles float delightfully across the scene
      if (b.y < visTop + b.r) { b.y = visTop + b.r; b.vy = Math.abs(b.vy) * 0.6 + 15; }
      if (b.y > visBottom - b.r) { b.y = visBottom - b.r; b.vy = -Math.abs(b.vy) * 0.6 - 15; }
      if (b.x < visLeft + b.r) { b.x = visLeft + b.r; b.vx = Math.abs(b.vx) * 0.6 + 25; }
      if (b.x > visRight - b.r) { b.x = visRight - b.r; b.vx = -Math.abs(b.vx) * 0.6 - 25; }

      if (b.life <= 0) {
        spawnParticles(b.x, b.y, b.kind, 8);
        bubbles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      pt.vx *= Math.pow(0.25, dt);
      pt.rot += pt.vrot * dt;
    }
  }

  function hasTripleIntersection() {
    // Check centroid + pairwise midpoints to confirm a genuine non-empty 3-way intersection
    const [a, b, c] = lenses;
    const pts = [
      { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 },
      { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 },
      { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }
    ];
    return pts.some((p) =>
      Math.hypot(p.x - a.x, p.y - a.y) < a.r - 4 &&
      Math.hypot(p.x - b.x, p.y - b.y) < b.r - 4 &&
      Math.hypot(p.x - c.x, p.y - c.y) < c.r - 4
    );
  }

  function getNearestLens(e) {
    let best = lenses[0];
    let bestD = Infinity;
    for (const l of lenses) {
      const d = Math.hypot(l.x - e.x, l.y - e.y);
      if (d < bestD) { bestD = d; best = l; }
    }
    return best;
  }

  function drawWorldPass(state, t, clipBounds, isTriple) {
    const world = Worlds[currentWorldId];
    world.drawBackdrop(ctx, state, t, LOGICAL_W, LOGICAL_H, skyPulse);

    for (const e of world.entities) {
      if (clipBounds) {
        if (
          e.x + e.rx + 40 < clipBounds.minX ||
          e.x - e.rx - 40 > clipBounds.maxX ||
          e.y + e.ry + 40 < clipBounds.minY ||
          e.y - e.ry - 40 > clipBounds.maxY
        ) {
          continue;
        }
      }
      const poke = entityPoke[e.id] || 0;
      const look = getNearestLens(e);
      world.drawEntity(ctx, e, state, t, poke, look, isTriple);
    }

    // Extra festive confetti rain inside Triple-Overlap Cosmic Party!
    if (isTriple) {
      const cols = ['#ff7eb6', '#ffe866', '#7cf5ff', '#a8f58c', '#ffffff'];
      for (let i = 0; i < 18; i++) {
        const cx = ((i * 97 + t * 40) % LOGICAL_W);
        const cy = ((i * 73 + t * 110) % LOGICAL_H);
        Art.drawStar(ctx, cx, cy, 8, 3.5, 5, cols[i % cols.length], t * 4 + i);
      }
    }
  }

  function drawParticles() {
    for (const pt of particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / (pt.maxLife * 0.55)));
      ctx.save();
      ctx.globalAlpha = alpha;
      const s = pt.size * (0.55 + 0.45 * alpha);
      if (pt.shape === 'star') {
        Art.drawStar(ctx, pt.x, pt.y, s, s * 0.45, 5, pt.color, pt.rot);
      } else if (pt.shape === 'heart') {
        Art.drawHeart(ctx, pt.x, pt.y, s * 1.15, pt.color, pt.rot * 0.25);
      } else if (pt.shape === 'note') {
        Art.drawNote(ctx, pt.x, pt.y, s * 1.2, pt.color);
      } else if (pt.shape === 'sparkle') {
        Art.drawSparkle(ctx, pt.x, pt.y, s, pt.color, pt.rot);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, s * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ==================== RENDER LOOP ====================
  function render(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Warm cream fill outside stage (only visible on very narrow portrait screens)
    ctx.fillStyle = '#fdf6e9';
    ctx.fillRect(0, 0, viewW, viewH);

    // Apply logical stage transform
    ctx.save();
    ctx.translate(stageOffsetX, stageOffsetY);
    ctx.scale(stageScale, stageScale);

    // 1. Base Present World
    drawWorldPass('present', t, null, false);

    // 2. Floating Mini Time-Bubbles (rendered behind big lenses or intertwined)
    for (const b of bubbles) {
      ctx.save();
      Art.buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx * 0.08, b.vy * 0.08);
      ctx.clip();
      drawWorldPass(b.kind, t, {
        minX: b.x - b.r, maxX: b.x + b.r,
        minY: b.y - b.r, maxY: b.y + b.r
      }, false);
      ctx.restore();
      Art.drawBubbleRim(ctx, b, t);
    }

    // 3. Individual Time-Lenses (Past, Future, Silly)
    for (const l of lenses) {
      ctx.save();
      Art.buildLensPath(ctx, l.x, l.y, l.r, t, l.seed, l.vx, l.vy);
      ctx.clip();
      drawWorldPass(l.kind, t, {
        minX: l.x - l.r, maxX: l.x + l.r,
        minY: l.y - l.r, maxY: l.y + l.r
      }, false);
      Art.drawLensInteriorTint(ctx, l, t);
      ctx.restore();
    }

    // 4. Pairwise Overlapping Lenses -> DREAM-TIME!
    for (let i = 0; i < lenses.length; i++) {
      for (let j = i + 1; j < lenses.length; j++) {
        const a = lenses[i];
        const b = lenses[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 4) {
          ctx.save();
          Art.buildLensPath(ctx, a.x, a.y, a.r, t, a.seed, a.vx, a.vy);
          ctx.clip();
          Art.buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx, b.vy);
          ctx.clip();
          drawWorldPass('dream', t, {
            minX: Math.max(a.x - a.r, b.x - b.r),
            maxX: Math.min(a.x + a.r, b.x + b.r),
            minY: Math.max(a.y - a.r, b.y - b.r),
            maxY: Math.min(a.y + a.r, b.y + b.r)
          }, false);
          // Dreamy shimmering aurora overlay
          ctx.fillStyle = 'rgba(255, 224, 255, 0.08)';
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          ctx.restore();
        }
      }
    }

    // 5. Triple Overlap (All 3 Lenses Stacked!) -> COSMIC PARTY TIME!
    if (hasTripleIntersection()) {
      const [a, b, c] = lenses;
      ctx.save();
      Art.buildLensPath(ctx, a.x, a.y, a.r, t, a.seed, a.vx, a.vy);
      ctx.clip();
      Art.buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx, b.vy);
      ctx.clip();
      Art.buildLensPath(ctx, c.x, c.y, c.r, t, c.seed, c.vx, c.vy);
      ctx.clip();
      drawWorldPass('dream', t, {
        minX: Math.max(a.x - a.r, b.x - b.r, c.x - c.r),
        maxX: Math.min(a.x + a.r, b.x + b.r, c.x + c.r),
        minY: Math.max(a.y - a.r, b.y - b.r, c.y - c.r),
        maxY: Math.min(a.y + a.r, b.y + b.r, c.y + c.r)
      }, true);
      ctx.restore();
    }

    // 6. Tactile Glass Frames & Badges on top of all clipped worlds
    const draggedSet = new Set();
    pointers.forEach((p) => { if (p.lens && p.moved) draggedSet.add(p.lens); });
    const showHint = started && !hasDraggedLens && (t > 2.2);
    for (const l of lenses) {
      Art.drawLensFrame(ctx, l, t, draggedSet.has(l), showHint);
    }

    // 7. Foreground Particles & Subtle Storybook Paper Grain
    drawParticles();
    Art.drawPaperGrain(ctx, LOGICAL_W, LOGICAL_H);

    // 8. Smooth Iris Curtain Transition when switching worlds
    if (transition.active) {
      const p = transition.progress;
      const amt = p < 0.5 ? p * 2 : (1 - p) * 2;
      const maxR = Math.hypot(LOGICAL_W, LOGICAL_H) * 0.65;
      const holeR = Math.max(0, maxR * (1 - amt));
      ctx.save();
      ctx.fillStyle = '#fff5e4';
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

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);
})();

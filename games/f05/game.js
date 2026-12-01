// かげのへんしん — Main Living World, Shadow-Controls-Reality Engine & Multi-Touch Toybox
(function () {
  'use strict';

  const STORAGE_KEY = 'kage_henshin_discovered_v1';
  const MAX_ENTITIES = 5;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');

  const topHud = document.getElementById('top-hud');
  const toyDock = document.getElementById('toy-dock');
  const titleOverlay = document.getElementById('title-overlay');
  const btnStart = document.getElementById('btn-start');
  const btnParade = document.getElementById('btn-parade');
  const btnDayNight = document.getElementById('btn-daynight');
  const btnBook = document.getElementById('btn-book');
  const btnMute = document.getElementById('btn-mute');
  const bookModal = document.getElementById('book-modal');
  const bookBackdrop = bookModal.querySelector('.book-backdrop');
  const btnCloseBook = document.getElementById('btn-close-book');
  const bookGrid = document.getElementById('book-grid');
  const bookStarsBar = document.getElementById('book-stars-bar');
  const bookRingSvg = btnBook.querySelector('.book-ring');

  // ---------- World State ----------
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let horizonY = H * 0.56;
  let dockReserve = 96;

  let started = false;
  let time = 0;
  let lastFrame = performance.now();
  let nextUid = 1;

  // Sun / Moon state
  let sunT = 0.28;         // 0 = far left sunset, 0.5 = high noon, 1 = far right sunset
  let targetSunT = 0.28;
  let isNight = false;
  let nightBlend = 0;
  let sunDragEdgeCooldown = 0;
  let hasMovedSun = false;
  let hasFusedOnce = false;
  let idleSince = 0;

  // Smooth morph parameters driven by Sun altitude & angle
  let morphStretchX = 1;
  let morphStretchY = 1;
  let morphSkew = 0;

  // Entities on stage
  const entities = [];

  // Multi-touch active pointer map: pointerId -> drag record
  const drags = new Map();

  // Visual effects
  const particles = [];
  const rings = [];
  const flyingStars = [];
  let flashAlpha = 0;

  // Background stars & clouds & subtle paper grain
  const bgStars = Array.from({ length: 44 }, (_, i) => ({
    x: ((i * 73.13) % 100) / 100,
    y: ((i * 39.71) % 48) / 100,
    r: 1.3 + (i % 3) * 0.9,
    phase: i * 0.87,
  }));
  const bgClouds = Array.from({ length: 5 }, (_, i) => ({
    x: (i / 5) * 1.15,
    y: 0.1 + (i % 3) * 0.085,
    scale: 0.65 + (i % 3) * 0.22,
    speed: 0.008 + (i % 3) * 0.004,
  }));
  let paperPattern = null;

  // Parade mode
  let paradeActive = false;
  let paradeStep = 0;
  let paradeTimer = 0;
  const PARADE_BEAT_SEC = 0.34;
  const PARADE_TOTAL_STEPS = 16;

  // Discovered hybrids persistence
  const discovered = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) saved.forEach((id) => discovered.add(id));
  } catch (_) {}

  function saveDiscovered() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...discovered]));
    } catch (_) {}
  }

  // ---------- Geometry Helpers ----------
  function getLayout() {
    dockReserve = H < 680 ? 80 : 98;
    horizonY = H * 0.55;
    const shadowTop = horizonY + 26;
    const shadowBottom = H - dockReserve - 24;
    const puddleY = shadowTop + (shadowBottom - shadowTop) * 0.56;
    const puddleR = Math.max(46, Math.min(72, Math.min(W * 0.072, (shadowBottom - shadowTop) * 0.38)));
    return {
      horizonY,
      shadowTop,
      shadowBottom,
      puddleY,
      puddleR,
      puddles: [
        { type: 'wings', x: W * 0.21, y: puddleY, r: puddleR, color: '#6AD7FF' },
        { type: 'giant', x: W * 0.50, y: puddleY, r: puddleR, color: '#FFD25A' },
        { type: 'jelly', x: W * 0.79, y: puddleY, r: puddleR, color: '#FF82C4' },
      ],
      splitZone: { x: Math.max(66, W * 0.08), y: shadowTop + 44, r: 44 },
      dismissZone: { x: W * 0.5, y: H - dockReserve * 0.52, r: 58 },
    };
  }

  function getSunPos(t) {
    const minX = W * 0.14;
    const maxX = W * 0.86;
    const x = minX + (maxX - minX) * t;
    const arcHeight = Math.min(H * 0.22, 165);
    const baseY = horizonY * 0.62;
    const y = baseY - Math.sin(t * Math.PI) * arcHeight;
    return { x, y };
  }

  function getSunPitchScale() {
    const alt = Math.sin(sunT * Math.PI);
    return 0.76 + alt * 0.58; // 0.76 low horizon .. 1.34 high noon
  }

  function buildPaperPattern() {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    for (let i = 0; i < 420; i++) {
      const px = Math.random() * 96;
      const py = Math.random() * 96;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(60,40,85,0.025)';
      g.fillRect(px, py, 1.5, 1.5);
    }
    paperPattern = ctx.createPattern(c, 'repeat');
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const layout = getLayout();
    entities.forEach((e) => {
      e.x = clamp(e.x, 75, W - 75);
      e.shadowY = clamp(e.shadowY, layout.shadowTop + 14, layout.shadowBottom);
    });
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function parseHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const [r1, g1, b1] = parseHex(hexA);
    const [r2, g2, b2] = parseHex(hexB);
    const r = Math.round(lerp(r1, r2, t)).toString(16).padStart(2, '0');
    const g = Math.round(lerp(g1, g2, t)).toString(16).padStart(2, '0');
    const b = Math.round(lerp(b1, b2, t)).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }

  // ---------- Particles & Celebrations ----------
  function spawnParticles(x, y, kind, count = 10) {
    const colors = ['#FF7A9C', '#FFD447', '#67E2B8', '#7CC6FF', '#C89BFF', '#FF9F68'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const spd = 70 + Math.random() * 170;
      particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 22,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        life: 1,
        decay: 0.75 + Math.random() * 0.55,
        kind: kind || 'star',
        color: colors[i % colors.length],
      });
    }
  }

  function spawnRing(x, y, color, maxR = 120) {
    rings.push({ x, y, r: 16, maxR, color, life: 1 });
  }

  function spawnFlyingStarToBook(x, y) {
    const rect = btnBook.getBoundingClientRect();
    const tx = rect.left + rect.width / 2;
    const ty = rect.top + rect.height / 2;
    flyingStars.push({
      sx: x,
      sy: y,
      tx,
      ty,
      t: 0,
    });
  }

  // ---------- Entities Management ----------
  function createEntity(id, x, shadowY, opts = {}) {
    const layout = getLayout();
    const isTwin = id.startsWith('twin:');
    const isHybrid = id.includes('+');
    const isFused = isTwin || isHybrid;
    let parents = null;
    if (isTwin) {
      const base = id.slice(5);
      parents = [base, base];
    } else if (isHybrid) {
      parents = id.split('+');
    }
    const entity = {
      uid: nextUid++,
      id,
      isFused,
      parents,
      x: clamp(x, 82, W - 82),
      shadowY: clamp(shadowY ?? layout.shadowTop + (layout.shadowBottom - layout.shadowTop) * 0.44, layout.shadowTop + 14, layout.shadowBottom),
      phase: Math.random() * Math.PI * 2,
      puddle: null,
      puddleScale: 1,
      flightLift: 0,
      jumpY: opts.drop ? 110 : 0,
      jumpVy: 0,
      squashX: opts.pop ? 0.45 : 1.18,
      squashY: opts.pop ? 1.55 : 0.84,
      singing: opts.sing ? 1 : 0,
      excited: opts.pop ? 1 : 0.5,
      lastTapTime: 0,
      highFiveCooldown: 0,
      grabbedBy: null,
      dragMode: null, // 'shadow' | 'body'
    };
    entities.push(entity);

    // Keep stage clean & joyful (max 5 entities)
    while (entities.length > MAX_ENTITIES) {
      const oldestIdx = entities.findIndex((e) => !e.grabbedBy && e !== entity);
      if (oldestIdx === -1) break;
      const gone = entities.splice(oldestIdx, 1)[0];
      spawnParticles(gone.x, horizonY - 40, 'star', 8);
    }
    return entity;
  }

  function findOpenSpawnX() {
    const candidates = [0.28, 0.72, 0.50, 0.38, 0.62, 0.20, 0.80].map((f) => W * f);
    let bestX = W * 0.5;
    let bestDist = -1;
    for (const cx of candidates) {
      let minD = 9999;
      for (const e of entities) {
        minD = Math.min(minD, Math.abs(e.x - cx));
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestX = cx;
      }
    }
    return bestX + (Math.random() - 0.5) * 32;
  }

  function triggerCreatureSing(entity, extraBounce = 1) {
    entity.singing = 1;
    entity.excited = 1;
    entity.jumpVy = 260 * extraBounce;
    entity.squashX = 1.24;
    entity.squashY = 0.78;
    const meta = Creatures.getMeta(entity.id);
    const bodyY = getEntityBodyY(entity);
    spawnParticles(entity.x, bodyY - 58 * entity.puddleScale, meta.particle, 9);
    SoundEngine.playCreatureVoice(entity.id, {
      pitchScale: getSunPitchScale(),
      isNight,
      puddle: entity.puddle,
    });
  }

  function getEntityBodyY(e) {
    const nightFloat = nightBlend * (16 + Math.sin(time * 2.6 + e.phase) * 7);
    return horizonY - e.flightLift - nightFloat - e.jumpY;
  }

  function fuseEntities(a, b) {
    const idxA = entities.indexOf(a);
    const idxB = entities.indexOf(b);
    if (idxA === -1 || idxB === -1) return;

    // Release any active drags on them
    for (const [pid, d] of drags.entries()) {
      if (d.entity === a || d.entity === b) drags.delete(pid);
    }

    const mx = (a.x + b.x) / 2;
    const my = (a.shadowY + b.shadowY) / 2;
    const pairId = Creatures.getPairId(a.id, b.id);

    // Remove parents
    const removeSet = new Set([a, b]);
    for (let i = entities.length - 1; i >= 0; i--) {
      if (removeSet.has(entities[i])) entities.splice(i, 1);
    }

    const child = createEntity(pairId, mx, my, { pop: true, sing: true });
    hasFusedOnce = true;

    const isHybrid = pairId.includes('+');
    const isNew = isHybrid && !discovered.has(pairId);
    if (isNew) {
      discovered.add(pairId);
      saveDiscovered();
      updateBookBadge();
      spawnFlyingStarToBook(mx, horizonY - 60);
    }

    flashAlpha = 0.45;
    const meta = Creatures.getMeta(pairId);
    spawnRing(mx, horizonY - 52, '#FFE066', 145);
    spawnRing(mx, my, '#FFF2B2', 110);
    spawnParticles(mx, horizonY - 56, meta.particle, 20);
    spawnParticles(mx, my, 'star', 14);

    SoundEngine.playFusion(isNew);
    setTimeout(() => {
      if (entities.includes(child)) {
        SoundEngine.playCreatureVoice(child.id, {
          pitchScale: getSunPitchScale(),
          isNight,
          puddle: child.puddle,
        });
      }
    }, 340);
  }

  function splitEntity(entity) {
    if (!entity.isFused || !entity.parents) return;
    const idx = entities.indexOf(entity);
    if (idx === -1) return;
    for (const [pid, d] of drags.entries()) {
      if (d.entity === entity) drags.delete(pid);
    }
    entities.splice(idx, 1);

    const [p1, p2] = entity.parents;
    const e1 = createEntity(p1, entity.x - 66, entity.shadowY, { pop: true });
    const e2 = createEntity(p2, entity.x + 66, entity.shadowY, { pop: true });
    e1.jumpVy = 210;
    e2.jumpVy = 240;

    spawnRing(entity.x, horizonY - 45, '#FF9EB8', 105);
    spawnParticles(entity.x, horizonY - 45, 'bubble', 14);
    spawnParticles(entity.x, entity.shadowY, 'star', 10);
    SoundEngine.playSplit();
  }

  function dismissEntity(entity) {
    const idx = entities.indexOf(entity);
    if (idx === -1) return;
    entities.splice(idx, 1);
    spawnParticles(entity.x, horizonY - 44, 'star', 12);
    spawnParticles(entity.x, entity.shadowY, 'bubble', 10);
    SoundEngine.playDismiss();
  }

  // ---------- Toy Dock & Picture Book UI ----------
  function buildToyDock() {
    toyDock.innerHTML = '';
    Creatures.BASE_IDS.forEach((id) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-item';
      btn.setAttribute('aria-label', id);
      const c = document.createElement('canvas');
      Creatures.renderThumbnail(c, id, { width: 84, height: 84, scale: 0.62, offsetY: 74 });
      btn.appendChild(c);

      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!started) return;
        SoundEngine.unlock();
        idleSince = time;

        btn.classList.remove('popped');
        void btn.offsetWidth;
        btn.classList.add('popped');

        const layout = getLayout();
        const sx = findOpenSpawnX();
        const sy = layout.shadowTop + (layout.shadowBottom - layout.shadowTop) * (0.34 + Math.random() * 0.25);
        const ent = createEntity(id, sx, sy, { drop: true, sing: true });
        spawnParticles(ent.x, horizonY - 50, Creatures.getMeta(id).particle, 10);
        SoundEngine.playSpawn(id);
      });

      toyDock.appendChild(btn);
    });
  }

  function updateBookBadge() {
    // Draw 15 tiny star dots around the circular book button
    const total = Creatures.HYBRID_LIST.length;
    const count = discovered.size;
    let svg = '';
    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const cx = 40 + Math.cos(ang) * 35;
      const cy = 40 + Math.sin(ang) * 35;
      const lit = i < count;
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${lit ? 3.5 : 2.2}" fill="${lit ? '#FFC83D' : 'rgba(110,74,126,0.22)'}" ${lit ? 'stroke="#FFF8DF" stroke-width="1"' : ''}/>`;
    }
    bookRingSvg.innerHTML = svg;
  }

  function openBook() {
    SoundEngine.unlock();
    SoundEngine.playGrab();

    // Render top star pips bar
    bookStarsBar.innerHTML = '';
    Creatures.HYBRID_LIST.forEach((_, idx) => {
      const pip = document.createElement('span');
      pip.className = 'book-star-pip' + (idx < discovered.size ? ' lit' : '');
      bookStarsBar.appendChild(pip);
    });

    // Render 15 cards
    bookGrid.innerHTML = '';
    Creatures.HYBRID_LIST.forEach((h) => {
      const isFound = discovered.has(h.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'book-card ' + (isFound ? 'discovered' : 'locked');
      card.setAttribute('aria-label', isFound ? h.id : 'mystery');

      const art = document.createElement('canvas');
      art.className = 'card-art';
      Creatures.renderThumbnail(art, h.id, {
        width: 120,
        height: 112,
        scale: 0.72,
        offsetY: 98,
        isShadow: !isFound,
        shadowColor: '#B5ABC6',
        shadowStroke: '#B5ABC6',
      });
      card.appendChild(art);

      // Visual recipe hint: [parent1] + [parent2]
      const row = document.createElement('div');
      row.className = 'recipe-row';
      h.parents.forEach((pid, idx) => {
        if (idx === 1) {
          const plus = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          plus.setAttribute('viewBox', '0 0 16 16');
          plus.setAttribute('class', 'recipe-plus');
          plus.innerHTML = '<path d="M8 2v12M2 8h12" stroke="#5B3E70" stroke-width="3" stroke-linecap="round"/>';
          row.appendChild(plus);
        }
        const mini = document.createElement('canvas');
        mini.className = 'recipe-mini';
        Creatures.renderThumbnail(mini, pid, { width: 42, height: 42, scale: 0.32, offsetY: 36 });
        row.appendChild(mini);
      });
      card.appendChild(row);

      if (isFound) {
        card.addEventListener('click', () => {
          closeBook();
          const layout = getLayout();
          const ent = createEntity(h.id, findOpenSpawnX(), layout.shadowTop + 58, { pop: true, sing: true });
          spawnRing(ent.x, horizonY - 48, '#FFD447', 110);
          spawnParticles(ent.x, horizonY - 50, h.particle, 14);
          SoundEngine.playCreatureVoice(h.id, { pitchScale: getSunPitchScale(), isNight });
        });
      }

      bookGrid.appendChild(card);
    });

    bookModal.classList.remove('hidden');
  }

  function closeBook() {
    bookModal.classList.add('hidden');
  }

  // ---------- Pointer / Multi-Touch Interaction ----------
  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  function onPointerDown(ev) {
    if (!started) return;
    ev.preventDefault();
    SoundEngine.unlock();
    idleSince = time;

    const pt = getCanvasCoords(ev);
    const sunPos = getSunPos(sunT);

    // 1. Check Sun / Moon grab (generous 66px radius!)
    if (Math.hypot(pt.x - sunPos.x, pt.y - sunPos.y) <= 68) {
      drags.set(ev.pointerId, { kind: 'sun', startX: pt.x, startY: pt.y });
      canvas.setPointerCapture(ev.pointerId);
      SoundEngine.playGrab();
      hasMovedSun = true;
      return;
    }

    // 2. Check Shadow grabs (in shadow floor, top-most first)
    let hitShadow = null;
    let bestDist = 78;
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.grabbedBy !== null) continue;
      const d = Math.hypot(pt.x - e.x, pt.y - (e.shadowY + 6));
      if (d < bestDist && pt.y >= horizonY - 12) {
        bestDist = d;
        hitShadow = e;
      }
    }

    if (hitShadow) {
      // Double-tap on a fused shadow splits it back!
      const nowMs = performance.now();
      if (hitShadow.isFused && nowMs - hitShadow.lastTapTime < 380) {
        splitEntity(hitShadow);
        return;
      }
      hitShadow.lastTapTime = nowMs;
      hitShadow.grabbedBy = ev.pointerId;
      hitShadow.dragMode = 'shadow';
      hitShadow.squashX = 1.15;
      hitShadow.squashY = 0.88;
      drags.set(ev.pointerId, {
        kind: 'shadow',
        entity: hitShadow,
        offsetX: hitShadow.x - pt.x,
        offsetY: hitShadow.shadowY - pt.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
      });
      canvas.setPointerCapture(ev.pointerId);
      SoundEngine.playGrab();
      updateDockDimState();
      return;
    }

    // 3. Check Real Creature tap / drag (top sunlit world)
    let hitBody = null;
    let bestBodyDist = 82;
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.grabbedBy !== null) continue;
      const cy = getEntityBodyY(e) - 46 * e.puddleScale;
      const d = Math.hypot(pt.x - e.x, pt.y - cy);
      if (d < bestBodyDist * Math.max(1, e.puddleScale * 0.85)) {
        bestBodyDist = d;
        hitBody = e;
      }
    }

    if (hitBody) {
      const nowMs = performance.now();
      if (hitBody.isFused && nowMs - hitBody.lastTapTime < 340) {
        splitEntity(hitBody);
        return;
      }
      hitBody.lastTapTime = nowMs;
      hitBody.grabbedBy = ev.pointerId;
      hitBody.dragMode = 'body';
      drags.set(ev.pointerId, {
        kind: 'body',
        entity: hitBody,
        offsetX: hitBody.x - pt.x,
        startX: pt.x,
        startY: pt.y,
        moved: false,
      });
      canvas.setPointerCapture(ev.pointerId);
      triggerCreatureSing(hitBody, 1);
      return;
    }

    // 4. Tapping empty sky or shadow floor still gives a tiny magical sparkle!
    spawnParticles(pt.x, pt.y, isNight ? 'star' : 'bubble', 5);
    SoundEngine.playSunSlide(clamp(pt.x / W, 0, 1));
  }

  function onPointerMove(ev) {
    const drag = drags.get(ev.pointerId);
    if (!drag) return;
    ev.preventDefault();
    idleSince = time;

    const pt = getCanvasCoords(ev);
    const layout = getLayout();

    if (drag.kind === 'sun') {
      const minX = W * 0.14;
      const maxX = W * 0.86;
      const rawT = (pt.x - minX) / (maxX - minX);
      targetSunT = clamp(rawT, 0.02, 0.98);
      SoundEngine.playSunSlide(targetSunT);

      // Dragging past far horizon smoothly flips Day <-> Night!
      if (sunDragEdgeCooldown <= 0 && (rawT < -0.07 || rawT > 1.07)) {
        toggleDayNight();
        sunDragEdgeCooldown = 1.1;
      }
      return;
    }

    const e = drag.entity;
    if (!entities.includes(e)) {
      drags.delete(ev.pointerId);
      return;
    }

    if (Math.hypot(pt.x - drag.startX, pt.y - drag.startY) > 10) {
      drag.moved = true;
    }

    if (drag.kind === 'shadow') {
      e.x = clamp(pt.x + drag.offsetX, 64, W - 64);
      e.shadowY = clamp(pt.y + drag.offsetY, layout.shadowTop + 8, H - 30);
    } else if (drag.kind === 'body') {
      e.x = clamp(pt.x + drag.offsetX, 64, W - 64);
    }
  }

  function onPointerUp(ev) {
    const drag = drags.get(ev.pointerId);
    if (!drag) return;
    drags.delete(ev.pointerId);

    const layout = getLayout();

    if (drag.kind === 'shadow' || drag.kind === 'body') {
      const e = drag.entity;
      if (!entities.includes(e)) {
        updateDockDimState();
        return;
      }
      e.grabbedBy = null;
      e.dragMode = null;

      if (drag.kind === 'shadow') {
        // Check drop onto Split Bubble (for fused creatures)
        if (e.isFused && Math.hypot(e.x - layout.splitZone.x, e.shadowY - layout.splitZone.y) < layout.splitZone.r + 28) {
          splitEntity(e);
          updateDockDimState();
          return;
        }
        // Check drop onto Dismiss Cloud at very bottom
        if (e.shadowY > H - dockReserve + 6 && Math.abs(e.x - layout.dismissZone.x) < 120) {
          dismissEntity(e);
          updateDockDimState();
          return;
        }
        // Clamp neatly back into shadow floor
        e.shadowY = clamp(e.shadowY, layout.shadowTop + 14, layout.shadowBottom);

        // Quick tap on a shadow makes its creature sing!
        if (!drag.moved) {
          triggerCreatureSing(e, 0.9);
        } else {
          // Generous release-snap fusion check
          if (!e.isFused) {
            const partner = entities.find(
              (other) => other !== e && !other.isFused && Math.hypot(other.x - e.x, other.shadowY - e.shadowY) < 108
            );
            if (partner) {
              fuseEntities(e, partner);
            }
          }
        }
      }
    }
    updateDockDimState();
  }

  function updateDockDimState() {
    let draggingShadow = false;
    for (const d of drags.values()) {
      if (d.kind === 'shadow') draggingShadow = true;
    }
    toyDock.classList.toggle('dimmed', draggingShadow);
  }

  function toggleDayNight() {
    isNight = !isNight;
    btnDayNight.classList.toggle('is-night', isNight);
    SoundEngine.playDayNight(isNight);
    spawnParticles(getSunPos(sunT).x, getSunPos(sunT).y, 'star', 14);
  }

  function toggleParade() {
    SoundEngine.unlock();
    paradeActive = !paradeActive;
    paradeStep = 0;
    paradeTimer = 0;
    btnParade.classList.toggle('active', paradeActive);
    if (paradeActive && entities.length === 0) {
      createEntity('teapot', W * 0.35);
      createEntity('boot', W * 0.65);
    }
  }

  // ---------- Simulation Update ----------
  function update(dt) {
    time += dt;
    if (sunDragEdgeCooldown > 0) sunDragEdgeCooldown -= dt;

    // Smooth sun & night blend
    sunT = lerp(sunT, targetSunT, 1 - Math.exp(-10 * dt));
    nightBlend = lerp(nightBlend, isNight ? 1 : 0, 1 - Math.exp(-4.5 * dt));

    // Shadow-Controls-Reality morph math from Sun arc
    const sunAlt = Math.sin(sunT * Math.PI); // 0 low .. 1 noon
    const sunOff = (sunT - 0.5) * 2;         // -1 left .. +1 right
    const targetStretchY = lerp(1.66, 0.62, Math.pow(sunAlt, 0.9));
    const targetStretchX = lerp(0.74, 1.36, Math.pow(sunAlt, 0.9));
    const targetSkew = -sunOff * (1 - sunAlt) * 0.28;

    morphStretchX = lerp(morphStretchX, targetStretchX, 1 - Math.exp(-9 * dt));
    morphStretchY = lerp(morphStretchY, targetStretchY, 1 - Math.exp(-9 * dt));
    morphSkew = lerp(morphSkew, targetSkew, 1 - Math.exp(-9 * dt));

    const layout = getLayout();

    // Update clouds
    bgClouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > 1.18) c.x = -0.18;
    });

    // Parade beat scheduler
    if (paradeActive) {
      paradeTimer -= dt;
      if (paradeTimer <= 0) {
        paradeTimer = PARADE_BEAT_SEC;
        SoundEngine.playParadeBeat(paradeStep);
        if (entities.length > 0) {
          const performer = entities[paradeStep % entities.length];
          triggerCreatureSing(performer, 1.12);
          spawnParticles(W * (0.15 + Math.random() * 0.7), H * 0.14, 'confetti', 4);
        }
        paradeStep++;
        if (paradeStep >= PARADE_TOTAL_STEPS) {
          paradeActive = false;
          btnParade.classList.remove('active');
          spawnParticles(W * 0.5, H * 0.25, 'confetti', 22);
        }
      }
    }

    // Update entities
    for (const e of entities) {
      // Springy squash/stretch return to 1
      e.squashX = lerp(e.squashX, 1, 1 - Math.exp(-11 * dt));
      e.squashY = lerp(e.squashY, 1, 1 - Math.exp(-11 * dt));
      e.singing = Math.max(0, e.singing - dt * 1.4);
      e.excited = Math.max(0, e.excited - dt * 1.1);
      if (e.highFiveCooldown > 0) e.highFiveCooldown -= dt;

      // Jump gravity
      if (e.jumpY > 0 || e.jumpVy !== 0) {
        e.jumpY += e.jumpVy * dt;
        e.jumpVy -= 880 * dt;
        if (e.jumpY <= 0) {
          e.jumpY = 0;
          if (Math.abs(e.jumpVy) > 90) {
            e.squashX = 1.22;
            e.squashY = 0.80;
          }
          e.jumpVy = 0;
        }
      }

      // Check Shadow Puddles!
      let activePuddle = null;
      for (const pud of layout.puddles) {
        const d = Math.hypot(e.x - pud.x, e.shadowY - pud.y);
        if (d < pud.r + 16) {
          activePuddle = pud.type;
          break;
        }
      }
      if (activePuddle !== e.puddle) {
        e.puddle = activePuddle;
        if (activePuddle) {
          SoundEngine.playPuddleEnter(activePuddle);
          e.squashX = 1.26;
          e.squashY = 0.78;
          e.excited = 1;
          spawnRing(e.x, e.shadowY, activePuddle === 'wings' ? '#6AD7FF' : activePuddle === 'giant' ? '#FFD25A' : '#FF82C4', 95);
          spawnParticles(e.x, getEntityBodyY(e) - 45, activePuddle === 'wings' ? 'star' : activePuddle === 'jelly' ? 'bubble' : 'sparkle', 10);
        }
      }

      // Smooth giant scale & wing flight lift
      const targetScale = e.puddle === 'giant' ? 1.54 : 1.0;
      e.puddleScale = lerp(e.puddleScale, targetScale, 1 - Math.exp(-8 * dt));
      const targetLift = e.puddle === 'wings' ? 66 + Math.sin(time * 3.8 + e.phase) * 14 : 0;
      e.flightLift = lerp(e.flightLift, targetLift, 1 - Math.exp(-6 * dt));
    }

    // Check pairwise magnetic shadow fusion & high-five collisions
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.shadowY - a.shadowY;
        const dist = Math.hypot(dx, dy);

        if (!a.isFused && !b.isFused) {
          // Magnetic pull when close & at least one is being moved (or both free)
          if (dist < 118 && dist > 54 && (a.grabbedBy !== null || b.grabbedBy !== null)) {
            const pull = 120 * dt;
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);
            if (a.grabbedBy === null) {
              a.x += nx * pull;
              a.shadowY += ny * pull;
            }
            if (b.grabbedBy === null) {
              b.x -= nx * pull;
              b.shadowY -= ny * pull;
            }
          }
          // Instant fusion when overlapping!
          if (dist <= 58) {
            fuseEntities(a, b);
            return;
          }
        } else if (dist < 64 && a.highFiveCooldown <= 0 && b.highFiveCooldown <= 0 && (a.grabbedBy !== null || b.grabbedBy !== null)) {
          // Fused creature + another entity -> Joyful High-Five Star Burst!
          a.highFiveCooldown = 0.85;
          b.highFiveCooldown = 0.85;
          a.jumpVy = 220;
          b.jumpVy = 220;
          a.singing = 0.9;
          b.singing = 0.9;
          a.squashX = 1.25;
          b.squashX = 1.25;
          spawnParticles((a.x + b.x) / 2, horizonY - 58, 'star', 12);
          SoundEngine.playHighFive();
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'bubble' || p.kind === 'heart' || p.kind === 'note') {
        p.vy -= 25 * dt; // gently float upward
        p.vx *= 0.98;
      } else {
        p.vy += 320 * dt;
      }
      p.rot += p.vrot * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.r = lerp(r.r, r.maxR, 1 - Math.exp(-7 * dt));
      r.life -= dt * 1.9;
      if (r.life <= 0) rings.splice(i, 1);
    }

    // Update flying discovery stars
    for (let i = flyingStars.length - 1; i >= 0; i--) {
      const s = flyingStars[i];
      s.t += dt * 1.35;
      if (s.t >= 1) {
        flyingStars.splice(i, 1);
        btnBook.classList.remove('celebrate');
        void btnBook.offsetWidth;
        btnBook.classList.add('celebrate');
      }
    }

    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);
  }

  // ---------- Rendering ----------
  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    const layout = getLayout();
    const sunAlt = Math.sin(sunT * Math.PI); // 0 sunset .. 1 noon
    const sunsetBlend = 1 - Math.min(1, sunAlt * 1.35);

    // 1. Sky Gradient (Day Noon <-> Golden Sunset <-> Velvet Night)
    let skyTop = lerpColor('#FFF6DE', '#FFD0A6', sunsetBlend);
    let skyBot = lerpColor('#FDE6B8', '#F9A28C', sunsetBlend);
    skyTop = lerpColor(skyTop, '#171C42', nightBlend);
    skyBot = lerpColor(skyBot, '#322F68', nightBlend);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, layout.horizonY);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, layout.horizonY + 8);

    // Twinkling stars in Night mode
    if (nightBlend > 0.05) {
      ctx.save();
      bgStars.forEach((st) => {
        const tw = 0.45 + 0.55 * Math.sin(time * 3 + st.phase);
        ctx.fillStyle = `rgba(255, 242, 184, ${(nightBlend * tw).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Soft drifting storybook clouds in Day
    if (nightBlend < 0.95) {
      ctx.save();
      ctx.globalAlpha = (1 - nightBlend) * 0.65;
      ctx.fillStyle = '#FFFDF6';
      bgClouds.forEach((c) => {
        const cx = c.x * W;
        const cy = c.y * H;
        const s = 34 * c.scale;
        ctx.beginPath();
        ctx.arc(cx - s * 0.7, cy, s * 0.55, 0, Math.PI * 2);
        ctx.arc(cx, cy - s * 0.25, s * 0.72, 0, Math.PI * 2);
        ctx.arc(cx + s * 0.75, cy, s * 0.52, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Parade spotlights
    if (paradeActive) {
      ctx.save();
      const beamColors = ['rgba(255, 132, 178, 0.22)', 'rgba(255, 224, 102, 0.22)', 'rgba(116, 232, 212, 0.22)'];
      for (let i = 0; i < 3; i++) {
        const bx = W * (0.22 + i * 0.28);
        const sway = Math.sin(time * 3.4 + i * 2) * 120;
        ctx.fillStyle = beamColors[i];
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + sway - 90, layout.horizonY);
        ctx.lineTo(bx + sway + 90, layout.horizonY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Dotted Sun/Moon Sky Arc
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(255, 234, 152, 0.24)' : 'rgba(222, 146, 56, 0.26)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const p = getSunPos(i / 36);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Draggable Smiling Sun / Moon
    drawSunOrMoon();

    // 4. Soft Rolling Storybook Hills behind Horizon
    const hill1 = lerpColor(lerpColor('#CBE5B8', '#E5B293', sunsetBlend), '#272959', nightBlend);
    const hill2 = lerpColor(lerpColor('#B6D9A5', '#D69984', sunsetBlend), '#21224A', nightBlend);
    ctx.fillStyle = hill1;
    ctx.beginPath();
    ctx.moveTo(0, layout.horizonY);
    ctx.quadraticCurveTo(W * 0.26, layout.horizonY - 56, W * 0.56, layout.horizonY - 12);
    ctx.quadraticCurveTo(W * 0.82, layout.horizonY - 62, W, layout.horizonY - 14);
    ctx.lineTo(W, layout.horizonY + 10);
    ctx.lineTo(0, layout.horizonY + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hill2;
    ctx.beginPath();
    ctx.moveTo(0, layout.horizonY - 6);
    ctx.quadraticCurveTo(W * 0.35, layout.horizonY - 26, W * 0.72, layout.horizonY - 4);
    ctx.quadraticCurveTo(W * 0.88, layout.horizonY - 20, W, layout.horizonY - 6);
    ctx.lineTo(W, layout.horizonY + 10);
    ctx.lineTo(0, layout.horizonY + 10);
    ctx.closePath();
    ctx.fill();

    // 5. Deep Velvety Shadow World Floor
    const floorTop = lerpColor(lerpColor('#3E356B', '#4B2E63', sunsetBlend), '#1B1842', nightBlend);
    const floorBot = lerpColor(lerpColor('#251F46', '#2D1A42', sunsetBlend), '#0F0D2A', nightBlend);
    const floorGrad = ctx.createLinearGradient(0, layout.horizonY, 0, H);
    floorGrad.addColorStop(0, floorTop);
    floorGrad.addColorStop(1, floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, layout.horizonY, W, H - layout.horizonY);

    // Crisp warm storybook horizon divider line
    ctx.strokeStyle = isNight ? 'rgba(255, 232, 146, 0.42)' : 'rgba(255, 245, 214, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, layout.horizonY);
    ctx.lineTo(W, layout.horizonY);
    ctx.stroke();

    // 6. The 3 Magic Shadow Puddles on the Shadow Floor
    drawShadowPuddles(layout);

    // 7. Split Bubble & Dismiss Cloud (appear cleanly only while dragging a shadow)
    drawDragZones(layout);

    // 8. Magnetic Fusion Energy Bridges between nearby base shadows
    drawFusionBridges();

    // 9. Shadow-to-Reality Glowing Tethers + Shadows
    const sortedByShadowY = [...entities].sort((a, b) => a.shadowY - b.shadowY);
    sortedByShadowY.forEach((e) => drawEntityShadow(e));

    // 10. Real Living Objects & Henshin Creatures on the Sunlit Stage
    sortedByShadowY.forEach((e) => drawEntityReal(e));

    // 11. Wordless Gentle Onboarding Hand Hint (only before first fusion)
    drawOnboardingHint();

    // 12. Effects: Expanding Rings, Particles, Flying Discovery Stars
    drawRings();
    drawParticles();
    drawFlyingStars();

    // 13. Subtle paper grain & Henshin Flash
    if (paperPattern) {
      ctx.fillStyle = paperPattern;
      ctx.fillRect(0, 0, W, H);
    }
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 250, 224, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  function drawSunOrMoon() {
    const pos = getSunPos(sunT);
    const r = Math.min(44, Math.max(34, H * 0.056));

    // Gentle hint wiggle if player has fused once but hasn't tried dragging the Sun yet
    const inviteWiggle = hasFusedOnce && !hasMovedSun ? Math.sin(time * 5.2) * 5 : 0;
    const x = pos.x + inviteWiggle;
    const y = pos.y;

    ctx.save();
    ctx.translate(x, y);

    // Outer halo
    const halo = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.1);
    if (isNight) {
      halo.addColorStop(0, 'rgba(255, 238, 150, 0.42)');
      halo.addColorStop(1, 'rgba(255, 238, 150, 0)');
    } else {
      halo.addColorStop(0, 'rgba(255, 212, 82, 0.48)');
      halo.addColorStop(1, 'rgba(255, 212, 82, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    if (nightBlend < 0.5) {
      // Rotating chunky sun rays
      ctx.save();
      ctx.rotate(time * 0.45);
      ctx.strokeStyle = '#FFD147';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
        ctx.lineTo(Math.cos(a) * (r + 17), Math.sin(a) * (r + 17));
        ctx.stroke();
      }
      ctx.restore();

      // Sun disc
      ctx.fillStyle = '#FFD754';
      ctx.strokeStyle = '#FFF7D6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute smiling sun face
      ctx.fillStyle = 'rgba(255, 126, 134, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-15, 6, 6, 3.8, 0, 0, Math.PI * 2);
      ctx.ellipse(15, 6, 6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5B3A29';
      ctx.strokeStyle = '#5B3A29';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-11, -3, 3.8, 0, Math.PI * 2);
      ctx.arc(11, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 4, 7.5, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    } else {
      // Smiling Golden Crescent Moon
      ctx.fillStyle = '#FFE985';
      ctx.strokeStyle = '#FFF9D6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.30 * Math.PI, 1.72 * Math.PI);
      ctx.quadraticCurveTo(-8, -2, Math.cos(0.30 * Math.PI) * r, Math.sin(0.30 * Math.PI) * r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sleepy happy moon eye & smile
      ctx.strokeStyle = '#6A4C2C';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-16, -4, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-14, 7, 5, 0.1 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShadowPuddles(layout) {
    layout.puddles.forEach((pud) => {
      const occupied = entities.some((e) => e.puddle === pud.type);
      const pulse = 1 + Math.sin(time * (occupied ? 6 : 2.6)) * (occupied ? 0.08 : 0.035);

      ctx.save();
      ctx.translate(pud.x, pud.y);
      ctx.scale(pulse, pulse * 0.68); // Perspective ellipse on floor!

      // Soft glowing pool fill
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, pud.r);
      grad.addColorStop(0, occupied ? `${pud.color}55` : `${pud.color}28`);
      grad.addColorStop(1, `${pud.color}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, pud.r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Ring outline
      ctx.strokeStyle = occupied ? pud.color : `${pud.color}88`;
      ctx.lineWidth = occupied ? 5 : 3.2;
      if (pud.type === 'jelly') {
        // Wobbly wave ring
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const wr = pud.r + Math.sin(a * 6 + time * 5) * 6;
          const px = Math.cos(a) * wr;
          const py = Math.sin(a) * wr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.setLineDash(pud.type === 'giant' ? [12, 8] : []);
        ctx.beginPath();
        ctx.arc(0, 0, pud.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Iconic wordless symbol inside each puddle
      ctx.fillStyle = occupied ? `${pud.color}CC` : `${pud.color}70`;
      ctx.strokeStyle = occupied ? '#FFFFFF' : `${pud.color}AA`;
      ctx.lineWidth = 3;
      if (pud.type === 'wings') {
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.scale(dir, 1);
          ctx.beginPath();
          ctx.moveTo(4, 4);
          ctx.bezierCurveTo(18, -22, 42, -16, 36, 4);
          ctx.bezierCurveTo(30, 14, 14, 14, 4, 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else if (pud.type === 'giant') {
        // Outward magnifying arrows + big star
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = i * (Math.PI / 2) + Math.PI / 4;
          const x1 = Math.cos(a) * 14;
          const y1 = Math.sin(a) * 14;
          const x2 = Math.cos(a) * 32;
          const y2 = Math.sin(a) * 32;
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (pud.type === 'jelly') {
        // Playful double ripple waves
        for (const dy of [-10, 8]) {
          ctx.beginPath();
          ctx.moveTo(-26, dy);
          ctx.quadraticCurveTo(-13, dy - 10, 0, dy);
          ctx.quadraticCurveTo(13, dy + 10, 26, dy);
          ctx.stroke();
        }
      }

      ctx.restore();
    });
  }

  function drawDragZones(layout) {
    let draggingAnyShadow = null;
    let draggingFusedShadow = null;
    for (const d of drags.values()) {
      if (d.kind === 'shadow') {
        draggingAnyShadow = d.entity;
        if (d.entity.isFused) draggingFusedShadow = d.entity;
      }
    }

    // Split Bubble on left of shadow floor (only when dragging a fused creature!)
    if (draggingFusedShadow) {
      const sz = layout.splitZone;
      const hot = Math.hypot(draggingFusedShadow.x - sz.x, draggingFusedShadow.shadowY - sz.y) < sz.r + 28;
      ctx.save();
      ctx.translate(sz.x, sz.y);
      const sc = hot ? 1.18 : 1 + Math.sin(time * 6) * 0.05;
      ctx.scale(sc, sc);
      ctx.fillStyle = hot ? 'rgba(255, 126, 168, 0.92)' : 'rgba(255, 146, 182, 0.38)';
      ctx.strokeStyle = '#FFF4FA';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, sz.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Icon: two bubbles popping apart
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-14, 0, 10, 0, Math.PI * 2);
      ctx.arc(14, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(0, -5);
      ctx.moveTo(0, 5); ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.restore();
    }

    // Dismiss Poof Cloud at bottom center while dragging any shadow
    if (draggingAnyShadow) {
      const dz = layout.dismissZone;
      const hot = draggingAnyShadow.shadowY > H - dockReserve + 6 && Math.abs(draggingAnyShadow.x - dz.x) < 120;
      ctx.save();
      ctx.translate(dz.x, dz.y);
      ctx.scale(hot ? 1.18 : 1, hot ? 1.18 : 1);
      ctx.fillStyle = hot ? 'rgba(255, 118, 148, 0.92)' : 'rgba(255, 255, 255, 0.25)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-22, 2, 18, 0, Math.PI * 2);
      ctx.arc(0, -6, 22, 0, Math.PI * 2);
      ctx.arc(22, 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Simple X inside poof cloud
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
      ctx.moveTo(8, -8); ctx.lineTo(-8, 8);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFusionBridges() {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];
        if (a.isFused || b.isFused) continue;
        const dist = Math.hypot(b.x - a.x, b.shadowY - a.shadowY);
        if (dist < 155) {
          const strength = 1 - dist / 155;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 224, 102, ${(0.35 + strength * 0.65).toFixed(2)})`;
          ctx.lineWidth = 4 + strength * 6;
          ctx.lineCap = 'round';
          ctx.setLineDash([10, 10]);
          ctx.lineDashOffset = -time * 55;
          ctx.beginPath();
          ctx.moveTo(a.x, a.shadowY);
          ctx.lineTo(b.x, b.shadowY);
          ctx.stroke();

          // Glowing midpoint spark
          const mx = (a.x + b.x) / 2;
          const my = (a.shadowY + b.shadowY) / 2;
          ctx.fillStyle = `rgba(255, 240, 150, ${(0.4 + strength * 0.6).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(mx, my, 8 + strength * 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  function drawEntityShadow(e) {
    const grabbed = e.grabbedBy !== null;
    const bodyY = getEntityBodyY(e);

    // Glowing magic tether connecting Shadow <-> Real Creature!
    ctx.save();
    ctx.strokeStyle = grabbed
      ? 'rgba(255, 224, 112, 0.72)'
      : isNight
        ? 'rgba(255, 232, 150, 0.16)'
        : 'rgba(255, 244, 212, 0.14)';
    ctx.lineWidth = grabbed ? 4.5 : 2.5;
    ctx.setLineDash([6, 9]);
    ctx.lineDashOffset = -time * (grabbed ? 42 : 14);
    ctx.beginPath();
    ctx.moveTo(e.x, e.shadowY);
    ctx.lineTo(e.x, bodyY);
    ctx.stroke();
    ctx.restore();

    // Soft tactile grab ring under shadow
    ctx.save();
    ctx.translate(e.x, e.shadowY);
    if (grabbed || isNight) {
      ctx.strokeStyle = grabbed ? '#FFE066' : 'rgba(255, 228, 128, 0.45)';
      ctx.lineWidth = grabbed ? 4 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 42 * e.puddleScale, 15 * e.puddleScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cast inverted silhouette shadow matching exact creature shape & Sun stretch!
    // Perspective flatten vertically by 0.64 so it reads cleanly as a cast floor shadow!
    const sx = morphStretchX * e.squashX * e.puddleScale;
    const sy = morphStretchY * e.squashY * e.puddleScale * 0.66;
    ctx.transform(sx, 0, morphSkew * 1.15, -sy, 0, 0);

    Creatures.drawCreature(ctx, e.id, {
      time,
      phase: e.phase,
      isShadow: true,
      isNight,
      shadowColor: grabbed ? '#2C2258' : isNight ? '#241F58' : '#161130',
      shadowStroke: grabbed ? '#FFE27A' : isNight ? 'rgba(255, 224, 122, 0.85)' : 'rgba(232, 220, 255, 0.36)',
      puddle: e.puddle,
      singing: e.singing,
      excited: e.excited,
    });
    ctx.restore();
  }

  function drawEntityReal(e) {
    const bodyY = getEntityBodyY(e);

    // Subtle ground contact oval on sunlit horizon
    ctx.save();
    const groundAlpha = Math.max(0.05, 0.22 - (e.flightLift + e.jumpY) * 0.002);
    ctx.fillStyle = `rgba(38, 26, 62, ${groundAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(e.x, horizonY - 2, 30 * morphStretchX * e.puddleScale, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(e.x, bodyY);

    // Real creature obeys its shadow's exact stretch, squish, skew, and puddle scale!
    const sx = morphStretchX * e.squashX * e.puddleScale;
    const sy = morphStretchY * e.squashY * e.puddleScale;
    ctx.transform(sx, 0, morphSkew, sy, 0, 0);

    Creatures.drawCreature(ctx, e.id, {
      time,
      phase: e.phase,
      isShadow: false,
      isNight,
      puddle: e.puddle,
      singing: e.singing,
      excited: e.excited,
    });
    ctx.restore();
  }

  function drawOnboardingHint() {
    if (!started || hasFusedOnce || drags.size > 0) return;
    if (time - idleSince < 3.0) return;
    const baseEnts = entities.filter((e) => !e.isFused);
    if (baseEnts.length < 2) return;

    const a = baseEnts[0];
    const b = baseEnts[1];
    const cycle = ((time - idleSince - 3.0) % 2.4) / 2.4;
    const ease = cycle < 0.75 ? (1 - Math.cos((cycle / 0.75) * Math.PI)) / 2 : 1;
    const alpha = cycle < 0.12 ? cycle / 0.12 : cycle > 0.78 ? (1 - cycle) / 0.22 : 1;

    const hx = lerp(a.x, b.x, ease);
    const hy = lerp(a.shadowY, b.shadowY, ease);

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha * 0.85);
    // Dotted guide arc
    ctx.strokeStyle = '#FFE484';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.shadowY);
    ctx.lineTo(b.x, b.shadowY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cute soft glowing hand pointer circle
    ctx.fillStyle = '#FFF9E8';
    ctx.strokeStyle = '#FF8FA8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hx, hy + 16, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little pointing finger nub
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRings() {
    rings.forEach((r) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5 * r.life + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawParticles() {
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      const s = p.size * (0.5 + 0.5 * p.life);

      if (p.kind === 'heart' || p.kind === 'seed-heart') {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.4);
        ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'note') {
        ctx.beginPath();
        ctx.ellipse(-2, 3, s * 0.52, s * 0.38, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(s * 0.3, 2);
        ctx.lineTo(s * 0.3, -s);
        ctx.lineTo(s * 0.9, -s * 0.75);
        ctx.stroke();
      } else if (p.kind === 'sprinkle' || p.kind === 'confetti') {
        ctx.fillRect(-s * 0.6, -s * 0.28, s * 1.2, s * 0.56);
      } else if (p.kind === 'drop') {
        ctx.fillStyle = '#7CD8FF';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.8);
        ctx.quadraticCurveTo(s * 0.7, s * 0.2, 0, s * 0.7);
        ctx.quadraticCurveTo(-s * 0.7, s * 0.2, 0, -s * 0.8);
        ctx.fill();
      } else {
        // 4-point storybook star
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? s * 0.85 : s * 0.35;
          const a = (k / 8) * Math.PI * 2;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawFlyingStars() {
    flyingStars.forEach((s) => {
      const ease = 1 - Math.pow(1 - s.t, 3);
      const x = lerp(s.sx, s.tx, ease);
      const y = lerp(s.sy, s.ty, ease) - Math.sin(s.t * Math.PI) * 90;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.t * 8);
      ctx.fillStyle = '#FFD447';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 18 : 8;
        const a = (i / 10) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // ---------- Main Loop & Bootstrap ----------
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function startGame() {
    if (started) return;
    started = true;
    idleSince = time;
    SoundEngine.unlock();
    SoundEngine.playStart();
    titleOverlay.classList.add('hidden');
    topHud.classList.remove('hidden');
    toyDock.classList.remove('hidden');

    // Joyful starter bounce
    entities.forEach((e, i) => {
      e.jumpVy = 180 + i * 50;
      e.singing = 0.8;
    });
    spawnParticles(W * 0.5, horizonY - 60, 'star', 16);
  }

  function init() {
    buildPaperPattern();
    resize();
    buildToyDock();
    updateBookBadge();

    // Populate the live world immediately so even behind the title Play orb it's alive!
    const layout = getLayout();
    const sy = layout.shadowTop + (layout.shadowBottom - layout.shadowTop) * 0.28;
    createEntity('teapot', W * 0.32, sy);
    createEntity('boot', W * 0.68, sy);

    window.addEventListener('resize', resize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    btnStart.addEventListener('click', startGame);
    btnParade.addEventListener('click', toggleParade);
    btnDayNight.addEventListener('click', () => {
      SoundEngine.unlock();
      toggleDayNight();
    });
    btnBook.addEventListener('click', openBook);
    btnCloseBook.addEventListener('click', closeBook);
    bookBackdrop.addEventListener('click', closeBook);
    btnMute.addEventListener('click', () => {
      SoundEngine.setMuted(!SoundEngine.muted);
      btnMute.classList.toggle('muted', SoundEngine.muted);
    });

    requestAnimationFrame(loop);
  }

  init();
})();

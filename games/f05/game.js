// リビングのかげえ — Grounded Real Living Room Shadow & Prism Optics Engine
(function () {
  'use strict';

  const STORAGE_KEY = 'living_kagee_discovered_v2';
  const MAX_ENTITIES = 5;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');

  const topHud = document.getElementById('top-hud');
  const toyDock = document.getElementById('toy-dock');
  const titleOverlay = document.getElementById('title-overlay');
  const btnStart = document.getElementById('btn-start');
  const btnParade = document.getElementById('btn-parade');
  const btnRoomLight = document.getElementById('btn-roomlight');
  const btnBook = document.getElementById('btn-book');
  const btnMute = document.getElementById('btn-mute');
  const bookModal = document.getElementById('book-modal');
  const bookBackdrop = bookModal.querySelector('.book-backdrop');
  const btnCloseBook = document.getElementById('btn-close-book');
  const bookGrid = document.getElementById('book-grid');
  const bookStarsBar = document.getElementById('book-stars-bar');
  const bookRingSvg = btnBook.querySelector('.book-ring');

  // ---------- Room & World State ----------
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let tableBackY = H * 0.58;
  let dockReserve = 92;

  let started = false;
  let time = 0;
  let lastFrame = performance.now();
  let nextUid = 1;

  // Real Desk Lamp & Room Lighting State
  let lampT = 0.24;          // 0.04 (far left low) .. 0.5 (high center) .. 0.96 (far right low)
  let targetLampT = 0.24;
  let roomDark = false;      // Room ceiling light OFF -> dramatic crisp wall shadows!
  let darkBlend = 0;
  let hasMovedLamp = false;
  let hasCombinedOnce = false;
  let idleSince = 0;
  let lampChargeCooldown = 0;

  // Entities sitting on the oak table
  const entities = [];

  // Multi-touch active pointer drags
  const drags = new Map();

  // Tactile visual particles (dust motes, water droplets, wind streaks, gentle wall light sparkles)
  const particles = [];
  const wallRipples = [];
  const flyingStars = [];
  const chargeSparks = [];

  // Procedural textures (plaster wall grain & warm oak table wood grain) + seamless shadow buffer
  let wallPattern = null;
  let woodPattern = null;
  let shadowBuf = null;
  let shadowCtx = null;

  // Xylophone Rhythm Mode
  let rhythmActive = false;
  let rhythmStep = 0;
  let rhythmTimer = 0;
  const RHYTHM_BEAT_SEC = 0.36;
  const RHYTHM_TOTAL_STEPS = 16;

  // ---------- <60s Real-World Single-Focus Spectacle (One Clear Change at a Time!) ----------
  const PRISM_CHARGE_MAX = 5;
  const PRISM_AUTO_CHARGE_SEC = 7.5; // Guaranteed <40s even with zero taps!
  const SPECTACLE_DURATION_SEC = 14.0;
  // 0 = Crisp Room Blackout + ONE Bright Spotlight + 2.25x Colossal Ceiling-High Shadows (zero clutter!)
  // 1 = ONE Single Wide, Razor-Sharp Rainbow Prism Spectrum Beam from the Hanging Glass across the Wall
  // 2 = Deep Golden Sunset + Crisp Window-Pane Light Projection + Strong Curtain Wind Gust
  const PRISM_COLORS = ['#E8646E', '#F2A34C', '#F2D95C', '#5BC48E', '#58B4E8'];

  let prismCharge = 0;
  let prismAutoTimer = 0;
  let spectacleState = 'idle'; // 'idle' | 'ready' | 'active'
  let spectacleReadyTimer = 0;
  let spectacleTimer = 0;
  let spectacleBlend = 0;
  let spectacleTheme = 0;
  let spectacleCount = 0;
  let prismSpinVel = 0;
  let prismAngle = 0;
  let rainbowBeamAngle = 0.28;      // Smooth controllable angle for Theme 1's single prism beam
  let targetRainbowBeamAngle = 0.28;
  let windGust = 0;
  let waterSplash = 0;

  // Discovered real animal shadow-puppets persistence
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

  // ---------- Helpers & Textures ----------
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

  function buildTextures() {
    // Subtle plaster wallpaper texture
    const wc = document.createElement('canvas');
    wc.width = 128;
    wc.height = 128;
    const wg = wc.getContext('2d');
    for (let i = 0; i < 650; i++) {
      const px = Math.random() * 128;
      const py = Math.random() * 128;
      wg.fillStyle = i % 2 === 0 ? 'rgba(255,252,245,0.035)' : 'rgba(92,74,56,0.028)';
      wg.fillRect(px, py, 2, 2);
    }
    wallPattern = ctx.createPattern(wc, 'repeat');

    // Warm oak wood grain texture for the living room table
    const tc = document.createElement('canvas');
    tc.width = 256;
    tc.height = 128;
    const tg = tc.getContext('2d');
    tg.fillStyle = '#C99E6E';
    tg.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) {
      const alpha = 0.04 + Math.abs(Math.sin(y * 0.19)) * 0.08;
      tg.strokeStyle = y % 6 === 0 ? `rgba(92, 58, 28, ${alpha.toFixed(3)})` : `rgba(246, 224, 192, ${(alpha * 0.7).toFixed(3)})`;
      tg.lineWidth = 1.6;
      tg.beginPath();
      tg.moveTo(0, y);
      tg.bezierCurveTo(85, y + Math.sin(y * 0.1) * 3, 170, y - Math.sin(y * 0.12) * 3, 256, y);
      tg.stroke();
    }
    // Subtle wood plank seams
    tg.strokeStyle = 'rgba(84, 52, 26, 0.18)';
    tg.lineWidth = 1.5;
    tg.beginPath();
    tg.moveTo(0, 42); tg.lineTo(256, 42);
    tg.moveTo(0, 88); tg.lineTo(256, 88);
    tg.stroke();
    woodPattern = ctx.createPattern(tc, 'repeat');

    // Offscreen buffer for seamless, flat-alpha realistic optical shadows (zero internal overlap seams!)
    shadowBuf = document.createElement('canvas');
    shadowBuf.width = 280;
    shadowBuf.height = 280;
    shadowCtx = shadowBuf.getContext('2d');
  }

  function getLayout() {
    dockReserve = H < 680 ? 78 : 92;
    tableBackY = H * 0.59;
    const tableTop = tableBackY + 18;
    const tableBottom = H - dockReserve - 20;
    const stationY = tableTop + (tableBottom - tableTop) * 0.52;
    const stationR = Math.max(46, Math.min(68, Math.min(W * 0.068, (tableBottom - tableTop) * 0.38)));

    return {
      tableBackY,
      tableTop,
      tableBottom,
      stationY,
      stationR,
      windowRect: { x: W * 0.035, y: H * 0.125, w: Math.min(W * 0.20, 232), h: Math.min(tableBackY - H * 0.195, 255) },
      suncatcher: { x: W * 0.50, y: Math.max(58, H * 0.105) },
      stations: [
        { type: 'fan',   x: W * 0.19, y: stationY, r: stationR },
        { type: 'lens',  x: W * 0.50, y: stationY, r: stationR },
        { type: 'water', x: W * 0.81, y: stationY, r: stationR },
      ],
      splitZone: { x: Math.max(66, W * 0.075), y: tableTop + 44, r: 42 },
      dismissZone: { x: W * 0.5, y: H - dockReserve * 0.5, r: 58 },
    };
  }

  function getLampPos(t) {
    // Movable brass swing-arm lamp on a sweeping overhead-to-side rail
    const minX = W * 0.16;
    const maxX = W * 0.84;
    const x = minX + (maxX - minX) * t;
    const arcLift = Math.min(H * 0.19, 145);
    const lowY = tableBackY * 0.72;
    // Only in Theme 0 (Colossal Shadow Theater), lamp steadily lowers closer to table for towering crisp shadows!
    const theaterDrop = (spectacleTheme === 0 ? spectacleBlend : 0) * 34;
    const y = lowY - Math.sin(t * Math.PI) * arcLift + theaterDrop;
    return { x, y };
  }

  function getOpticalProjection(e, lampPos, layout) {
    // True optical projection from Desk Lamp -> Object on Oak Table -> Living Room Wall!
    const lampAlt = Math.sin(lampT * Math.PI); // 0 = low side, 1 = high overhead
    const dx = e.x - lampPos.x;

    // Depth factor: closer to front of table (higher tableY) -> closer to lamp -> BIGGER wall shadow!
    const depthNorm = clamp((e.tableY - layout.tableTop) / Math.max(1, layout.tableBottom - layout.tableTop), 0, 1);
    const distanceBoost = 0.92 + depthNorm * 0.44;
    const lowLampBoost = lerp(1.52, 0.84, Math.pow(lampAlt, 0.85));

    // ONLY Theme 0 triggers the massive, unmistakable 2.25x ceiling-high Giant Shadow Theater!
    const theaterBlend = spectacleTheme === 0 ? spectacleBlend : 0;
    const theaterScaleY = 1 + theaterBlend * 1.25;
    const theaterScaleX = 1 + theaterBlend * 0.88;

    const scaleY = lowLampBoost * distanceBoost * e.lensScale * theaterScaleY;
    const scaleX = lerp(1.06, 0.96, lampAlt) * distanceBoost * e.lensScale * theaterScaleX;

    // Shadow casts AWAY from lamp horizontally along the wall!
    const shiftX = dx * (0.28 + (1 - lampAlt) * 0.24 + depthNorm * 0.16) * (1 - theaterBlend * 0.35);
    const wallX = clamp(e.x + shiftX, 75, W - 75);
    const wallY = layout.tableBackY + 4;
    const skew = clamp((dx / Math.max(300, W * 0.5)) * (0.24 + (1 - lampAlt) * 0.24) * (1 - theaterBlend * 0.45), -0.45, 0.45);
    const lightDir = clamp((lampPos.x - e.x) / (W * 0.35), -1, 1);

    return { wallX, wallY, scaleX, scaleY, skew, lightDir };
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
      e.tableY = clamp(e.tableY, layout.tableTop + 12, layout.tableBottom);
    });
  }

  // ---------- Subtle Grounded Particles ----------
  function spawnParticles(x, y, kind, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const spd = 55 + Math.random() * 130;
      particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 4 + Math.random() * 6,
        life: 1,
        decay: 0.9 + Math.random() * 0.6,
        kind: kind || 'mote',
        color: kind === 'prism'
          ? PRISM_COLORS[i % PRISM_COLORS.length]
          : kind === 'water'
            ? '#B8EEFF'
            : kind === 'leaf'
              ? '#67A86E'
              : '#FFF2C8',
      });
    }
  }

  function spawnWallRipple(x, y, color, maxR = 130) {
    wallRipples.push({ x, y, r: 16, maxR, color, life: 1 });
  }

  function spawnFlyingStarToBook(x, y) {
    const rect = btnBook.getBoundingClientRect();
    flyingStars.push({
      sx: x,
      sy: y,
      tx: rect.left + rect.width / 2,
      ty: rect.top + rect.height / 2,
      t: 0,
    });
  }

  // ---------- <60s Real-World Spectacle Logic ----------
  function addPrismCharge(amount, fromX, fromY) {
    if (!started || spectacleState !== 'idle') return;
    prismAutoTimer = 0;
    const prevInt = Math.floor(prismCharge);
    prismCharge = Math.min(PRISM_CHARGE_MAX, prismCharge + amount);
    const nextInt = Math.floor(prismCharge);

    const sc = getLayout().suncatcher;
    const count = Math.max(1, nextInt - prevInt);
    for (let i = 0; i < count; i++) {
      const idx = Math.min(PRISM_CHARGE_MAX - 1, Math.max(0, prevInt + i));
      chargeSparks.push({
        sx: fromX ?? W * 0.25,
        sy: fromY ?? tableBackY - 30,
        tx: sc.x + (idx - 2) * 26,
        ty: sc.y + 24,
        t: 0,
        color: PRISM_COLORS[idx],
      });
    }

    if (nextInt > prevInt) {
      if (nextInt >= PRISM_CHARGE_MAX) {
        spectacleState = 'ready';
        spectacleReadyTimer = 0.85; // Crisp calm beat of stillness before the ONE big change!
        SoundEngine.playPrismReady();
      } else {
        SoundEngine.playPrismChime(nextInt);
      }
    }
  }

  function triggerRealSpectacle() {
    if (spectacleState === 'active') return;
    spectacleState = 'active';
    spectacleTimer = SPECTACLE_DURATION_SEC;
    spectacleReadyTimer = 0;
    prismCharge = PRISM_CHARGE_MAX;
    spectacleTheme = spectacleCount % 3;
    spectacleCount++;

    // Activate ONLY the ONE phenomenon for this theme (never multiple at once!)
    if (spectacleTheme === 0) {
      // Theme 0: Quiet Dark Room + Colossal Ceiling-High Shadows (zero wind/blobs!)
      windGust = 0;
      waterSplash = 0;
      prismSpinVel = 0;
    } else if (spectacleTheme === 1) {
      // Theme 1: ONE Crisp Wide Rainbow Prism Band sweeping calmly across the wall!
      targetRainbowBeamAngle = 0.28;
      rainbowBeamAngle = 0.05;
      windGust = 0;
      waterSplash = 0;
    } else {
      // Theme 2: Deep Golden Sunset + Strong Left-to-Right Wind Gust billowing curtains!
      windGust = 1.0;
      waterSplash = 0;
    }

    SoundEngine.playSpectacleStart(spectacleTheme);
  }

  function boostSpectacle(tapX, tapY) {
    if (spectacleTheme === 0) {
      // Gently rock the nearest object so its giant ceiling-high shadow nods cleanly!
      if (entities.length > 0) {
        let nearest = entities[0];
        let best = 99999;
        for (const e of entities) {
          const d = Math.abs(e.x - tapX);
          if (d < best) { best = d; nearest = e; }
        }
        nearest.rockVel = (nearest.x < tapX ? 1 : -1) * 6.5;
      }
    } else if (spectacleTheme === 1) {
      // Cleanly aim the ONE crisp rainbow prism beam toward where the child tapped!
      const sc = getLayout().suncatcher;
      targetRainbowBeamAngle = clamp((tapX - sc.x) / (W * 0.55), -0.58, 0.58);
    } else {
      // Trigger one crisp fresh gust of evening wind billowing the curtains!
      windGust = 1.0;
      entities.forEach((e) => { e.rockVel = 3.6; });
    }
    SoundEngine.playSpectacleSpin(spectacleTheme);
  }

  // ---------- Entities Management (Real Objects on Oak Table) ----------
  function createEntity(id, x, tableY, opts = {}) {
    const layout = getLayout();
    const isTwin = id.startsWith('twin:');
    const isHybrid = id.includes('+');
    const isCombined = isTwin || isHybrid;
    let parents = null;
    if (isTwin) {
      const b = id.slice(5);
      parents = [b, b];
    } else if (isHybrid) {
      parents = id.split('+');
    }

    const entity = {
      uid: nextUid++,
      id,
      isCombined,
      parents,
      x: clamp(x, 82, W - 82),
      tableY: clamp(tableY ?? layout.tableTop + (layout.tableBottom - layout.tableTop) * 0.30, layout.tableTop + 12, layout.tableBottom),
      phase: Math.random() * Math.PI * 2,
      station: null, // 'fan' | 'lens' | 'water' | null
      lensScale: 1,
      windLevel: 0,
      dropY: opts.drop ? 105 : 0,
      dropVy: 0,
      rock: 0,
      rockVel: opts.pop ? 4.5 : 0,
      lastTapTime: 0,
      grabbedBy: null,
    };
    entities.push(entity);

    while (entities.length > MAX_ENTITIES) {
      const idx = entities.findIndex((e) => e.grabbedBy === null && e !== entity);
      if (idx === -1) break;
      const gone = entities.splice(idx, 1)[0];
      spawnParticles(gone.x, gone.tableY - 24, 'mote', 6);
    }
    return entity;
  }

  function findOpenTableX() {
    const candidates = [0.28, 0.72, 0.50, 0.36, 0.64, 0.20, 0.80].map((f) => W * f);
    let bestX = W * 0.5;
    let bestD = -1;
    for (const cx of candidates) {
      let minD = 9999;
      for (const e of entities) minD = Math.min(minD, Math.abs(e.x - cx));
      if (minD > bestD) {
        bestD = minD;
        bestX = cx;
      }
    }
    return bestX + (Math.random() - 0.5) * 26;
  }

  function rockObject(entity) {
    entity.rockVel = (Math.random() > 0.5 ? 1 : -1) * 7.2;
    entity.dropVy = 125; // Small realistic tap hop on the wooden table
    const pitchScale = 0.86 + Math.sin(lampT * Math.PI) * 0.28;
    SoundEngine.playObjectFoley(entity.id, { pitchScale, station: entity.station });
    spawnParticles(entity.x, entity.tableY - 38, entity.station === 'water' ? 'water' : entity.id === 'plant' ? 'leaf' : 'mote', 6);
  }

  function combineObjects(a, b) {
    const idxA = entities.indexOf(a);
    const idxB = entities.indexOf(b);
    if (idxA === -1 || idxB === -1) return;

    for (const [pid, d] of drags.entries()) {
      if (d.entity === a || d.entity === b) drags.delete(pid);
    }
    updateDockDimState();

    const mx = (a.x + b.x) / 2;
    const my = (a.tableY + b.tableY) / 2;
    const pairId = Creatures.getPairId(a.id, b.id);

    const removeSet = new Set([a, b]);
    for (let i = entities.length - 1; i >= 0; i--) {
      if (removeSet.has(entities[i])) entities.splice(i, 1);
    }

    const child = createEntity(pairId, mx, my, { pop: true });
    hasCombinedOnce = true;

    const layout = getLayout();
    const lampPos = getLampPos(lampT);
    const proj = getOpticalProjection(child, lampPos, layout);

    const isHybrid = pairId.includes('+');
    const isNew = isHybrid && !discovered.has(pairId);
    if (isNew) {
      discovered.add(pairId);
      saveDiscovered();
      updateBookBadge();
      spawnFlyingStarToBook(proj.wallX, proj.wallY - 75);
    }

    spawnWallRipple(proj.wallX, proj.wallY - 68, 'rgba(255, 224, 138, 0.85)', 145);
    spawnParticles(proj.wallX, proj.wallY - 72, 'prism', 12);
    addPrismCharge(2, proj.wallX, proj.wallY - 70);

    SoundEngine.playCombine(isNew);
    setTimeout(() => {
      if (entities.includes(child)) {
        SoundEngine.playObjectFoley(child.id, { pitchScale: 1.0, station: child.station });
      }
    }, 300);
  }

  function splitObject(entity) {
    if (!entity.isCombined || !entity.parents) return;
    const idx = entities.indexOf(entity);
    if (idx === -1) return;
    for (const [pid, d] of drags.entries()) {
      if (d.entity === entity) drags.delete(pid);
    }
    updateDockDimState();
    entities.splice(idx, 1);

    const [p1, p2] = entity.parents;
    const e1 = createEntity(p1, entity.x - 62, entity.tableY, { pop: true });
    const e2 = createEntity(p2, entity.x + 62, entity.tableY, { pop: true });
    e1.dropVy = 110;
    e2.dropVy = 120;
    SoundEngine.playSplit();
  }

  function dismissObject(entity) {
    const idx = entities.indexOf(entity);
    if (idx === -1) return;
    entities.splice(idx, 1);
    spawnParticles(entity.x, entity.tableY - 24, 'mote', 8);
    SoundEngine.playDismiss();
  }

  // ---------- Wooden Tray Dock & Craft-Paper Shadow Sketchbook ----------
  function buildToyDock() {
    toyDock.innerHTML = '';
    Creatures.BASE_IDS.forEach((id) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-item';
      btn.setAttribute('aria-label', id);
      const c = document.createElement('canvas');
      Creatures.renderThumbnail(c, id, { width: 84, height: 84, scale: 0.64, offsetY: 74, isShadow: false });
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
        const sx = findOpenTableX();
        const sy = layout.tableTop + (layout.tableBottom - layout.tableTop) * (0.26 + Math.random() * 0.24);
        const ent = createEntity(id, sx, sy, { drop: true });
        SoundEngine.playObjectFoley(id, { pitchScale: 1.02 });
        addPrismCharge(1, ent.x, ent.tableY - 40);
      });

      toyDock.appendChild(btn);
    });
  }

  function updateBookBadge() {
    const total = Creatures.HYBRID_LIST.length;
    const count = discovered.size;
    let svg = '';
    for (let i = 0; i < total; i++) {
      const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
      const cx = 40 + Math.cos(ang) * 35;
      const cy = 40 + Math.sin(ang) * 35;
      const lit = i < count;
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${lit ? 3.5 : 2.1}" fill="${lit ? '#D99638' : 'rgba(107,83,64,0.22)'}" ${lit ? 'stroke="#FAF3E3" stroke-width="1"' : ''}/>`;
    }
    bookRingSvg.innerHTML = svg;
  }

  function openBook() {
    SoundEngine.unlock();
    SoundEngine.playGrab();

    bookStarsBar.innerHTML = '';
    Creatures.HYBRID_LIST.forEach((_, idx) => {
      const pip = document.createElement('span');
      pip.className = 'book-star-pip' + (idx < discovered.size ? ' lit' : '');
      bookStarsBar.appendChild(pip);
    });

    bookGrid.innerHTML = '';
    Creatures.HYBRID_LIST.forEach((h) => {
      const isFound = discovered.has(h.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'book-card ' + (isFound ? 'discovered' : 'locked');
      card.setAttribute('aria-label', isFound ? h.animal : 'mystery');

      // Show the Real Animal Shadow-Puppet Silhouette (rich charcoal if discovered, faint pencil shadow if locked!)
      const art = document.createElement('canvas');
      art.className = 'card-art';
      Creatures.renderThumbnail(art, h.id, {
        width: 120,
        height: 112,
        scale: 0.72,
        offsetY: 98,
        isShadow: true,
        shadowColor: isFound ? '#342C26' : '#C5B8A5',
        wallTint: isFound ? '#FFFDF8' : '#EDE4D4',
      });
      card.appendChild(art);

      // Pure visual recipe: [Object A] + [Object B]
      const row = document.createElement('div');
      row.className = 'recipe-row';
      h.parents.forEach((pid, idx) => {
        if (idx === 1) {
          const plus = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          plus.setAttribute('viewBox', '0 0 16 16');
          plus.setAttribute('class', 'recipe-plus');
          plus.innerHTML = '<path d="M8 2v12M2 8h12" stroke="#6B5340" stroke-width="3" stroke-linecap="round"/>';
          row.appendChild(plus);
        }
        const mini = document.createElement('canvas');
        mini.className = 'recipe-mini';
        Creatures.renderThumbnail(mini, pid, { width: 42, height: 42, scale: 0.34, offsetY: 36, isShadow: false });
        row.appendChild(mini);
      });
      card.appendChild(row);

      if (isFound) {
        card.addEventListener('click', () => {
          closeBook();
          const layout = getLayout();
          const ent = createEntity(h.id, findOpenTableX(), layout.tableTop + 56, { pop: true });
          SoundEngine.playObjectFoley(h.id, { pitchScale: 1.0 });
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
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function onPointerDown(ev) {
    if (!started) return;
    ev.preventDefault();
    SoundEngine.unlock();
    idleSince = time;

    const pt = getCanvasCoords(ev);
    const layout = getLayout();
    const lampPos = getLampPos(lampT);

    // 0. Tap Hanging Glass Suncatcher (when ready -> erupts immediately! when active -> spins faster!)
    const sc = layout.suncatcher;
    if (Math.hypot(pt.x - sc.x, pt.y - (sc.y + 20)) <= 76) {
      if (spectacleState === 'ready') {
        triggerRealSpectacle();
        return;
      }
      if (spectacleState === 'active') {
        boostSpectacle(sc.x, sc.y + 30);
        return;
      }
      // In idle mode, gently tapping the glass suncatcher tinkles it & adds +1 charge!
      prismSpinVel = Math.max(prismSpinVel, 3.8);
      addPrismCharge(1, sc.x, sc.y + 24);
      spawnParticles(sc.x, sc.y + 28, 'prism', 6);
      return;
    }

    // 1. Grab Movable Brass Desk Lamp (generous 68px radius)
    if (Math.hypot(pt.x - lampPos.x, pt.y - lampPos.y) <= 68) {
      drags.set(ev.pointerId, { kind: 'lamp', startX: pt.x, startY: pt.y });
      canvas.setPointerCapture(ev.pointerId);
      SoundEngine.playGrab();
      hasMovedLamp = true;
      return;
    }

    // 2. Grab Real Object on the Oak Table (generous 78px radius)
    let hitObj = null;
    let bestD = 78;
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.grabbedBy !== null) continue;
      const d = Math.hypot(pt.x - e.x, pt.y - (e.tableY - 28));
      if (d < bestD) {
        bestD = d;
        hitObj = e;
      }
    }

    if (hitObj) {
      const nowMs = performance.now();
      if (hitObj.isCombined && nowMs - hitObj.lastTapTime < 360) {
        splitObject(hitObj);
        return;
      }
      hitObj.lastTapTime = nowMs;
      hitObj.grabbedBy = ev.pointerId;
      drags.set(ev.pointerId, {
        kind: 'object',
        entity: hitObj,
        offsetX: hitObj.x - pt.x,
        offsetY: hitObj.tableY - pt.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
      });
      canvas.setPointerCapture(ev.pointerId);
      SoundEngine.playGrab();
      updateDockDimState();
      return;
    }

    // 3. Tap a Projected Shadow on the Living Room Wall -> rocks its real object on the table!
    if (pt.y < layout.tableBackY) {
      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        const proj = getOpticalProjection(e, lampPos, layout);
        const shadowCenterY = proj.wallY - 56 * proj.scaleY;
        if (Math.hypot(pt.x - proj.wallX, pt.y - shadowCenterY) < 76 * Math.max(1, proj.scaleX * 0.85)) {
          rockObject(e);
          addPrismCharge(1, proj.wallX, shadowCenterY);
          return;
        }
      }
    }

    // 4. During the Real-World Spectacle, tapping anywhere on the wall spins the prism / stirs wind / splashes water!
    if (spectacleState === 'active') {
      boostSpectacle(pt.x, pt.y);
      return;
    }

    // 5. Tapping anywhere else on the wall/water/fan gives subtle tactile response & +0.5 charge
    const waterSt = layout.stations[2];
    if (Math.hypot(pt.x - waterSt.x, pt.y - waterSt.y) < waterSt.r + 12) {
      waterSplash = 1.0;
      SoundEngine.playStationEnter('water');
      spawnParticles(waterSt.x, waterSt.y - 10, 'water', 8);
      addPrismCharge(1, waterSt.x, waterSt.y);
      return;
    }
    const fanSt = layout.stations[0];
    if (Math.hypot(pt.x - fanSt.x, pt.y - fanSt.y) < fanSt.r + 12) {
      windGust = 1.0;
      SoundEngine.playStationEnter('fan');
      addPrismCharge(1, fanSt.x, fanSt.y);
      return;
    }

    spawnParticles(pt.x, pt.y, 'mote', 4);
    SoundEngine.playLampSlide(clamp(pt.x / W, 0, 1));
    addPrismCharge(0.5, pt.x, pt.y);
  }

  function onPointerMove(ev) {
    const drag = drags.get(ev.pointerId);
    if (!drag) return;
    ev.preventDefault();
    idleSince = time;

    const pt = getCanvasCoords(ev);
    const layout = getLayout();

    if (drag.kind === 'lamp') {
      const minX = W * 0.16;
      const maxX = W * 0.84;
      targetLampT = clamp((pt.x - minX) / (maxX - minX), 0.04, 0.96);
      SoundEngine.playLampSlide(targetLampT);
      if (lampChargeCooldown <= 0) {
        const lp = getLampPos(targetLampT);
        addPrismCharge(1, lp.x, lp.y);
        lampChargeCooldown = 1.6;
      }
      return;
    }

    const e = drag.entity;
    if (!entities.includes(e)) {
      drags.delete(ev.pointerId);
      return;
    }
    if (Math.hypot(pt.x - drag.startX, pt.y - drag.startY) > 10) drag.moved = true;

    e.x = clamp(pt.x + drag.offsetX, 64, W - 64);
    e.tableY = clamp(pt.y + drag.offsetY, layout.tableTop + 6, H - 24);
  }

  function onPointerUp(ev) {
    const drag = drags.get(ev.pointerId);
    if (!drag) return;
    drags.delete(ev.pointerId);

    const layout = getLayout();
    if (drag.kind === 'object') {
      const e = drag.entity;
      if (!entities.includes(e)) {
        updateDockDimState();
        return;
      }
      e.grabbedBy = null;

      // Split drop zone (for combined pairs)
      if (e.isCombined && Math.hypot(e.x - layout.splitZone.x, e.tableY - layout.splitZone.y) < layout.splitZone.r + 28) {
        splitObject(e);
        updateDockDimState();
        return;
      }

      // Put away into wooden tray at bottom center
      if (e.tableY > H - dockReserve + 6 && Math.abs(e.x - layout.dismissZone.x) < 120) {
        dismissObject(e);
        updateDockDimState();
        return;
      }

      e.tableY = clamp(e.tableY, layout.tableTop + 12, layout.tableBottom);

      if (!drag.moved) {
        rockObject(e);
        addPrismCharge(1, e.x, e.tableY - 30);
      } else {
        // Set down Foley clink!
        SoundEngine.playObjectFoley(e.id, { pitchScale: 0.96, station: e.station });
        if (!e.isCombined) {
          const partner = entities.find(
            (other) => other !== e && !other.isCombined && Math.hypot(other.x - e.x, other.tableY - e.tableY) < 105
          );
          if (partner) {
            combineObjects(e, partner);
          }
        }
      }
    }
    updateDockDimState();
  }

  function updateDockDimState() {
    let draggingObj = false;
    for (const d of drags.values()) {
      if (d.kind === 'object') draggingObj = true;
    }
    toyDock.classList.toggle('dimmed', draggingObj);
  }

  function toggleRoomLight() {
    roomDark = !roomDark;
    btnRoomLight.classList.toggle('is-dark', roomDark);
    SoundEngine.playLightSwitch(roomDark);
    addPrismCharge(1, W * 0.14, H * 0.12);
  }

  function toggleRhythm() {
    SoundEngine.unlock();
    rhythmActive = !rhythmActive;
    rhythmStep = 0;
    rhythmTimer = 0;
    btnParade.classList.toggle('active', rhythmActive);
  }

  // ---------- Simulation Update ----------
  function update(dt) {
    time += dt;
    if (lampChargeCooldown > 0) lampChargeCooldown -= dt;

    lampT = lerp(lampT, targetLampT, 1 - Math.exp(-10 * dt));

    // Real room darkness: ONLY user switch OR Theme 0 (Giant Shadow Theater)!
    const targetDark = (roomDark || (spectacleState === 'active' && spectacleTheme === 0)) ? 1 : 0;
    darkBlend = lerp(darkBlend, targetDark, 1 - Math.exp(-5.5 * dt));

    // <60s Spectacle state machine
    const bookOpen = !bookModal.classList.contains('hidden');
    if (started && !bookOpen) {
      if (spectacleState === 'idle') {
        prismAutoTimer += dt;
        if (prismAutoTimer >= PRISM_AUTO_CHARGE_SEC) {
          const win = getLayout().windowRect;
          addPrismCharge(1, win.x + win.w * 0.7, win.y + win.h * 0.4);
        }
      } else if (spectacleState === 'ready') {
        spectacleReadyTimer -= dt;
        if (spectacleReadyTimer <= 0) triggerRealSpectacle();
      } else if (spectacleState === 'active') {
        spectacleTimer -= dt;
        if (spectacleTheme === 2) windGust = Math.max(windGust, 0.85);

        if (spectacleTimer <= 0) {
          spectacleState = 'idle';
          prismCharge = 0;
          prismAutoTimer = 0;
          SoundEngine.playSpectacleEnd();
        }
      }
    }

    spectacleBlend = lerp(spectacleBlend, spectacleState === 'active' ? 1 : 0, 1 - Math.exp(-4.5 * dt));
    if (spectacleState !== 'active' && spectacleBlend < 0.005) spectacleBlend = 0;

    rainbowBeamAngle = lerp(rainbowBeamAngle, targetRainbowBeamAngle, 1 - Math.exp(-4.5 * dt));

    // Hanging glass suncatcher gentle motion & wind/water damping
    prismAngle += prismSpinVel * dt;
    prismSpinVel *= Math.exp(-2.2 * dt);
    windGust = Math.max(0, windGust - dt * 0.85);
    waterSplash = Math.max(0, waterSplash - dt * 0.9);

    // Xylophone Rhythm Mode
    if (rhythmActive) {
      rhythmTimer -= dt;
      if (rhythmTimer <= 0) {
        rhythmTimer = RHYTHM_BEAT_SEC;
        SoundEngine.playXylophoneBeat(rhythmStep);
        if (entities.length > 0) {
          rockObject(entities[rhythmStep % entities.length]);
        }
        rhythmStep++;
        if (rhythmStep >= RHYTHM_TOTAL_STEPS) {
          rhythmActive = false;
          btnParade.classList.remove('active');
        }
      }
    }

    const layout = getLayout();

    // Update real objects physics on oak table
    for (const e of entities) {
      // Natural physical drop gravity with realistic damped bounce
      if (e.dropY > 0 || e.dropVy !== 0) {
        e.dropY += e.dropVy * dt;
        e.dropVy -= 1050 * dt;
        if (e.dropY <= 0) {
          e.dropY = 0;
          if (Math.abs(e.dropVy) > 140) {
            e.dropVy = -e.dropVy * 0.24; // Heavy grounded bounce, not cartoon rubber!
          } else {
            e.dropVy = 0;
          }
        }
      }

      // Natural damped rocking pendulum on the wooden table
      e.rock += e.rockVel * dt;
      e.rockVel += (-42 * e.rock - 5.5 * e.rockVel) * dt;
      if (Math.abs(e.rock) < 0.002 && Math.abs(e.rockVel) < 0.01) {
        e.rock = 0;
        e.rockVel = 0;
      }

      // Check the 3 Real Table Stations (Fan / Magnifying Lens / Glass Water Bowl)
      let activeStation = null;
      for (const st of layout.stations) {
        if (Math.hypot(e.x - st.x, e.tableY - st.y) < st.r + 18) {
          activeStation = st.type;
          break;
        }
      }
      if (activeStation !== e.station) {
        e.station = activeStation;
        if (activeStation) {
          SoundEngine.playStationEnter(activeStation);
          e.rockVel = 4.2;
          if (activeStation === 'water') waterSplash = 0.85;
          if (activeStation === 'fan') windGust = Math.max(windGust, 0.5);
          addPrismCharge(1, e.x, e.tableY - 20);
        }
      }

      const targetLens = e.station === 'lens' ? 1.62 : 1.0;
      e.lensScale = lerp(e.lensScale, targetLens, 1 - Math.exp(-8 * dt));
      const targetWind = (e.station === 'fan' ? 1.0 : 0) + windGust * 0.9;
      e.windLevel = lerp(e.windLevel, targetWind, 1 - Math.exp(-7 * dt));
    }

    // Pairwise gentle magnetic nesting on oak table
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];
        if (!a || !b || a.isCombined || b.isCombined) continue;
        const dx = b.x - a.x;
        const dy = b.tableY - a.tableY;
        const dist = Math.hypot(dx, dy);

        if (dist < 112 && dist > 54 && (a.grabbedBy !== null || b.grabbedBy !== null)) {
          const pull = 105 * dt;
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          if (a.grabbedBy === null) { a.x += nx * pull; a.tableY += ny * pull; }
          if (b.grabbedBy === null) { b.x -= nx * pull; b.tableY -= ny * pull; }
        }
        if (dist <= 56) {
          combineObjects(a, b);
          return;
        }
      }
    }

    // Update particles, ripples, sparks, stars
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += (p.vx + windGust * 90) * dt;
      p.y += p.vy * dt;
      if (p.kind === 'mote' || p.kind === 'prism') {
        p.vy *= 0.96;
        p.vx *= 0.97;
      } else {
        p.vy += 360 * dt;
      }
      p.life -= p.decay * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = wallRipples.length - 1; i >= 0; i--) {
      const r = wallRipples[i];
      r.r = lerp(r.r, r.maxR, 1 - Math.exp(-6 * dt));
      r.life -= dt * 1.45;
      if (r.life <= 0) wallRipples.splice(i, 1);
    }

    for (let i = chargeSparks.length - 1; i >= 0; i--) {
      const s = chargeSparks[i];
      s.t += dt * 2.0;
      if (s.t >= 1) {
        spawnWallRipple(s.tx, s.ty, s.color, 36);
        chargeSparks.splice(i, 1);
      }
    }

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
  }

  // ---------- Rendering the Grounded Real Living Room ----------
  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    const layout = getLayout();
    const lampPos = getLampPos(lampT);
    const theaterBlend = spectacleTheme === 0 ? spectacleBlend : 0;
    const prismBeamBlend = spectacleTheme === 1 ? spectacleBlend : 0;
    const sunsetWindBlend = spectacleTheme === 2 ? spectacleBlend : 0;

    // 1. Cream Plaster Living Room Wall (crisp contrast: bright daylight vs deep dark theater vs warm sunset)
    let wallTop = lerpColor('#F5EFE4', '#1E1A24', darkBlend);
    let wallBot = lerpColor('#EAE0CF', '#15121A', darkBlend);
    if (sunsetWindBlend > 0.01) {
      wallTop = lerpColor(wallTop, '#EDAC6E', sunsetWindBlend * 0.85);
      wallBot = lerpColor(wallBot, '#D47B52', sunsetWindBlend * 0.85);
    }
    const wallGrad = ctx.createLinearGradient(0, 0, 0, layout.tableBackY);
    wallGrad.addColorStop(0, wallTop);
    wallGrad.addColorStop(1, wallBot);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, layout.tableBackY + 4);

    if (wallPattern) {
      ctx.fillStyle = wallPattern;
      ctx.fillRect(0, 0, W, layout.tableBackY);
    }

    // 2. Real Living Room Window with Outside Sky & Sheer Curtains (Left)
    drawLivingRoomWindow(layout, sunsetWindBlend);

    // 3. Real Round Wooden Wall Clock (Right)
    drawWallClock(layout);

    // 4. Warm Spotlight Pool on the Living Room Wall (becomes ONE crisp bright stage spotlight in Theme 0!)
    drawLampWallGlow(lampPos, layout, theaterBlend);

    // 5. Real Wooden Baseboard / Wainscot Molding along tableBackY
    const moldingCol = lerpColor('#C4A582', '#322820', darkBlend);
    ctx.fillStyle = moldingCol;
    ctx.fillRect(0, layout.tableBackY - 12, W, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, layout.tableBackY - 13, W, 2);

    // 6. Theme 1 ONLY: ONE Single Crisp Rainbow Prism Spectrum Band across the Quiet Wall (behind shadows!)
    if (prismBeamBlend > 0.02) {
      drawSinglePrismRainbowBand(layout, prismBeamBlend);
    }

    // 7. REAL PROJECTED OPTICAL SHADOWS ON THE LIVING ROOM WALL!
    const sortedByTableY = [...entities].sort((a, b) => a.tableY - b.tableY);
    sortedByTableY.forEach((e) => drawWallShadow(e, lampPos, layout, theaterBlend));

    // 8. Subtle real water ripple caustics ONLY when an object is right in the Water Bowl station
    if (waterSplash > 0.05 || entities.some((e) => e.station === 'water')) {
      drawWaterBowlWallShimmer(layout);
    }

    // 8. Hanging 5-Facet Real Glass Suncatcher Mobile (Top Center — the 5-step buildup!)
    drawGlassSuncatcher(layout);

    // 9. Movable Brass Swing-Arm Desk Lamp + Rail
    drawDeskLamp(lampPos, layout);

    // 10. Real Warm Oak Wooden Living Room Table (Foreground!)
    drawOakTable(layout, lampPos);

    // 11. The 3 Real Everyday Optical Stations on the Oak Table (Fan / Magnifying Lens / Water Bowl)
    drawTableStations(layout);

    // 12. Split / Put-Away zones while dragging an object
    drawDragZones(layout);

    // 13. Gentle magnetic alignment ring when two objects are brought close on the table
    drawCombineHints();

    // 14. REAL PHYSICAL HOUSEHOLD OBJECTS ON THE OAK TABLE!
    sortedByTableY.forEach((e) => drawTableObject(e, lampPos, layout));

    // 15. Gentle wordless onboarding hand (before first combination)
    drawOnboardingHint();

    // 16. Dust motes, wall ripples, charge sparks, flying sketchbook stars
    drawWallRipples();
    drawParticles();
    drawChargeSparks();
    drawFlyingStars();

    ctx.restore();
  }

  function drawLivingRoomWindow(layout, sunsetBlend) {
    const win = layout.windowRect;
    ctx.save();

    // Outside real sky through the window panes
    let outTop = lerpColor('#9ED4F2', '#1C2645', darkBlend);
    let outBot = lerpColor('#E4F3FA', '#353F64', darkBlend);
    if (sunsetBlend > 0.01) {
      outTop = lerpColor(outTop, '#D95D4E', sunsetBlend);
      outBot = lerpColor(outBot, '#FFCF70', sunsetBlend);
    }
    const outG = ctx.createLinearGradient(win.x, win.y, win.x, win.y + win.h);
    outG.addColorStop(0, outTop);
    outG.addColorStop(1, outBot);
    ctx.fillStyle = outG;
    ctx.fillRect(win.x, win.y, win.w, win.h);

    // Distant neighborhood roofline / green tree silhouette outside the window
    ctx.fillStyle = lerpColor(lerpColor('#7FA878', '#202B2B', darkBlend), '#6E3E3B', sunsetBlend);
    ctx.beginPath();
    ctx.arc(win.x + win.w * 0.28, win.y + win.h - 10, 34, Math.PI, 0);
    ctx.arc(win.x + win.w * 0.65, win.y + win.h - 4, 42, Math.PI, 0);
    ctx.lineTo(win.x + win.w, win.y + win.h);
    ctx.lineTo(win.x, win.y + win.h);
    ctx.closePath();
    ctx.fill();

    // Crisp 4-pane Golden Sunset Window Light Projection on the wall during Theme 2 (Golden Sunset Wind)!
    if (sunsetBlend > 0.04) {
      ctx.save();
      ctx.globalAlpha = sunsetBlend * 0.42;
      const px = win.x + win.w + 36;
      const py = win.y + 42;
      const pw = Math.min(W * 0.42, 460);
      const ph = layout.tableBackY - py - 24;
      ctx.fillStyle = '#FFE29E';
      const gap = 14;
      const cw = (pw - gap) / 2;
      const ch = (ph - gap) / 2;
      // Skewed 4 sunlit window-pane parallelograms projected cleanly on the wall!
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const rx = px + c * (cw + gap) + r * 28;
          const ry = py + r * (ch + gap);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + cw, ry);
          ctx.lineTo(rx + cw + 24, ry + ch);
          ctx.lineTo(rx + 24, ry + ch);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Wooden window frame & mullions
    ctx.strokeStyle = lerpColor('#B89672', '#473B32', darkBlend);
    ctx.lineWidth = 7;
    ctx.strokeRect(win.x, win.y, win.w, win.h);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(win.x + win.w / 2, win.y); ctx.lineTo(win.x + win.w / 2, win.y + win.h);
    ctx.moveTo(win.x, win.y + win.h * 0.52); ctx.lineTo(win.x + win.w, win.y + win.h * 0.52);
    ctx.stroke();

    // Sheer White Lace Curtains: calm in normal mode, BOLD unmistakable rightward billow in Theme 2 (Sunset Wind)!
    const windPush = (windGust * 0.7 + sunsetBlend * 1.15);
    const pushRight = windPush * 115 + Math.sin(time * (1.8 + windPush * 4.5)) * (4 + windPush * 24);
    ctx.fillStyle = darkBlend > 0.5 ? 'rgba(220, 215, 232, 0.28)' : 'rgba(255, 253, 248, 0.80)';
    ctx.strokeStyle = darkBlend > 0.5 ? 'rgba(255, 255, 255, 0.12)' : 'rgba(220, 208, 190, 0.55)';
    ctx.lineWidth = 1.8;
    // Left curtain panel
    ctx.beginPath();
    ctx.moveTo(win.x - 10, win.y - 8);
    ctx.lineTo(win.x + win.w * 0.36, win.y - 8);
    ctx.quadraticCurveTo(win.x + win.w * 0.36 + pushRight * 0.85, win.y + win.h * 0.45, win.x + win.w * 0.28 + pushRight * 1.1, win.y + win.h + 16);
    ctx.lineTo(win.x - 10 + pushRight * 0.55, win.y + win.h + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right curtain panel
    ctx.beginPath();
    ctx.moveTo(win.x + win.w + 10, win.y - 8);
    ctx.lineTo(win.x + win.w * 0.68, win.y - 8);
    ctx.quadraticCurveTo(win.x + win.w * 0.68 + pushRight * 0.9, win.y + win.h * 0.45, win.x + win.w * 0.76 + pushRight * 1.25, win.y + win.h + 16);
    ctx.lineTo(win.x + win.w + 14 + pushRight * 0.8, win.y + win.h + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curtain rod
    ctx.strokeStyle = lerpColor('#8D6C4A', '#3B2F26', darkBlend);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(win.x - 18, win.y - 10);
    ctx.lineTo(win.x + win.w + 18, win.y - 10);
    ctx.stroke();

    ctx.restore();
  }

  function drawWallClock(layout) {
    const cx = W * 0.89;
    const cy = H * 0.20;
    const r = Math.min(34, W * 0.03);
    ctx.save();
    ctx.translate(cx, cy);
    // Soft wall shadow behind clock
    ctx.fillStyle = 'rgba(30, 22, 16, 0.14)';
    ctx.beginPath(); ctx.arc(4, 5, r + 2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = lerpColor('#FCF9F2', '#4D4754', darkBlend);
    ctx.strokeStyle = lerpColor('#A98258', '#4A3C31', darkBlend);
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Hour markers
    ctx.strokeStyle = lerpColor('#6E5C4D', '#B2A8B8', darkBlend);
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7));
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    // Live hands (late afternoon 4:15 + gentle ticking second hand!)
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.42, r * 0.25); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.62, -r * 0.1); ctx.stroke();
    const secA = -Math.PI / 2 + (time * 0.4) % (Math.PI * 2);
    ctx.strokeStyle = '#C96852';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(secA) * (r - 8), Math.sin(secA) * (r - 8)); ctx.stroke();
    ctx.restore();
  }

  function drawLampWallGlow(lampPos, layout, theaterBlend) {
    // Normal mode: soft warm tungsten wall wash.
    // Theme 0 (Giant Shadow Theater): ONE crisp, bright, high-contrast golden spotlight circle so giant shadows pop razor-sharp!
    const targetX = W * 0.5 + (W * 0.5 - lampPos.x) * (0.30 * (1 - theaterBlend * 0.45));
    const targetY = layout.tableBackY * (0.58 - theaterBlend * 0.08);
    const rad = Math.max(W * 0.35, 360) * (1 + theaterBlend * 0.28);

    const glow = ctx.createRadialGradient(targetX, targetY, 20, targetX, targetY, rad);
    if (theaterBlend > 0.05) {
      const innerA = 0.28 + darkBlend * 0.35 + theaterBlend * 0.35;
      glow.addColorStop(0, `rgba(255, 244, 204, ${Math.min(0.95, innerA).toFixed(2)})`);
      glow.addColorStop(0.68, `rgba(255, 224, 152, ${(innerA * 0.65).toFixed(2)})`);
      glow.addColorStop(0.86, `rgba(255, 206, 120, ${(innerA * 0.16).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(255, 200, 110, 0)');
    } else {
      const intensity = 0.22 + darkBlend * 0.42;
      glow.addColorStop(0, `rgba(255, 232, 168, ${intensity.toFixed(2)})`);
      glow.addColorStop(0.55, `rgba(255, 214, 134, ${(intensity * 0.42).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(255, 200, 110, 0)');
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, layout.tableBackY);
  }

  function drawWallShadow(e, lampPos, layout, theaterBlend) {
    const proj = getOpticalProjection(e, lampPos, layout);
    const waterWobble = e.station === 'water' ? Math.sin(time * 7 + e.phase) * 0.05 : 0;

    // Razor-sharp contrast during Theme 0 Giant Shadow Theater (0.94 deep crisp umbra!)
    const shadowAlpha = clamp(0.38 + darkBlend * 0.44 + theaterBlend * 0.14, 0.32, 0.94);

    // Render solid opaque silhouette onto offscreen shadowBuf so overlapping limbs/handles NEVER double-darken!
    shadowCtx.clearRect(0, 0, 280, 280);
    shadowCtx.save();
    shadowCtx.translate(140, 255);
    Creatures.drawCreature(shadowCtx, e.id, {
      time,
      phase: e.phase,
      isShadow: true,
      shadowColor: '#161114',
      wallTint: '#000000',
      wind: e.windLevel,
      rock: e.rock,
    });
    shadowCtx.restore();

    ctx.save();
    ctx.translate(proj.wallX, proj.wallY);
    ctx.transform(proj.scaleX, 0, proj.skew + waterWobble, proj.scaleY, 0, 0);

    // Rocking & hopping physically transfers to the wall shadow!
    if (e.dropY > 0) ctx.translate(0, -e.dropY * 0.8);
    ctx.rotate(e.rock * 0.24);

    // Subtle penumbra (tighter & crisper in Theater mode for razor-sharp contour!)
    const penumbraAlpha = shadowAlpha * (0.24 - theaterBlend * 0.12);
    if (penumbraAlpha > 0.02) {
      ctx.globalAlpha = penumbraAlpha;
      ctx.drawImage(shadowBuf, -143, -258, 286, 284);
    }

    // Crisp uniform umbra pass
    ctx.globalAlpha = shadowAlpha;
    ctx.drawImage(shadowBuf, -140, -255, 280, 280);

    // Punch clean bright eye pinholes for animal shadow-puppets on top
    if (e.id.includes('+')) {
      ctx.globalAlpha = 1;
      const wallTint = theaterBlend > 0.3 ? '#FFF0C2' : lerpColor('#F2E6D2', '#4F4658', darkBlend);
      Creatures.drawCreature(ctx, e.id, {
        time,
        phase: e.phase,
        isShadow: true,
        shadowColor: 'rgba(0,0,0,0)',
        wallTint,
        wind: e.windLevel,
        rock: e.rock,
      });
    }

    // If object is behind the Magnifying Lens station, clean bright glass caustic rim halo on wall
    if (e.station === 'lens') {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255, 246, 208, ${(0.42 + darkBlend * 0.35).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -48, 56, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Theme 1 ONLY: ONE SINGLE WIDE, RAZOR-SHARP 5-BAND PRISM RAINBOW SPECTRUM BEAM!
  function drawSinglePrismRainbowBand(layout, blend) {
    const sc = layout.suncatcher;
    const ox = sc.x;
    const oy = sc.y + 34;
    const len = Math.max(W, layout.tableBackY) * 1.15;
    const dirAng = Math.PI / 2 + rainbowBeamAngle;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, layout.tableBackY);
    ctx.clip();

    ctx.translate(ox, oy);
    ctx.rotate(dirAng - Math.PI / 2);

    // 5 clean, distinct, crisp prism bands fanning straight out of the hanging crystal!
    const bands = ['#FF5964', '#FF9F43', '#FFE047', '#4CD995', '#48B5FF'];
    const totalTopW = 28;
    const totalBotW = Math.min(W * 0.38, 380);
    const bandTop = totalTopW / bands.length;
    const bandBot = totalBotW / bands.length;

    bands.forEach((col, i) => {
      const tx0 = -totalTopW / 2 + i * bandTop;
      const tx1 = tx0 + bandTop;
      const bx0 = -totalBotW / 2 + i * bandBot;
      const bx1 = bx0 + bandBot;

      const grad = ctx.createLinearGradient(0, 0, 0, len);
      grad.addColorStop(0, `${col}00`);
      grad.addColorStop(0.08, `${col}${Math.round(blend * 165).toString(16).padStart(2, '0')}`);
      grad.addColorStop(0.85, `${col}${Math.round(blend * 135).toString(16).padStart(2, '0')}`);
      grad.addColorStop(1, `${col}00`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx0, 0);
      ctx.lineTo(tx1, 0);
      ctx.lineTo(bx1, len);
      ctx.lineTo(bx0, len);
      ctx.closePath();
      ctx.fill();
    });

    ctx.restore();
  }

  // Subtle localized water shimmer on wall ONLY right above the Water Bowl station when active
  function drawWaterBowlWallShimmer(layout) {
    const waterSt = layout.stations[2];
    const alpha = Math.min(0.45, (waterSplash * 0.45) + (entities.some((e) => e.station === 'water') ? 0.25 : 0));
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(waterSt.x - 140, layout.tableBackY - 190, 280, 190);
    ctx.clip();
    for (let r = 0; r < 3; r++) {
      const yBase = layout.tableBackY - 36 - r * 44;
      ctx.strokeStyle = `rgba(170, 238, 255, ${(alpha * 0.65).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = waterSt.x - 130; x <= waterSt.x + 130; x += 20) {
        const wy = yBase + Math.sin(x * 0.04 + time * 5 + r * 1.8) * 7;
        if (x === waterSt.x - 130) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlassSuncatcher(layout) {
    // Real hanging 5-facet glass suncatcher suspended from the ceiling/beam (top center!)
    const sc = layout.suncatcher;
    const isReady = spectacleState === 'ready';
    const isActive = spectacleState === 'active';
    const sway = Math.sin(time * (2.2 + windGust * 5)) * (3 + windGust * 10);

    ctx.save();
    ctx.translate(sc.x + sway, sc.y);

    // Fine brass hanging wire from top ceiling
    ctx.strokeStyle = 'rgba(176, 146, 102, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -sc.y - 10);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // Brass crossbar holding 5 faceted crystal droplets
    ctx.strokeStyle = '#C99E52';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.lineTo(64, 0);
    ctx.stroke();

    if (isActive) {
      // Spinning central crystal pendant + subtle clean circular timer glow
      const frac = Math.max(0, spectacleTimer / SPECTACLE_DURATION_SEC);
      ctx.strokeStyle = 'rgba(255, 232, 148, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 26, 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }

    const filled = Math.floor(prismCharge);
    for (let i = 0; i < PRISM_CHARGE_MAX; i++) {
      const px = (i - 2) * 26;
      const dropLen = 22 + (2 - Math.abs(i - 2)) * 7;
      const lit = i < filled || isReady || isActive;
      const spinX = Math.cos(prismAngle * (1 + i * 0.15) + i) * (isActive || isReady ? 1 : 0.2);

      // Fine string
      ctx.strokeStyle = 'rgba(190, 165, 125, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, dropLen);
      ctx.stroke();

      // Faceted glass diamond prism droplet
      ctx.save();
      ctx.translate(px, dropLen + 8);
      ctx.scale(0.65 + 0.35 * Math.abs(spinX), 1);

      if (lit) {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
        g.addColorStop(0, `${PRISM_COLORS[i]}BB`);
        g.addColorStop(1, `${PRISM_COLORS[i]}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = lit ? PRISM_COLORS[i] : 'rgba(235, 240, 246, 0.45)';
      ctx.strokeStyle = lit ? '#FFFFFF' : 'rgba(170, 162, 152, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDeskLamp(lampPos, layout) {
    // Subtle brass guide rail showing where the lamp can slide
    ctx.save();
    ctx.strokeStyle = darkBlend > 0.5 ? 'rgba(218, 186, 128, 0.25)' : 'rgba(146, 118, 86, 0.24)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const p = getLampPos(0.04 + (i / 28) * 0.92);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Aim lamp head naturally toward the center of the oak table!
    const aimX = W * 0.5;
    const aimY = layout.tableBackY + 40;
    const angle = Math.atan2(aimY - lampPos.y, aimX - lampPos.x);

    // Subtle invite wiggle after first combination if lamp hasn't been moved yet
    const invite = hasCombinedOnce && !hasMovedLamp ? Math.sin(time * 4.5) * 4 : 0;

    ctx.translate(lampPos.x + invite, lampPos.y);
    ctx.rotate(angle);

    // Soft visible volumetric cone of warm light beaming from the lamp shade!
    const coneLen = 210 + darkBlend * 110;
    const coneG = ctx.createLinearGradient(16, 0, coneLen, 0);
    coneG.addColorStop(0, `rgba(255, 236, 174, ${(0.28 + darkBlend * 0.30).toFixed(2)})`);
    coneG.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = coneG;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(coneLen, -92);
    ctx.lineTo(coneLen, 92);
    ctx.lineTo(14, 18);
    ctx.closePath();
    ctx.fill();

    // Glowing warm bulb peek inside shade
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath();
    ctx.arc(16, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    // Real retro brass & warm-enamel lamp shade
    const shadeG = ctx.createLinearGradient(-22, -24, 18, 24);
    shadeG.addColorStop(0, '#E8C476');
    shadeG.addColorStop(0.5, '#C49242');
    shadeG.addColorStop(1, '#8C6224');
    ctx.fillStyle = shadeG;
    ctx.strokeStyle = '#5E4118';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -11);
    ctx.quadraticCurveTo(-8, -14, 16, -24);
    ctx.lineTo(16, 24);
    ctx.quadraticCurveTo(-8, 14, -22, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass back knob / handle
    ctx.fillStyle = '#5E4118';
    ctx.beginPath();
    ctx.arc(-24, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawOakTable(layout, lampPos) {
    // Rich warm oak wooden tabletop in subtle perspective
    ctx.save();
    ctx.fillStyle = woodPattern || '#C99E6E';
    ctx.fillRect(0, layout.tableBackY, W, H - layout.tableBackY);

    // Depth lighting gradient across tabletop (warmer near lamp, darker in evening)
    const tableShade = ctx.createLinearGradient(0, layout.tableBackY, 0, H);
    tableShade.addColorStop(0, darkBlend > 0.5 ? 'rgba(28, 20, 26, 0.56)' : 'rgba(92, 60, 32, 0.16)');
    tableShade.addColorStop(0.5, darkBlend > 0.5 ? 'rgba(24, 18, 24, 0.42)' : 'rgba(255, 244, 224, 0.06)');
    tableShade.addColorStop(1, darkBlend > 0.5 ? 'rgba(18, 14, 20, 0.68)' : 'rgba(72, 46, 22, 0.24)');
    ctx.fillStyle = tableShade;
    ctx.fillRect(0, layout.tableBackY, W, H - layout.tableBackY);

    // Warm lamp specular pool on polished oak table
    const poolG = ctx.createRadialGradient(lampPos.x, layout.tableBackY + 75, 16, lampPos.x, layout.tableBackY + 95, 260);
    poolG.addColorStop(0, `rgba(255, 236, 178, ${(0.22 + darkBlend * 0.22).toFixed(2)})`);
    poolG.addColorStop(1, 'rgba(255, 236, 178, 0)');
    ctx.fillStyle = poolG;
    ctx.fillRect(0, layout.tableBackY, W, H - layout.tableBackY);

    // Crisp rear bevel edge of the wooden table
    ctx.strokeStyle = 'rgba(255, 242, 218, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, layout.tableBackY + 1);
    ctx.lineTo(W, layout.tableBackY + 1);
    ctx.stroke();
    ctx.restore();
  }

  function drawTableStations(layout) {
    layout.stations.forEach((st) => {
      const occupied = entities.some((e) => e.station === st.type);

      ctx.save();
      ctx.translate(st.x, st.y);

      // Subtle coaster/placement outline on the wooden table
      ctx.fillStyle = occupied ? 'rgba(255, 246, 218, 0.24)' : 'rgba(56, 36, 18, 0.12)';
      ctx.strokeStyle = occupied ? 'rgba(255, 238, 186, 0.72)' : 'rgba(255, 244, 224, 0.26)';
      ctx.lineWidth = occupied ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, st.r, st.r * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (st.type === 'fan') {
        // 1. REAL RETRO TABLETOP FAN sitting just left of the breeze zone!
        const fx = -st.r * 0.78;
        const fy = -8;
        const spinSpd = 6 + (occupied ? 12 : 0) + windGust * 16;

        // Fan base & neck
        ctx.fillStyle = '#5F7F7A';
        ctx.beginPath(); ctx.ellipse(fx, fy + 22, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(fx - 4, fy + 4, 8, 18);

        // Spinning metal blades inside protective wire cage
        ctx.save();
        ctx.translate(fx, fy - 12);
        ctx.fillStyle = 'rgba(235, 244, 242, 0.35)';
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.rotate(time * spinSpd);
        ctx.fillStyle = '#7FA8A1';
        for (let b = 0; b < 4; b++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(9, 0, 9, 4.5, 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#3B5450';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#D9CBB6';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Visible gentle breeze streaks blowing across the placement spot
        const streakAlpha = occupied || windGust > 0.1 ? 0.55 : 0.22;
        ctx.strokeStyle = `rgba(255, 252, 245, ${streakAlpha})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (let s = 0; s < 3; s++) {
          const sx = fx + 26 + ((time * (65 + windGust * 90) + s * 32) % 68);
          const sy = fy - 20 + s * 11 + Math.sin(time * 8 + s) * 2.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 18, sy); ctx.stroke();
        }
      } else if (st.type === 'lens') {
        // 2. REAL BRASS-RIMMED MAGNIFYING GLASS ON WOODEN STAND!
        ctx.save();
        ctx.translate(0, 14);
        // Wooden stand base
        ctx.fillStyle = '#7E5432';
        ctx.beginPath(); ctx.ellipse(0, 12, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#B8893A';
        ctx.fillRect(-3.5, -2, 7, 14);

        // Convex clear glass lens with bright optical reflection
        const lg = ctx.createRadialGradient(-8, -28, 4, 0, -24, 24);
        lg.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
        lg.addColorStop(0.5, 'rgba(218, 244, 255, 0.28)');
        lg.addColorStop(1, 'rgba(255, 238, 185, 0.42)');
        ctx.fillStyle = lg;
        ctx.strokeStyle = '#C9973E';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, -24, 23, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Specular curved glass highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, -24, 16, Math.PI * 1.12, Math.PI * 1.48);
        ctx.stroke();
        ctx.restore();
      } else if (st.type === 'water') {
        // 3. REAL 3D CLEAR GLASS BOWL OF SHIMMERING WATER!
        ctx.save();
        ctx.translate(0, 6);
        const bw = st.r * 0.78;
        const bh = st.r * 0.34;
        // Curved 3D glass bowl body sitting on wood
        const bowlG = ctx.createLinearGradient(0, -8, 0, 20);
        bowlG.addColorStop(0, 'rgba(130, 212, 236, 0.44)');
        bowlG.addColorStop(1, 'rgba(72, 148, 178, 0.56)');
        ctx.fillStyle = bowlG;
        ctx.strokeStyle = 'rgba(235, 250, 255, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-bw, -6);
        ctx.quadraticCurveTo(-bw * 0.82, 22, 0, 22);
        ctx.quadraticCurveTo(bw * 0.82, 22, bw, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Top oval water surface
        const wg = ctx.createLinearGradient(0, -20, 0, 10);
        wg.addColorStop(0, 'rgba(195, 244, 255, 0.70)');
        wg.addColorStop(1, 'rgba(110, 202, 230, 0.52)');
        ctx.fillStyle = wg;
        ctx.strokeStyle = 'rgba(248, 254, 255, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, -6, bw, bh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Animated concentric water ripples inside the bowl
        const ripCount = occupied || waterSplash > 0.1 ? 3 : 2;
        for (let k = 0; k < ripCount; k++) {
          const frac = ((time * (0.7 + waterSplash * 1.2) + k / ripCount) % 1);
          ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - frac) * 0.7).toFixed(2)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, -6, frac * bw * 0.85, frac * bh * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    });
  }

  function drawDragZones(layout) {
    let draggingAny = null;
    let draggingCombined = null;
    for (const d of drags.values()) {
      if (d.kind === 'object') {
        draggingAny = d.entity;
        if (d.entity.isCombined) draggingCombined = d.entity;
      }
    }

    // Separate-objects zone (only when dragging a combined pair)
    if (draggingCombined) {
      const sz = layout.splitZone;
      const hot = Math.hypot(draggingCombined.x - sz.x, draggingCombined.tableY - sz.y) < sz.r + 28;
      ctx.save();
      ctx.translate(sz.x, sz.y);
      ctx.scale(hot ? 1.14 : 1, hot ? 1.14 : 1);
      ctx.fillStyle = hot ? 'rgba(218, 122, 92, 0.92)' : 'rgba(64, 44, 28, 0.56)';
      ctx.strokeStyle = '#FAF3E3';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, sz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#FAF3E3';
      ctx.beginPath(); ctx.arc(-13, 0, 8.5, 0, Math.PI * 2); ctx.arc(13, 0, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Put-away tray zone at bottom center
    if (draggingAny) {
      const dz = layout.dismissZone;
      const hot = draggingAny.tableY > H - dockReserve + 6 && Math.abs(draggingAny.x - dz.x) < 120;
      ctx.save();
      ctx.translate(dz.x, dz.y);
      ctx.scale(hot ? 1.14 : 1, hot ? 1.14 : 1);
      ctx.fillStyle = hot ? 'rgba(196, 88, 66, 0.92)' : 'rgba(54, 38, 24, 0.52)';
      ctx.strokeStyle = '#FAF3E3';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FAF3E3';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); ctx.stroke();
      ctx.restore();
    }
  }

  function drawCombineHints() {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];
        if (a.isCombined || b.isCombined) continue;
        const dist = Math.hypot(b.x - a.x, b.tableY - a.tableY);
        if (dist < 145) {
          const strength = 1 - dist / 145;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 236, 174, ${(0.35 + strength * 0.55).toFixed(2)})`;
          ctx.lineWidth = 3 + strength * 4;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.tableY - 12);
          ctx.lineTo(b.x, b.tableY - 12);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function drawTableObject(e, lampPos, layout) {
    const proj = getOpticalProjection(e, lampPos, layout);
    const grabbed = e.grabbedBy !== null;

    // Grounded ambient occlusion + short directional contact shadow on the wooden tabletop!
    ctx.save();
    const shadowShift = -proj.lightDir * 14;
    const contactAlpha = Math.max(0.08, 0.34 - e.dropY * 0.0025);
    ctx.fillStyle = `rgba(38, 24, 14, ${contactAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(e.x + shadowShift, e.tableY + 3, 36, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (grabbed) {
      ctx.strokeStyle = 'rgba(255, 238, 178, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.tableY + 3, 44, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Draw the real physical household object!
    ctx.save();
    ctx.translate(e.x, e.tableY - e.dropY);
    if (grabbed) ctx.scale(1.06, 1.06);
    ctx.rotate(e.rock * 0.14);

    Creatures.drawCreature(ctx, e.id, {
      time,
      phase: e.phase,
      isShadow: false,
      lightDir: proj.lightDir,
      wind: e.windLevel,
      rock: e.rock,
    });
    ctx.restore();
  }

  function drawOnboardingHint() {
    if (!started || hasCombinedOnce || drags.size > 0 || spectacleState !== 'idle') return;
    if (time - idleSince < 3.0) return;
    const baseEnts = entities.filter((e) => !e.isCombined);
    if (baseEnts.length < 2) return;

    const a = baseEnts[0];
    const b = baseEnts[1];
    const cycle = ((time - idleSince - 3.0) % 2.4) / 2.4;
    const ease = cycle < 0.75 ? (1 - Math.cos((cycle / 0.75) * Math.PI)) / 2 : 1;
    const alpha = cycle < 0.12 ? cycle / 0.12 : cycle > 0.78 ? (1 - cycle) / 0.22 : 1;

    const hx = lerp(a.x, b.x, ease);
    const hy = lerp(a.tableY, b.tableY, ease);

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha * 0.82);
    ctx.strokeStyle = '#FFF3CC';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.tableY - 12);
    ctx.lineTo(b.x, b.tableY - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#C97E36';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(hx, hy + 4, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy - 8, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawWallRipples() {
    wallRipples.forEach((r) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5 * r.life + 1;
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
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * p.life), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawChargeSparks() {
    chargeSparks.forEach((s) => {
      const ease = 1 - Math.pow(1 - s.t, 3);
      const x = lerp(s.sx, s.tx, ease);
      const y = lerp(s.sy, s.ty, ease) - Math.sin(s.t * Math.PI) * 55;
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7.5 + (1 - s.t) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFlyingStars() {
    flyingStars.forEach((s) => {
      const ease = 1 - Math.pow(1 - s.t, 3);
      const x = lerp(s.sx, s.tx, ease);
      const y = lerp(s.sy, s.ty, ease) - Math.sin(s.t * Math.PI) * 80;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.t * 6);
      ctx.fillStyle = '#E29D3E';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 15 : 7;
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

    entities.forEach((e) => { e.rockVel = 3.6; });
  }

  function init() {
    buildTextures();
    resize();
    buildToyDock();
    updateBookBadge();

    // Start with 2 familiar real objects resting on the oak table (Ceramic Teapot + Yellow Rain Boot)
    const layout = getLayout();
    const sy = layout.tableTop + (layout.tableBottom - layout.tableTop) * 0.28;
    createEntity('teapot', W * 0.34, sy);
    createEntity('boot', W * 0.66, sy);

    window.addEventListener('resize', resize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    btnStart.addEventListener('click', startGame);
    btnParade.addEventListener('click', toggleRhythm);
    btnRoomLight.addEventListener('click', () => {
      SoundEngine.unlock();
      toggleRoomLight();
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

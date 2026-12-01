(function () {
  'use strict';

  const Audio = window.DreamAudio;
  const Art = window.DreamArt;

  const SLEEPERS_DEF = [
    { id: 'fish', nativeDream: 'ocean' },
    { id: 'moon', nativeDream: 'star' },
    { id: 'teapot', nativeDream: 'tea' },
    { id: 'cat', nativeDream: 'yarn' },
    { id: 'boots', nativeDream: 'dance' },
  ];

  const DREAMS_ORDER = ['tea', 'dance', 'yarn', 'ocean', 'star'];
  const STORAGE_KEY = 'yume_torikaekko_v1';

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');

  const btnAlbum = document.getElementById('btn-album');
  const albumDot = document.getElementById('album-dot');
  const btnReset = document.getElementById('btn-reset');
  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = btnSound.querySelector('.icon-sound-on');
  const iconSoundOff = btnSound.querySelector('.icon-sound-off');
  const albumOverlay = document.getElementById('album-overlay');
  const btnAlbumClose = document.getElementById('btn-album-close');
  const albumProgress = document.getElementById('album-progress');
  const albumGrid = document.getElementById('album-grid');

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let U = 90;
  let bubbleR = 42;

  let windowPos = { x: 0, y: 0, r: 120 };
  let orbPos = { x: 0, y: 0 };
  let roomSpots = {};
  let skySpots = {};
  let spots = {};

  // Core simulation state
  let time = 0;
  let lastFrame = performance.now();
  let hasEverSwapped = false;
  let idleTime = 0;
  let curtainSwing = 0;
  let curtainVel = 0;
  let toyCombo = 0;
  let lastPopTime = 0;
  let allSwappedCelebrated = false;

  let festTimer = 0;
  let festDreams = ['star', 'ocean'];

  // =========================================================================
  // BIG DREAM SKY WORLD & GIANT SKY-WHALE STATE (Guaranteed within 60s!)
  // =========================================================================
  let worldMode = 'bedroom'; // 'bedroom' | 'awakening' | 'sky'
  let orbCharge = 0; // 0 -> 3.0 triggers the Big Dream Sky!
  let pendingOrbCharge = 0; // includes in-flight charge comets
  let ambientWispTimer = 0;
  let awakeningTimer = 0;
  let skyBlend = 0; // 0 = bedroom layout, 1 = open sky amphitheater layout
  let burstWave = 0; // 0..1 dramatic cloud-shockwave
  let burstOrigin = { x: 0, y: 0 };
  let skyFirstTriggeredAt = null;

  const whale = {
    dream: 'native', // 'native' | 'tea' | 'dance' | 'yarn' | 'ocean' | 'star'
    x: 0,
    y: 0,
    entryProgress: 0,
    squishX: 1,
    squishY: 1,
    velSX: 0,
    velSY: 0,
    excitedTimer: 0,
    facingRight: true,
    feedCount: 0,
  };

  // Persistent discoveries (Set of "sleeperId:dreamType")
  const discovered = new Set();
  SLEEPERS_DEF.forEach((s) => discovered.add(s.id + ':' + s.nativeDream));
  loadProgress();

  // Live sleeper entities
  const sleepers = SLEEPERS_DEF.map((def, idx) => ({
    id: def.id,
    nativeDream: def.nativeDream,
    dream: def.nativeDream,
    x: 0,
    y: 0,
    bx: 0,
    by: 0,
    bubbleScale: 1,
    squishX: 1,
    squishY: 1,
    velSX: 0,
    velSY: 0,
    excitedTimer: 0,
    bubbleHidden: false,
    seed: idx * 1.37 + 0.5,
  }));

  const flyers = [];
  const chargeComets = [];
  const toys = [];
  const particles = [];
  const trails = [];
  const discoveryBadges = [];
  const fusionOrbs = [];

  const drag = {
    active: false,
    pointerId: null,
    mode: null, // 'bubble' | 'pendingSleeper' | 'sky'
    source: null,
    dream: null,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    targetSleeper: null,
    targetBubbleSleeper: null,
    targetWhale: false,
  };

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach((k) => discovered.add(k));
        }
      }
    } catch (_) {}
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(discovered)));
    } catch (_) {}
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    const landscape = W >= H;
    U = landscape ? Math.min(W / 10.6, H / 7.2) : Math.min(W / 7.5, H / 10.5);
    bubbleR = Math.max(34, Math.min(54, U * 0.48));

    if (landscape) {
      windowPos = { x: W * 0.67, y: H * 0.285, r: U * 1.48 };
      orbPos = { x: W * 0.39, y: Math.min(144, H * 0.195) };
      roomSpots = {
        fish: { x: W * 0.20, y: H * 0.30, bdx: U * 0.96, bdy: -U * 0.42 },
        moon: { x: W * 0.67, y: H * 0.275, bdx: -U * 1.24, bdy: U * 0.46 },
        teapot: { x: W * 0.19, y: H * 0.68, bdx: U * 0.14, bdy: -U * 1.26 },
        cat: { x: W * 0.50, y: H * 0.745, bdx: 0, bdy: -U * 1.22 },
        boots: { x: W * 0.81, y: H * 0.70, bdx: -U * 0.14, bdy: -U * 1.26 },
      };
      // Amphitheater sky layout leaving huge open center-top stage for the Giant Sky-Whale!
      skySpots = {
        fish: { x: W * 0.13, y: H * 0.38, bdx: 0, bdy: -U * 1.18 },
        moon: { x: W * 0.87, y: H * 0.40, bdx: 0, bdy: -U * 1.24 },
        teapot: { x: W * 0.18, y: H * 0.74, bdx: U * 0.12, bdy: -U * 1.18 },
        cat: { x: W * 0.50, y: H * 0.785, bdx: 0, bdy: -U * 1.16 },
        boots: { x: W * 0.82, y: H * 0.74, bdx: -U * 0.12, bdy: -U * 1.18 },
      };
    } else {
      windowPos = { x: W * 0.62, y: H * 0.21, r: U * 1.38 };
      orbPos = { x: W * 0.35, y: H * 0.15 };
      roomSpots = {
        fish: { x: W * 0.25, y: H * 0.35, bdx: U * 0.5, bdy: -U * 0.95 },
        moon: { x: W * 0.62, y: H * 0.20, bdx: -U * 1.05, bdy: U * 0.55 },
        teapot: { x: W * 0.23, y: H * 0.66, bdx: 0, bdy: -U * 1.15 },
        cat: { x: W * 0.50, y: H * 0.82, bdx: 0, bdy: -U * 1.1 },
        boots: { x: W * 0.78, y: H * 0.66, bdx: 0, bdy: -U * 1.15 },
      };
      skySpots = {
        fish: { x: W * 0.17, y: H * 0.46, bdx: 0, bdy: -U * 1.0 },
        moon: { x: W * 0.83, y: H * 0.46, bdx: 0, bdy: -U * 1.0 },
        teapot: { x: W * 0.22, y: H * 0.72, bdx: 0, bdy: -U * 1.05 },
        cat: { x: W * 0.50, y: H * 0.84, bdx: 0, bdy: -U * 1.05 },
        boots: { x: W * 0.78, y: H * 0.72, bdx: 0, bdy: -U * 1.05 },
      };
    }

    syncSleeperPositions();
  }

  function syncSleeperPositions() {
    const k = skyBlend * skyBlend * (3 - 2 * skyBlend);
    spots = {};
    sleepers.forEach((sl) => {
      const rs = roomSpots[sl.id];
      const ss = skySpots[sl.id];
      const floatBob = k > 0.01 ? Math.sin(time * 1.6 + sl.seed * 1.7) * 7 * k : 0;
      const sx = lerp(rs.x, ss.x, k);
      const sy = lerp(rs.y, ss.y, k) + floatBob;
      const bdx = lerp(rs.bdx, ss.bdx, k);
      const bdy = lerp(rs.bdy, ss.bdy, k);
      sl.x = sx;
      sl.y = sy;
      sl.bx = clamp(sx + bdx, bubbleR + 16, W - bubbleR - 16);
      sl.by = clamp(sy + bdy, bubbleR + 20, H - bubbleR - 16);
      spots[sl.id] = { x: sx, y: sy };
    });
  }

  function getBubblePos(sl) {
    return {
      x: sl.bx + Math.sin(time * 1.3 + sl.seed) * 6,
      y: sl.by + Math.cos(time * 1.7 + sl.seed * 1.4) * 7,
    };
  }

  function bounceSleeper(sl, strength) {
    const s = strength || 0.28;
    sl.velSX += s * 8.5;
    sl.velSY -= s * 9.5;
    sl.excitedTimer = Math.max(sl.excitedTimer, 1.05);
  }

  function bounceWhale(strength) {
    const s = strength || 0.28;
    whale.velSX += s * 7.5;
    whale.velSY -= s * 8.5;
    whale.excitedTimer = Math.max(whale.excitedTimer, 1.35);
  }

  function spawnSparkles(x, y, dreamType, count, speed) {
    const pal = Art.DREAM_PALETTES[dreamType] || Art.DREAM_PALETTES.star;
    const cols = [pal.main, pal.glow, pal.rim, pal.accent, '#fffdf0'];
    const n = count || 12;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      const sp = (speed || 130) * (0.45 + Math.random() * 0.75);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        size: 4 + Math.random() * 6.5,
        color: cols[i % cols.length],
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        kind: i % 3 === 0 ? 'star' : 'dot',
      });
    }
  }

  function spawnToysFrom(x, y, dreamType, count, boostSpeed) {
    const maxToys = worldMode === 'sky' ? 24 : 18;
    for (let i = 0; i < count; i++) {
      if (toys.length >= maxToys) {
        toys.shift();
      }
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = (boostSpeed || 95) * (0.75 + Math.random() * 0.65);
      toys.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 12 + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (boostSpeed ? 65 : 30),
        dream: dreamType,
        variant: Math.random() < 0.65 ? 0 : 1,
        scale: (worldMode === 'sky' ? 0.96 : 0.85) + Math.random() * 0.35,
        rot: (Math.random() - 0.5) * 0.6,
        vrot: (Math.random() - 0.5) * 2.2,
        seed: Math.random() * 6.28,
        life: 0,
        maxLife: 11 + Math.random() * 5,
      });
    }
  }

  function spawnWhaleFountain(dreamType, count) {
    const d = dreamType === 'native' ? DREAMS_ORDER[Math.floor(Math.random() * DREAMS_ORDER.length)] : dreamType;
    const scale = (U / 86) * 1.12;
    const dir = whale.facingRight ? 1 : -1;
    const bhX = whale.x + dir * 48 * scale;
    const bhY = whale.y - 58 * scale;
    spawnSparkles(bhX, bhY, d, 22, 200);
    for (let i = 0; i < count; i++) {
      const td = dreamType === 'native' ? DREAMS_ORDER[i % DREAMS_ORDER.length] : dreamType;
      spawnToysFrom(bhX, bhY, td, 1, 150);
    }
  }

  function sendChargeComet(fromX, fromY, amount, dreamType) {
    if (worldMode !== 'bedroom' || pendingOrbCharge >= 3) return;
    pendingOrbCharge = Math.min(3, pendingOrbCharge + amount);
    chargeComets.push({
      sx: fromX,
      sy: fromY,
      cx: (fromX + orbPos.x) * 0.5 + (Math.random() - 0.5) * 70,
      cy: Math.min(fromY, orbPos.y) - 40,
      tx: orbPos.x,
      ty: orbPos.y,
      amount: amount,
      dream: dreamType || 'star',
      t: 0,
      duration: 0.58,
    });
  }

  function startBigDreamAwakening() {
    if (worldMode !== 'bedroom') return;
    worldMode = 'awakening';
    awakeningTimer = 0;
    burstWave = 0.001;
    burstOrigin = { x: orbPos.x, y: orbPos.y };
    if (skyFirstTriggeredAt === null) {
      skyFirstTriggeredAt = time;
    }
    Audio.playBigDreamAwaken();
    spawnSparkles(orbPos.x, orbPos.y, 'star', 36, 260);
    spawnSparkles(orbPos.x, orbPos.y, 'ocean', 22, 210);
    whale.entryProgress = 0;
    whale.dream = 'native';
    whale.x = W * 0.5;
    whale.y = H * 0.27;
    sleepers.forEach((sl) => bounceSleeper(sl, 0.32));
    updateHudState();
  }

  function feedWhaleDream(sourceSleeper, dropX, dropY) {
    hasEverSwapped = true;
    const dreamType = sourceSleeper.dream;
    const home = getBubblePos(sourceSleeper);

    // Flying copy glides into the Giant Sky-Whale!
    flyers.push({
      sx: dropX,
      sy: dropY,
      tx: whale.x,
      ty: whale.y,
      cx: (dropX + whale.x) * 0.5,
      cy: Math.min(dropY, whale.y) - 48,
      dream: dreamType,
      t: 0,
      duration: 0.24,
      onArrive: function () {
        whale.dream = dreamType;
        whale.feedCount++;
        bounceWhale(0.38);
        Audio.playWhaleSong(dreamType, true);
        spawnSparkles(whale.x, whale.y, dreamType, 32, 230);
        spawnWhaleFountain(dreamType, 7);
      },
    });

    // Source sleeper's bubble pops happily back home so no dream is lost!
    flyers.push({
      sx: dropX,
      sy: dropY,
      tx: home.x,
      ty: home.y,
      cx: (dropX + home.x) * 0.5,
      cy: Math.min(dropY, home.y) - 35,
      dream: dreamType,
      t: 0,
      duration: 0.30,
      onArrive: function () {
        sourceSleeper.bubbleHidden = false;
        sourceSleeper.bubbleScale = 0.7;
        bounceSleeper(sourceSleeper, 0.2);
      },
    });
  }

  function getSwappedCount() {
    let c = 0;
    for (let i = 0; i < sleepers.length; i++) {
      if (sleepers[i].dream !== sleepers[i].nativeDream) c++;
    }
    return c;
  }

  function updateHudState() {
    const swapped = getSwappedCount();
    Audio.setMood(swapped, festTimer > 0, worldMode === 'sky');
    btnReset.classList.toggle('idle-dim', swapped === 0 && worldMode === 'bedroom');
  }

  function applyDreamToSleeper(sleeper, newDream, silentAudio) {
    sleeper.dream = newDream;
    sleeper.bubbleHidden = false;
    sleeper.bubbleScale = 0.2;
    bounceSleeper(sleeper, 0.36);
    spawnSparkles(sleeper.x, sleeper.y, newDream, 18, 175);
    spawnToysFrom(sleeper.x, sleeper.y - U * 0.25, newDream, 3);

    const key = sleeper.id + ':' + newDream;
    const isNew = !discovered.has(key);
    if (isNew) {
      discovered.add(key);
      saveProgress();
      albumDot.classList.remove('hidden');
      btnAlbum.classList.remove('pulse');
      void btnAlbum.offsetWidth;
      btnAlbum.classList.add('pulse');

      const rect = btnAlbum.getBoundingClientRect();
      discoveryBadges.push({
        sleeperId: sleeper.id,
        dream: newDream,
        sx: sleeper.x,
        sy: sleeper.y - U * 0.35,
        tx: rect.left + rect.width * 0.5,
        ty: rect.top + rect.height * 0.5,
        t: 0,
        duration: 1.35,
      });
    }

    if (!silentAudio) {
      Audio.playSwap(newDream, isNew);
    }

    const swapped = getSwappedCount();
    if (swapped === 5 && !allSwappedCelebrated) {
      allSwappedCelebrated = true;
      Audio.playAllSwappedFanfare();
      spawnSparkles(W * 0.5, H * 0.38, 'star', 28, 220);
    } else if (swapped < 5) {
      allSwappedCelebrated = false;
    }

    updateHudState();
  }

  function performTrueSwap(sourceSleeper, targetSleeper, dropX, dropY) {
    hasEverSwapped = true;
    const incomingDream = sourceSleeper.dream;
    const returningDream = targetSleeper.dream;

    sourceSleeper.bubbleHidden = true;
    targetSleeper.bubbleHidden = true;

    // Each swap visibly charges 1 full star on the Dream-Seed Orb!
    sendChargeComet(targetSleeper.x, targetSleeper.y - U * 0.2, 1.0, incomingDream);

    flyers.push({
      sx: dropX,
      sy: dropY,
      tx: targetSleeper.x,
      ty: targetSleeper.y - U * 0.12,
      cx: (dropX + targetSleeper.x) * 0.5,
      cy: Math.min(dropY, targetSleeper.y) - 45,
      dream: incomingDream,
      t: 0,
      duration: 0.22,
      onArrive: function () {
        applyDreamToSleeper(targetSleeper, incomingDream, false);
      },
    });

    const tb = getBubblePos(targetSleeper);
    flyers.push({
      sx: tb.x,
      sy: tb.y,
      tx: sourceSleeper.x,
      ty: sourceSleeper.y - U * 0.12,
      cx: (tb.x + sourceSleeper.x) * 0.5,
      cy: Math.min(tb.y, sourceSleeper.y) - Math.max(120, U * 1.5),
      dream: returningDream,
      t: 0,
      duration: 0.48,
      onArrive: function () {
        applyDreamToSleeper(sourceSleeper, returningDream, true);
      },
    });
  }

  function performBubbleFusion(sleeperA, sleeperB, x, y) {
    hasEverSwapped = true;
    const dreamA = sleeperA.dream;
    const dreamB = sleeperB.dream;

    sleeperA.bubbleHidden = true;
    sleeperB.bubbleHidden = true;

    Audio.playFusion();

    const fx = clamp((x + W * 0.5) * 0.5, W * 0.25, W * 0.75);
    const fy = clamp((y + H * 0.42) * 0.5, H * 0.25, H * 0.58);

    sendChargeComet(fx, fy, 1.5, dreamA);

    fusionOrbs.push({
      x: fx,
      y: fy,
      dreamA: dreamA,
      dreamB: dreamB,
      t: 0,
      duration: 0.72,
      onBurst: function () {
        sleeperA.bubbleHidden = false;
        sleeperB.bubbleHidden = false;
        sleeperA.bubbleScale = 0.25;
        sleeperB.bubbleScale = 0.25;

        festTimer = 6.5;
        festDreams = [dreamA, dreamB];
        updateHudState();

        spawnSparkles(fx, fy, dreamA, 22, 240);
        spawnSparkles(fx, fy, dreamB, 22, 200);

        for (let i = 0; i < 6; i++) {
          spawnToysFrom(
            W * (0.2 + Math.random() * 0.6),
            H * (0.22 + Math.random() * 0.25),
            i % 2 === 0 ? dreamA : dreamB,
            2
          );
        }

        sleepers.forEach((sl) => bounceSleeper(sl, 0.3));
        if (worldMode === 'sky') bounceWhale(0.32);
      },
    });
  }

  function resetAllDreams() {
    Audio.playResetBell();
    btnReset.classList.remove('pulse');
    void btnReset.offsetWidth;
    btnReset.classList.add('pulse');
    festTimer = 0;
    allSwappedCelebrated = false;

    // Gently tuck Big Dream Sky back into the cozy bedroom (ready to charge up again!)
    if (worldMode !== 'bedroom') {
      worldMode = 'bedroom';
      orbCharge = 0;
      pendingOrbCharge = 0;
      ambientWispTimer = 0;
      chargeComets.length = 0;
      whale.dream = 'native';
      burstWave = 0.001;
      burstOrigin = { x: W * 0.5, y: H * 0.35 };
    }

    sleepers.forEach((sl, idx) => {
      if (sl.dream !== sl.nativeDream) {
        const curPos = getBubblePos(sl);
        sl.bubbleHidden = true;
        flyers.push({
          sx: curPos.x,
          sy: curPos.y,
          tx: sl.x,
          ty: sl.y,
          cx: sl.x,
          cy: sl.y - 60,
          dream: sl.nativeDream,
          t: 0,
          duration: 0.26 + idx * 0.05,
          onArrive: function () {
            sl.dream = sl.nativeDream;
            sl.bubbleHidden = false;
            sl.bubbleScale = 0.3;
            bounceSleeper(sl, 0.22);
            spawnSparkles(sl.x, sl.y, sl.nativeDream, 10, 120);
            updateHudState();
          },
        });
      } else {
        bounceSleeper(sl, 0.14);
      }
    });
    updateHudState();
  }

  function popToyAt(px, py) {
    for (let i = toys.length - 1; i >= 0; i--) {
      const toy = toys[i];
      if (dist(px, py, toy.x, toy.y) <= 46 * toy.scale) {
        if (time - lastPopTime > 2.2) toyCombo = 0;
        lastPopTime = time;
        Audio.playToyPop(toyCombo++, toy.dream);
        spawnSparkles(toy.x, toy.y, toy.dream, 10, 145);
        sendChargeComet(toy.x, toy.y, 0.25, toy.dream);
        toys.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  function isHitWhale(px, py, radiusScale) {
    if (worldMode !== 'sky' || whale.entryProgress < 0.35) return false;
    const rs = radiusScale || 1;
    const rx = U * 1.9 * rs;
    const ry = U * 1.05 * rs;
    const dx = (px - whale.x) / rx;
    const dy = (py - whale.y) / ry;
    return dx * dx + dy * dy <= 1;
  }

  // =========================================================================
  // POINTER INPUT (Super-forgiving for 5-year-old iPad touch!)
  // =========================================================================
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function findBubbleHit(px, py) {
    let best = null;
    let bestD = bubbleR * 1.42;
    for (let i = 0; i < sleepers.length; i++) {
      const sl = sleepers[i];
      if (sl.bubbleHidden) continue;
      const bp = getBubblePos(sl);
      const d = dist(px, py, bp.x, bp.y);
      if (d < bestD) {
        bestD = d;
        best = sl;
      }
    }
    return best;
  }

  function findSleeperHit(px, py) {
    let best = null;
    let bestD = U * 0.96;
    for (let i = 0; i < sleepers.length; i++) {
      const sl = sleepers[i];
      const d = dist(px, py, sl.x, sl.y);
      if (d < bestD) {
        bestD = d;
        best = sl;
      }
    }
    return best;
  }

  function updateDragTargets() {
    drag.targetSleeper = null;
    drag.targetBubbleSleeper = null;
    drag.targetWhale = false;
    if (drag.mode !== 'bubble' || !drag.source) return;

    // 1. Check Giant Sky-Whale first in Big Dream Sky mode!
    if (isHitWhale(drag.x, drag.y, 1.2)) {
      drag.targetWhale = true;
      return;
    }

    // 2. Check bubble-to-bubble fusion
    let bestBubble = null;
    let bestBD = bubbleR * 1.55;
    for (let i = 0; i < sleepers.length; i++) {
      const sl = sleepers[i];
      if (sl === drag.source || sl.bubbleHidden) continue;
      const bp = getBubblePos(sl);
      const d = dist(drag.x, drag.y, bp.x, bp.y);
      if (d < bestBD) {
        bestBD = d;
        bestBubble = sl;
      }
    }
    if (bestBubble) {
      drag.targetBubbleSleeper = bestBubble;
      return;
    }

    // 3. Check sleeper swap target
    let bestSl = null;
    let bestSD = U * 1.48;
    for (let i = 0; i < sleepers.length; i++) {
      const sl = sleepers[i];
      if (sl === drag.source) continue;
      const d = dist(drag.x, drag.y, sl.x, sl.y);
      if (d < bestSD) {
        bestSD = d;
        bestSl = sl;
      }
    }
    drag.targetSleeper = bestSl;
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!albumOverlay.classList.contains('hidden')) return;
    e.preventDefault();
    Audio.unlock();
    idleTime = 0;

    const p = getCanvasPos(e);

    // Tapping the Dream-Seed Orb in Bedroom mode nudges it playfully with sparkles!
    if (worldMode === 'bedroom' && dist(p.x, p.y, orbPos.x, orbPos.y) <= U * 0.65) {
      spawnSparkles(orbPos.x, orbPos.y, 'star', 10, 120);
      Audio.playOrbCharge(orbCharge);
      sendChargeComet(p.x, p.y, 0.5, 'star');
      return;
    }

    const directBubble = findBubbleHit(p.x, p.y);
    if (!directBubble && popToyAt(p.x, p.y)) {
      return;
    }

    if (drag.active) return;

    if (directBubble) {
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.mode = 'bubble';
      drag.source = directBubble;
      drag.dream = directBubble.dream;
      drag.startX = p.x;
      drag.startY = p.y;
      drag.x = p.x;
      drag.y = p.y;
      directBubble.bubbleHidden = true;
      bounceSleeper(directBubble, 0.14);
      Audio.playGrab(directBubble.dream);
      canvas.setPointerCapture(e.pointerId);
      updateDragTargets();
      return;
    }

    // Tapping the Giant Sky-Whale!
    if (isHitWhale(p.x, p.y, 1.0)) {
      bounceWhale(0.36);
      Audio.playWhaleSong(whale.dream, false);
      spawnWhaleFountain(whale.dream, 5);
      return;
    }

    const sleeperHit = findSleeperHit(p.x, p.y);
    if (sleeperHit) {
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.mode = 'pendingSleeper';
      drag.source = sleeperHit;
      drag.dream = sleeperHit.dream;
      drag.startX = p.x;
      drag.startY = p.y;
      drag.x = p.x;
      drag.y = p.y;
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    // Empty sky / curtains playful sparkle swipe
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.mode = 'sky';
    drag.startX = p.x;
    drag.startY = p.y;
    drag.x = p.x;
    drag.y = p.y;
    spawnSparkles(p.x, p.y, 'star', 5, 75);
    if (worldMode === 'bedroom' && dist(p.x, p.y, windowPos.x, windowPos.y) < windowPos.r * 1.45) {
      curtainVel += (p.x < windowPos.x ? -1 : 1) * 4.5;
      Audio.playCurtainWhoosh();
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    idleTime = 0;

    const p = getCanvasPos(e);
    const dx = p.x - drag.x;
    drag.x = p.x;
    drag.y = p.y;

    if (drag.mode === 'pendingSleeper' && drag.source) {
      if (dist(p.x, p.y, drag.startX, drag.startY) > 18 && !drag.source.bubbleHidden) {
        drag.mode = 'bubble';
        drag.source.bubbleHidden = true;
        Audio.playGrab(drag.dream);
      }
    }

    if (drag.mode === 'bubble') {
      updateDragTargets();
      if (Math.random() < 0.65) {
        const pal = Art.DREAM_PALETTES[drag.dream] || Art.DREAM_PALETTES.star;
        trails.push({
          x: p.x + (Math.random() - 0.5) * 14,
          y: p.y + (Math.random() - 0.5) * 14,
          r: 3.5 + Math.random() * 4.5,
          color: Math.random() < 0.5 ? pal.rim : pal.glow,
          life: 0,
          maxLife: 0.45,
        });
      }
    } else if (drag.mode === 'sky') {
      popToyAt(p.x, p.y);
      if (Math.random() < 0.45) {
        trails.push({
          x: p.x,
          y: p.y,
          r: 3 + Math.random() * 3.5,
          color: '#fff6c4',
          life: 0,
          maxLife: 0.4,
        });
      }
      if (worldMode === 'bedroom' && Math.abs(dx) > 4 && dist(p.x, p.y, windowPos.x, windowPos.y) < windowPos.r * 1.45) {
        curtainVel += clamp(dx * 0.14, -2.5, 2.5);
      }
    }
  });

  function finishDrag(e) {
    if (!drag.active || (e && e.pointerId !== drag.pointerId)) return;

    if (drag.mode === 'pendingSleeper' && drag.source) {
      const sl = drag.source;
      bounceSleeper(sl, 0.34);
      Audio.playTickle(sl.id, sl.dream);
      spawnSparkles(sl.x, sl.y - 10, sl.dream, 10, 130);
      spawnToysFrom(sl.x, sl.y - U * 0.35, sl.dream, 2);
      sendChargeComet(sl.x, sl.y - U * 0.3, 0.35, sl.dream);
    } else if (drag.mode === 'bubble' && drag.source) {
      const src = drag.source;
      if (drag.targetWhale) {
        feedWhaleDream(src, drag.x, drag.y);
      } else if (drag.targetBubbleSleeper) {
        performBubbleFusion(src, drag.targetBubbleSleeper, drag.x, drag.y);
      } else if (drag.targetSleeper) {
        performTrueSwap(src, drag.targetSleeper, drag.x, drag.y);
      } else {
        const home = getBubblePos(src);
        const droppedOnSelf = dist(drag.x, drag.y, src.x, src.y) < U * 1.05;
        if (droppedOnSelf) {
          Audio.playTickle(src.id, src.dream);
          bounceSleeper(src, 0.25);
          spawnToysFrom(src.x, src.y - U * 0.3, src.dream, 2);
          sendChargeComet(src.x, src.y - U * 0.3, 0.35, src.dream);
        } else {
          Audio.playDropBack();
        }
        flyers.push({
          sx: drag.x,
          sy: drag.y,
          tx: home.x,
          ty: home.y,
          cx: (drag.x + home.x) * 0.5,
          cy: Math.min(drag.y, home.y) - 32,
          dream: src.dream,
          t: 0,
          duration: 0.24,
          onArrive: function () {
            src.bubbleHidden = false;
            src.bubbleScale = 0.88;
          },
        });
      }
    }

    drag.active = false;
    drag.pointerId = null;
    drag.mode = null;
    drag.source = null;
    drag.dream = null;
    drag.targetSleeper = null;
    drag.targetBubbleSleeper = null;
    drag.targetWhale = false;
  }

  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', finishDrag);

  // =========================================================================
  // PURE-VISUAL DREAM ALBUM MODAL (Zero Text!)
  // =========================================================================
  function openAlbum() {
    Audio.unlock();
    Audio.playGrab('star');
    albumDot.classList.add('hidden');
    renderAlbumContents();
    albumOverlay.classList.remove('hidden');
  }

  function closeAlbum() {
    Audio.playDropBack();
    albumOverlay.classList.add('hidden');
  }

  function renderMiniCanvas(drawFn) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    drawFn(g, 160, 160);
    return c;
  }

  function renderAlbumContents() {
    albumProgress.innerHTML = '';
    const hybridKeys = [];
    SLEEPERS_DEF.forEach((s) => {
      DREAMS_ORDER.forEach((d) => {
        if (d !== s.nativeDream) {
          hybridKeys.push(s.id + ':' + d);
        }
      });
    });
    const litCount = hybridKeys.filter((k) => discovered.has(k)).length;
    for (let i = 0; i < hybridKeys.length; i++) {
      const dot = document.createElement('span');
      dot.className = 'prog-star' + (i < litCount ? ' lit' : '');
      albumProgress.appendChild(dot);
    }

    albumGrid.innerHTML = '';

    const corner = document.createElement('div');
    corner.className = 'album-cell album-corner-cell';
    corner.appendChild(
      renderMiniCanvas((g, cw, ch) => {
        g.fillStyle = '#ffe885';
        Art.drawStarShape(g, cw * 0.5, ch * 0.5, 34, 16, 5, 0);
        g.fill();
      })
    );
    albumGrid.appendChild(corner);

    DREAMS_ORDER.forEach((dream) => {
      const cell = document.createElement('div');
      cell.className = 'album-cell album-header-cell';
      cell.appendChild(
        renderMiniCanvas((g, cw, ch) => {
          Art.drawDreamBubble(g, cw * 0.5, ch * 0.5, 48, dream, 1.2, false, 0);
        })
      );
      albumGrid.appendChild(cell);
    });

    SLEEPERS_DEF.forEach((slDef) => {
      const rowHead = document.createElement('div');
      rowHead.className = 'album-cell album-header-cell';
      rowHead.appendChild(
        renderMiniCanvas((g, cw, ch) => {
          g.save();
          g.translate(cw * 0.5, ch * 0.54);
          Art.drawSleeper(g, slDef.id, slDef.nativeDream, 0.8, 0.92, 1, 1, false, true);
          g.restore();
        })
      );
      albumGrid.appendChild(rowHead);

      DREAMS_ORDER.forEach((dream) => {
        const key = slDef.id + ':' + dream;
        const isKnown = discovered.has(key);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'album-cell album-item' + (isKnown ? ' discovered' : '');

        cell.appendChild(
          renderMiniCanvas((g, cw, ch) => {
            if (isKnown) {
              g.save();
              g.translate(cw * 0.5, ch * 0.56);
              Art.drawSleeper(g, slDef.id, dream, 1.2, 0.86, 1, 1, true, true);
              g.restore();
            } else {
              g.save();
              g.translate(cw * 0.5, ch * 0.54);
              g.fillStyle = 'rgba(220, 210, 255, 0.16)';
              g.beginPath();
              g.arc(-22, 4, 20, 0, Math.PI * 2);
              g.arc(0, -10, 26, 0, Math.PI * 2);
              g.arc(22, 4, 20, 0, Math.PI * 2);
              g.arc(0, 10, 22, 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = 'rgba(255, 245, 224, 0.25)';
              g.lineWidth = 3;
              g.lineCap = 'round';
              g.beginPath();
              g.arc(-11, 2, 6, 0.2, Math.PI - 0.2);
              g.stroke();
              g.beginPath();
              g.arc(11, 2, 6, 0.2, Math.PI - 0.2);
              g.stroke();
              g.restore();
            }
          })
        );

        cell.addEventListener('click', function () {
          if (!isKnown) {
            Audio.playDropBack();
            return;
          }
          Audio.playSwap(dream, false);
          cell.classList.remove('pop');
          void cell.offsetWidth;
          cell.classList.add('pop');
        });

        albumGrid.appendChild(cell);
      });
    });
  }

  btnAlbum.addEventListener('click', openAlbum);
  btnAlbumClose.addEventListener('click', closeAlbum);
  albumOverlay.addEventListener('click', function (e) {
    if (e.target === albumOverlay) closeAlbum();
  });

  btnReset.addEventListener('click', function () {
    Audio.unlock();
    resetAllDreams();
  });

  btnSound.addEventListener('click', function () {
    Audio.unlock();
    const nextMuted = !Audio.muted;
    Audio.setMuted(nextMuted);
    iconSoundOn.classList.toggle('hidden', nextMuted);
    iconSoundOff.classList.toggle('hidden', !nextMuted);
    if (!nextMuted) {
      Audio.playGrab('star');
    }
  });

  // =========================================================================
  // SIMULATION & RENDER LOOP
  // =========================================================================
  function update(dt) {
    time += dt;
    if (!drag.active) idleTime += dt;

    // 1. Ambient Dream-Wisp Fallback (guarantees Big Dream Sky within ~35s even with minimal input!)
    if (worldMode === 'bedroom' && albumOverlay.classList.contains('hidden')) {
      ambientWispTimer += dt;
      if (ambientWispTimer >= 10.5 && pendingOrbCharge < 3) {
        ambientWispTimer = 0;
        const sl = sleepers[Math.floor(time) % sleepers.length];
        bounceSleeper(sl, 0.14);
        sendChargeComet(sl.x, sl.y - U * 0.35, 1.0, sl.dream);
      }
    }

    // 2. In-flight Charge Comets arriving at the Dream-Seed Orb
    for (let i = chargeComets.length - 1; i >= 0; i--) {
      const cm = chargeComets[i];
      cm.t += dt / cm.duration;
      const u = clamp(cm.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * cm.sx + 2 * inv * u * cm.cx + u * u * cm.tx;
      const y = inv * inv * cm.sy + 2 * inv * u * cm.cy + u * u * cm.ty;
      if (Math.random() < 0.75) {
        trails.push({ x: x, y: y, r: 4.5, color: '#fff3ad', life: 0, maxLife: 0.38 });
      }
      if (cm.t >= 1) {
        chargeComets.splice(i, 1);
        if (worldMode === 'bedroom') {
          const prevStars = Math.floor(orbCharge + 0.001);
          orbCharge = Math.min(3, orbCharge + cm.amount);
          const nextStars = Math.floor(orbCharge + 0.001);
          spawnSparkles(orbPos.x, orbPos.y, cm.dream, 10, 130);
          if (nextStars > prevStars) {
            Audio.playOrbCharge(nextStars);
            spawnSparkles(orbPos.x, orbPos.y, 'star', 16, 165);
          }
          if (orbCharge >= 3) {
            startBigDreamAwakening();
          }
        }
      }
    }

    // 3. Awakening transition & Sky World smooth blend
    if (worldMode === 'awakening') {
      awakeningTimer += dt;
      if (awakeningTimer >= 0.42) {
        worldMode = 'sky';
        updateHudState();
        spawnWhaleFountain('native', 6);
      }
    }

    const targetBlend = worldMode === 'sky' ? 1 : 0;
    if (skyBlend !== targetBlend) {
      const step = dt * 1.35;
      skyBlend = targetBlend > skyBlend ? Math.min(1, skyBlend + step) : Math.max(0, skyBlend - step);
    }
    syncSleeperPositions();

    if (burstWave > 0) {
      burstWave += dt * 1.15;
      if (burstWave >= 1) burstWave = 0;
    }

    // 4. Giant Sleeping Sky-Whale motion & spring squish
    if (worldMode === 'sky') {
      whale.entryProgress = Math.min(1, whale.entryProgress + dt * 0.95);
      const easeIn = 1 - Math.pow(1 - whale.entryProgress, 3);
      const patrolOffset = Math.sin(time * 0.42) * (W * 0.075);
      const prevX = whale.x;
      const targetX = W * 0.5 + patrolOffset;
      whale.x = lerp(-W * 0.22, targetX, easeIn);
      whale.y = H * 0.275 + Math.sin(time * 1.25) * 14 - (1 - easeIn) * 45;
      if (whale.entryProgress > 0.92) {
        if (whale.x > prevX + 0.02) whale.facingRight = true;
        else if (whale.x < prevX - 0.02) whale.facingRight = false;
      } else {
        whale.facingRight = true;
      }

      const kW = 120;
      const dampW = 9;
      whale.velSX += (-kW * (whale.squishX - 1) - dampW * whale.velSX) * dt;
      whale.velSY += (-kW * (whale.squishY - 1) - dampW * whale.velSY) * dt;
      whale.squishX += whale.velSX * dt;
      whale.squishY += whale.velSY * dt;
      if (whale.excitedTimer > 0) {
        whale.excitedTimer = Math.max(0, whale.excitedTimer - dt);
      }
    }

    // 5. Dream-Fest timer
    if (festTimer > 0) {
      festTimer = Math.max(0, festTimer - dt);
      if (festTimer === 0) updateHudState();
    }

    // 6. Curtain spring physics
    const kCurtain = 18;
    const dampCurtain = 4.2;
    curtainVel += (-kCurtain * curtainSwing - dampCurtain * curtainVel) * dt;
    curtainSwing += curtainVel * dt;

    // 7. Sleeper spring squash-and-stretch
    sleepers.forEach((sl) => {
      const k = 150;
      const damp = 10.5;
      sl.velSX += (-k * (sl.squishX - 1) - damp * sl.velSX) * dt;
      sl.velSY += (-k * (sl.squishY - 1) - damp * sl.velSY) * dt;
      sl.squishX += sl.velSX * dt;
      sl.squishY += sl.velSY * dt;

      if (sl.excitedTimer > 0) {
        sl.excitedTimer = Math.max(0, sl.excitedTimer - dt);
      }
      if (sl.bubbleScale < 1) {
        sl.bubbleScale = Math.min(1, sl.bubbleScale + dt * 3.4);
      }
    });

    // 8. Flying swap / return bubbles
    for (let i = flyers.length - 1; i >= 0; i--) {
      const fl = flyers[i];
      fl.t += dt / fl.duration;
      if (Math.random() < 0.7) {
        const u = Math.min(1, fl.t);
        const inv = 1 - u;
        const x = inv * inv * fl.sx + 2 * inv * u * fl.cx + u * u * fl.tx;
        const y = inv * inv * fl.sy + 2 * inv * u * fl.cy + u * u * fl.ty;
        const pal = Art.DREAM_PALETTES[fl.dream] || Art.DREAM_PALETTES.star;
        trails.push({ x: x, y: y, r: 4, color: pal.rim, life: 0, maxLife: 0.35 });
      }
      if (fl.t >= 1) {
        const cb = fl.onArrive;
        flyers.splice(i, 1);
        if (cb) cb();
      }
    }

    // 9. Fusion orbs
    for (let i = fusionOrbs.length - 1; i >= 0; i--) {
      const fo = fusionOrbs[i];
      fo.t += dt / fo.duration;
      if (fo.t >= 1) {
        const cb = fo.onBurst;
        fusionOrbs.splice(i, 1);
        if (cb) cb();
      }
    }

    // 10. Floating interactive toys
    const moonDream = sleepers[1].dream;
    const gravity = worldMode === 'sky' ? 12 : moonDream === 'star' ? -14 : moonDream === 'ocean' ? 8 : 34;
    for (let i = toys.length - 1; i >= 0; i--) {
      const toy = toys[i];
      toy.life += dt;
      if (toy.life >= toy.maxLife) {
        toys.splice(i, 1);
        continue;
      }
      toy.vy += gravity * dt;
      toy.vx *= Math.pow(0.55, dt);
      toy.vy *= Math.pow(0.72, dt);
      toy.x += toy.vx * dt + Math.sin(time * 2 + toy.seed) * 14 * dt;
      toy.y += toy.vy * dt;
      toy.rot += toy.vrot * dt;

      if (toy.x < 36) {
        toy.x = 36;
        toy.vx = Math.abs(toy.vx) * 0.7 + 20;
      } else if (toy.x > W - 36) {
        toy.x = W - 36;
        toy.vx = -Math.abs(toy.vx) * 0.7 - 20;
      }
      if (toy.y < 60) {
        toy.y = 60;
        toy.vy = Math.abs(toy.vy) * 0.6 + 15;
      } else if (toy.y > H - 42) {
        toy.y = H - 42;
        toy.vy = -Math.abs(toy.vy) * 0.75 - 25;
      }
    }

    // 11. Sparkles & Trails & Discovery Badges
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.18, dt);
      pt.vy = pt.vy * Math.pow(0.25, dt) + 35 * dt;
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        trails.splice(i, 1);
      }
    }

    for (let i = discoveryBadges.length - 1; i >= 0; i--) {
      const b = discoveryBadges[i];
      b.t += dt / b.duration;
      if (b.t >= 1) {
        discoveryBadges.splice(i, 1);
      }
    }
  }

  function drawThoughtDots(ctx, sl, bx, by) {
    const pal = Art.DREAM_PALETTES[sl.dream] || Art.DREAM_PALETTES.star;
    for (let i = 1; i <= 2; i++) {
      const f = i * 0.31;
      const dx = sl.x + (bx - sl.x) * f + Math.sin(time * 2.2 + i + sl.seed) * 3;
      const dy = sl.y - U * 0.25 + (by - (sl.y - U * 0.25)) * f;
      const r = (4 + i * 2.6) * sl.bubbleScale;
      ctx.save();
      ctx.fillStyle = pal.rim + 'aa';
      ctx.strokeStyle = pal.glow + 'bb';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFirstTimeHint(ctx) {
    if (hasEverSwapped || drag.active || idleTime < 2.2 || worldMode !== 'bedroom') return;
    const teapot = sleepers[2];
    const cat = sleepers[3];
    if (!teapot || !cat || teapot.bubbleHidden) return;

    const cycle = (idleTime - 2.2) % 4.4;
    if (cycle > 2.6) return;

    const p = clamp(cycle / 2.0, 0, 1);
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const start = getBubblePos(teapot);
    const endX = cat.x;
    const endY = cat.y - U * 0.1;
    const midX = (start.x + endX) * 0.5;
    const midY = Math.min(start.y, endY) - U * 0.65;

    const inv = 1 - ease;
    const hx = inv * inv * start.x + 2 * inv * ease * midX + ease * ease * endX;
    const hy = inv * inv * start.y + 2 * inv * ease * midY + ease * ease * endY;

    const alpha = cycle < 0.3 ? cycle / 0.3 : cycle > 2.1 ? Math.max(0, (2.6 - cycle) / 0.5) : 1;

    ctx.save();
    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 11]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    const glow = ctx.createRadialGradient(hx, hy, 2, hx, hy, 26);
    glow.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffdf0';
    Art.drawFourPointStar(ctx, hx, hy, 12);
    ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.scale(DPR, DPR);

    // 1. World Backdrop (Cozy Bedroom vs Vast Luminous Big Dream Sky!)
    const moonDream = sleepers[1].dream;
    if (skyBlend < 0.99) {
      Art.drawRoom(ctx, W, H, time, {
        moonDream: moonDream,
        windowPos: windowPos,
        spots: spots,
        unit: U,
        curtainSwing: curtainSwing,
        sleepers: sleepers,
        swappedCount: getSwappedCount(),
        festTimer: festTimer,
        festDreams: festDreams,
      });
    }

    if (skyBlend > 0.01) {
      ctx.save();
      ctx.globalAlpha = skyBlend;
      Art.drawDreamSkyWorld(ctx, W, H, time, {
        whaleDream: whale.dream,
        spots: spots,
        unit: U,
        festTimer: festTimer,
        festDreams: festDreams,
      });
      ctx.restore();
    }

    // 2. Hanging 3-Star Dream-Seed Orb (visible in Bedroom / Awakening!)
    if (worldMode === 'bedroom' || worldMode === 'awakening') {
      const swell = worldMode === 'awakening' ? 1 + awakeningTimer * 3.2 : 1;
      ctx.save();
      if (worldMode === 'awakening') {
        ctx.globalAlpha = Math.max(0, 1 - awakeningTimer * 1.9);
      }
      Art.drawDreamSeedOrb(ctx, orbPos.x, orbPos.y, orbCharge, time, (U / 92) * swell);
      ctx.restore();
    }

    // 3. Giant Sleeping Sky-Whale (centerpiece of Big Dream Sky!)
    if (worldMode === 'sky' && whale.entryProgress > 0.02) {
      // Glowing golden drop-zone halo around Whale when dragging any dream bubble!
      if (drag.active && drag.mode === 'bubble') {
        const isLocked = drag.targetWhale;
        const pulse = 0.5 + 0.5 * Math.sin(time * (isLocked ? 8 : 4));
        const pal = Art.DREAM_PALETTES[drag.dream] || Art.DREAM_PALETTES.star;
        ctx.save();
        ctx.strokeStyle = isLocked ? '#fff9d6' : pal.rim + 'aa';
        ctx.lineWidth = isLocked ? 6 : 3;
        ctx.setLineDash(isLocked ? [] : [10, 10]);
        ctx.beginPath();
        ctx.ellipse(
          whale.x,
          whale.y,
          U * (isLocked ? 1.95 + pulse * 0.1 : 1.72 + pulse * 0.05),
          U * (isLocked ? 1.05 + pulse * 0.08 : 0.92 + pulse * 0.04),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(whale.x, whale.y);
      const whaleScale = (U / 86) * 1.12;
      Art.drawSkyWhale(
        ctx,
        whale.dream,
        time,
        whaleScale,
        whale.squishX,
        whale.squishY,
        whale.excitedTimer > 0 || festTimer > 0,
        whale.facingRight
      );
      ctx.restore();
    }

    // 4. All 5 Sleepers
    const charScale = U / 86;
    sleepers.forEach((sl) => {
      if (drag.active && drag.mode === 'bubble' && sl !== drag.source && !drag.targetWhale) {
        const isLocked = drag.targetSleeper === sl;
        const pulse = 0.5 + 0.5 * Math.sin(time * (isLocked ? 8 : 4));
        const ringR = U * (isLocked ? 1.06 + pulse * 0.08 : 0.88 + pulse * 0.04);
        const pal = Art.DREAM_PALETTES[drag.dream] || Art.DREAM_PALETTES.star;
        ctx.save();
        ctx.strokeStyle = isLocked ? '#fff9d6' : pal.rim + '88';
        ctx.lineWidth = isLocked ? 5 : 2.5;
        ctx.setLineDash(isLocked ? [] : [8, 8]);
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (isLocked) {
          const g = ctx.createRadialGradient(sl.x, sl.y, 10, sl.x, sl.y, ringR);
          g.addColorStop(0, pal.glow + '38');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sl.x, sl.y, ringR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(sl.x, sl.y);
      Art.drawSleeper(
        ctx,
        sl.id,
        sl.dream,
        time + sl.seed,
        charScale,
        sl.squishX,
        sl.squishY,
        sl.excitedTimer > 0 || festTimer > 0,
        false
      );
      ctx.restore();
    });

    // 5. Floating interactive Dream Toys
    toys.forEach((toy) => {
      const fadeIn = Math.min(1, toy.life / 0.25);
      const fadeOut = Math.min(1, (toy.maxLife - toy.life) / 0.8);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
      Art.drawToy(ctx, toy, time);
      ctx.restore();
    });

    // 6. Thought-Dots & Resting Dream Bubbles
    sleepers.forEach((sl) => {
      if (sl.bubbleHidden) return;
      const bp = getBubblePos(sl);
      drawThoughtDots(ctx, sl, bp.x, bp.y);
      const isFusionTarget = drag.active && drag.mode === 'bubble' && drag.targetBubbleSleeper === sl;
      const pulse = isFusionTarget ? 0.65 + 0.35 * Math.sin(time * 9) : 0;
      Art.drawDreamBubble(ctx, bp.x, bp.y, bubbleR * sl.bubbleScale, sl.dream, time + sl.seed, isFusionTarget, pulse);
    });

    // 7. Gentle First-Time Visual Drag Hint
    drawFirstTimeHint(ctx);

    // 8. Charge Comets flying up into the Dream-Seed Orb
    chargeComets.forEach((cm) => {
      const u = clamp(cm.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * cm.sx + 2 * inv * u * cm.cx + u * u * cm.tx;
      const y = inv * inv * cm.sy + 2 * inv * u * cm.cy + u * u * cm.ty;
      ctx.save();
      const cg = ctx.createRadialGradient(x, y, 2, x, y, 20);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.5, '#ffe885');
      cg.addColorStop(1, 'rgba(255, 232, 133, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf0';
      Art.drawFourPointStar(ctx, x, y, 9);
      ctx.fill();
      ctx.restore();
    });

    // 9. Sparkle Trails
    trails.forEach((tr) => {
      const a = 1 - tr.life / tr.maxLife;
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = tr.color;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 10. Flying Swap Bubbles
    flyers.forEach((fl) => {
      const u = clamp(fl.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * fl.sx + 2 * inv * u * fl.cx + u * u * fl.tx;
      const y = inv * inv * fl.sy + 2 * inv * u * fl.cy + u * u * fl.ty;
      const sc = 1 - Math.max(0, (u - 0.72) / 0.28) * 0.45;
      Art.drawDreamBubble(ctx, x, y, bubbleR * sc, fl.dream, time * 1.5, true, 0.35);
    });

    // 11. Swirling Fusion Orbs
    fusionOrbs.forEach((fo) => {
      const p = clamp(fo.t, 0, 1);
      const spin = p * Math.PI * 5;
      const sep = (1 - p) * bubbleR * 1.1;
      const grow = 1 + p * 0.55;
      Art.drawDreamBubble(
        ctx,
        fo.x + Math.cos(spin) * sep,
        fo.y + Math.sin(spin) * sep,
        bubbleR * grow * 0.85,
        fo.dreamA,
        time * 2,
        true,
        0.5
      );
      Art.drawDreamBubble(
        ctx,
        fo.x - Math.cos(spin) * sep,
        fo.y - Math.sin(spin) * sep,
        bubbleR * grow * 0.85,
        fo.dreamB,
        time * 2 + 1,
        true,
        0.5
      );
    });

    // 12. Currently Dragged Bubble
    if (drag.active && drag.mode === 'bubble' && drag.dream) {
      let drawX = drag.x;
      let drawY = drag.y;
      if (drag.targetWhale) {
        drawX = drag.x * 0.72 + whale.x * 0.28;
        drawY = drag.y * 0.72 + whale.y * 0.28;
      } else if (drag.targetBubbleSleeper) {
        const bp = getBubblePos(drag.targetBubbleSleeper);
        drawX = drag.x * 0.68 + bp.x * 0.32;
        drawY = drag.y * 0.68 + bp.y * 0.32;
      } else if (drag.targetSleeper) {
        drawX = drag.x * 0.76 + drag.targetSleeper.x * 0.24;
        drawY = drag.y * 0.76 + (drag.targetSleeper.y - U * 0.15) * 0.24;
      }
      Art.drawDreamBubble(ctx, drawX, drawY, bubbleR * 1.16, drag.dream, time * 1.6, true, 0.2);
    }

    // 13. Dramatic Cloud-Shockwave Transition Wave
    if (burstWave > 0) {
      Art.drawCloudBurstWave(ctx, W, H, burstOrigin.x, burstOrigin.y, burstWave);
    }

    // 14. Celebration Sparkle Particles
    particles.forEach((pt) => {
      const a = 1 - pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'star') {
        Art.drawFourPointStar(ctx, pt.x, pt.y, pt.size * (0.6 + a * 0.5));
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.55 * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 15. Floating New-Discovery Portrait Badges
    discoveryBadges.forEach((b) => {
      const p = clamp(b.t, 0, 1);
      let x = b.sx;
      let y = b.sy;
      let sc = 1;
      if (p < 0.38) {
        const q = p / 0.38;
        sc = 0.2 + Math.sin(q * Math.PI * 0.65) * 0.9;
        y = b.sy - q * 24;
      } else {
        const q = (p - 0.38) / 0.62;
        const ease = q * q * (3 - 2 * q);
        const cx = (b.sx + b.tx) * 0.5 - 40;
        const cy = Math.min(b.sy, b.ty) - 50;
        const inv = 1 - ease;
        x = inv * inv * b.sx + 2 * inv * ease * cx + ease * ease * b.tx;
        y = inv * inv * (b.sy - 24) + 2 * inv * ease * cy + ease * ease * b.ty;
        sc = 1.05 * (1 - ease * 0.62);
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(46, 36, 88, 0.92)';
      ctx.strokeStyle = '#ffe885';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      Art.drawSleeper(ctx, b.sleeperId, b.dream, time, 0.42, 1, 1, true, true);
      ctx.restore();
    });

    // 16. Subtle Storybook Paper Grain Overlay
    Art.drawPaperGrain(ctx, W, H);

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    render();
    window.requestAnimationFrame(loop);
  }

  window.__YUME_GAME__ = {
    getState: function () {
      return {
        worldMode: worldMode,
        orbCharge: Number(orbCharge.toFixed(2)),
        skyFirstTriggeredAt: skyFirstTriggeredAt !== null ? Number(skyFirstTriggeredAt.toFixed(2)) : null,
        elapsedTime: Number(time.toFixed(2)),
        whale: {
          dream: whale.dream,
          x: Math.round(whale.x),
          y: Math.round(whale.y),
          feedCount: whale.feedCount,
        },
        sleepers: sleepers.map((s) => ({
          id: s.id,
          dream: s.dream,
          x: Math.round(s.x),
          y: Math.round(s.y),
          bx: Math.round(s.bx),
          by: Math.round(s.by),
        })),
        discoveredCount: discovered.size,
        toysCount: toys.length,
        festTimer: Number(festTimer.toFixed(2)),
      };
    },
  };

  window.addEventListener('resize', resize);
  resize();
  updateHudState();
  window.requestAnimationFrame(loop);
})();

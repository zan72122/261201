(function () {
  'use strict';

  const Audio = window.LivingRoomAudio;
  const Art = window.LivingRoomArt;

  const PETS_DEF = [
    { id: 'fish', nativeAction: 'water' },
    { id: 'bird', nativeAction: 'wing' },
    { id: 'cat', nativeAction: 'yarn' },
    { id: 'dog', nativeAction: 'ball' },
    { id: 'hamster', nativeAction: 'seed' },
  ];

  const ACTIONS_ORDER = ['ball', 'yarn', 'seed', 'wing', 'water'];
  const STORAGE_KEY = 'ohirune_living_v1';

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
  let bubbleR = 40;

  let clockPos = { x: 0, y: 0 };
  let homeSpots = {};
  let tableSurface = { x1: 0, x2: 0, y: 0 };
  let floorBounceY = 0;

  // Core simulation state
  let time = 0;
  let lastFrame = performance.now();
  let hasEverSwapped = false;
  let idleTime = 0;
  let curtainSwing = 0;
  let curtainVel = 0;
  let batCombo = 0;
  let lastBatTime = 0;

  // =========================================================================
  // ONE-CLEAR-THING-AT-A-TIME 60s SPOTLIGHT CLIMAX
  // =========================================================================
  let worldMode = 'nap'; // 'nap' | 'spotlight'
  let spotlightType = null; // 'ball' | 'yarn' | 'water' | 'wing' | 'seed'
  let spotlightTimer = 0;
  let spotlightElapsed = 0;
  let spotlightCycleIdx = 0;
  let lastUsedAction = null;
  let firstSpotlightAt = null;

  let chimeCharge = 0; // 0..3.0 brass bells on the wooden wall clock
  let pendingChimeCharge = 0;
  let naturalChimeTimer = 0;
  let windStrength = 0; // ONLY rises during 'wing' spotlight (and gently on bell ticks)
  let rainbowAlpha = 0; // ONLY rises during 'water' spotlight!

  // Dedicated single-focus Spotlight props
  let giantYarnBall = null; // { x, y, vx, vy, rot, vrot }
  const yarnRibbonPoints = [];
  let hamsterBallState = null; // { x, y, vx, vy, onFloor, targetX, seedTimer }
  let birdTarget = null; // optional tap-target when soaring in 'wing' spotlight
  let spotlightSpawnTimer = 0;

  // Persistent photo-album discoveries ("petId:action")
  const discovered = new Set();
  PETS_DEF.forEach((p) => discovered.add(p.id + ':' + p.nativeAction));
  loadProgress();

  // Live Pet Entities
  const pets = PETS_DEF.map((def, idx) => ({
    id: def.id,
    nativeAction: def.nativeAction,
    action: def.nativeAction,
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    bx: 0,
    by: 0,
    bdx: 0,
    bdy: 0,
    facingRight: def.id !== 'bird',
    bubbleScale: 1,
    squishX: 1,
    squishY: 1,
    velSX: 0,
    velSY: 0,
    excitedTimer: 0,
    bubbleHidden: false,
    seed: idx * 1.43 + 0.4,
    jumpH: 0,
    phase: idx * 1.1,
  }));

  const flyers = [];
  const chimeRipples = [];
  const toys = [];
  const splashes = [];
  const trails = [];
  const discoveryBadges = [];

  const drag = {
    active: false,
    pointerId: null,
    mode: null, // 'bubble' | 'pendingPet' | 'swipe'
    source: null,
    action: null,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    targetPet: null,
    targetBubblePet: null,
  };

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach((k) => discovered.add(k));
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

  function getPet(id) {
    for (let i = 0; i < pets.length; i++) {
      if (pets[i].id === id) return pets[i];
    }
    return pets[0];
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
    bubbleR = Math.max(33, Math.min(48, U * 0.44));

    const floorY = H * 0.60;
    floorBounceY = H * 0.88;

    if (landscape) {
      clockPos = { x: W * 0.41, y: Math.min(116, H * 0.155) };
      homeSpots = {
        fish: { x: W * 0.145, y: floorY - U * 1.92, bdx: U * 0.92, bdy: -U * 0.56 },
        cat: { x: W * 0.41, y: floorY - U * 0.46, bdx: 0, bdy: -U * 1.18 },
        bird: { x: W * 0.84, y: floorY - U * 1.66, bdx: -U * 1.02, bdy: -U * 0.52 },
        dog: { x: W * 0.31, y: H * 0.785, bdx: -U * 0.62, bdy: -U * 1.24 },
        hamster: { x: W * 0.72, y: H * 0.715, bdx: 0, bdy: -U * 1.22 },
      };
    } else {
      clockPos = { x: W * 0.40, y: H * 0.13 };
      homeSpots = {
        fish: { x: W * 0.18, y: floorY - U * 1.82, bdx: U * 0.55, bdy: -U * 0.85 },
        cat: { x: W * 0.44, y: floorY - U * 0.46, bdx: 0, bdy: -U * 1.1 },
        bird: { x: W * 0.82, y: floorY - U * 1.62, bdx: -U * 0.65, bdy: -U * 0.8 },
        dog: { x: W * 0.28, y: H * 0.80, bdx: 0, bdy: -U * 1.1 },
        hamster: { x: W * 0.72, y: H * 0.73, bdx: 0, bdy: -U * 1.1 },
      };
    }

    tableSurface = {
      x1: homeSpots.hamster.x - U * 1.25,
      x2: homeSpots.hamster.x + U * 1.25,
      y: homeSpots.hamster.y + U * 0.32,
    };

    pets.forEach((p) => {
      const hs = homeSpots[p.id];
      p.homeX = hs.x;
      p.homeY = hs.y;
      p.bdx = hs.bdx;
      p.bdy = hs.bdy;
      if (worldMode === 'nap') {
        p.x = hs.x;
        p.y = hs.y;
      }
      updatePetBubbleHome(p);
    });
  }

  function updatePetBubbleHome(p) {
    const rawX = p.x + p.bdx;
    const rawY = p.y - p.jumpH + p.bdy;
    p.bx = clamp(rawX, bubbleR + 18, W - bubbleR - 18);
    p.by = clamp(rawY, bubbleR + 22, H - bubbleR - 20);
  }

  function getBubblePos(p) {
    return {
      x: p.bx + Math.sin(time * 1.4 + p.seed) * 4,
      y: p.by + Math.cos(time * 1.8 + p.seed * 1.3) * 5,
    };
  }

  function bouncePet(p, strength) {
    const s = strength || 0.28;
    p.velSX += s * 8.5;
    p.velSY -= s * 9.5;
    p.excitedTimer = Math.max(p.excitedTimer, 1.0);
  }

  function spawnSplashPuff(x, y, kind, count) {
    const pal = Art.ACTION_PALETTES[kind] || Art.ACTION_PALETTES.ball;
    const cols = kind === 'water'
      ? ['#ffffff', '#a6e4fc', '#5bbbe6']
      : [pal.main, pal.soft, '#fffaf0'];
    for (let i = 0; i < (count || 6); i++) {
      const a = -Math.PI + Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 105;
      splashes.push({
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        r: kind === 'water' ? 2.5 + Math.random() * 3.5 : 3 + Math.random() * 3.5,
        color: cols[i % cols.length],
        life: 0,
        maxLife: 0.4 + Math.random() * 0.25,
        gravity: kind === 'water' ? 420 : 180,
      });
    }
  }

  function spawnRealToys(x, y, kind, count, speedMult, customFloorY) {
    // Keep Nap Mode serene & uncluttered (max 5 toys); Spotlight Mode shows ONLY its ONE clean toy type!
    const maxToys = worldMode === 'spotlight' ? 18 : 5;
    const mult = speedMult || 1;
    for (let i = 0; i < count; i++) {
      if (toys.length >= maxToys) toys.shift();
      const angle = -Math.PI * 0.82 + Math.random() * Math.PI * 0.64;
      const baseSpeed = kind === 'wing' || kind === 'fluff' ? 80 : 200;
      const spd = baseSpeed * mult * (0.7 + Math.random() * 0.55);
      toys.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - 10 + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * spd - (kind === 'fluff' ? 135 : 0),
        vy: Math.sin(angle) * spd - (kind === 'wing' || kind === 'fluff' ? 15 : 135 * mult),
        kind: kind,
        scale: (worldMode === 'spotlight' ? 1.05 : 0.9) + Math.random() * 0.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.5,
        seed: Math.random() * 6.28,
        life: 0,
        maxLife: worldMode === 'spotlight' ? 12 : 5.5,
        floorY: customFloorY || H * (0.84 + Math.random() * 0.07),
      });
    }
  }

  function sendChimeRipple(fromX, fromY, amount, kind) {
    if (worldMode !== 'nap' || pendingChimeCharge >= 3) return;
    pendingChimeCharge = Math.min(3, pendingChimeCharge + amount);
    if (kind) lastUsedAction = kind;
    chimeRipples.push({
      sx: fromX,
      sy: fromY,
      cx: (fromX + clockPos.x) * 0.5,
      cy: Math.min(fromY, clockPos.y) - 35,
      tx: clockPos.x,
      ty: clockPos.y + U * 0.55,
      amount: amount,
      kind: kind || 'ball',
      t: 0,
      duration: 0.52,
    });
  }

  // =========================================================================
  // START ONE CRYSTAL-CLEAR, SINGLE-FOCUS REAL-WORLD SPOTLIGHT EVENT!
  // =========================================================================
  function startSpotlightEvent(forcedType) {
    if (worldMode === 'spotlight') return;
    worldMode = 'spotlight';
    const chosen = forcedType || lastUsedAction || ACTIONS_ORDER[spotlightCycleIdx % ACTIONS_ORDER.length];
    spotlightCycleIdx++;
    spotlightType = chosen;
    spotlightTimer = 10.5;
    spotlightElapsed = 0;
    spotlightSpawnTimer = 0;
    if (firstSpotlightAt === null) firstSpotlightAt = time;

    // Clear all stray nap toys so the ONE new phenomenon has 100% razor-sharp visual clarity!
    toys.length = 0;
    giantYarnBall = null;
    yarnRibbonPoints.length = 0;
    hamsterBallState = null;
    birdTarget = null;

    Audio.playSpotlightStart(chosen);

    if (chosen === 'ball') {
      // EVENT 1: ONLY Yellow Tennis Ball Cascade across the clean sunlit oak floor!
      const dog = getPet('dog');
      bouncePet(dog, 0.4);
      for (let i = 0; i < 10; i++) {
        toys.push({
          x: W * (0.24 + i * 0.058),
          y: H * (0.14 + (i % 3) * 0.07),
          vx: (i % 2 === 0 ? 1 : -1) * (55 + (i % 4) * 32),
          vy: -40 - (i % 3) * 55,
          kind: 'ball',
          scale: 1.12,
          rot: i * 0.7,
          vrot: (i % 2 === 0 ? 1 : -1) * 4,
          seed: i,
          life: 0,
          maxLife: 15,
          floorY: H * (0.83 + (i % 4) * 0.022),
        });
      }
    } else if (chosen === 'yarn') {
      // EVENT 2: ONLY ONE Giant Crimson Yarn Ball unspooling a long vivid red wool ribbon!
      const cat = getPet('cat');
      bouncePet(cat, 0.4);
      giantYarnBall = {
        x: cat.homeX + U * 0.45,
        y: cat.homeY,
        vx: 310,
        vy: -210,
        rot: 0,
        vrot: 6,
      };
      yarnRibbonPoints.push({ x: cat.homeX - U * 0.25, y: cat.homeY + U * 0.16 });
      yarnRibbonPoints.push({ x: giantYarnBall.x, y: giantYarnBall.y + 12 });
    } else if (chosen === 'water') {
      // EVENT 3: ONLY Sunlit Water Arcs from the Glass Bowl creating ONE Real Optical Rainbow!
      const fish = getPet('fish');
      bouncePet(fish, 0.35);
      for (let i = 0; i < 7; i++) {
        toys.push({
          x: fish.homeX + 10,
          y: fish.homeY - U * 0.35,
          vx: 140 + i * 38,
          vy: -260 - (i % 3) * 55,
          kind: 'water',
          scale: 1.15,
          rot: 0,
          vrot: 0,
          seed: i,
          life: 0,
          maxLife: 8,
          floorY: H * 0.87,
        });
      }
    } else if (chosen === 'wing') {
      // EVENT 4: ONLY One Afternoon Garden Breeze opening the Curtains + ONE Soaring Budgie + Dandelion Fluff!
      const bird = getPet('bird');
      bouncePet(bird, 0.35);
      curtainVel -= 9.0;
      for (let i = 0; i < 7; i++) {
        spawnRealToys(W * (0.86 + (i % 3) * 0.03), H * (0.14 + i * 0.065), 'fluff', 1, 1.05);
      }
    } else if (chosen === 'seed') {
      // EVENT 5: ONLY the Golden Hamster hopping into its Clear Ball, rolling OFF the Oak Table onto the Floor!
      const ham = getPet('hamster');
      bouncePet(ham, 0.36);
      hamsterBallState = {
        x: ham.homeX,
        y: ham.homeY - 6,
        vx: -235,
        vy: -60,
        onFloor: false,
        targetX: W * 0.24,
        seedTimer: 0,
      };
    }

    updateHudState();
  }

  function endSpotlightToNap(silent) {
    if (worldMode === 'nap') return;
    worldMode = 'nap';
    spotlightType = null;
    chimeCharge = 0;
    pendingChimeCharge = 0;
    naturalChimeTimer = 0;
    chimeRipples.length = 0;
    giantYarnBall = null;
    yarnRibbonPoints.length = 0;
    hamsterBallState = null;
    birdTarget = null;
    toys.length = 0;
    if (!silent) Audio.playSleepBell();

    pets.forEach((p) => {
      p.jumpH = 0;
      p.facingRight = p.id !== 'bird';
      p.bubbleHidden = false;
      p.bubbleScale = 0.2;
    });
    updateHudState();
  }

  function getSwappedCount() {
    let c = 0;
    for (let i = 0; i < pets.length; i++) {
      if (pets[i].action !== pets[i].nativeAction) c++;
    }
    return c;
  }

  function updateHudState() {
    const swapped = getSwappedCount();
    Audio.setMood(swapped, worldMode === 'spotlight');
    btnReset.classList.toggle('idle-dim', swapped === 0 && worldMode === 'nap');
  }

  function applyActionToPet(pet, newAction, silentAudio) {
    pet.action = newAction;
    pet.bubbleHidden = false;
    pet.bubbleScale = 0.25;
    bouncePet(pet, 0.34);
    spawnSplashPuff(pet.x, pet.y - U * 0.1, newAction, 7);
    if (worldMode === 'nap') {
      spawnRealToys(pet.x, pet.y - U * 0.2, newAction, 2, 0.95);
    }

    const key = pet.id + ':' + newAction;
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
        petId: pet.id,
        action: newAction,
        sx: pet.x,
        sy: pet.y - U * 0.35,
        tx: rect.left + rect.width * 0.5,
        ty: rect.top + rect.height * 0.5,
        t: 0,
        duration: 1.2,
      });
    }

    if (!silentAudio) {
      Audio.playAnimalAction(newAction, isNew);
    }
    updateHudState();
  }

  function performTrueSwap(sourcePet, targetPet, dropX, dropY) {
    hasEverSwapped = true;
    const incoming = sourcePet.action;
    const returning = targetPet.action;

    sourcePet.bubbleHidden = true;
    targetPet.bubbleHidden = true;

    sendChimeRipple(targetPet.x, targetPet.y - U * 0.2, 1.0, incoming);

    flyers.push({
      sx: dropX,
      sy: dropY,
      tx: targetPet.x,
      ty: targetPet.y - U * 0.1,
      cx: (dropX + targetPet.x) * 0.5,
      cy: Math.min(dropY, targetPet.y) - 45,
      action: incoming,
      t: 0,
      duration: 0.22,
      onArrive: function () {
        applyActionToPet(targetPet, incoming, false);
      },
    });

    const tb = getBubblePos(targetPet);
    flyers.push({
      sx: tb.x,
      sy: tb.y,
      tx: sourcePet.x,
      ty: sourcePet.y - U * 0.1,
      cx: (tb.x + sourcePet.x) * 0.5,
      cy: Math.min(tb.y, sourcePet.y) - Math.max(95, U * 1.2),
      action: returning,
      t: 0,
      duration: 0.44,
      onArrive: function () {
        applyActionToPet(sourcePet, returning, true);
      },
    });
  }

  function performDoublePlayburst(petA, petB, x, y) {
    hasEverSwapped = true;
    const actA = petA.action;
    const actB = petB.action;

    petA.bubbleHidden = false;
    petB.bubbleHidden = false;
    petA.bubbleScale = 0.35;
    petB.bubbleScale = 0.35;

    Audio.playAnimalAction(actA, false);
    sendChimeRipple(x, y, 1.5, actA);
    spawnSplashPuff(x, y, actA, 9);
    spawnRealToys(x, y, actA, 3, 1.15);
    bouncePet(petA, 0.3);
    bouncePet(petB, 0.3);
  }

  function resetAll() {
    if (worldMode === 'spotlight') {
      endSpotlightToNap(false);
    } else {
      Audio.playSleepBell();
    }
    btnReset.classList.remove('pulse');
    void btnReset.offsetWidth;
    btnReset.classList.add('pulse');

    chimeCharge = 0;
    pendingChimeCharge = 0;
    naturalChimeTimer = 0;
    chimeRipples.length = 0;

    pets.forEach((p, idx) => {
      if (p.action !== p.nativeAction) {
        const curPos = getBubblePos(p);
        p.bubbleHidden = true;
        flyers.push({
          sx: curPos.x,
          sy: curPos.y,
          tx: p.homeX,
          ty: p.homeY,
          cx: (curPos.x + p.homeX) * 0.5,
          cy: Math.min(curPos.y, p.homeY) - 55,
          action: p.nativeAction,
          t: 0,
          duration: 0.25 + idx * 0.04,
          onArrive: function () {
            p.action = p.nativeAction;
            p.bubbleHidden = false;
            p.bubbleScale = 0.35;
            bouncePet(p, 0.2);
            updateHudState();
          },
        });
      } else {
        bouncePet(p, 0.14);
      }
    });
    updateHudState();
  }

  function batToyAt(px, py, swipeVX, swipeVY) {
    // Also check Giant Yarn Ball during 'yarn' spotlight!
    if (worldMode === 'spotlight' && spotlightType === 'yarn' && giantYarnBall) {
      if (dist(px, py, giantYarnBall.x, giantYarnBall.y) <= 64) {
        const vx = Math.abs(swipeVX) > 30 ? clamp(swipeVX * 1.4, -520, 520) : (giantYarnBall.x > W * 0.5 ? -360 : 360);
        giantYarnBall.vx = vx;
        giantYarnBall.vy = -340;
        giantYarnBall.vrot = vx * 0.025;
        Audio.playToyBat(batCombo++, 'yarn');
        spawnSplashPuff(giantYarnBall.x, giantYarnBall.y, 'yarn', 7);
        spotlightTimer = Math.min(13, spotlightTimer + 1.5);
        return true;
      }
    }

    for (let i = toys.length - 1; i >= 0; i--) {
      const toy = toys[i];
      if (dist(px, py, toy.x, toy.y) <= 48 * toy.scale) {
        if (time - lastBatTime > 2.2) batCombo = 0;
        lastBatTime = time;
        Audio.playToyBat(batCombo++, toy.kind);

        if (toy.kind === 'water' || toy.kind === 'fluff') {
          spawnSplashPuff(toy.x, toy.y, toy.kind, 7);
          if (worldMode === 'nap') sendChimeRipple(toy.x, toy.y, 0.25, toy.kind);
          toys.splice(i, 1);
        } else {
          const vx = Math.abs(swipeVX) > 30 ? clamp(swipeVX * 1.4, -520, 520) : (Math.random() - 0.5) * 360;
          const vy = Math.abs(swipeVY) > 30 ? clamp(swipeVY * 1.2 - 190, -560, -150) : -340 - Math.random() * 140;
          toy.vx = vx;
          toy.vy = vy;
          toy.vrot = vx * 0.025;
          toy.life = Math.max(0, toy.life - 2.5);
          spawnSplashPuff(toy.x, toy.y, toy.kind, 5);
          if (worldMode === 'nap') sendChimeRipple(toy.x, toy.y, 0.25, toy.kind);
        }
        return true;
      }
    }
    return false;
  }

  // =========================================================================
  // POINTER INPUT (Simple, Forgiving, Responsive in Both Nap & Spotlight!)
  // =========================================================================
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function findBubbleHit(px, py) {
    if (worldMode !== 'nap') return null;
    let best = null;
    let bestD = bubbleR * 1.45;
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (p.bubbleHidden) continue;
      const bp = getBubblePos(p);
      const d = dist(px, py, bp.x, bp.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function findPetHit(px, py) {
    let best = null;
    let bestD = U * 0.96;
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      const d = dist(px, py, p.x, p.y - p.jumpH);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function updateDragTargets() {
    drag.targetPet = null;
    drag.targetBubblePet = null;
    if (drag.mode !== 'bubble' || !drag.source) return;

    let bestB = null;
    let bestBD = bubbleR * 1.5;
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (p === drag.source || p.bubbleHidden) continue;
      const bp = getBubblePos(p);
      const d = dist(drag.x, drag.y, bp.x, bp.y);
      if (d < bestBD) {
        bestBD = d;
        bestB = p;
      }
    }
    if (bestB) {
      drag.targetBubblePet = bestB;
      return;
    }

    let bestP = null;
    let bestPD = U * 1.48;
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      if (p === drag.source) continue;
      const d = dist(drag.x, drag.y, p.x, p.y - p.jumpH);
      if (d < bestPD) {
        bestPD = d;
        bestP = p;
      }
    }
    drag.targetPet = bestP;
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!albumOverlay.classList.contains('hidden')) return;
    e.preventDefault();
    Audio.unlock();
    idleTime = 0;

    const pt = getCanvasPos(e);

    // Direct interactive play during the ONE Spotlight Event!
    if (worldMode === 'spotlight') {
      if (batToyAt(pt.x, pt.y, 0, -320)) {
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
        return;
      }
      if (spotlightType === 'seed' && hamsterBallState) {
        hamsterBallState.targetX = clamp(pt.x, W * 0.14, W * 0.86);
        hamsterBallState.vx = (hamsterBallState.targetX >= hamsterBallState.x ? 1 : -1) * 320;
        Audio.playAnimalAction('seed', false);
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
      } else if (spotlightType === 'wing') {
        birdTarget = { x: clamp(pt.x, W * 0.14, W * 0.86), y: clamp(pt.y, H * 0.15, H * 0.52) };
        Audio.playAnimalAction('wing', false);
        spawnRealToys(birdTarget.x, birdTarget.y, 'wing', 1, 0.9);
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
      } else if (spotlightType === 'water') {
        const fish = getPet('fish');
        bouncePet(fish, 0.34);
        Audio.playAnimalAction('water', false);
        for (let i = 0; i < 4; i++) {
          toys.push({
            x: fish.homeX + 10,
            y: fish.homeY - U * 0.32,
            vx: 150 + i * 48,
            vy: -270 - i * 35,
            kind: 'water',
            scale: 1.15,
            rot: 0,
            vrot: 0,
            seed: i,
            life: 0,
            maxLife: 7,
            floorY: H * 0.87,
          });
        }
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
      } else if (spotlightType === 'ball') {
        const dog = getPet('dog');
        bouncePet(dog, 0.35);
        Audio.playAnimalAction('ball', false);
        spawnRealToys(pt.x, Math.min(pt.y, H * 0.5), 'ball', 2, 1.1);
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
      } else if (spotlightType === 'yarn' && giantYarnBall) {
        giantYarnBall.vx = (pt.x >= giantYarnBall.x ? 1 : -1) * 340;
        giantYarnBall.vy = -310;
        Audio.playAnimalAction('yarn', false);
        spotlightTimer = Math.min(13, spotlightTimer + 1.0);
      }
      // Also enable swipe batting across the room during spotlight!
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.mode = 'swipe';
      drag.x = pt.x;
      drag.y = pt.y;
      drag.prevX = pt.x;
      drag.prevY = pt.y;
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    // NAP MODE INTERACTIONS
    if (dist(pt.x, pt.y, clockPos.x, clockPos.y + U * 0.25) <= U * 0.85) {
      Audio.playBellChime(Math.min(3, Math.floor(chimeCharge) + 1));
      sendChimeRipple(pt.x, pt.y, 0.65, lastUsedAction || 'ball');
      return;
    }

    const directBubble = findBubbleHit(pt.x, pt.y);
    if (!directBubble && batToyAt(pt.x, pt.y, 0, -280)) {
      return;
    }

    if (drag.active) return;

    if (directBubble) {
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.mode = 'bubble';
      drag.source = directBubble;
      drag.action = directBubble.action;
      drag.startX = pt.x;
      drag.startY = pt.y;
      drag.x = pt.x;
      drag.y = pt.y;
      drag.prevX = pt.x;
      drag.prevY = pt.y;
      directBubble.bubbleHidden = true;
      bouncePet(directBubble, 0.14);
      Audio.playGrab();
      canvas.setPointerCapture(e.pointerId);
      updateDragTargets();
      return;
    }

    const petHit = findPetHit(pt.x, pt.y);
    if (petHit) {
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.mode = 'pendingPet';
      drag.source = petHit;
      drag.action = petHit.action;
      drag.startX = pt.x;
      drag.startY = pt.y;
      drag.x = pt.x;
      drag.y = pt.y;
      drag.prevX = pt.x;
      drag.prevY = pt.y;
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.mode = 'swipe';
    drag.startX = pt.x;
    drag.startY = pt.y;
    drag.x = pt.x;
    drag.y = pt.y;
    drag.prevX = pt.x;
    drag.prevY = pt.y;
    if (pt.x > W * 0.56 && pt.y < H * 0.62) {
      curtainVel -= 4.2;
      Audio.playCurtainBreeze();
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    idleTime = 0;

    const pt = getCanvasPos(e);
    const vx = (pt.x - drag.prevX) * 28;
    const vy = (pt.y - drag.prevY) * 28;
    drag.prevX = drag.x;
    drag.prevY = drag.y;
    drag.x = pt.x;
    drag.y = pt.y;

    if (drag.mode === 'pendingPet' && drag.source) {
      if (dist(pt.x, pt.y, drag.startX, drag.startY) > 18 && !drag.source.bubbleHidden) {
        drag.mode = 'bubble';
        drag.source.bubbleHidden = true;
        Audio.playGrab();
      }
    }

    if (drag.mode === 'bubble') {
      updateDragTargets();
      if (Math.random() < 0.5) {
        trails.push({
          x: pt.x + (Math.random() - 0.5) * 10,
          y: pt.y + (Math.random() - 0.5) * 10,
          r: 4 + Math.random() * 3.5,
          color: 'rgba(255, 252, 242, 0.85)',
          life: 0,
          maxLife: 0.32,
        });
      }
    } else if (drag.mode === 'swipe') {
      batToyAt(pt.x, pt.y, vx, vy);
    }
  });

  function finishDrag(e) {
    if (!drag.active || (e && e.pointerId !== drag.pointerId)) return;

    if (drag.mode === 'pendingPet' && drag.source) {
      const p = drag.source;
      bouncePet(p, 0.34);
      Audio.playAnimalAction(p.action, false);
      spawnSplashPuff(p.x, p.y - 8, p.action, 7);
      spawnRealToys(p.x, p.y - U * 0.25, p.action, 2, 0.95);
      sendChimeRipple(p.x, p.y - U * 0.25, 0.35, p.action);
    } else if (drag.mode === 'bubble' && drag.source) {
      const src = drag.source;
      if (drag.targetBubblePet) {
        performDoublePlayburst(src, drag.targetBubblePet, drag.x, drag.y);
      } else if (drag.targetPet) {
        performTrueSwap(src, drag.targetPet, drag.x, drag.y);
      } else {
        const home = getBubblePos(src);
        const droppedOnSelf = dist(drag.x, drag.y, src.x, src.y) < U * 1.05;
        if (droppedOnSelf) {
          Audio.playAnimalAction(src.action, false);
          bouncePet(src, 0.25);
          spawnRealToys(src.x, src.y - U * 0.25, src.action, 1, 0.95);
          sendChimeRipple(src.x, src.y - U * 0.25, 0.35, src.action);
        } else {
          Audio.playDropBack();
        }
        flyers.push({
          sx: drag.x,
          sy: drag.y,
          tx: home.x,
          ty: home.y,
          cx: (drag.x + home.x) * 0.5,
          cy: Math.min(drag.y, home.y) - 28,
          action: src.action,
          t: 0,
          duration: 0.22,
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
    drag.action = null;
    drag.targetPet = null;
    drag.targetBubblePet = null;
  }

  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', finishDrag);

  // =========================================================================
  // PURE-VISUAL SCRAPBOOK ALBUM MODAL (Zero Text!)
  // =========================================================================
  function openAlbum() {
    Audio.unlock();
    Audio.playGrab();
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
    PETS_DEF.forEach((p) => {
      ACTIONS_ORDER.forEach((a) => {
        if (a !== p.nativeAction) hybridKeys.push(p.id + ':' + a);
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
        g.fillStyle = '#f2be4c';
        g.beginPath();
        g.arc(cw * 0.5, ch * 0.5, 26, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#f2be4c';
        g.lineWidth = 6;
        g.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          g.beginPath();
          g.moveTo(cw * 0.5 + Math.cos(a) * 34, ch * 0.5 + Math.sin(a) * 34);
          g.lineTo(cw * 0.5 + Math.cos(a) * 44, ch * 0.5 + Math.sin(a) * 44);
          g.stroke();
        }
      })
    );
    albumGrid.appendChild(corner);

    ACTIONS_ORDER.forEach((act) => {
      const cell = document.createElement('div');
      cell.className = 'album-cell album-header-cell';
      cell.appendChild(
        renderMiniCanvas((g, cw, ch) => {
          Art.drawThoughtBubble(g, cw * 0.5, ch * 0.5, 48, act, 0.8, false, 0);
        })
      );
      albumGrid.appendChild(cell);
    });

    PETS_DEF.forEach((pDef) => {
      const rowHead = document.createElement('div');
      rowHead.className = 'album-cell album-header-cell';
      rowHead.appendChild(
        renderMiniCanvas((g, cw, ch) => {
          g.save();
          g.translate(cw * 0.5, ch * 0.54);
          Art.drawPet(g, pDef.id, pDef.nativeAction, 0.8, 0.96, { awake: false, isPortrait: true });
          g.restore();
        })
      );
      albumGrid.appendChild(rowHead);

      ACTIONS_ORDER.forEach((act) => {
        const key = pDef.id + ':' + act;
        const isKnown = discovered.has(key);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'album-cell album-item' + (isKnown ? ' discovered' : '');

        cell.appendChild(
          renderMiniCanvas((g, cw, ch) => {
            if (isKnown) {
              g.save();
              g.translate(cw * 0.5, ch * 0.55);
              Art.drawPet(g, pDef.id, act, 1.0, 0.92, { awake: true, excited: true, isPortrait: true });
              g.restore();
            } else {
              g.save();
              g.translate(cw * 0.5, ch * 0.54);
              g.fillStyle = 'rgba(155, 118, 82, 0.18)';
              g.beginPath();
              g.ellipse(0, 8, 22, 17, 0, 0, Math.PI * 2);
              g.arc(-20, -14, 9, 0, Math.PI * 2);
              g.arc(-7, -23, 9.5, 0, Math.PI * 2);
              g.arc(8, -23, 9.5, 0, Math.PI * 2);
              g.arc(21, -14, 9, 0, Math.PI * 2);
              g.fill();
              g.restore();
            }
          })
        );

        cell.addEventListener('click', function () {
          if (!isKnown) {
            Audio.playDropBack();
            return;
          }
          Audio.playAnimalAction(act, false);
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
    resetAll();
  });

  btnSound.addEventListener('click', function () {
    Audio.unlock();
    const nextMuted = !Audio.muted;
    Audio.setMuted(nextMuted);
    iconSoundOn.classList.toggle('hidden', nextMuted);
    iconSoundOff.classList.toggle('hidden', !nextMuted);
    if (!nextMuted) Audio.playGrab();
  });

  // =========================================================================
  // REAL-PHYSICS SIMULATION & RENDER LOOP
  // =========================================================================
  function update(dt) {
    time += dt;
    if (!drag.active) idleTime += dt;

    // 1. Natural Afternoon Wall-Clock Fallback (Guarantees Spotlight Event within ~32s passively!)
    if (worldMode === 'nap' && albumOverlay.classList.contains('hidden')) {
      naturalChimeTimer += dt;
      if (naturalChimeTimer >= 10.5 && pendingChimeCharge < 3) {
        naturalChimeTimer = 0;
        const p = pets[Math.floor(time) % pets.length];
        bouncePet(p, 0.15);
        sendChimeRipple(p.x, p.y - U * 0.25, 1.0, null);
      }
    }

    // 2. Chime Ripples flying to the Wooden Wall Clock
    for (let i = chimeRipples.length - 1; i >= 0; i--) {
      const cr = chimeRipples[i];
      cr.t += dt / cr.duration;
      const u = clamp(cr.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * cr.sx + 2 * inv * u * cr.cx + u * u * cr.tx;
      const y = inv * inv * cr.sy + 2 * inv * u * cr.cy + u * u * cr.ty;
      if (Math.random() < 0.6) {
        trails.push({ x: x, y: y, r: 4, color: 'rgba(246, 206, 98, 0.85)', life: 0, maxLife: 0.34 });
      }
      if (cr.t >= 1) {
        chimeRipples.splice(i, 1);
        if (worldMode === 'nap') {
          const prev = Math.floor(chimeCharge + 0.001);
          chimeCharge = Math.min(3, chimeCharge + cr.amount);
          const next = Math.floor(chimeCharge + 0.001);
          if (next > prev && next < 3) {
            Audio.playBellChime(next);
          }
          if (chimeCharge >= 3) {
            startSpotlightEvent();
          }
        }
      }
    }

    // 3. Wind (ONLY strong during 'wing' spotlight!) & Rainbow (ONLY visible during 'water' spotlight!)
    const targetWind = worldMode === 'spotlight' && spotlightType === 'wing' ? 1 : 0;
    windStrength += (targetWind - windStrength) * Math.min(1, dt * 2.6);

    const targetRainbow = worldMode === 'spotlight' && spotlightType === 'water' ? 1 : 0;
    rainbowAlpha += (targetRainbow - rainbowAlpha) * Math.min(1, dt * 1.8);

    const kC = 16;
    const dampC = 4.2;
    curtainVel += (-kC * curtainSwing - dampC * curtainVel) * dt;
    curtainSwing += curtainVel * dt;

    // Ensure all non-hero pets stay calmly grounded in their home spots during Spotlight!
    const activeHeroId =
      spotlightType === 'ball'
        ? 'dog'
        : spotlightType === 'yarn'
        ? 'cat'
        : spotlightType === 'water'
        ? 'fish'
        : spotlightType === 'wing'
        ? 'bird'
        : spotlightType === 'seed'
        ? 'hamster'
        : null;

    if (worldMode === 'spotlight') {
      pets.forEach((p) => {
        if (p.id !== activeHeroId) {
          p.x += (p.homeX - p.x) * Math.min(1, dt * 6);
          p.y += (p.homeY - p.y) * Math.min(1, dt * 6);
          p.jumpH *= Math.pow(0.04, dt);
        }
      });
    }

    // 4. ONE Single-Focus Spotlight Update (ONLY the hero moves; other 4 stay calm!)
    if (worldMode === 'spotlight') {
      spotlightElapsed += dt;
      spotlightTimer -= dt;
      spotlightSpawnTimer += dt;

      if (spotlightType === 'ball') {
        const dog = getPet('dog');
        const prevX = dog.x;
        const targetX = W * 0.45 + Math.sin(spotlightElapsed * 2.2) * (W * 0.16);
        dog.x += (targetX - dog.x) * Math.min(1, dt * 5);
        dog.y = H * 0.80;
        dog.jumpH = Math.abs(Math.sin(spotlightElapsed * 6.5)) * 32;
        dog.facingRight = dog.x >= prevX;
      } else if (spotlightType === 'yarn' && giantYarnBall) {
        // Giant red yarn ball rolls & bounces across the room unspooling ONE crisp red wool ribbon!
        const b = giantYarnBall;
        const prevY = b.y;
        b.vy += 600 * dt;
        b.vx *= Math.pow(0.95, dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vrot * dt;

        // Bounce off oak table or hardwood floor
        if (b.vy > 0 && b.x > tableSurface.x1 && b.x < tableSurface.x2 && prevY <= tableSurface.y - 22 && b.y >= tableSurface.y - 22) {
          b.y = tableSurface.y - 22;
          if (b.vy > 70) Audio.playToyBounce('yarn', 0.7);
          b.vy = -b.vy * 0.52;
        }
        if (b.y >= floorBounceY - 10) {
          b.y = floorBounceY - 10;
          if (b.vy > 70) Audio.playToyBounce('yarn', 0.7);
          b.vy = Math.abs(b.vy) > 55 ? -b.vy * 0.52 : 0;
          b.vrot = b.vx * 0.03;
        }
        if (b.x < W * 0.12) {
          b.x = W * 0.12;
          b.vx = Math.abs(b.vx) * 0.85 + 120;
          b.vy = -190;
        } else if (b.x > W * 0.88) {
          b.x = W * 0.88;
          b.vx = -Math.abs(b.vx) * 0.85 - 120;
          b.vy = -190;
        }
        // Keep playful momentum going gently
        if (Math.abs(b.vx) < 70 && b.y >= floorBounceY - 12) {
          b.vx = (b.x > W * 0.5 ? -1 : 1) * 260;
          b.vy = -170;
        }

        // Record smooth continuous wool ribbon points!
        const lastPt = yarnRibbonPoints[yarnRibbonPoints.length - 1];
        if (!lastPt || dist(b.x, b.y + 14, lastPt.x, lastPt.y) > 14) {
          yarnRibbonPoints.push({ x: b.x, y: b.y + 14 });
          if (yarnRibbonPoints.length > 75) yarnRibbonPoints.shift();
        }

        // Cat playfully trots toward the giant rolling yarn ball!
        const cat = getPet('cat');
        const prevX = cat.x;
        const followX = clamp(b.x - (b.vx >= 0 ? U * 0.95 : -U * 0.95), W * 0.22, W * 0.76);
        cat.x += (followX - cat.x) * Math.min(1, dt * 3.2);
        cat.y += (H * 0.79 - cat.y) * Math.min(1, dt * 2.8);
        cat.jumpH = Math.abs(Math.sin(spotlightElapsed * 5.2)) * 28;
        cat.facingRight = b.x >= cat.x;
        if (Math.abs(cat.x - prevX) < 0.01) cat.facingRight = b.x >= cat.x;
      } else if (spotlightType === 'water') {
        if (spotlightSpawnTimer >= 1.1) {
          spotlightSpawnTimer = 0;
          const fish = getPet('fish');
          for (let i = 0; i < 3; i++) {
            toys.push({
              x: fish.homeX + 10,
              y: fish.homeY - U * 0.34,
              vx: 155 + i * 55,
              vy: -260 - i * 35,
              kind: 'water',
              scale: 1.15,
              rot: 0,
              vrot: 0,
              seed: i,
              life: 0,
              maxLife: 7,
              floorY: H * 0.87,
            });
          }
        }
      } else if (spotlightType === 'wing') {
        const bird = getPet('bird');
        const prevX = bird.x;
        const tx = birdTarget ? birdTarget.x : W * 0.50 + Math.sin(spotlightElapsed * 1.35) * (W * 0.30);
        const ty = birdTarget ? birdTarget.y : H * 0.24 + Math.sin(spotlightElapsed * 2.7) * (H * 0.08);
        bird.x += (tx - bird.x) * Math.min(1, dt * 3.2);
        bird.y += (ty - bird.y) * Math.min(1, dt * 3.2);
        bird.facingRight = bird.x >= prevX;
        if (birdTarget && dist(bird.x, bird.y, birdTarget.x, birdTarget.y) < 28) {
          birdTarget = null;
        }
        if (spotlightSpawnTimer >= 1.15) {
          spotlightSpawnTimer = 0;
          spawnRealToys(W * 0.90, H * (0.14 + Math.random() * 0.34), 'fluff', 2, 1.0);
        }
      } else if (spotlightType === 'seed' && hamsterBallState) {
        const hb = hamsterBallState;
        const ham = getPet('hamster');
        // Real gravity drop off the oak low table onto the hardwood floor!
        if (!hb.onFloor) {
          hb.x += hb.vx * dt;
          // Still on table top?
          if (hb.x > tableSurface.x1 - 8 && hb.x < tableSurface.x2 + 8 && hb.y <= tableSurface.y - 26) {
            hb.y = tableSurface.y - 26;
          } else {
            hb.vy += 820 * dt;
            hb.y += hb.vy * dt;
            if (hb.y >= floorBounceY - 18) {
              hb.y = floorBounceY - 18;
              hb.onFloor = true;
              hb.vy = 0;
              Audio.playToyBounce('ball', 0.8);
              spawnSplashPuff(hb.x, hb.y + 18, 'seed', 7);
            }
          }
        } else {
          // Smooth rolling run across the entire wide hardwood floor!
          hb.x += hb.vx * dt;
          hb.y = floorBounceY - 18;
          if (hb.x < W * 0.15) {
            hb.x = W * 0.15;
            hb.vx = Math.abs(hb.vx);
            Audio.playToyBounce('seed', 0.6);
          } else if (hb.x > W * 0.85) {
            hb.x = W * 0.85;
            hb.vx = -Math.abs(hb.vx);
            Audio.playToyBounce('seed', 0.6);
          }
          hb.seedTimer += dt;
          if (hb.seedTimer >= 0.42) {
            hb.seedTimer = 0;
            spawnRealToys(hb.x, hb.y, 'seed', 1, 0.55, floorBounceY + 2);
          }
        }
        ham.x = hb.x;
        ham.y = hb.y;
        ham.jumpH = 0;
        ham.facingRight = hb.vx >= 0;
      }

      if (spotlightTimer <= 0) {
        endSpotlightToNap(false);
      }
    } else {
      // Smooth calm return to home nap positions
      pets.forEach((p) => {
        p.x += (p.homeX - p.x) * Math.min(1, dt * 4.5);
        p.y += (p.homeY - p.y) * Math.min(1, dt * 4.5);
        p.jumpH *= Math.pow(0.05, dt);
        updatePetBubbleHome(p);
      });
    }

    // 5. Pet Squash-and-Stretch Springs
    pets.forEach((p) => {
      const k = 150;
      const damp = 10.5;
      p.velSX += (-k * (p.squishX - 1) - damp * p.velSX) * dt;
      p.velSY += (-k * (p.squishY - 1) - damp * p.velSY) * dt;
      p.squishX += p.velSX * dt;
      p.squishY += p.velSY * dt;
      if (p.excitedTimer > 0) p.excitedTimer = Math.max(0, p.excitedTimer - dt);
      if (p.bubbleScale < 1) p.bubbleScale = Math.min(1, p.bubbleScale + dt * 3.4);
    });

    // 6. Flying Swap Bubbles
    for (let i = flyers.length - 1; i >= 0; i--) {
      const fl = flyers[i];
      fl.t += dt / fl.duration;
      if (fl.t >= 1) {
        const cb = fl.onArrive;
        flyers.splice(i, 1);
        if (cb) cb();
      }
    }

    // 7. REAL 2D TOY PHYSICS
    for (let i = toys.length - 1; i >= 0; i--) {
      const toy = toys[i];
      toy.life += dt;
      if (toy.life >= toy.maxLife) {
        toys.splice(i, 1);
        continue;
      }
      const prevY = toy.y;
      const isFloaty = toy.kind === 'wing' || toy.kind === 'fluff';

      if (isFloaty) {
        toy.vy += 75 * dt;
        toy.vy = Math.min(toy.vy, 52);
        toy.vx += (-windStrength * 95 - toy.vx * 1.4) * dt;
        toy.x += (toy.vx + Math.sin(time * 3.0 + toy.seed) * 28) * dt;
        toy.y += toy.vy * dt;
        toy.rot = Math.sin(time * 2.6 + toy.seed) * 0.4;
      } else {
        const grav = toy.kind === 'ball' ? 720 : toy.kind === 'water' ? 760 : 620;
        const rest = toy.kind === 'ball' ? 0.78 : toy.kind === 'yarn' ? 0.45 : 0.52;
        toy.vy += grav * dt;
        toy.vx *= Math.pow(0.93, dt);
        toy.x += toy.vx * dt;
        toy.y += toy.vy * dt;
        toy.rot += toy.vrot * dt;

        // Oak Low Table top bounce
        if (
          toy.vy > 0 &&
          toy.x > tableSurface.x1 &&
          toy.x < tableSurface.x2 &&
          prevY <= tableSurface.y - 10 &&
          toy.y >= tableSurface.y - 10
        ) {
          toy.y = tableSurface.y - 10;
          if (toy.kind === 'water') {
            Audio.playToyBounce('water', 0.6);
            spawnSplashPuff(toy.x, toy.y, 'water', 5);
            toys.splice(i, 1);
            continue;
          }
          if (toy.vy > 75) Audio.playToyBounce(toy.kind, toy.vy / 450);
          toy.vy = -toy.vy * rest;
          toy.vx *= 0.86;
          toy.vrot = toy.vx * 0.03;
        }

        // Hardwood floor bounce
        if (toy.y >= toy.floorY) {
          toy.y = toy.floorY;
          if (toy.kind === 'water') {
            Audio.playToyBounce('water', 0.7);
            spawnSplashPuff(toy.x, toy.y, 'water', 6);
            toys.splice(i, 1);
            continue;
          }
          if (toy.vy > 85) Audio.playToyBounce(toy.kind, toy.vy / 480);
          toy.vy = Math.abs(toy.vy) > 55 ? -toy.vy * rest : 0;
          toy.vx *= 0.86;
          toy.vrot = toy.vx * 0.035;
        }
      }

      if (toy.x < 28) {
        toy.x = 28;
        toy.vx = Math.abs(toy.vx) * 0.75;
      } else if (toy.x > W - 28) {
        toy.x = W - 28;
        toy.vx = -Math.abs(toy.vx) * 0.75;
      }
      if (toy.y < 32) {
        toy.y = 32;
        toy.vy = Math.abs(toy.vy) * 0.5;
      }
      if (isFloaty && toy.y > toy.floorY) {
        toy.y = toy.floorY;
        toy.vy = 0;
        toy.vx *= 0.9;
      }
    }

    // 8. Splashes, Trails & Discovery Badges
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        splashes.splice(i, 1);
        continue;
      }
      sp.vy += sp.gravity * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) trails.splice(i, 1);
    }

    for (let i = discoveryBadges.length - 1; i >= 0; i--) {
      const b = discoveryBadges[i];
      b.t += dt / b.duration;
      if (b.t >= 1) discoveryBadges.splice(i, 1);
    }
  }

  function drawThoughtDots(ctx, p, bx, by) {
    const startY = p.y - p.jumpH - U * 0.25;
    for (let i = 1; i <= 2; i++) {
      const f = i * 0.31;
      const dx = p.x + (bx - p.x) * f;
      const dy = startY + (by - startY) * f;
      const r = (3.8 + i * 2.4) * p.bubbleScale;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      ctx.strokeStyle = 'rgba(138, 108, 76, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFirstTimeHint(ctx) {
    if (hasEverSwapped || drag.active || idleTime < 2.2 || worldMode !== 'nap') return;
    const dog = pets[3];
    const cat = pets[2];
    if (!dog || !cat || dog.bubbleHidden) return;

    const cycle = (idleTime - 2.2) % 4.4;
    if (cycle > 2.6) return;

    const p = clamp(cycle / 2.0, 0, 1);
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const start = getBubblePos(dog);
    const endX = cat.x;
    const endY = cat.y - U * 0.1;
    const midX = (start.x + endX) * 0.5;
    const midY = Math.min(start.y, endY) - U * 0.55;

    const inv = 1 - ease;
    const hx = inv * inv * start.x + 2 * inv * ease * midX + ease * ease * endX;
    const hy = inv * inv * start.y + 2 * inv * ease * midY + ease * ease * endY;
    const alpha = cycle < 0.3 ? cycle / 0.3 : cycle > 2.1 ? Math.max(0, (2.6 - cycle) / 0.5) : 1;

    ctx.save();
    ctx.globalAlpha = alpha * 0.78;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 10]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#fff9d6';
    ctx.strokeStyle = '#c48636';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.scale(DPR, DPR);

    const isHamsterBallOut = worldMode === 'spotlight' && spotlightType === 'seed';

    // 1. Real Sunlit Living Room (calm stage!)
    Art.drawLivingRoom(ctx, W, H, time, {
      unit: U,
      windStrength: windStrength,
      curtainSwing: curtainSwing,
      clockPos: clockPos,
      chimeCharge: chimeCharge,
      zoomiesActive: worldMode === 'spotlight',
      hamsterInBall: isHamsterBallOut,
      spots: {
        fish: homeSpots.fish,
        cat: homeSpots.cat,
        dog: homeSpots.dog,
        hamster: homeSpots.hamster,
      },
      homeSpots: homeSpots,
    });

    // 2. Real Optical Sunlit Rainbow (ONLY during 'water' spotlight!)
    if (rainbowAlpha > 0.01) {
      Art.drawRealRainbow(ctx, W, H, rainbowAlpha, time);
    }

    // 3. Continuous Unraveling Red Wool Yarn Ribbon (ONLY during 'yarn' spotlight!)
    if (worldMode === 'spotlight' && spotlightType === 'yarn' && yarnRibbonPoints.length > 1) {
      Art.drawYarnRibbon(ctx, yarnRibbonPoints);
    }

    // 4. Dynamic Cast Shadows under every Pet & Toy
    pets.forEach((p) => {
      if (p.id === 'fish') {
        Art.drawToyShadow(ctx, p.x, p.y + U * 0.48, 0, U * 0.52);
      } else if (p.id === 'bird') {
        if (worldMode === 'spotlight' && spotlightType === 'wing') {
          Art.drawToyShadow(ctx, p.x, H * 0.75, Math.max(40, H * 0.75 - p.y), U * 0.42);
        }
      } else {
        const groundY = p.id === 'hamster' && isHamsterBallOut ? floorBounceY + 12 : p.y + U * 0.30;
        const lift = p.id === 'hamster' && isHamsterBallOut ? Math.max(0, groundY - (p.y + 22)) : p.jumpH;
        Art.drawToyShadow(ctx, p.x, groundY, lift, p.id === 'hamster' ? U * 0.42 : U * 0.54);
      }
    });

    toys.forEach((toy) => {
      if (toy.kind === 'fluff') return;
      const groundY =
        toy.x > tableSurface.x1 && toy.x < tableSurface.x2 && toy.y <= tableSurface.y + 4
          ? tableSurface.y
          : toy.floorY + 12;
      Art.drawToyShadow(ctx, toy.x, groundY, Math.max(0, groundY - toy.y), 15 * toy.scale);
    });

    if (giantYarnBall) {
      const gy = giantYarnBall.x > tableSurface.x1 && giantYarnBall.x < tableSurface.x2 && giantYarnBall.y <= tableSurface.y
        ? tableSurface.y
        : floorBounceY + 12;
      Art.drawToyShadow(ctx, giantYarnBall.x, gy, Math.max(0, gy - giantYarnBall.y), 28);
    }

    // 5. All 5 Real Living-Room Pets (During Spotlight, ONLY the hero moves; other 4 watch calmly!)
    const petScale = U / 84;
    const heroId =
      spotlightType === 'ball'
        ? 'dog'
        : spotlightType === 'yarn'
        ? 'cat'
        : spotlightType === 'water'
        ? 'fish'
        : spotlightType === 'wing'
        ? 'bird'
        : spotlightType === 'seed'
        ? 'hamster'
        : null;

    pets.forEach((p) => {
      const py = p.y - p.jumpH;
      const isHero = worldMode === 'spotlight' && p.id === heroId;
      const isWatching = worldMode === 'spotlight';

      if (drag.active && drag.mode === 'bubble' && p !== drag.source) {
        const isLocked = drag.targetPet === p;
        const pulse = 0.5 + 0.5 * Math.sin(time * (isLocked ? 8 : 4));
        const ringR = U * (isLocked ? 1.02 + pulse * 0.08 : 0.85 + pulse * 0.04);
        ctx.save();
        ctx.strokeStyle = isLocked ? '#e88b3a' : 'rgba(255, 250, 238, 0.85)';
        ctx.lineWidth = isLocked ? 5 : 2.8;
        ctx.setLineDash(isLocked ? [] : [8, 8]);
        ctx.beginPath();
        ctx.arc(p.x, py, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, py);
      Art.drawPet(ctx, p.id, isHero ? spotlightType : p.action, time + p.seed, petScale, {
        awake: isWatching,
        excited: p.excitedTimer > 0 || isHero,
        facingRight: p.facingRight,
        squishX: p.squishX,
        squishY: p.squishY,
        inBall: p.id === 'hamster' && isHamsterBallOut,
        flying: isHero && spotlightType === 'wing',
        leaping: isHero && spotlightType === 'water',
        isPortrait: !isHero && worldMode === 'spotlight',
      });
      ctx.restore();
    });

    // 6. Real Physical Toys & Giant Unraveling Yarn Ball
    toys.forEach((toy) => {
      const fadeIn = Math.min(1, toy.life / 0.16);
      const fadeOut = Math.min(1, (toy.maxLife - toy.life) / 0.8);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
      Art.drawRealToy(ctx, toy);
      ctx.restore();
    });

    if (giantYarnBall) {
      Art.drawYarnBall(ctx, giantYarnBall.x, giantYarnBall.y, 28, giantYarnBall.rot);
    }

    // 7. Thought/Nap Bubbles (Hidden cleanly during the ONE Spotlight Event so zero visual clutter competes!)
    if (worldMode === 'nap') {
      pets.forEach((p) => {
        if (p.bubbleHidden) return;
        const bp = getBubblePos(p);
        drawThoughtDots(ctx, p, bp.x, bp.y);
        const isDoubleTarget = drag.active && drag.mode === 'bubble' && drag.targetBubblePet === p;
        const pulse = isDoubleTarget ? 0.6 + 0.4 * Math.sin(time * 9) : 0;
        Art.drawThoughtBubble(ctx, bp.x, bp.y, bubbleR * p.bubbleScale, p.action, time + p.seed, isDoubleTarget, pulse);
      });
    }

    // 8. Gentle First-Time Visual Drag Hint
    drawFirstTimeHint(ctx);

    // 9. Chime Ripples, Trails, Flying Swap Bubbles, Dragged Bubble
    chimeRipples.forEach((cr) => {
      const u = clamp(cr.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * cr.sx + 2 * inv * u * cr.cx + u * u * cr.tx;
      const y = inv * inv * cr.sy + 2 * inv * u * cr.cy + u * u * cr.ty;
      ctx.save();
      const g = ctx.createRadialGradient(x, y, 2, x, y, 18);
      g.addColorStop(0, '#fffdf0');
      g.addColorStop(0.55, '#f5c856');
      g.addColorStop(1, 'rgba(245, 200, 86, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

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

    flyers.forEach((fl) => {
      const u = clamp(fl.t, 0, 1);
      const inv = 1 - u;
      const x = inv * inv * fl.sx + 2 * inv * u * fl.cx + u * u * fl.tx;
      const y = inv * inv * fl.sy + 2 * inv * u * fl.cy + u * u * fl.ty;
      const sc = 1 - Math.max(0, (u - 0.72) / 0.28) * 0.4;
      Art.drawThoughtBubble(ctx, x, y, bubbleR * sc, fl.action, time * 1.5, true, 0.25);
    });

    if (drag.active && drag.mode === 'bubble' && drag.action) {
      let drawX = drag.x;
      let drawY = drag.y;
      if (drag.targetBubblePet) {
        const bp = getBubblePos(drag.targetBubblePet);
        drawX = drag.x * 0.68 + bp.x * 0.32;
        drawY = drag.y * 0.68 + bp.y * 0.32;
      } else if (drag.targetPet) {
        drawX = drag.x * 0.76 + drag.targetPet.x * 0.24;
        drawY = drag.y * 0.76 + (drag.targetPet.y - drag.targetPet.jumpH - U * 0.1) * 0.24;
      }
      Art.drawThoughtBubble(ctx, drawX, drawY, bubbleR * 1.14, drag.action, time * 1.6, true, 0.18);
    }

    // 10. Water Splashes & Impact Puffs
    splashes.forEach((sp) => {
      const a = 1 - sp.life / sp.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 11. Scrapbook Discovery Badge
    discoveryBadges.forEach((b) => {
      const p = clamp(b.t, 0, 1);
      let x = b.sx;
      let y = b.sy;
      let sc = 1;
      if (p < 0.36) {
        const q = p / 0.36;
        sc = 0.25 + Math.sin(q * Math.PI * 0.65) * 0.85;
        y = b.sy - q * 22;
      } else {
        const q = (p - 0.36) / 0.64;
        const ease = q * q * (3 - 2 * q);
        const cx = (b.sx + b.tx) * 0.5 - 30;
        const cy = Math.min(b.sy, b.ty) - 42;
        const inv = 1 - ease;
        x = inv * inv * b.sx + 2 * inv * ease * cx + ease * ease * b.tx;
        y = inv * inv * (b.sy - 22) + 2 * inv * ease * cy + ease * ease * b.ty;
        sc = 1.0 * (1 - ease * 0.6);
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.fillStyle = '#fffbf2';
      ctx.strokeStyle = '#d49a52';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      Art.drawPet(ctx, b.petId, b.action, time, 0.44, { awake: true, excited: true, isPortrait: true });
      ctx.restore();
    });

    // 12. Subtle Warm Natural Grain
    Art.drawSubtleGrain(ctx, W, H);

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    render();
    window.requestAnimationFrame(loop);
  }

  window.__LIVING_GAME__ = {
    getState: function () {
      return {
        worldMode: worldMode,
        spotlightType: spotlightType,
        chimeCharge: Number(chimeCharge.toFixed(2)),
        windStrength: Number(windStrength.toFixed(2)),
        rainbowAlpha: Number(rainbowAlpha.toFixed(2)),
        yarnPoints: yarnRibbonPoints.length,
        firstSpotlightAt: firstSpotlightAt !== null ? Number(firstSpotlightAt.toFixed(2)) : null,
        elapsedTime: Number(time.toFixed(2)),
        pets: pets.map((p) => ({
          id: p.id,
          action: p.action,
          x: Math.round(p.x),
          y: Math.round(p.y - p.jumpH),
          bx: Math.round(p.bx),
          by: Math.round(p.by),
        })),
        discoveredCount: discovered.size,
        toysCount: toys.length,
      };
    },
    triggerSpotlightForTest: function (type) {
      endSpotlightToNap(true);
      startSpotlightEvent(type);
    },
  };

  window.addEventListener('resize', resize);
  resize();
  updateHudState();
  window.requestAnimationFrame(loop);
})();

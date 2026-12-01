(function () {
  const { AIR_TYPES, audio, art } = window.Kuuki;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth || 1024;
  let H = window.innerHeight || 768;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let uiScale = 1;

  // World entities
  const airMakers = [];
  const vessels = [];
  const puffs = [];
  const bubbles = [];
  const particles = [];
  const ribbons = [];
  const clouds = [];
  const dustMotes = [];

  // Multi-touch pointer tracking
  const pointers = new Map();

  // Ambient mood & festival state
  const moodWeights = { float: 0, toot: 0, fizz: 0, chime: 0, giggle: 0 };
  let harmony = 0;
  let wasHarmony = false;
  let harmonyPulseTimer = 0;
  let pinwheelAngle = 0;
  let pinwheelSpeed = 0.6;
  let onboardingAlpha = 1;
  let hasInflatedOnce = false;
  let time = 0;
  let nextId = 1;

  const cornerButtons = {
    sound: { x: 46, y: 46, r: 28 },
    sky: { x: 908, y: 46, r: 28 },
    reset: { x: 978, y: 46, r: 28 }
  };

  // World progression: Living Balloon-Hill -> Zero-G Pastel Outer Space!
  const world = {
    mode: 'meadow', // 'meadow' | 'ascending' | 'space' | 'descending'
    charge: 0,
    hillStage: 0, // 0 -> 1 (eyes) -> 2 (awake) -> 3 (wings) -> LIFTOFF!
    hillBounce: 0,
    spaceMix: 0,
    transitionTimer: 0,
    transitionDuration: 2.5,
    transitionVel: 0,
    helmetPopped: false,
    hasVisitedSpace: false,
    lastSwipeChargeTime: -1,
    shootingStarTimer: 2.5,
    cosmicStars: [],
    shootingStars: []
  };

  const MAKER_ORDER = ['float', 'toot', 'fizz', 'chime', 'giggle'];
  const FLOOR_VESSELS = ['cat', 'rock', 'teapot', 'boot', 'umbrella', 'house'];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function initWorld() {
    // Clouds
    clouds.length = 0;
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: (i / 6) * W + rand(-40, 40),
        y: rand(H * 0.08, H * 0.34),
        s: rand(0.65, 1.25),
        speed: rand(7, 16)
      });
    }

    // Cosmic twinkling pastel starfield for Space!
    world.cosmicStars.length = 0;
    const starColors = ['#FFFFFF', '#FFF4B8', '#CDEEFF', '#FFD4EA', '#DFCEFF'];
    for (let i = 0; i < 46; i++) {
      world.cosmicStars.push({
        x: rand(0.03, 0.97),
        y: rand(0.04, 0.76),
        r: rand(1.4, 3.2),
        spd: rand(1.6, 3.8),
        phase: rand(0, Math.PI * 2),
        big: i % 5 === 0,
        color: starColors[i % starColors.length]
      });
    }

    // Air dust motes that visibly react to wind!
    dustMotes.length = 0;
    for (let i = 0; i < 36; i++) {
      dustMotes.push({
        x: rand(0, W),
        y: rand(0, H * 0.78),
        vx: rand(-6, 6),
        vy: rand(-4, 4),
        r: rand(1.6, 3.6),
        alpha: rand(0.28, 0.65)
      });
    }

    // 5 Air-Makers
    airMakers.length = 0;
    MAKER_ORDER.forEach((airType, i) => {
      airMakers.push({
        id: 'maker_' + airType,
        airType,
        index: i,
        x: 0,
        y: 0,
        radius: 48,
        scaleX: 1,
        scaleY: 1,
        vxScale: 0,
        vyScale: 0,
        puffAnim: 0,
        phase: i * 1.15
      });
    });

    // 6 Floor Vessels + 1 Secret Hanging Star-Sun
    vessels.length = 0;
    FLOOR_VESSELS.forEach((kind, i) => {
      vessels.push({
        id: 'vessel_' + kind,
        kind,
        slotIndex: i,
        x: 0,
        y: 0,
        homeX: 0,
        homeY: 0,
        anchorX: 0,
        vx: 0,
        vy: 0,
        rotation: 0,
        vRot: 0,
        airs: [],
        inflationVisual: 0,
        scaleX: 1,
        scaleY: 1,
        baseScale: 1,
        anticipation: 0,
        gulpTimer: 0,
        squishProgress: 0,
        overTimer: 0,
        overSqueakStep: 0,
        zipping: false,
        zipTime: 0,
        zipDuration: 2.15,
        zipSeed: rand(0, 10),
        zipEjected: false,
        zipOriginX: 0,
        zipOriginY: 0,
        dizzyTimer: 0,
        performTimer: rand(1.2, 3.2),
        bumpCooldown: 0,
        phase: i * 1.07
      });
    });

    // Secret hanging Star-Sun at the top of the sky!
    vessels.push({
      id: 'vessel_sun',
      kind: 'sun',
      slotIndex: -1,
      x: 0,
      y: 0,
      homeX: 0,
      homeY: 0,
      anchorX: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      vRot: 0,
      airs: [],
      inflationVisual: 0,
      scaleX: 1,
      scaleY: 1,
      baseScale: 0.9,
      anticipation: 0,
      gulpTimer: 0,
      squishProgress: 0,
      overTimer: 0,
      overSqueakStep: 0,
      zipping: false,
      zipTime: 0,
      zipDuration: 2.15,
      zipSeed: rand(0, 10),
      zipEjected: false,
      zipOriginX: 0,
      zipOriginY: 0,
      dizzyTimer: 0,
      performTimer: rand(1.5, 3.5),
      bumpCooldown: 0,
      phase: 5.5
    });

    resize(true);

    // Spawn 1 inviting starter Float-Air puff near Pancake-Cat for instant wordless onboarding!
    const cat = vessels[0];
    const starter = spawnPuff(['float'], cat.homeX + 26, cat.homeY - 140 * uiScale, 0, 0);
    starter.isStarter = true;
  }

  function resize(initial = false) {
    W = window.innerWidth || 1024;
    H = window.innerHeight || 768;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    uiScale = clamp(Math.min(W / 1024, H / 740), 0.62, 1.32);

    // Corner buttons (respect safe margin)
    const btnR = Math.round(27 * clamp(uiScale, 0.85, 1.15));
    const margin = Math.round(44 * clamp(uiScale, 0.85, 1.15));
    cornerButtons.sound = { x: margin, y: margin, r: btnR };
    cornerButtons.reset = { x: W - margin, y: margin, r: btnR };
    cornerButtons.sky = { x: W - margin - btnR * 2.55, y: margin, r: btnR };

    // Layout 5 Air-Makers evenly on foreground hill
    const makerMarginX = W * 0.13;
    const makerSpan = W - makerMarginX * 2;
    const makerY = H * 0.885;
    airMakers.forEach((m, i) => {
      m.x = makerMarginX + (makerSpan * i) / (airMakers.length - 1);
      m.y = makerY + Math.sin(i * 1.4) * 5;
      m.radius = 46 * uiScale;
    });

    // Layout 6 Floor Vessels evenly along the meadow floor
    const vMarginX = W * 0.105;
    const vSpan = W - vMarginX * 2;
    const floorY = H * 0.675;
    vessels.forEach((v) => {
      if (v.kind === 'sun') {
        v.anchorX = W * 0.5;
        v.homeX = W * 0.5;
        v.homeY = H * 0.145;
        v.baseScale = 0.88 * uiScale;
      } else {
        v.homeX = vMarginX + (vSpan * v.slotIndex) / (FLOOR_VESSELS.length - 1);
        v.homeY = floorY + (v.slotIndex % 2 === 0 ? 4 : -6);
        v.baseScale = 0.96 * uiScale;
      }
      if (initial) {
        v.x = v.homeX;
        v.y = v.homeY;
      } else {
        v.x = clamp(v.x, 56, W - 56);
        v.y = clamp(v.y, 56, H * 0.74);
      }
    });
  }

  function spawnPuff(airs, x, y, vx = 0, vy = -120) {
    // Keep puff count reasonable for silky 60fps on iPads
    if (puffs.length >= 16) {
      const oldest = puffs.find((p) => p.grabbedBy === null && !p.isStarter);
      if (oldest) {
        burstParticles(oldest.x, oldest.y, AIR_TYPES[oldest.airs[0]].color, 'star', 5);
        puffs.splice(puffs.indexOf(oldest), 1);
      }
    }
    const p = {
      id: nextId++,
      airs: [...airs],
      x,
      y,
      vx,
      vy,
      radius: (airs.length > 1 ? 45 : 37) * uiScale,
      phase: rand(0, Math.PI * 2),
      age: 0,
      grabbedBy: null,
      justLeftVesselId: null,
      leaveCooldown: 0,
      isStarter: false
    };
    puffs.push(p);
    return p;
  }

  function spawnBubble(x, y, vx = 0, vy = -45, r = null) {
    if (bubbles.length >= 28) {
      bubbles.shift();
    }
    const spaceScale = 1 + world.spaceMix * 0.45;
    bubbles.push({
      x,
      y,
      vx: vx + rand(-25, 25),
      vy: vy + rand(-20, -5),
      r: (r || rand(16, 32)) * uiScale * spaceScale,
      hue: rand(140, 340),
      phase: rand(0, Math.PI * 2),
      life: rand(8, 15)
    });
  }

  // Charge the Living Balloon-Hill toward Space Liftoff!
  function addWorldCharge(amount) {
    if (world.mode !== 'meadow') return;
    world.charge = Math.min(1, world.charge + amount);

    const newStage = world.charge >= 0.75 ? 3 : world.charge >= 0.5 ? 2 : world.charge >= 0.24 ? 1 : 0;
    if (newStage > world.hillStage) {
      world.hillStage = newStage;
      world.hillBounce = 1.0;
      audio.playHillWake(newStage);
      burstParticles(W * 0.5, H * 0.7, '#FFF5B8', 'star', 8 + newStage * 3);
      burstParticles(W * 0.5, H * 0.72, '#C4F5BC', 'ring', 1);
      // Gentle playful hop for floor toys as the hill wakes up beneath them!
      vessels.forEach((v) => {
        if (v.kind !== 'sun' && !v.zipping) {
          v.vy -= 55 + newStage * 22;
          v.scaleX = 1.12;
          v.scaleY = 0.88;
        }
      });
    }

    if (world.charge >= 1) {
      startAscent();
    }
  }

  function startAscent() {
    if (world.mode === 'ascending' || world.mode === 'space') return;
    world.mode = 'ascending';
    world.charge = 1;
    world.hillStage = 3;
    world.transitionTimer = 0;
    world.transitionDuration = 2.55;
    world.helmetPopped = false;
    world.hillBounce = 1.2;
    hasInflatedOnce = true;

    audio.playWorldLiftoff();
    burstParticles(W * 0.5, H * 0.65, '#FFF5B8', 'star', 18);
    burstParticles(W * 0.5, H * 0.65, '#FFFFFF', 'ring', 2);

    // Lift ALL toys joyfully up into dreamy Zero-G!
    vessels.forEach((v, idx) => {
      if (v.zipping) return;
      v.vy -= 140 + (idx % 3) * 35;
      v.vx += rand(-45, 45);
      v.vRot += rand(-1.6, 1.6);
      v.scaleX = 1.22;
      v.scaleY = 0.82;
    });
  }

  function startDescent() {
    if (world.mode === 'descending' || world.mode === 'meadow') return;
    world.mode = 'descending';
    world.transitionTimer = 0;
    world.transitionDuration = 1.95;
    audio.playWorldDescend();
    burstParticles(W * 0.5, H * 0.4, '#FFFFFF', 'star', 12);
  }

  function burstParticles(x, y, color, kind = 'dot', count = 8) {
    if (particles.length > 160) {
      particles.splice(0, count);
    }
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(40, 180);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'note' ? 50 : 15),
        size: kind === 'ring' ? 32 * uiScale : rand(8, 16) * uiScale,
        color,
        kind,
        rot: rand(-0.4, 0.4),
        vRot: rand(-2, 2),
        life: kind === 'ring' ? 0.5 : rand(0.55, 1.15),
        maxLife: kind === 'ring' ? 0.5 : 1.1
      });
    }
  }

  function popBubbleAt(index) {
    const b = bubbles[index];
    if (!b) return;
    bubbles.splice(index, 1);
    if (world.spaceMix > 0.5) {
      audio.playCosmicStarPing();
      burstParticles(b.x, b.y, '#FFF5B8', 'star', 9);
    } else {
      audio.playBubblePop();
      burstParticles(b.x, b.y, `hsl(${b.hue}, 90%, 75%)`, 'dot', 7);
    }
    burstParticles(b.x, b.y, 'rgba(255,255,255,0.9)', 'ring', 1);
    addWorldCharge(0.04);

    // Gentle radial air nudge to nearby floating puffs!
    puffs.forEach((p) => {
      if (p.grabbedBy !== null) return;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d < 120 && d > 1) {
        const push = (1 - d / 120) * 110;
        p.vx += ((p.x - b.x) / d) * push;
        p.vy += ((p.y - b.y) / d) * push;
      }
    });
  }

  function vesselRadius(v) {
    return (44 + v.inflationVisual * 12) * v.baseScale;
  }

  // Feed an Air-Puff into a Vessel!
  function gulpPuff(v, puff) {
    const idx = puffs.indexOf(puff);
    if (idx !== -1) puffs.splice(idx, 1);

    // Release any pointer holding this puff
    if (puff.grabbedBy !== null) {
      const ptr = pointers.get(puff.grabbedBy);
      if (ptr && ptr.target === puff) {
        ptr.mode = 'done';
        ptr.target = null;
      }
    }

    hasInflatedOnce = true;

    // Add all airs from the puff (could be 1 or 2 if merged!)
    puff.airs.forEach((a) => {
      v.airs.push(a);
    });

    const primary = puff.airs[0];
    const info = AIR_TYPES[primary];
    const lvl = v.airs.length;

    v.gulpTimer = 0.35;
    v.dizzyTimer = 0;
    v.scaleX = 1.32;
    v.scaleY = 0.74;
    v.vy -= 95;
    v.performTimer = 1.4;

    audio.playGulp(Math.min(3, lvl), primary);
    burstParticles(v.x, v.y, info.color, 'ring', 1);
    burstParticles(v.x, v.y, info.color, 'star', 7);
    triggerFlavorEffect(v, primary, true);
    addWorldCharge(0.22);

    // If 3+ puffs → OVER-INFLATED wobbling state!
    if (v.airs.length >= 3 && !v.zipping) {
      v.overTimer = 0.01;
      v.overSqueakStep = 0;
      audio.playOverinflateSqueak();
    }
  }

  // Trigger a toy's active air-flavor visual/physical celebration
  function triggerFlavorEffect(v, airType, gentle = false) {
    const info = AIR_TYPES[airType];
    if (airType === 'float') {
      v.vy -= gentle ? 80 : 120;
      burstParticles(v.x, v.y, '#FFFFFF', 'dot', 6);
    } else if (airType === 'toot') {
      burstParticles(v.x, v.y - 16, info.color, 'ring', 1);
      burstParticles(v.x + rand(-18, 18), v.y - 26, info.deep, 'note', gentle ? 2 : 4);
      // Double toot sends a comical brass wind blast pushing nearby floating puffs!
      if (v.airs.filter((a) => a === 'toot').length >= 2) {
        puffs.forEach((p) => {
          if (p.grabbedBy !== null) return;
          const d = dist(v.x, v.y, p.x, p.y);
          if (d < 240 && d > 1) {
            p.vx += ((p.x - v.x) / d) * 200;
            p.vy += ((p.y - v.y) / d) * 200;
          }
        });
      }
    } else if (airType === 'fizz') {
      const count = v.airs.filter((a) => a === 'fizz').length >= 2 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        spawnBubble(v.x + rand(-22, 22), v.y - 26 * v.baseScale, rand(-40, 40), rand(-85, -40));
      }
    } else if (airType === 'chime') {
      burstParticles(v.x, v.y, '#FFF2A6', 'star', gentle ? 4 : 7);
      burstParticles(v.x, v.y, info.color, 'ring', 1);
    } else if (airType === 'giggle') {
      v.scaleX = 1.26;
      v.scaleY = 0.78;
      v.vRot += rand(-4.5, 4.5);
      v.vy -= 115;
      burstParticles(v.x, v.y, info.color, 'dot', 6);
    }
  }

  // Launch the hilarious wild BALLOON-ZIP flight!!
  function launchBalloonZip(v) {
    if (v.zipping) return;
    v.zipping = true;
    v.zipTime = 0;
    v.zipDuration = 2.15;
    v.zipSeed = rand(0, Math.PI * 2);
    v.zipEjected = false;
    v.zipOriginX = v.x;
    v.zipOriginY = v.y;
    v.overTimer = 0;

    // Detach any pointer dragging this vessel
    for (const [, ptr] of pointers) {
      if (ptr.target === v) {
        ptr.mode = 'done';
        ptr.target = null;
      }
    }

    audio.playBalloonZip(v.airs);
    burstParticles(v.x, v.y, '#FFFFFF', 'ring', 2);
  }

  // Joyous Pinwheel Whirl-Reset (or surprise puff shower if all toys are empty!)
  function triggerWhirlReset() {
    pinwheelSpeed = 16;
    audio.playWhirlReset();

    const inflated = vessels.filter((v) => v.airs.length > 0 && !v.zipping);
    if (inflated.length === 0) {
      // Nothing inflated yet — gift 3 surprise colorful Air-Puffs from the pinwheel!
      const picks = [...MAKER_ORDER].sort(() => Math.random() - 0.5).slice(0, 3);
      picks.forEach((a, i) => {
        spawnPuff(
          [a],
          cornerButtons.reset.x - 20,
          cornerButtons.reset.y + 20,
          -180 - i * 85,
          65 + i * 35
        );
      });
      burstParticles(cornerButtons.reset.x, cornerButtons.reset.y, '#FFE066', 'star', 10);
      return;
    }

    // Launch all inflated toys into a joyful mini-deflate burst!
    inflated.forEach((v, idx) => {
      const col = AIR_TYPES[v.airs[0]].color;
      burstParticles(v.x, v.y, col, 'star', 8);
      burstParticles(v.x, v.y, '#FFFFFF', 'ring', 1);
      for (let k = 0; k < 2; k++) {
        spawnBubble(v.x + rand(-20, 20), v.y - 10, rand(-70, 70), rand(-120, -50));
      }
      if (idx === 0) {
        // First inflated toy does a full wild balloon-zip!
        launchBalloonZip(v);
      } else {
        // Others swoosh playfully and land flat & dizzy
        v.airs = [];
        v.overTimer = 0;
        v.dizzyTimer = 1.2;
        v.vx = rand(-140, 140);
        v.vy = -170;
        v.vRot = rand(-6, 6);
      }
    });
  }

  // Hit-testing helpers with generous 5-year-old-friendly radii
  function hitTestCornerButton(x, y) {
    if (dist(x, y, cornerButtons.sound.x, cornerButtons.sound.y) <= cornerButtons.sound.r + 14) {
      return 'sound';
    }
    if (world.hasVisitedSpace && dist(x, y, cornerButtons.sky.x, cornerButtons.sky.y) <= cornerButtons.sky.r + 14) {
      return 'sky';
    }
    if (dist(x, y, cornerButtons.reset.x, cornerButtons.reset.y) <= cornerButtons.reset.r + 14) {
      return 'reset';
    }
    return null;
  }

  function findHitBubble(x, y) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (dist(x, y, b.x, b.y) <= b.r + 18) return i;
    }
    return -1;
  }

  function findHitPuff(x, y) {
    let best = null;
    let bestD = Infinity;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      if (p.grabbedBy !== null) continue;
      const d = dist(x, y, p.x, p.y);
      if (d <= p.radius + 24 && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  function findHitMaker(x, y) {
    for (const m of airMakers) {
      if (dist(x, y, m.x, m.y) <= m.radius + 20) return m;
    }
    return null;
  }

  function findHitVessel(x, y) {
    let best = null;
    let bestD = Infinity;
    for (let i = vessels.length - 1; i >= 0; i--) {
      const v = vessels[i];
      if (v.zipping) continue;
      const d = dist(x, y, v.x, v.y);
      if (d <= vesselRadius(v) + 18 && d < bestD) {
        best = v;
        bestD = d;
      }
    }
    return best;
  }

  function findSnapVesselForPuff(puff) {
    let best = null;
    let bestD = Infinity;
    for (const v of vessels) {
      if (v.zipping) continue;
      if (puff.leaveCooldown > 0 && puff.justLeftVesselId === v.id) continue;
      const snapR = vesselRadius(v) + puff.radius + 48 * uiScale;
      const d = dist(puff.x, puff.y, v.x, v.y);
      if (d <= snapR && d < bestD) {
        best = v;
        bestD = d;
      }
    }
    return best;
  }

  function findMergePuff(puff) {
    if (puff.airs.length >= 2) return null;
    for (const other of puffs) {
      if (other === puff || other.grabbedBy !== null) continue;
      if (other.airs.length >= 2) continue;
      const d = dist(puff.x, puff.y, other.x, other.y);
      if (d <= puff.radius + other.radius + 16) {
        return other;
      }
    }
    return null;
  }

  // Pointer Event Handlers (Full Multi-Touch!)
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    const { x, y } = getCanvasPos(e);

    // 1) Top-corner icon buttons
    const btn = hitTestCornerButton(x, y);
    if (btn === 'sound') {
      audio.toggleMute();
      return;
    }
    if (btn === 'sky') {
      if (world.mode === 'space' || world.mode === 'ascending') startDescent();
      else startAscent();
      return;
    }
    if (btn === 'reset') {
      triggerWhirlReset();
      return;
    }

    // 2) Floating Air-Puffs (highest grab priority!)
    const puff = findHitPuff(x, y);
    if (puff) {
      puff.grabbedBy = e.pointerId;
      puff.isStarter = false;
      puff.vx = 0;
      puff.vy = 0;
      audio.playBubblePop(4);
      pointers.set(e.pointerId, {
        mode: 'puff',
        target: puff,
        x,
        y,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        startTime: time
      });
      return;
    }

    // 3) Over-inflated Vessels launch BALLOON-ZIP immediately (even if a bubble drifts in front!)
    const overVessel = findHitVessel(x, y);
    if (overVessel && overVessel.overTimer > 0) {
      const bIdx = findHitBubble(x, y);
      if (bIdx !== -1) popBubbleAt(bIdx);
      launchBalloonZip(overVessel);
      return;
    }

    // 4) Soap bubbles (instant cheerful pop!)
    const bIdx = findHitBubble(x, y);
    if (bIdx !== -1) {
      popBubbleAt(bIdx);
      // Still allow swiping into a wind ribbon after popping a bubble!
      const rb = { points: [{ x, y, life: 1 }] };
      ribbons.push(rb);
      pointers.set(e.pointerId, {
        mode: 'wind',
        x,
        y,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        startTime: time,
        ribbon: rb
      });
      return;
    }

    // 5) The 5 Squishy Air-Makers!
    const maker = findHitMaker(x, y);
    if (maker) {
      maker.scaleX = 1.38;
      maker.scaleY = 0.56;
      maker.puffAnim = 0.45;
      audio.playMakerPuff(maker.airType);
      const info = AIR_TYPES[maker.airType];
      burstParticles(maker.x, maker.y - maker.radius * 0.7, info.color, 'star', 5);
      addWorldCharge(0.06);

      const newPuff = spawnPuff(
        [maker.airType],
        maker.x,
        maker.y - maker.radius * 0.95,
        rand(-45, 45),
        -220 * uiScale
      );
      newPuff.grabbedBy = e.pointerId;

      pointers.set(e.pointerId, {
        mode: 'makerPuff',
        target: newPuff,
        maker,
        x,
        y,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        startTime: time,
        draggedAway: false
      });
      return;
    }

    // 5) The 7 Quirky Vessels!
    const vessel = findHitVessel(x, y);
    if (vessel) {
      if (vessel.overTimer > 0) {
        // Tapping an over-inflated toy immediately launches BALLOON-ZIP!
        launchBalloonZip(vessel);
        return;
      }
      pointers.set(e.pointerId, {
        mode: 'vessel',
        target: vessel,
        x,
        y,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        startTime: time,
        dragging: false,
        squishPopped: false
      });
      return;
    }

    // 6) Poking the awake Living Green Hill's face gives a hilarious bounce & boosts liftoff!
    if (world.mode === 'meadow' && world.hillStage >= 1 && y > H * 0.65 && y < H * 0.81 && Math.abs(x - W * 0.5) < W * 0.24) {
      world.hillBounce = 1.15;
      audio.playHillWake(Math.min(3, world.hillStage + 1));
      burstParticles(x, y, '#FFF5B8', 'star', 8);
      addWorldCharge(0.18);
      return;
    }

    // 7) Empty Sky → Stir the Air with Wind Ribbons!
    const rb = { points: [{ x, y, life: 1 }] };
    ribbons.push(rb);
    pointers.set(e.pointerId, {
      mode: 'wind',
      x,
      y,
      lastX: x,
      lastY: y,
      startX: x,
      startY: y,
      startTime: time,
      ribbon: rb
    });
  });

  canvas.addEventListener('pointermove', (e) => {
    const ptr = pointers.get(e.pointerId);
    if (!ptr) return;
    e.preventDefault();
    const { x, y } = getCanvasPos(e);
    const dx = x - ptr.lastX;
    const dy = y - ptr.lastY;
    const moveFromStart = dist(x, y, ptr.startX, ptr.startY);

    ptr.lastX = ptr.x;
    ptr.lastY = ptr.y;
    ptr.x = x;
    ptr.y = y;

    // Pop any soap bubbles swiped through!
    if (ptr.mode === 'wind' || ptr.mode === 'puff') {
      const bIdx = findHitBubble(x, y);
      if (bIdx !== -1) popBubbleAt(bIdx);
    }

    if (ptr.mode === 'makerPuff' && ptr.target) {
      if (moveFromStart > 22) {
        ptr.draggedAway = true;
      }
      if (ptr.draggedAway) {
        ptr.target.x += (x - ptr.target.x) * 0.65;
        ptr.target.y += (y - ptr.target.y) * 0.65;
      }
    } else if (ptr.mode === 'puff' && ptr.target) {
      ptr.target.x += (x - ptr.target.x) * 0.68;
      ptr.target.y += (y - ptr.target.y) * 0.68;
      ptr.target.vx = dx * 14;
      ptr.target.vy = dy * 14;
    } else if (ptr.mode === 'vessel' && ptr.target && !ptr.squishPopped) {
      const v = ptr.target;
      if (moveFromStart > 26 && !ptr.dragging) {
        ptr.dragging = true;
        v.squishProgress = 0;
      }
      if (ptr.dragging) {
        if (v.airs.length > 0) {
          v.x = clamp(x, 54, W - 54);
          v.y = clamp(y, 54, H * 0.74);
          v.vx = clamp(dx * 22, -520, 520);
          v.vy = clamp(dy * 22, -520, 520);
        } else {
          // Flat toy wiggles gently when nudged
          v.x = v.homeX + clamp(x - ptr.startX, -32, 32);
          v.y = v.homeY + clamp(y - ptr.startY, -16, 16);
        }
      }
    } else if (ptr.mode === 'wind') {
      const speed = Math.hypot(dx, dy);
      if (speed > 2.5) {
        ptr.ribbon.points.push({ x, y, life: 1 });
        if (ptr.ribbon.points.length > 26) ptr.ribbon.points.shift();
        if (speed > 8) {
          audio.playWindSwish(speed);
          if (time - world.lastSwipeChargeTime > 0.45) {
            world.lastSwipeChargeTime = time;
            addWorldCharge(0.04);
          }
          if (world.spaceMix > 0.5 && Math.random() < 0.35) {
            burstParticles(x, y, '#FFF3B0', 'star', 1);
          }
        }
        applyWindForce(x, y, dx, dy);
      }
    }
  });

  function applyWindForce(wx, wy, dx, dy) {
    const pushX = clamp(dx * 14, -260, 260);
    const pushY = clamp(dy * 14, -260, 260);

    // Push floating Air-Puffs
    puffs.forEach((p) => {
      if (p.grabbedBy !== null) return;
      const d = dist(wx, wy, p.x, p.y);
      if (d < 165 * uiScale) {
        const f = 1 - d / (165 * uiScale);
        p.vx += pushX * f * 0.75;
        p.vy += pushY * f * 0.75;
        p.isStarter = false;
      }
    });

    // Push Soap Bubbles
    bubbles.forEach((b) => {
      const d = dist(wx, wy, b.x, b.y);
      if (d < 170 * uiScale) {
        const f = 1 - d / (170 * uiScale);
        b.vx += pushX * f * 0.85;
        b.vy += pushY * f * 0.85;
      }
    });

    // Gently push Toys (all toys float in Space!) & Hanging Star-Sun
    vessels.forEach((v) => {
      if (v.zipping) return;
      if (v.airs.length === 0 && v.kind !== 'sun' && world.spaceMix < 0.45) return;
      const d = dist(wx, wy, v.x, v.y);
      if (d < 185 * uiScale) {
        const f = 1 - d / (185 * uiScale);
        v.vx += pushX * f * 0.45;
        v.vy += pushY * f * 0.45;
        v.vRot += clamp(dx * 0.015 * f, -1.5, 1.5);
      }
    });

    // Swirl air dust motes!
    dustMotes.forEach((m) => {
      const d = dist(wx, wy, m.x, m.y);
      if (d < 160) {
        const f = 1 - d / 160;
        m.vx += pushX * f * 0.45;
        m.vy += pushY * f * 0.45;
      }
    });
  }

  function finishPointer(pointerId) {
    const ptr = pointers.get(pointerId);
    if (!ptr) return;
    pointers.delete(pointerId);

    if (ptr.mode === 'makerPuff' && ptr.target) {
      const p = ptr.target;
      p.grabbedBy = null;
      if (!ptr.draggedAway) {
        // Quick tap on Air-Maker → launch puff happily up into the playroom!
        p.vx = rand(-55, 55);
        p.vy = -255 * uiScale;
      } else {
        handlePuffRelease(p);
      }
    } else if (ptr.mode === 'puff' && ptr.target) {
      const p = ptr.target;
      p.grabbedBy = null;
      handlePuffRelease(p);
    } else if (ptr.mode === 'vessel' && ptr.target) {
      const v = ptr.target;
      v.squishProgress = 0;
      if (!ptr.dragging && !ptr.squishPopped) {
        // Quick tap on a Vessel!
        if (v.airs.length === 0) {
          // Flat empty toy wiggles & shows a hollow ghost-bubble hint!
          v.scaleX = 1.2;
          v.scaleY = 0.78;
          audio.playFlatWiggle();
          particles.push({
            x: v.x,
            y: v.y - 24 * uiScale,
            vx: rand(-12, 12),
            vy: -55,
            size: 20 * uiScale,
            color: '#FFFFFF',
            kind: 'ghost',
            rot: 0,
            vRot: 0,
            life: 0.95,
            maxLife: 0.95
          });
          // Nearest Air-Maker does an inviting little bounce!
          let nearest = airMakers[0];
          let nd = Infinity;
          for (const m of airMakers) {
            const d = dist(v.x, v.y, m.x, m.y);
            if (d < nd) {
              nd = d;
              nearest = m;
            }
          }
          nearest.scaleX = 0.85;
          nearest.scaleY = 1.24;
        } else {
          // Inflated toy joyful tap performance!
          v.scaleX = 1.24;
          v.scaleY = 0.8;
          v.vy -= 115;
          audio.playToyPerform(v.airs, v.airs.length);
          const unique = [...new Set(v.airs)];
          unique.forEach((a) => triggerFlavorEffect(v, a, false));
          addWorldCharge(0.04);
        }
      }
    }
  }

  function handlePuffRelease(p) {
    // 1) Check if dropped near a Vessel → GULP!
    const snapV = findSnapVesselForPuff(p);
    if (snapV) {
      gulpPuff(snapV, p);
      return;
    }

    // 2) Check if dropped onto another Air-Puff → MERGE!
    const mergeOther = findMergePuff(p);
    if (mergeOther) {
      const combined = [...new Set([...mergeOther.airs, ...p.airs])].slice(0, 2);
      if (combined.length === 1) combined.push(p.airs[0]);
      mergeOther.airs = combined;
      mergeOther.radius = 46 * uiScale;
      mergeOther.x = (mergeOther.x + p.x) * 0.5;
      mergeOther.y = (mergeOther.y + p.y) * 0.5;
      mergeOther.vx = (mergeOther.vx + p.vx) * 0.35;
      mergeOther.vy = (mergeOther.vy + p.vy) * 0.35 - 40;
      const idx = puffs.indexOf(p);
      if (idx !== -1) puffs.splice(idx, 1);
      audio.playMergePuff();
      burstParticles(mergeOther.x, mergeOther.y, AIR_TYPES[combined[0]].color, 'star', 6);
      burstParticles(mergeOther.x, mergeOther.y, AIR_TYPES[combined[1]].color, 'star', 6);
      return;
    }

    // 3) Check if dropped onto an Air-Maker → comical BOING-SNEEZE bounce!
    const maker = findHitMaker(p.x, p.y);
    if (maker) {
      maker.scaleX = 1.3;
      maker.scaleY = 0.7;
      p.vy = -260 * uiScale;
      p.vx = rand(-90, 90);
      audio.playFlatWiggle();
      burstParticles(maker.x, maker.y - 30, AIR_TYPES[maker.airType].color, 'star', 5);
    }
  }

  canvas.addEventListener('pointerup', (e) => finishPointer(e.pointerId));
  canvas.addEventListener('pointercancel', (e) => finishPointer(e.pointerId));
  window.addEventListener('resize', () => resize(false));

  // Main Simulation Step
  function update(dt) {
    time += dt;

    // Update Living Balloon-Hill progression & Space transitions!
    world.hillBounce = Math.max(0, world.hillBounce - dt * 2.6);
    if (world.mode === 'meadow') {
      // Gentle natural ambient air buildup guarantees liftoff within ~42s even with minimal touches!
      addWorldCharge(0.024 * dt);
      world.transitionVel *= 0.85;
    } else if (world.mode === 'ascending') {
      world.transitionTimer += dt;
      const t = clamp(world.transitionTimer / world.transitionDuration, 0, 1);
      // Smooth ease-in-out curve
      world.spaceMix = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      world.transitionVel = Math.sin(t * Math.PI) * 520;

      // Pop shiny sparkle rings on every toy right as their Bubble Space Helmets appear!
      if (!world.helmetPopped && world.spaceMix > 0.5) {
        world.helmetPopped = true;
        vessels.forEach((v) => {
          burstParticles(v.x, v.y, '#D6F5FF', 'ring', 1);
          burstParticles(v.x, v.y, '#FFF5B8', 'star', 5);
        });
      }

      if (t >= 1) {
        world.mode = 'space';
        world.spaceMix = 1;
        world.transitionVel = 0;
        world.hasVisitedSpace = true;
        // Welcome to Zero-G Cosmic Space: spawn giant cosmic bubbles & 2 surprise floating puffs!
        for (let i = 0; i < 6; i++) {
          spawnBubble(rand(W * 0.14, W * 0.86), rand(H * 0.25, H * 0.65), rand(-35, 35), rand(-40, 20), rand(22, 34));
        }
        spawnPuff(['chime'], W * 0.32, H * 0.36, 30, -25);
        spawnPuff(['fizz'], W * 0.68, H * 0.38, -30, -25);
      }
    } else if (world.mode === 'descending') {
      world.transitionTimer += dt;
      const t = clamp(world.transitionTimer / world.transitionDuration, 0, 1);
      world.spaceMix = 1 - (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      world.transitionVel = -Math.sin(t * Math.PI) * 420;
      if (t >= 1) {
        world.mode = 'meadow';
        world.spaceMix = 0;
        world.transitionVel = 0;
        world.charge = 0;
        world.hillStage = 0;
      }
    } else if (world.mode === 'space') {
      world.transitionVel = 0;
      // Periodic pastel shooting stars in Space!
      world.shootingStarTimer -= dt;
      if (world.shootingStarTimer <= 0) {
        world.shootingStarTimer = rand(2.6, 5.5);
        const fromLeft = Math.random() < 0.5;
        world.shootingStars.push({
          x: fromLeft ? rand(0, W * 0.4) : rand(W * 0.6, W),
          y: rand(H * 0.05, H * 0.26),
          vx: (fromLeft ? 1 : -1) * rand(320, 480),
          vy: rand(90, 170),
          life: 0.9,
          maxLife: 0.9
        });
      }
    }

    // Update shooting stars
    for (let i = world.shootingStars.length - 1; i >= 0; i--) {
      const sh = world.shootingStars[i];
      sh.life -= dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      if (sh.life <= 0) world.shootingStars.splice(i, 1);
    }

    // Fade onboarding cue smoothly once player inflates their first toy
    if (hasInflatedOnce && onboardingAlpha > 0) {
      onboardingAlpha = Math.max(0, onboardingAlpha - dt * 2.2);
    }

    // Spin pinwheel icon smoothly
    pinwheelAngle += pinwheelSpeed * dt;
    pinwheelSpeed += (0.6 - pinwheelSpeed) * Math.min(1, dt * 2.5);

    // Update clouds (rush vertically past screen during Liftoff/Descent!)
    const floatBoost = 1 + moodWeights.float * 0.8;
    clouds.forEach((c) => {
      c.x += c.speed * floatBoost * dt;
      c.y += world.transitionVel * dt;
      if (c.x > W + 100) {
        c.x = -100;
        c.y = rand(H * 0.08, H * 0.34);
      }
      if (world.transitionVel > 10 && c.y > H + 70) {
        c.y = -70;
        c.x = rand(40, W - 40);
      } else if (world.transitionVel < -10 && c.y < -70) {
        c.y = H + 70;
        c.x = rand(40, W - 40);
      }
    });

    // Update air dust motes
    dustMotes.forEach((m) => {
      m.x += m.vx * dt;
      m.y += (m.vy - moodWeights.float * 14) * dt;
      m.vx *= 0.96;
      m.vy *= 0.96;
      m.vx += Math.sin(time * 0.8 + m.y * 0.02) * 4 * dt;
      if (m.x < -10) m.x = W + 10;
      if (m.x > W + 10) m.x = -10;
      if (m.y < -10) m.y = H * 0.78;
      if (m.y > H * 0.8) m.y = -10;
    });

    // Update Air-Makers spring recovery
    airMakers.forEach((m) => {
      m.scaleX += (1 - m.scaleX) * Math.min(1, dt * 11);
      m.scaleY += (1 - m.scaleY) * Math.min(1, dt * 11);
      if (m.puffAnim > 0) m.puffAnim = Math.max(0, m.puffAnim - dt);
    });

    // Check press-and-hold Squish-Out on inflated toys!
    for (const [pid, ptr] of pointers) {
      if (ptr.mode === 'vessel' && ptr.target && !ptr.dragging && !ptr.squishPopped) {
        const v = ptr.target;
        if (v.airs.length > 0 && !v.zipping) {
          const held = time - ptr.startTime;
          if (held > 0.14) {
            v.squishProgress = clamp((held - 0.14) / 0.32, 0, 1);
          }
          if (held >= 0.46) {
            // POP ONE AIR PUFF RIGHT OUT ONTO THE CHILD'S FINGER!
            const poppedAir = v.airs.pop();
            v.squishProgress = 0;
            v.overTimer = 0;
            v.scaleX = 0.78;
            v.scaleY = 1.24;
            audio.playSquishPop(poppedAir);

            const outPuff = spawnPuff([poppedAir], ptr.x, ptr.y - 10, 0, -40);
            outPuff.grabbedBy = pid;
            outPuff.justLeftVesselId = v.id;
            outPuff.leaveCooldown = 0.85;

            burstParticles(v.x, v.y, AIR_TYPES[poppedAir].color, 'star', 5);

            // Seamlessly switch pointer into dragging the popped air puff!
            ptr.mode = 'puff';
            ptr.target = outPuff;
            ptr.squishPopped = true;
          }
        }
      }
    }

    // Update Air-Puffs & anticipation glow on Vessels
    vessels.forEach((v) => {
      v.anticipation = Math.max(0, v.anticipation - dt * 5);
    });

    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.leaveCooldown > 0) p.leaveCooldown -= dt;

      if (p.grabbedBy !== null) {
        const snapV = findSnapVesselForPuff(p);
        if (snapV) {
          snapV.anticipation = Math.min(1, snapV.anticipation + dt * 10);
        }
        continue;
      }

      if (p.isStarter) {
        // Gentle inviting hover near Pancake-Cat
        const cat = vessels[0];
        const tx = cat.homeX + 26 + Math.sin(time * 2.1) * 14;
        const ty = cat.homeY - 140 * uiScale + Math.cos(time * 2.6) * 10;
        p.x += (tx - p.x) * Math.min(1, dt * 4);
        p.y += (ty - p.y) * Math.min(1, dt * 4);
        continue;
      }

      // Free-floating Air-Puff physics
      const hasFloat = p.airs.includes('float');
      const buoyancy = hasFloat ? -24 : -6;
      p.vy += buoyancy * dt;
      p.vx += Math.sin(time * 1.8 + p.phase) * 16 * dt;
      p.vx *= Math.pow(0.95, dt * 60);
      p.vy *= Math.pow(0.95, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Soft screen bounds (stay inside play area!)
      const pad = p.radius + 16;
      const maxY = H * 0.74 - p.radius * 0.6;
      if (p.x < pad) { p.x = pad; p.vx = Math.abs(p.vx) * 0.6 + 20; }
      if (p.x > W - pad) { p.x = W - pad; p.vx = -Math.abs(p.vx) * 0.6 - 20; }
      if (p.y < pad + 18) { p.y = pad + 18; p.vy = Math.abs(p.vy) * 0.5 + 15; }
      if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy) * 0.5 - 25; }

      // Wind-blown puffs can fly straight into a vessel and get gulped!
      if (p.age > 0.55) {
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 65) {
          for (const v of vessels) {
            if (v.zipping) continue;
            if (p.leaveCooldown > 0 && p.justLeftVesselId === v.id) continue;
            if (dist(p.x, p.y, v.x, v.y) <= vesselRadius(v) + p.radius * 0.75) {
              gulpPuff(v, p);
              break;
            }
          }
        }
      }
    }

    // Update Vessels (inflation morphing, flavor behavior, balloon-zip, physics)
    vessels.forEach((v) => {
      if (v.gulpTimer > 0) v.gulpTimer = Math.max(0, v.gulpTimer - dt);
      if (v.dizzyTimer > 0) v.dizzyTimer = Math.max(0, v.dizzyTimer - dt);
      if (v.bumpCooldown > 0) v.bumpCooldown = Math.max(0, v.bumpCooldown - dt);

      // Smooth spring squash/stretch recovery
      v.scaleX += (1 - v.scaleX) * Math.min(1, dt * 9);
      v.scaleY += (1 - v.scaleY) * Math.min(1, dt * 9);

      // Check if actively held or dragged by any pointer
      let isHeld = false;
      for (const [, ptr] of pointers) {
        if (ptr.mode === 'vessel' && ptr.target === v) {
          isHeld = true;
          break;
        }
      }

      // BALLOON-ZIP WILD FLIGHT!
      if (v.zipping) {
        v.zipTime += dt;
        const tNorm = clamp(v.zipTime / v.zipDuration, 0, 1);
        v.inflationVisual = Math.max(0.1, (1 - tNorm) * 3.1);

        // Exciting smooth chaotic figure-8 / loop-de-loop path safely inside the screen!
        const cx = W * 0.5;
        const cy = H * 0.38;
        const ampX = W * 0.36;
        const ampY = H * 0.24;
        const ang = v.zipTime * 5.6 + v.zipSeed;
        const prevX = v.x;
        const prevY = v.y;
        const targetX = cx + Math.sin(ang * 1.1) * ampX * Math.cos(ang * 0.37);
        const targetY = cy + Math.sin(ang * 1.65 + 0.7) * ampY;

        v.x += (targetX - v.x) * Math.min(1, dt * 10);
        v.y += (targetY - v.y) * Math.min(1, dt * 10);
        const fdx = v.x - prevX;
        const fdy = v.y - prevY;
        if (Math.hypot(fdx, fdy) > 0.5) {
          v.rotation = Math.atan2(fdy, fdx) + Math.PI * 0.5;
        }

        // Spray hilarious rainbow air-jet trail!
        const airChoice = v.airs[Math.floor(Math.random() * v.airs.length)] || 'float';
        const info = AIR_TYPES[airChoice];
        if (Math.random() < 0.75) {
          particles.push({
            x: v.x - fdx * 2,
            y: v.y - fdy * 2,
            vx: -fdx * 14 + rand(-40, 40),
            vy: -fdy * 14 + rand(-40, 40),
            size: rand(9, 17) * uiScale,
            color: info.color,
            kind: airChoice === 'toot' ? 'note' : Math.random() < 0.5 ? 'star' : 'dot',
            rot: rand(-0.4, 0.4),
            vRot: rand(-3, 3),
            life: 0.65,
            maxLife: 0.65
          });
        }
        if (Math.random() < 0.25) {
          spawnBubble(v.x, v.y, rand(-60, 60), rand(-70, 20), rand(14, 24));
        }

        // Bump other toys along the way!
        vessels.forEach((other) => {
          if (other === v || other.zipping || other.bumpCooldown > 0) return;
          if (dist(v.x, v.y, other.x, other.y) < 95 * uiScale) {
            other.bumpCooldown = 0.45;
            other.scaleX = 1.28;
            other.scaleY = 0.75;
            other.vy -= 140;
            other.vx += rand(-110, 110);
            audio.playBounceDuet(airChoice, other.airs[0] || 'float');
            burstParticles((v.x + other.x) * 0.5, (v.y + other.y) * 0.5, '#FFE066', 'star', 5);
          }
        });

        // Eject 1 fresh floating Air-Puff mid-flight so the fun keeps going!
        if (!v.zipEjected && tNorm > 0.45 && v.airs.length > 0) {
          v.zipEjected = true;
          const giftAir = v.airs[Math.floor(Math.random() * v.airs.length)];
          const gp = spawnPuff([giftAir], v.x, v.y, rand(-80, 80), -90);
          gp.justLeftVesselId = v.id;
          gp.leaveCooldown = 1.0;
        }

        // End of flight → comical dizzy PLOP!
        if (tNorm >= 1) {
          v.zipping = false;
          v.airs = [];
          v.inflationVisual = 0;
          v.dizzyTimer = 1.6;
          v.scaleX = 1.38;
          v.scaleY = 0.58;
          v.rotation = 0;
          v.vx = (v.homeX - v.x) * 1.4;
          v.vy = -80;
          audio.playPlop();
          burstParticles(v.x, v.y, '#FFFFFF', 'ring', 1);
        }
        return;
      }

      // Smooth inflation morphing
      const targetInf = v.airs.length >= 3 ? 3.05 : v.airs.length;
      v.inflationVisual += (targetInf - v.inflationVisual) * Math.min(1, dt * 8);

      // Over-inflation countdown to auto-launch!
      if (v.overTimer > 0) {
        v.overTimer += dt;
        if (v.overTimer > 0.9 && v.overSqueakStep === 0) {
          v.overSqueakStep = 1;
          audio.playOverinflateSqueak();
        }
        if (v.overTimer >= 1.75) {
          launchBalloonZip(v);
          return;
        }
      }

      // Periodic living air-flavor performances!
      if (v.airs.length > 0 && !isHeld) {
        v.performTimer -= dt;
        if (v.performTimer <= 0) {
          v.performTimer = rand(2.2, 4.2);
          const pickAir = v.airs[Math.floor(Math.random() * v.airs.length)];
          triggerFlavorEffect(v, pickAir, true);
          // Quiet ambient voice for fizz/chime/giggle so it stays pleasant
          if (Math.random() < 0.55) {
            audio.playToyPerform([pickAir], v.airs.length);
          }
        }
      }

      if (isHeld) {
        v.vx *= 0.75;
        v.vy *= 0.75;
        return;
      }

      // Movement & Buoyancy / Zero-G Space physics!
      const inZeroG = world.spaceMix > 0.5;
      if (v.kind === 'sun') {
        // Hanging Star-Sun (Meadow) -> Floating Giant Saturn-Planet (Space)!
        const targetY = inZeroG
          ? H * 0.22 + Math.sin(time * 1.4) * 18
          : v.airs.includes('float')
            ? H * 0.11
            : v.homeY;
        const targetX = inZeroG ? W * 0.5 + Math.cos(time * 0.7) * 45 : v.anchorX;
        v.vx += (targetX - v.x) * (inZeroG ? 1.4 : 3.8) * dt;
        v.vy += (targetY - v.y) * (inZeroG ? 1.8 : 5.0) * dt;
        v.vx *= Math.pow(0.95, dt * 60);
        v.vy *= Math.pow(0.94, dt * 60);
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.rotation = inZeroG ? Math.sin(time * 1.1) * 0.14 : clamp((v.x - v.anchorX) * -0.004, -0.4, 0.4);
      } else if (v.airs.length === 0 && !inZeroG) {
        // Empty flat toy drifts gently home onto the meadow floor
        v.vx += (v.homeX - v.x) * 6.5 * dt;
        v.vy += (v.homeY - v.y) * 9.0 * dt;
        v.vx *= Math.pow(0.86, dt * 60);
        v.vy *= Math.pow(0.86, dt * 60);
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.rotation += (0 - v.rotation) * Math.min(1, dt * 8);
      } else {
        // Inflated toy OR Zero-G Floating Space Toy!
        const hasFloat = v.airs.includes('float');
        const doubleFloat = v.airs.filter((a) => a === 'float').length >= 2;

        if (inZeroG) {
          // DREAMY ZERO-GRAVITY SPACE FLOAT! Every toy floats weightlessly in bubble helmets!
          const spaceBandY = v.airs.length > 0 ? H * 0.36 : H * 0.52;
          const bob = Math.sin(time * 1.6 + v.phase) * 32;
          v.vy += (spaceBandY + bob - v.y) * 0.9 * dt;
          v.vx += Math.sin(time * 0.75 + v.phase) * 18 * dt;
          v.vx *= Math.pow(0.985, dt * 60);
          v.vy *= Math.pow(0.98, dt * 60);
        } else if (hasFloat || moodWeights.float > 1.3) {
          // Buoyant floating helium behavior!
          const floatTargetY = doubleFloat ? H * 0.21 : hasFloat ? H * 0.33 : H * 0.52;
          const bob = Math.sin(time * 2.1 + v.phase) * 26;
          v.vy += (floatTargetY + bob - v.y) * 2.1 * dt;
          v.vx += Math.sin(time * 0.9 + v.phase) * 14 * dt;
          v.vx *= Math.pow(0.975, dt * 60);
          v.vy *= Math.pow(0.96, dt * 60);
        } else {
          // Bouncy joyful gravity onto the meadow floor
          v.vy += 420 * dt;
          v.vx *= Math.pow(0.97, dt * 60);
          v.vy *= Math.pow(0.985, dt * 60);
        }

        v.x += v.vx * dt;
        v.y += v.vy * dt;

        // Soft rotational wobble (gentle astronaut tumble in zero-G!)
        v.vRot *= Math.pow(inZeroG ? 0.975 : 0.93, dt * 60);
        v.rotation += v.vRot * dt;
        const targetTilt = inZeroG ? Math.sin(time * 1.2 + v.phase) * 0.24 : clamp(v.vx * 0.0012, -0.32, 0.32);
        v.rotation += (targetTilt - v.rotation) * Math.min(1, dt * (inZeroG ? 2.2 : 4));

        // Bounce cleanly off room walls & meadow floor
        const r = vesselRadius(v);
        const minX = r + 16;
        const maxX = W - r - 16;
        const minY = r + 24;
        const maxY = H * 0.72 - r * 0.35;

        if (v.x < minX) {
          v.x = minX;
          v.vx = Math.abs(v.vx) * 0.72 + 25;
          v.scaleX = 0.84;
          v.scaleY = 1.18;
        } else if (v.x > maxX) {
          v.x = maxX;
          v.vx = -Math.abs(v.vx) * 0.72 - 25;
          v.scaleX = 0.84;
          v.scaleY = 1.18;
        }
        if (v.y < minY) {
          v.y = minY;
          v.vy = Math.abs(v.vy) * 0.65 + 15;
          v.scaleX = 1.18;
          v.scaleY = 0.84;
        } else if (v.y > maxY) {
          v.y = maxY;
          if (Math.abs(v.vy) > 65 || inZeroG) {
            v.vy = -Math.max(30, Math.abs(v.vy) * (v.airs.includes('giggle') || inZeroG ? 0.78 : 0.56));
            v.scaleX = 1.2;
            v.scaleY = 0.82;
            if (v.airs.includes('chime') && v.bumpCooldown <= 0) {
              v.bumpCooldown = 0.4;
              audio.playToyPerform(['chime'], v.airs.length);
            }
          } else {
            v.vy = 0;
          }
        }
      }
    });

    // Soft elastic toy-to-toy collisions & musical duets!
    for (let i = 0; i < vessels.length; i++) {
      const a = vessels[i];
      if (a.zipping || a.airs.length === 0) continue;
      for (let j = i + 1; j < vessels.length; j++) {
        const b = vessels[j];
        if (b.zipping || b.airs.length === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = (vesselRadius(a) + vesselRadius(b)) * 0.86;
        if (d < minD && d > 0.1) {
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minD - d) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const push = 95;
          a.vx -= nx * push;
          a.vy -= ny * push;
          b.vx += nx * push;
          b.vy += ny * push;

          if (a.bumpCooldown <= 0 && b.bumpCooldown <= 0) {
            a.bumpCooldown = 0.5;
            b.bumpCooldown = 0.5;
            a.scaleX = 1.18;
            a.scaleY = 0.84;
            b.scaleX = 1.18;
            b.scaleY = 0.84;
            audio.playBounceDuet(a.airs[0], b.airs[0]);
            burstParticles((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#FFFFFF', 'star', 5);
          }
        }
      }
    }

    // Update Soap Bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      b.vy -= 18 * dt;
      b.vx += Math.sin(time * 2.4 + b.phase) * 18 * dt;
      b.vx *= Math.pow(0.96, dt * 60);
      b.vy *= Math.pow(0.96, dt * 60);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.y < -50 || b.x < -60 || b.x > W + 60) {
        bubbles.splice(i, 1);
      }
    }

    // Update Wind Ribbons
    for (let i = ribbons.length - 1; i >= 0; i--) {
      const rb = ribbons[i];
      rb.points.forEach((pt) => {
        pt.life -= dt * 2.1;
      });
      rb.points = rb.points.filter((pt) => pt.life > 0);
      if (rb.points.length === 0) ribbons.splice(i, 1);
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.95, dt * 60);
      pt.vy *= Math.pow(0.95, dt * 60);
      pt.rot += pt.vRot * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Compute Room's Atmospheric "Kuuki" Mood & Rainbow Harmony!
    const targetMood = { float: 0, toot: 0, fizz: 0, chime: 0, giggle: 0 };
    const distinctTypes = new Set();

    vessels.forEach((v) => {
      v.airs.forEach((a) => {
        targetMood[a] += 1;
        distinctTypes.add(a);
      });
    });
    puffs.forEach((p) => {
      if (!p.isStarter) {
        p.airs.forEach((a) => {
          targetMood[a] += 0.35;
        });
      }
    });

    for (const k in moodWeights) {
      moodWeights[k] += (targetMood[k] - moodWeights[k]) * Math.min(1, dt * 1.8);
    }

    const isHarmonyNow = distinctTypes.size >= 3;
    harmony += ((isHarmonyNow ? 1 : 0) - harmony) * Math.min(1, dt * 1.4);

    if (isHarmonyNow && !wasHarmony) {
      wasHarmony = true;
      audio.playHarmonySparkle();
      for (let i = 0; i < 6; i++) {
        spawnBubble(rand(W * 0.15, W * 0.85), H * 0.72, rand(-30, 30), rand(-95, -50));
      }
    } else if (!isHarmonyNow) {
      wasHarmony = false;
    }

    // Gentle Air-Orchestra harmonic pulse during Rainbow Harmony!
    if (isHarmonyNow) {
      harmonyPulseTimer += dt;
      if (harmonyPulseTimer >= 2.8) {
        harmonyPulseTimer = 0;
        const active = vessels.filter((v) => v.airs.length > 0 && !v.zipping);
        if (active.length > 0) {
          const soloist = active[Math.floor(Math.random() * active.length)];
          soloist.scaleX = 1.18;
          soloist.scaleY = 0.86;
          triggerFlavorEffect(soloist, soloist.airs[0], true);
        }
      }
    }
  }

  // Main Render Pass
  function render() {
    art.drawBackground(ctx, W, H, time, moodWeights, harmony, clouds, dustMotes, world);
    art.drawWindRibbons(ctx, ribbons, world.spaceMix);

    // Draw subtle wordless onboarding cue if active
    const starterPuff = puffs.find((p) => p.isStarter);
    if (onboardingAlpha > 0.01 && starterPuff && vessels[0]) {
      art.drawOnboardingCue(ctx, starterPuff, vessels[0], time, onboardingAlpha);
    }

    // Draw Vessels (non-zipping first, zipping on top!)
    vessels.forEach((v) => {
      if (!v.zipping) art.drawVessel(ctx, v, time, world.spaceMix);
    });

    // Draw 5 squishy Air-Makers on the cozy foreground hill / cosmic cloud shelf
    airMakers.forEach((m) => art.drawAirMaker(ctx, m, time, world.spaceMix));

    // Draw poppable Soap Bubbles
    bubbles.forEach((b) => art.drawBubble(ctx, b, time));

    // Draw zipping vessels on top of everything for maximum comedic visibility!
    vessels.forEach((v) => {
      if (v.zipping) art.drawVessel(ctx, v, time, world.spaceMix);
    });

    // Draw organic translucent Air-Puffs (ungrabbed then grabbed on top!)
    puffs.forEach((p) => {
      if (p.grabbedBy === null) art.drawAirPuff(ctx, p, time);
    });
    puffs.forEach((p) => {
      if (p.grabbedBy !== null) art.drawAirPuff(ctx, p, time);
    });

    // Draw sparkles, musical notes, and rings
    art.drawParticles(ctx, particles);

    // Draw minimal zero-text corner buttons (Sound, Sky-Toggle after Space discovery, Pinwheel Reset)
    art.drawCornerButtons(ctx, cornerButtons, audio.muted, pinwheelAngle, world);
  }

  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Expose minimal debug hook for automated verification (read-only/harmless)
  window.Kuuki.state = {
    get vessels() { return vessels; },
    get airMakers() { return airMakers; },
    get puffs() { return puffs; },
    get bubbles() { return bubbles; },
    get moodWeights() { return moodWeights; },
    get harmony() { return harmony; },
    get world() { return world; },
    get time() { return time; }
  };

  initWorld();
  requestAnimationFrame(loop);
})();

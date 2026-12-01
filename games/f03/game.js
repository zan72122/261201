// Main loop, calm grounded kitchen physics, Sound-Bubbles, and ONE razor-sharp <60s Dawn -> Sunlit Window Opening

(function () {
  const { VOICES, VOICE_IDS, createWorldState, updateLayout } = window.World;
  const audio = new window.SoundEngine();

  const canvas = document.getElementById('gameCanvas');
  const renderer = new window.Renderer(canvas);
  const world = createWorldState();

  let orbIdCounter = 1;
  let bubblePopCount = 0;
  let breezeTriggeredIds = new Set();

  // --- High-DPI Responsive Canvas ---
  function handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateLayout(world, w, h);

    world.orbs.forEach((o) => {
      o.x = Math.max(44, Math.min(w - 44, o.x));
      o.y = Math.max(76, Math.min(h - 56, o.y));
    });
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
  handleResize();

  // --- Helpers ---
  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function cloneRecipe(r) {
    return {
      voices: [...r.voices],
      size: r.size || 'normal',
      wobble: !!r.wobble,
    };
  }

  function addRipple(x, y, color = 'rgba(255,255,255,0.9)', maxR = 100) {
    world.ripples.push({ x, y, r: 16, maxR, color, life: 1 });
  }

  // Clean, restrained steam puffs (ONLY when the kettle is actually triggered!)
  function spawnSteamPuff(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      if (world.steam.length >= 24) world.steam.shift();
      world.steam.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        vx: 10 + Math.random() * 18,
        vy: -(46 + Math.random() * 42),
        r: 12 + Math.random() * 10,
        grow: 14 + Math.random() * 10,
        opacity: 0.42 + Math.random() * 0.18,
        life: 1.25 + Math.random() * 0.65,
        maxLife: 1.9,
      });
    }
  }

  function spawnWaterDroplets(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      if (world.droplets.length >= 36) world.droplets.shift();
      world.droplets.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 95,
        vy: -(75 + Math.random() * 105),
        r: 2.6 + Math.random() * 2.8,
        life: 0.55 + Math.random() * 0.3,
      });
    }
  }

  // Clean, tidy soap bubbles (ONLY when the faucet is triggered!)
  function spawnSoapBubbles(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      if (world.bubbles.length >= 12) world.bubbles.shift();
      world.bubbles.push({
        x: x + (Math.random() - 0.5) * 52,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 36 + world.kitchen.wind * 42,
        vy: -(44 + Math.random() * 44),
        r: 14 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        life: 5.5 + Math.random() * 2.5,
      });
    }
  }

  function spawnSoundOrb(x, y, recipe, sourceId = null, vx = 0, vy = 0) {
    const idleOrbs = world.orbs.filter((o) => !o.dragging);
    if (idleOrbs.length >= 5) {
      const oldest = idleOrbs[0];
      addRipple(oldest.x, oldest.y, 'rgba(255,255,255,0.6)', 44);
      const idx = world.orbs.indexOf(oldest);
      if (idx >= 0) world.orbs.splice(idx, 1);
    }

    const orb = {
      id: orbIdCounter++,
      x,
      y,
      vx,
      vy,
      radius: Math.max(25, world.unit * 0.039),
      recipe: cloneRecipe(recipe),
      sourceId,
      phase: Math.random() * Math.PI * 2,
      spawnScale: 0.3,
      dragging: false,
      pointerId: null,
      snapTarget: null,
      trail: [],
      lastResonatorId: null,
      resonatorCooldown: 0,
    };
    world.orbs.push(orb);
    return orb;
  }

  // Trigger a real kitchen object's sound + crisp, restrained physical response!
  function triggerKitchenObject(obj, options = {}) {
    const { volume = 1.0, isEnsemble = false } = options;
    audio.playRecipe(obj.recipe, obj.noteIndex, volume);

    obj.activeDur = obj.recipe.size === 'big' ? 0.82 : obj.recipe.size === 'tiny' ? 0.45 : 0.60;
    obj.activeTimer = obj.activeDur;
    obj.vibrate = 1.0;
    if (isEnsemble) obj.ensembleGlow = 1.0;

    const vCol = (VOICES[obj.recipe.voices[0]] || VOICES.chime).light;
    addRipple(obj.x, obj.y, vCol, obj.radius * 1.8);

    if (obj.id === 'chime') {
      obj.angleVel += (Math.random() > 0.5 ? 1 : -1) * 3.0;
    } else if (obj.id === 'kettle') {
      obj.lidVel = 92;
      spawnSteamPuff(obj.x + obj.radius * 0.85, obj.y - obj.radius * 0.42, isEnsemble ? 3 : 5);
    } else if (obj.id === 'pot') {
      obj.lidVel = 110;
      obj.angleVel = (Math.random() > 0.5 ? 1 : -1) * 3.5;
    } else if (obj.id === 'glass') {
      obj.ripple = 1.0;
    } else if (obj.id === 'faucet') {
      obj.ripple = 1.0;
      spawnWaterDroplets(obj.x + obj.radius * 0.32, obj.y + obj.radius * 0.42, isEnsemble ? 4 : 7);
      spawnSoapBubbles(obj.x, obj.y + obj.radius * 0.35, isEnsemble ? 2 : 5);
    } else if (obj.id === 'meow') {
      obj.angleVel = (Math.random() > 0.5 ? 1 : -1) * 1.5;
      obj.earTwitch = 1.0;
      obj.mouthOpen = 0.92;
    }
  }

  // --- ONE Single Quiet Sound-Swap Demo (~42% dawn) ---
  function launchSingleDemoDrift() {
    const src = world.objects.find((o) => o.id === 'meow');
    const dst = world.objects.find((o) => o.id === 'kettle');
    if (!src || !dst) return;
    if (dst.recipe.voices.includes('meow')) return; // Player already discovered swapping!

    audio.playGentleHintChime();
    const recipe = cloneRecipe(src.recipe);
    const mx = (src.x + dst.x) * 0.5;
    const my = Math.min(src.y, dst.y) - world.unit * 0.14;
    world.autoDrifts.push({
      sx: src.x,
      sy: src.y,
      mx,
      my,
      tx: dst.x,
      ty: dst.y,
      x: src.x,
      y: src.y,
      t: 0,
      dur: 1.2,
      recipe,
      target: dst,
    });
  }

  // --- ONE Razor-Sharp Big Change (< 60s): Shaded Closed-Window Dawn -> Wide-Open Golden Sunlit Morning & Single Breeze Wave! ---
  function advanceDawn(amount) {
    const k = world.kitchen;
    if (!world.started || k.windowOpened) return;
    k.dawnProgress = Math.min(1, k.dawnProgress + amount);

    // At 42%: ONE calm, crystal-clear demonstration bubble (no competing effects!)
    if (!k.demoDone && k.dawnProgress >= 0.42) {
      k.demoDone = true;
      launchSingleDemoDrift();
    }

    // At 100% (guaranteed < 40s even hands-off; ~16-28s with play): THE ONE BIG CHANGE!
    if (!k.windowOpened && k.dawnProgress >= 1) {
      openMorningWindow();
    }
  }

  function openMorningWindow() {
    const k = world.kitchen;
    if (k.windowOpened) return;
    k.windowOpened = true;
    k.dawnProgress = 1;
    k.openedAtSec = k.elapsedPlayTime;

    // 1. Crisp wooden latch click -> sash slides WIDE OPEN -> ONE clean rushing morning breeze!
    audio.playWindowOpenBreeze();
    k.wind = 0.95;

    // 2. After the sash opens (0.45s), ONE clean visible breeze ribbon glides left-to-right across the sunlit room,
    // ringing each of the 6 kitchen objects ONE BY ONE with unhurried spacing!
    setTimeout(() => {
      if (world.kitchen.windowOpened) {
        startBreezeWave();
      }
    }, 450);
  }

  function startBreezeWave() {
    const k = world.kitchen;
    k.breezeWaveX = 0.02;
    k.wind = 0.92;
    breezeTriggeredIds = new Set();
  }

  // Tapping the window: before open = warms sunrise faster; after open = sends ONE clean breeze wave across the room!
  function tapKitchenWindow() {
    const k = world.kitchen;
    if (!k.windowOpened) {
      audio.playSurfaceTap(0.2, true);
      addRipple(world.windowRect.x + world.windowRect.w * 0.5, world.windowRect.y + world.windowRect.h * 0.5, '#FFF8D6', 75);
      advanceDawn(0.18);
    } else {
      audio.playWindGust();
      startBreezeWave();
    }
  }

  // --- 3 Real Kitchen Resonators ---
  function applyResonatorToOrb(res, orb, launchUp = false) {
    if (res.id === 'big') {
      orb.recipe.size = orb.recipe.size === 'big' ? 'normal' : 'big';
    } else if (res.id === 'tiny') {
      orb.recipe.size = orb.recipe.size === 'tiny' ? 'normal' : 'tiny';
    } else if (res.id === 'wobble') {
      orb.recipe.wobble = !orb.recipe.wobble;
      res.ripple = 1.0;
      spawnWaterDroplets(res.x, res.y - res.radius * 0.22, 7);
    }

    res.vibrate = 1.0;
    res.activeFlash = 1.0;
    orb.spawnScale = 0.65;
    orb.lastResonatorId = res.id;
    orb.resonatorCooldown = 0.7;

    audio.playResonator(res.id);
    setTimeout(() => {
      audio.playRecipe(orb.recipe, 3, 0.76);
    }, 150);

    addRipple(res.x, res.y, '#FFFFFF', res.radius * 2.0);
    advanceDawn(0.11);

    if (launchUp) {
      orb.x = res.x;
      orb.y = res.y - res.radius * 0.55;
      orb.vx = (Math.random() - 0.5) * 70;
      orb.vy = -245;
    }
  }

  function transferOrbToObject(orb, obj) {
    const idx = world.orbs.indexOf(orb);
    if (idx >= 0) world.orbs.splice(idx, 1);

    obj.recipe = cloneRecipe(orb.recipe);
    obj.vibrate = 1.0;
    audio.playTransfer();
    addRipple(obj.x, obj.y, '#FFFFFF', obj.radius * 2.1);
    advanceDawn(0.16);

    setTimeout(() => {
      triggerKitchenObject(obj, { volume: 1.0 });
    }, 150);
  }

  function mergeOrbs(dragOrb, targetOrb) {
    const voices = [];
    [...targetOrb.recipe.voices, ...dragOrb.recipe.voices].forEach((v) => {
      if (!voices.includes(v) && voices.length < 2) voices.push(v);
    });
    const newSize = dragOrb.recipe.size !== 'normal' ? dragOrb.recipe.size : targetOrb.recipe.size;
    const newWobble = dragOrb.recipe.wobble || targetOrb.recipe.wobble;
    const mx = (dragOrb.x + targetOrb.x) * 0.5;
    const my = (dragOrb.y + targetOrb.y) * 0.5;

    const idx = world.orbs.indexOf(dragOrb);
    if (idx >= 0) world.orbs.splice(idx, 1);

    targetOrb.x = mx;
    targetOrb.y = my;
    targetOrb.vx = 0;
    targetOrb.vy = -30;
    targetOrb.spawnScale = 0.52;
    targetOrb.recipe = { voices, size: newSize, wobble: newWobble };

    audio.playMerge();
    addRipple(mx, my, '#FFF6CC', 110);
    advanceDawn(0.18);
    setTimeout(() => audio.playRecipe(targetOrb.recipe, 4, 0.88), 160);
  }

  function shuffleKitchenSounds() {
    world.mixBell.bounce = 1.0;
    world.mixBell.swing = 0.55;
    audio.playShuffle();
    advanceDawn(0.12);

    const sizes = ['normal', 'normal', 'big', 'tiny'];
    world.objects.forEach((obj, i) => {
      const others = VOICE_IDS.filter((v) => v !== obj.nativeVoice);
      const v1 = others[Math.floor(Math.random() * others.length)];
      const voices = [v1];
      if (Math.random() < 0.35) {
        const rest = VOICE_IDS.filter((v) => v !== v1);
        voices.push(rest[Math.floor(Math.random() * rest.length)]);
      }
      obj.recipe = {
        voices,
        size: sizes[Math.floor(Math.random() * sizes.length)],
        wobble: Math.random() < 0.3,
      };
      setTimeout(() => {
        triggerKitchenObject(obj, { volume: 0.7, isEnsemble: true });
      }, 130 + i * 160);
    });
  }

  // Folded Blue Kitchen Towel: calmly closes the window back to quiet shaded dawn & restores native sounds!
  function resetKitchenCalm() {
    world.resetCloth.bounce = 1.0;
    world.resetCloth.sway = 0.45;
    world.ensemblePlaying = false;
    audio.playCalmReset();

    world.orbs = [];
    world.autoDrifts = [];
    world.bubbles = [];
    world.steam = [];

    const k = world.kitchen;
    k.windowOpened = false;
    k.dawnProgress = 0;
    k.demoDone = false;
    k.breezeWaveX = -1;
    k.wind = 0;
    k.elapsedPlayTime = 0;
    k.openedAtSec = null;

    world.objects.forEach((obj) => {
      obj.recipe = { voices: [obj.nativeVoice], size: 'normal', wobble: false };
      obj.vibrate = 0.45;
      addRipple(obj.x, obj.y, 'rgba(255,255,255,0.6)', obj.radius * 1.35);
    });
  }

  function toggleClockEnsemble() {
    world.ensemblePlaying = !world.ensemblePlaying;
    world.clock.bounce = 1.0;
    advanceDawn(0.08);
    if (world.ensemblePlaying) {
      world.ensembleStep = 0;
      world.ensembleTimer = 0.08;
      audio.playClockPulse(0);
    } else {
      audio.playSurfaceTap(0.5, true);
    }
  }

  function popSoapBubble(bubble) {
    const idx = world.bubbles.indexOf(bubble);
    if (idx < 0) return;
    world.bubbles.splice(idx, 1);
    bubblePopCount++;
    audio.playBubblePop(bubblePopCount);
    addRipple(bubble.x, bubble.y, 'rgba(255,255,255,0.9)', bubble.r * 2.0);
    spawnWaterDroplets(bubble.x, bubble.y, 4);
    advanceDawn(0.05);
  }

  // --- Hit Testing ---
  function getCanvasPos(evt) {
    const rect = canvas.getBoundingClientRect();
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
  }

  function findOrbAt(x, y) {
    for (let i = world.orbs.length - 1; i >= 0; i--) {
      const o = world.orbs[i];
      if (o.dragging) continue;
      const sc = o.recipe.size === 'big' ? 1.32 : o.recipe.size === 'tiny' ? 0.85 : 1.0;
      if (dist(x, y, o.x, o.y) <= o.radius * sc * 1.65) return o;
    }
    return null;
  }

  function findBubbleAt(x, y) {
    for (let i = world.bubbles.length - 1; i >= 0; i--) {
      const b = world.bubbles[i];
      if (dist(x, y, b.x, b.y) <= b.r * 1.45) return b;
    }
    return null;
  }

  function findObjectAt(x, y) {
    let best = null;
    let bestD = Infinity;
    world.objects.forEach((obj) => {
      const d = dist(x, y, obj.x, obj.y);
      if (d <= obj.radius * 1.25 && d < bestD) {
        best = obj;
        bestD = d;
      }
    });
    return best;
  }

  function findResonatorAt(x, y) {
    for (const res of world.resonators) {
      if (dist(x, y, res.x, res.y) <= res.radius * 1.35) return res;
    }
    return null;
  }

  function findSnapTarget(orb) {
    for (const res of world.resonators) {
      if (dist(orb.x, orb.y, res.x, res.y) <= res.radius * 1.45) {
        return { kind: 'resonator', target: res, x: res.x, y: res.y };
      }
    }
    for (const other of world.orbs) {
      if (other === orb || other.dragging) continue;
      const combined = new Set([...orb.recipe.voices, ...other.recipe.voices]);
      if (combined.size > 1 && dist(orb.x, orb.y, other.x, other.y) <= (orb.radius + other.radius) * 1.45) {
        return { kind: 'orb', target: other, x: other.x, y: other.y };
      }
    }
    let bestObj = null;
    let bestD = Infinity;
    for (const obj of world.objects) {
      const d = dist(orb.x, orb.y, obj.x, obj.y);
      if (d <= obj.radius * 1.52 && d < bestD) {
        bestObj = obj;
        bestD = d;
      }
    }
    if (bestObj) return { kind: 'object', target: bestObj, x: bestObj.x, y: bestObj.y };
    return null;
  }

  // --- Multi-Touch Pointer Events ---
  canvas.addEventListener('pointerdown', (evt) => {
    evt.preventDefault();
    audio.init();
    const { x, y } = getCanvasPos(evt);

    if (!world.started) {
      world.started = true;
      audio.playMorningWake();
      const chime = world.objects.find((o) => o.id === 'chime');
      if (chime) chime.angleVel += 2.2;
      addRipple(world.wakeChime.x, world.wakeChime.y, '#FFF8D6', world.unit * 0.34);
      return;
    }

    try {
      canvas.setPointerCapture(evt.pointerId);
    } catch (_) {}

    if (dist(x, y, world.clock.x, world.clock.y) <= world.clock.radius * 1.38) {
      toggleClockEnsemble();
      return;
    }
    if (dist(x, y, world.mixBell.x, world.mixBell.y) <= world.mixBell.radius * 1.45) {
      shuffleKitchenSounds();
      return;
    }
    if (dist(x, y, world.resetCloth.x, world.resetCloth.y) <= world.resetCloth.radius * 1.48) {
      resetKitchenCalm();
      return;
    }

    const orb = findOrbAt(x, y);
    if (orb) {
      orb.dragging = true;
      orb.pointerId = evt.pointerId;
      orb.vx = 0;
      orb.vy = 0;
      orb.trail = [{ x, y }];
      audio.playGrab();
      world.pointers.set(evt.pointerId, { kind: 'orb', orb, startX: x, startY: y, moved: false });
      return;
    }

    const bubble = findBubbleAt(x, y);
    if (bubble) {
      popSoapBubble(bubble);
      return;
    }

    const obj = findObjectAt(x, y);
    if (obj) {
      triggerKitchenObject(obj, { volume: 1.0 });
      advanceDawn(0.095);
      world.pointers.set(evt.pointerId, {
        kind: 'object',
        object: obj,
        startX: x,
        startY: y,
        moved: false,
        pluckedOrb: null,
      });
      return;
    }

    const res = findResonatorAt(x, y);
    if (res) {
      res.vibrate = 1.0;
      res.activeFlash = 0.85;
      if (res.id === 'wobble') {
        res.ripple = 1.0;
        spawnWaterDroplets(res.x, res.y - res.radius * 0.2, 6);
      }
      audio.playResonator(res.id);
      addRipple(res.x, res.y, '#FFFFFF', res.radius * 1.7);
      advanceDawn(0.06);
      return;
    }

    const wr = world.windowRect;
    if (x >= wr.x && x <= wr.x + wr.w && y >= wr.y && y <= wr.y + wr.h) {
      tapKitchenWindow();
      return;
    }

    audio.playSurfaceTap(x / world.width, y < world.height * 0.56);
    addRipple(x, y, 'rgba(255, 250, 232, 0.6)', 48);
    advanceDawn(0.045);
  });

  canvas.addEventListener('pointermove', (evt) => {
    const info = world.pointers.get(evt.pointerId);
    const { x, y } = getCanvasPos(evt);

    if (!info) {
      if (evt.buttons > 0 || evt.pointerType === 'touch') {
        const bubble = findBubbleAt(x, y);
        if (bubble) popSoapBubble(bubble);
      }
      return;
    }

    evt.preventDefault();
    if (dist(x, y, info.startX, info.startY) > 12) info.moved = true;

    if (info.kind === 'object' && info.moved && !info.pluckedOrb) {
      const obj = info.object;
      const newOrb = spawnSoundOrb(x, y, obj.recipe, obj.id);
      newOrb.dragging = true;
      newOrb.pointerId = evt.pointerId;
      newOrb.spawnScale = 0.92;
      newOrb.trail = [{ x, y }];
      info.pluckedOrb = newOrb;
      info.kind = 'orb';
      info.orb = newOrb;
      world.hasDraggedOnce = true;
      audio.playGrab();
    }

    if (info.kind === 'orb' && info.orb) {
      const orb = info.orb;
      orb.x = x;
      orb.y = y;
      world.hasDraggedOnce = true;

      orb.trail.push({ x, y });
      if (orb.trail.length > 12) orb.trail.shift();

      orb.snapTarget = findSnapTarget(orb);

      if (orb.snapTarget && orb.snapTarget.kind === 'resonator') {
        const res = orb.snapTarget.target;
        const onCooldown = orb.lastResonatorId === res.id && orb.resonatorCooldown > 0;
        if (!onCooldown && dist(orb.x, orb.y, res.x, res.y) <= res.radius * 0.96) {
          applyResonatorToOrb(res, orb, false);
        }
      }
    }
  });

  function handlePointerEnd(evt) {
    const info = world.pointers.get(evt.pointerId);
    if (!info) return;
    world.pointers.delete(evt.pointerId);

    if (info.kind === 'object' && !info.moved) {
      const obj = info.object;
      const angle = obj.y < world.height * 0.36 ? Math.PI * 0.48 : -Math.PI * 0.5 + (Math.random() - 0.5) * 0.65;
      const distOut = obj.radius * 1.15;
      const bx = Math.max(54, Math.min(world.width - 54, obj.x + Math.cos(angle) * distOut));
      const by = Math.max(92, Math.min(world.height * 0.72, obj.y + Math.sin(angle) * distOut));
      spawnSoundOrb(obj.x, obj.y, obj.recipe, obj.id, (bx - obj.x) * 3.6, (by - obj.y) * 3.6);
      return;
    }

    if (info.kind === 'orb' && info.orb) {
      const orb = info.orb;
      orb.dragging = false;
      orb.pointerId = null;

      if (!info.moved) {
        orb.vy = -100;
        orb.spawnScale = 0.8;
        audio.playRecipe(orb.recipe, 4, 0.88);
        addRipple(orb.x, orb.y, '#FFFFFF', 60);
        orb.snapTarget = null;
        return;
      }

      const snap = findSnapTarget(orb);
      orb.snapTarget = null;

      if (snap && snap.kind === 'object') {
        transferOrbToObject(orb, snap.target);
      } else if (snap && snap.kind === 'orb') {
        mergeOrbs(orb, snap.target);
      } else if (snap && snap.kind === 'resonator') {
        const onCooldown = orb.lastResonatorId === snap.target.id && orb.resonatorCooldown > 0;
        if (!onCooldown) {
          applyResonatorToOrb(snap.target, orb, true);
        } else {
          orb.vy = -220;
          orb.vx = (Math.random() - 0.5) * 65;
        }
      } else {
        orb.vx = (Math.random() - 0.5) * 24;
        orb.vy = -28;
        audio.playRecipe(orb.recipe, 3, 0.55);
      }
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  // --- Calm, Clean Simulation Loop ---
  let lastTime = performance.now();

  function update(dt) {
    world.time += dt;

    if (world.started && world.openProgress < 1) {
      world.openProgress = Math.min(1, world.openProgress + dt * 2.5);
    }

    if (world.started && !world.hasDraggedOnce && world.orbs.length > 0) {
      world.idleHintTimer += dt;
    } else {
      world.idleHintTimer = 0;
    }

    // --- ONE Crisp Dawn -> Sunlit Open-Window Transformation (< 60s guaranteed!) ---
    const k = world.kitchen;
    if (world.started && !k.windowOpened) {
      k.elapsedPlayTime += dt;
      // Natural sunrise guarantees opening well within 60s (~35.7s even hands-off; ~16-26s with play!)
      advanceDawn(dt * 0.028);
    }

    const targetOpen = k.windowOpened ? 1 : 0;
    k.windowOpen += (targetOpen - k.windowOpen) * Math.min(1, dt * 3.2);
    if (Math.abs(targetOpen - k.windowOpen) < 0.002) k.windowOpen = targetOpen;

    const targetSun = k.windowOpened ? 1 : 0;
    k.sunlight += (targetSun - k.sunlight) * Math.min(1, dt * 2.4);
    if (Math.abs(targetSun - k.sunlight) < 0.002) k.sunlight = targetSun;

    // Wind stays completely STILL before opening; surges cleanly during breeze wave; settles into gentle calm sunlit breeze!
    const restWind = k.windowOpened ? 0.24 : 0;
    k.wind += (restWind - k.wind) * Math.min(1, dt * 1.15);

    // Single crisp left-to-right breeze wave ringing each kitchen object ONE BY ONE cleanly!
    if (k.breezeWaveX >= 0) {
      k.breezeWaveX += dt * 0.44;
      const wavePx = k.breezeWaveX * world.width;
      world.objects.forEach((obj) => {
        if (!breezeTriggeredIds.has(obj.id) && wavePx >= obj.x) {
          breezeTriggeredIds.add(obj.id);
          if (obj.id === 'chime') obj.angleVel += 4.2;
          triggerKitchenObject(obj, { volume: 0.84, isEnsemble: true });
        }
      });
      if (k.breezeWaveX > 1.25) {
        k.breezeWaveX = -1;
      }
    }

    // Wall Analog Clock Ensemble (ONLY plays when player deliberately taps the clock!)
    world.clock.bounce = Math.max(0, world.clock.bounce - dt * 3.5);
    world.mixBell.bounce = Math.max(0, world.mixBell.bounce - dt * 3.5);
    world.mixBell.swing *= Math.pow(0.05, dt);
    world.resetCloth.bounce = Math.max(0, world.resetCloth.bounce - dt * 3.5);
    world.resetCloth.sway *= Math.pow(0.08, dt);

    if (world.ensemblePlaying) {
      const beatSec = 0.58;
      world.clock.pendulumAngle = Math.sin(world.time * (Math.PI / beatSec)) * 0.34;
      world.ensembleTimer -= dt;
      if (world.ensembleTimer <= 0) {
        world.ensembleTimer += beatSec;
        audio.playClockPulse(world.ensembleStep);
        const ordered = [...world.objects].sort((a, b) => a.ensembleOrder - b.ensembleOrder);
        const obj = ordered[world.ensembleStep % ordered.length];
        if (obj) triggerKitchenObject(obj, { volume: 0.8, isEnsemble: true });
        world.ensembleStep++;
      }
    } else {
      world.clock.pendulumAngle *= Math.pow(0.04, dt);
    }

    const draggedOrbs = world.orbs.filter((o) => o.dragging);
    const primaryDragged = draggedOrbs[0] || null;

    // Update all 6 Real Kitchen Objects
    world.objects.forEach((obj) => {
      if (obj.activeTimer > 0) obj.activeTimer = Math.max(0, obj.activeTimer - dt);
      obj.vibrate = Math.max(0, obj.vibrate - dt * 2.6);
      obj.ripple = Math.max(0, obj.ripple - dt * 1.4);
      obj.ensembleGlow = Math.max(0, obj.ensembleGlow - dt * 2.0);
      obj.earTwitch = Math.max(0, obj.earTwitch - dt * 3.5);

      const windPush = obj.id === 'chime' && k.wind > 0.02
        ? Math.sin(world.time * (2.6 + k.wind * 3.2)) * k.wind * 3.4
        : 0;
      const stiffness = obj.id === 'chime' ? 18 : 65;
      const damping = obj.id === 'chime' ? 2.6 : 7.5;
      obj.angleVel += (-stiffness * obj.angle - damping * obj.angleVel + windPush) * dt;
      obj.angle += obj.angleVel * dt;

      if (obj.lidLift > 0 || obj.lidVel !== 0) {
        obj.lidLift += obj.lidVel * dt;
        obj.lidVel -= 620 * dt;
        if (obj.lidLift < 0) {
          obj.lidLift = 0;
          obj.lidVel = Math.abs(obj.lidVel) > 40 ? -obj.lidVel * 0.35 : 0;
        }
      }

      let hovered = false;
      draggedOrbs.forEach((o) => {
        if (o.snapTarget && o.snapTarget.kind === 'object' && o.snapTarget.target === obj) hovered = true;
      });
      obj.hoverGlow += ((hovered ? 1 : 0) - obj.hoverGlow) * Math.min(1, dt * 11);

      if (obj.id === 'meow') {
        obj.blinkTimer -= dt;
        if (obj.blinkTimer <= 0) {
          obj.blinking = 0.15;
          obj.blinkTimer = 2.6 + Math.random() * 4.0;
        }
        if (obj.blinking > 0) obj.blinking -= dt;
        obj.mouthOpen = Math.max(0, obj.mouthOpen - dt * 2.5);

        if (primaryDragged) {
          const dx = primaryDragged.x - obj.x;
          const dy = primaryDragged.y - obj.y;
          const len = Math.hypot(dx, dy) || 1;
          obj.lookX += (dx / len - obj.lookX) * Math.min(1, dt * 9);
          obj.lookY += (dy / len - obj.lookY) * Math.min(1, dt * 9);
        } else {
          obj.lookX += (0 - obj.lookX) * Math.min(1, dt * 3);
          obj.lookY += (0 - obj.lookY) * Math.min(1, dt * 3);
        }
      }
    });

    // Update 3 Real Resonators
    world.resonators.forEach((res) => {
      res.vibrate = Math.max(0, res.vibrate - dt * 3.0);
      res.ripple = Math.max(0, res.ripple - dt * 1.4);
      res.activeFlash = Math.max(0, res.activeFlash - dt * 2.2);
      let hovered = false;
      draggedOrbs.forEach((o) => {
        if (o.snapTarget && o.snapTarget.kind === 'resonator' && o.snapTarget.target === res) hovered = true;
      });
      res.hoverGlow += ((hovered ? 1 : 0) - res.hoverGlow) * Math.min(1, dt * 11);
    });

    // Update Floating Sound-Bubbles
    world.orbs.forEach((orb) => {
      orb.spawnScale += (1 - orb.spawnScale) * Math.min(1, dt * 10);
      if (orb.resonatorCooldown > 0) orb.resonatorCooldown -= dt;

      if (!orb.dragging) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        orb.vx *= Math.pow(0.06, dt);
        orb.vy *= Math.pow(0.06, dt);

        world.orbs.forEach((other) => {
          if (other === orb || other.dragging) return;
          const dx = orb.x - other.x;
          const dy = orb.y - other.y;
          const d = Math.hypot(dx, dy);
          const minD = (orb.radius + other.radius) * 1.15;
          if (d > 0.1 && d < minD) {
            const push = (minD - d) * 3.2 * dt;
            orb.x += (dx / d) * push;
            orb.y += (dy / d) * push;
          }
        });

        const padX = orb.radius * 1.3;
        const topPad = world.clock.y + world.clock.radius * 1.25;
        const botPad = world.height * 0.74;
        if (orb.x < padX) { orb.x = padX; orb.vx = Math.abs(orb.vx) * 0.4; }
        if (orb.x > world.width - padX) { orb.x = world.width - padX; orb.vx = -Math.abs(orb.vx) * 0.4; }
        if (orb.y < topPad) { orb.y = topPad; orb.vy = Math.abs(orb.vy) * 0.4; }
        if (orb.y > botPad) { orb.y = botPad; orb.vy = -Math.abs(orb.vy) * 0.4; }

        if (orb.trail.length > 0) orb.trail.shift();
      }
    });

    // Update Soap Bubbles
    for (let i = world.bubbles.length - 1; i >= 0; i--) {
      const b = world.bubbles[i];
      b.life -= dt;
      b.x += (b.vx + k.wind * 44 + Math.sin(world.time * 2.2 + b.phase) * 20) * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.45, dt);
      if (b.life <= 0 || b.y < -b.r * 2 || b.x > world.width + b.r * 2) {
        world.bubbles.splice(i, 1);
      }
    }

    // Update Steam Puffs
    for (let i = world.steam.length - 1; i >= 0; i--) {
      const s = world.steam[i];
      s.life -= dt;
      s.x += (s.vx + k.wind * 42 + Math.sin(world.time * 2 + i) * 10) * dt;
      s.y += s.vy * dt;
      s.r += s.grow * dt;
      if (s.life <= 0) world.steam.splice(i, 1);
    }

    // Update Water Droplets
    for (let i = world.droplets.length - 1; i >= 0; i--) {
      const d = world.droplets[i];
      d.life -= dt;
      d.vy += 680 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.life <= 0) world.droplets.splice(i, 1);
    }

    // Update Ripples
    for (let i = world.ripples.length - 1; i >= 0; i--) {
      const rp = world.ripples[i];
      rp.life -= dt * 2.2;
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 7);
      if (rp.life <= 0) world.ripples.splice(i, 1);
    }

    // Update Single Quiet Demo Drift
    for (let i = world.autoDrifts.length - 1; i >= 0; i--) {
      const ad = world.autoDrifts[i];
      ad.t += dt / ad.dur;
      const p = Math.min(1, ad.t);
      const inv = 1 - p;
      ad.x = inv * inv * ad.sx + 2 * inv * p * ad.mx + p * p * ad.tx;
      ad.y = inv * inv * ad.sy + 2 * inv * p * ad.my + p * p * ad.ty;
      if (ad.t >= 1) {
        const dst = ad.target;
        dst.recipe = cloneRecipe(ad.recipe);
        dst.vibrate = 1.0;
        audio.playTransfer();
        addRipple(dst.x, dst.y, '#FFFFFF', dst.radius * 1.8);
        setTimeout(() => triggerKitchenObject(dst, { volume: 0.9 }), 150);
        world.autoDrifts.splice(i, 1);
      }
    }
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    renderer.render(world);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  window.__KitchenSoundWorld = world;
})();

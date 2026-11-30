(function () {
  'use strict';
  const M06 = (window.M06 = window.M06 || {});
  const { art, toys, sound } = M06;
  const { INK, roundRect, inkOutline, drawTinyStar, drawTinyHeart } = art;

  // Tool home positions matching the pegboard & workbench layout of assets/m06.jpg
  function createInitialTools() {
    return [
      // Pegboard tools (y ~ 256)
      { id: 'wrench',      hx: 224, hy: 256, x: 224, y: 256, r: 44, home: 'peg' },
      { id: 'hammer',      hx: 312, hy: 256, x: 312, y: 256, r: 44, home: 'peg' },
      { id: 'screwdriver', hx: 410, hy: 256, x: 410, y: 256, r: 44, home: 'peg' },
      { id: 'pump',        hx: 492, hy: 256, x: 492, y: 256, r: 44, home: 'peg' },
      { id: 'needle',      hx: 568, hy: 256, x: 568, y: 256, r: 44, home: 'peg' },
      { id: 'brush',       hx: 636, hy: 256, x: 636, y: 256, r: 44, home: 'peg' },
      // Workbench supplies & parts
      { id: 'button',      hx: 80,  hy: 468, x: 80,  y: 468, r: 42, home: 'bench' },
      { id: 'oilcan',      hx: 158, hy: 486, x: 158, y: 486, r: 42, home: 'bench' },
      { id: 'glue',        hx: 232, hy: 428, x: 232, y: 428, r: 42, home: 'bench' },
      { id: 'sponge',      hx: 306, hy: 472, x: 306, y: 472, r: 42, home: 'bench' },
      { id: 'key',         hx: 350, hy: 528, x: 350, y: 528, r: 38, home: 'bench' },
      { id: 'patch',       hx: 392, hy: 558, x: 392, y: 558, r: 44, home: 'bench', patchStyle: toys.PATCH_STYLES[0] },
      { id: 'wheel',       hx: 736, hy: 496, x: 736, y: 496, r: 68, home: 'bench', visible: true },
    ];
  }

  function createBlockTower() {
    const colors = ['#60a05c', '#e4a63a', '#4f8dc2', '#e0584a', '#ecc84a', '#5aa062', '#d94c42'];
    const blocks = [];
    const baseX = 456, baseY = 860;
    for (let i = 0; i < 6; i++) {
      blocks.push({
        id: i,
        shape: i === 5 ? 'tri' : 'box',
        color: colors[i % colors.length],
        hx: baseX + (i % 2 === 0 ? -1 : 1) * 1.5,
        hy: baseY - i * 38,
        x: baseX,
        y: baseY - i * 38,
        vx: 0,
        vy: 0,
        angle: 0,
        va: 0,
        w: 44 - i * 2,
        h: 36,
        tumbled: false,
      });
    }
    return blocks;
  }

  function createInitialState() {
    const firstToy = toys.createToyOrder(0);
    const dustMotes = [];
    for (let i = 0; i < 28; i++) {
      dustMotes.push({
        x: 340 + Math.random() * 1020,
        y: 120 + Math.random() * 740,
        r: 1.5 + Math.random() * 2.6,
        vx: -4 - Math.random() * 8,
        vy: 2 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.45,
      });
    }

    return {
      time: 0,
      dayPhase: 0.08, // Starts warm sunlit morning (exact m06.jpg lighting!)
      idleSeconds: 0,
      orderIndex: 0,
      repairedCount: 0,
      interactionCount: 0,

      // Selected craft colors (changeable by tapping jars, spools, or fabric basket!)
      threadColorIdx: 0,
      buttonColorIdx: 0,
      patchStyleIdx: 0,

      // Active workbench toy & transition animation
      activeToy: firstToy,
      phase: 'repair', // 'repair' | 'celebrate' | 'entering'
      phaseTimer: 0,
      leapingToy: null,
      deliveryAnim: null, // smooth wooden delivery slide for incoming broken toys!
      autoToolAnim: null, // animated tool flying out to repair when player clicks a tool OR taps a broken part!

      // Persistent repaired toys accumulated on the sunlit display shelf AND playing on the floor!
      shelfToys: [],
      floorToys: [],

      // Starter ambient characters from m06.jpg
      dino: { x: 356, y: 785, excitedTimer: 0, restackTimer: 0 },
      basketTeddyWave: 0,
      train: { t: 0.45, speed: 0.095, dir: 1, boost: 0, puffs: [] },

      // Interactive wooden block tower (can crumble & restack!)
      blocks: createBlockTower(),
      towerTumbled: false,
      towerRestackTimer: 0,

      // Shopkeeper Owl (perched right behind right-center of workbench!)
      owl: {
        x: 848,
        y: 320,
        mood: 'idle', // idle | watching | guiding | happy | surprised | reading | dozing
        moodTimer: 0,
        blinkTimer: 0,
        nextBlink: 2.5,
        tilt: 0,
        hintToolId: null,
      },

      // Animal customer waiting at the right side of workbench (positioned slightly below windowsill shelf!)
      customer: {
        species: firstToy.customerSpecies,
        x: 1068,
        y: 472,
        alpha: 1,
        emotion: 'worried', // worried | curious | startled | excited | overjoyed
        emoTimer: 0,
      },

      // Tools & current pointer drag state
      tools: createInitialTools(),
      heldTool: null,
      pointer: { x: 720, y: 480, down: false, downX: 720, downY: 480, prevX: 720, prevY: 480 },

      // Liquid, curing, soaking & crumbling simulations!
      dustMotes,
      fallingDrops: [],   // oil drops, glue blobs, water drops, soap bubbles, mud drips
      benchStains: [],    // persistent soaking oil stains, curing glue puddles, drying water smears
      benchDebris: [],    // persistent flaking rust dust, wood shavings, cotton fluff (sweepable!)
      particles: [],      // sparkles, stars, hearts, steam, musical notes, brush puffs

      // Ambient interactive props
      lampAngle: 0.02,
      lampVel: 0,
      bellAngle: 0.28,
      bellVel: 0,
      breeze: 0,
      fairyRipple: 0,
      fairyRipplePos: 0,
      nextAmbientEvent: 14,
      dripAccum: 0,
    };
  }

  // Find which tool is best needed next so Owl can gently point without any text!
  function getRecommendedToolId(toy) {
    if (!toy) return null;
    const active = toys.getActiveTasks(toy);
    if (!active.length) return null;
    const t = active[0].type;
    if (t === 'wheel') return 'wheel';
    if (t === 'screw') return 'screwdriver';
    if (t === 'stitch') return 'needle';
    if (t === 'oil') return 'oilcan';
    if (t === 'glue') return 'glue';
    if (t === 'patch') return 'patch';
    if (t === 'button') return 'button';
    if (t === 'wind') return 'key';
    if (t === 'pump') return 'pump';
    if (t === 'wash') return 'sponge';
    if (t === 'hammer') return 'hammer';
    return null;
  }

  function spawnSparkles(state, x, y, count = 8, kind = 'star') {
    const cols = ['#ffe478', '#fff7d4', '#f4a261', '#eb7a88', '#8ad2e8'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 115;
      state.particles.push({
        kind,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        r: 5 + Math.random() * 6,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 0.8 + Math.random() * 0.65,
        maxLife: 1.45,
      });
    }
  }

  function spawnLiquidDrop(state, x, y, kind, targetY) {
    state.fallingDrops.push({
      kind, // 'oil' | 'glue' | 'mud' | 'water' | 'bubble'
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: (Math.random() - 0.5) * 26,
      vy: kind === 'bubble' ? -30 - Math.random() * 35 : 35 + Math.random() * 45,
      r: kind === 'glue' ? 7 + Math.random() * 3 : kind === 'bubble' ? 6 + Math.random() * 7 : 5 + Math.random() * 2.5,
      targetY: targetY || (465 + Math.random() * 75),
      life: kind === 'bubble' ? 1.4 + Math.random() * 0.9 : 3.0,
    });
  }

  function addBenchStain(state, x, y, kind) {
    // Clamp roughly onto wooden workbench top surface
    const sx = Math.max(120, Math.min(1040, x));
    const sy = Math.max(418, Math.min(542, y));
    if (state.benchStains.length > 36) state.benchStains.shift();
    state.benchStains.push({
      kind, // 'oil' | 'glue' | 'water'
      x: sx,
      y: sy,
      r: kind === 'glue' ? 8 : 6,
      maxR: kind === 'oil' ? 24 + Math.random() * 12 : kind === 'glue' ? 17 + Math.random() * 7 : 20 + Math.random() * 8,
      age: 0,
      wet: 1.0, // glue cures 1->0.14; water evaporates 1->0; oil soaks & spreads!
      wobble: 0,
    });
  }

  function addBenchDebris(state, x, y, kind, count = 3) {
    for (let i = 0; i < count; i++) {
      if (state.benchDebris.length > 65) state.benchDebris.shift();
      state.benchDebris.push({
        kind, // 'rust' | 'shaving' | 'cotton'
        x: Math.max(130, Math.min(1020, x + (Math.random() - 0.5) * 56)),
        y: Math.max(430, Math.min(545, y + (Math.random() - 0.5) * 32)),
        vx: (Math.random() - 0.5) * 40,
        vy: -25 - Math.random() * 30,
        restY: Math.max(468, Math.min(548, 492 + Math.random() * 48)),
        rot: Math.random() * Math.PI * 2,
        r: kind === 'cotton' ? 6 + Math.random() * 4 : 3.5 + Math.random() * 3,
        settled: false,
      });
    }
  }

  function tumbleBlockTower(state, pushX = 0) {
    if (state.towerTumbled) return;
    state.towerTumbled = true;
    state.towerRestackTimer = 6.5;
    state.dino.excitedTimer = 2.0;
    sound.blockTumble();
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      b.tumbled = true;
      const dir = pushX !== 0 ? Math.sign(pushX) : (i % 2 === 0 ? -1 : 1);
      b.vx = dir * (65 + Math.random() * 110) + (Math.random() - 0.5) * 70;
      b.vy = -120 - Math.random() * 140 - i * 18;
      b.va = (Math.random() - 0.5) * 9;
    }
  }

  function restackBlockTower(state) {
    state.towerTumbled = false;
    state.dino.excitedTimer = 1.6;
    sound.woodTap(1.2, 0.22);
    for (const b of state.blocks) {
      b.tumbled = false;
      b.vx = 0;
      b.vy = 0;
      b.va = 0;
    }
  }

  function getToolForTaskType(state, type) {
    const map = {
      wheel: 'wheel',
      screw: 'screwdriver',
      stitch: 'needle',
      oil: 'oilcan',
      glue: 'glue',
      patch: 'patch',
      button: 'button',
      wind: 'key',
      pump: 'pump',
      wash: 'sponge',
      hammer: 'hammer',
    };
    const id = map[type] || 'hammer';
    return state.tools.find((t) => t.id === id) || state.tools[1];
  }

  // Advance a specific broken task with rich material/liquid/sound feedback!
  // Works with ANY tool or direct tap (no strict tool/order gating!) while preserving each tool's unique visual & liquid effects.
  function advanceTask(state, toy, task, tool, isTap, dt) {
    if (!toy || !task || task.done) return false;
    const toolId = tool ? tool.id : null;
    const isNaturalMatch = toolId ? toys.toolMatchesTask(toolId, task.type) : true;

    state.interactionCount++;
    state.idleSeconds = 0;
    state.owl.mood = 'watching';
    state.owl.moodTimer = 1.6;
    state.owl.hintToolId = null;
    if (state.customer && state.customer.emotion !== 'overjoyed') {
      state.customer.emotion = 'excited';
      state.customer.emoTimer = 2.0;
    }

    // Apply player's chosen custom thread / button / fabric swatch!
    if (task.type === 'stitch' || toolId === 'needle') toy.custom.stitchColor = toys.THREAD_COLORS[state.threadColorIdx];
    if (task.type === 'button' || toolId === 'button') toy.custom.buttonColor = toys.BUTTON_COLORS[state.buttonColorIdx];
    if (task.type === 'patch' || toolId === 'patch') toy.custom.patchStyle = toys.PATCH_STYLES[state.patchStyleIdx];

    const worldSpotX = toy.x + task.ox * toy.scale;
    const worldSpotY = toy.y + task.oy * toy.scale;

    // Instant snap parts (wheel, patch, button) lock on with a juicy KACHI!
    if (task.type === 'wheel' || task.type === 'patch' || task.type === 'button') {
      task.progress = 1;
      task.done = true;
      toy.happyBounce = 0.95;
      sound.snapClick(1.08);
      spawnSparkles(state, worldSpotX, worldSpotY, 16, 'star');
      if (task.type === 'patch') {
        sound.glueSquish(1.05);
        spawnLiquidDrop(state, worldSpotX, worldSpotY + 6, 'glue');
      } else if (task.type === 'wheel') {
        addBenchDebris(state, worldSpotX, worldSpotY + 18, 'rust', 3);
      }
      onTaskCompleted(state, toy);
      return true;
    }

    // Progressive tactile repairs:
    // Tap completes 1 FULL stage immediately (so a 5-year-old can tap through every stage effortlessly with instant visible change!),
    // while dragging smoothly progresses rapidly to completion too!
    const mul = isNaturalMatch ? 1.35 : 1.1;
    const stepAmt = isTap ? 1.0 : Math.max(dt * 1.45 * mul, 0.035);
    const prevStep = Math.floor(task.progress * 4);
    task.progress = Math.min(1, task.progress + stepAmt);
    const nextStep = Math.floor(task.progress * 4);

    if (nextStep > prevStep || isTap) {
      // Combine the broken part's effect AND the chosen tool's signature liquid/material effect!
      const effectType = (toolId === 'oilcan' || task.type === 'oil') ? 'oil'
        : (toolId === 'glue' || task.type === 'glue') ? 'glue'
        : (toolId === 'sponge' || task.type === 'wash') ? 'wash'
        : (toolId === 'needle' || task.type === 'stitch') ? 'stitch'
        : (toolId === 'pump' || task.type === 'pump') ? 'pump'
        : (toolId === 'key' || task.type === 'wind') ? 'wind'
        : (toolId === 'screwdriver' || toolId === 'wrench' || task.type === 'screw') ? 'screw'
        : 'hammer';

      if (effectType === 'oil') {
        sound.oilDrip(0.95 + task.progress * 0.3);
        spawnLiquidDrop(state, worldSpotX, worldSpotY, 'oil', 495 + Math.random() * 45);
        addBenchDebris(state, worldSpotX, worldSpotY + 28, 'rust', 2);
        toy.oiledShine = Math.max(toy.oiledShine, task.progress);
      } else if (effectType === 'glue') {
        sound.glueSquish(0.95 + task.progress * 0.2);
        spawnLiquidDrop(state, worldSpotX, worldSpotY + 4, 'glue', 500 + Math.random() * 42);
      } else if (effectType === 'wash') {
        sound.soapBubble(0.9 + task.progress * 0.4);
        spawnLiquidDrop(state, worldSpotX, worldSpotY, 'bubble');
        spawnLiquidDrop(state, worldSpotX, worldSpotY, 'bubble');
        spawnLiquidDrop(state, worldSpotX, worldSpotY + 10, 'water', 502 + Math.random() * 38);
      } else if (effectType === 'stitch') {
        sound.stitchPull(nextStep);
        addBenchDebris(state, worldSpotX, worldSpotY + 25, 'cotton', 1);
        spawnSparkles(state, worldSpotX, worldSpotY, 4, 'star');
      } else if (effectType === 'screw') {
        sound.screwTurn(task.progress);
        addBenchDebris(state, worldSpotX, worldSpotY + 26, 'shaving', 2);
      } else if (effectType === 'wind') {
        sound.windUp(nextStep);
        spawnSparkles(state, worldSpotX, worldSpotY, 5, 'note');
      } else if (effectType === 'pump') {
        sound.pumpWhoosh(task.progress);
        toy.happyBounce = 0.45;
        spawnSparkles(state, worldSpotX, worldSpotY - 12, 4, 'star');
      } else {
        sound.woodTap(1.1 + task.progress * 0.35, 0.26);
        addBenchDebris(state, worldSpotX, worldSpotY + 35, 'shaving', 2);
        toy.happyBounce = 0.4;
        spawnSparkles(state, worldSpotX, worldSpotY, 5, 'star');
      }
      if (toolId === 'brush') {
        toy.polished = Math.min(1, toy.polished + 0.45);
        sound.brushSweep();
      }
    }

    if (task.progress >= 1 && !task.done) {
      task.done = true;
      toy.happyBounce = 1.0;
      sound.snapClick(1.15);
      spawnSparkles(state, worldSpotX, worldSpotY, 16, 'star');
      onTaskCompleted(state, toy);
    }
    return true;
  }

  // Launch a cute animated tool swing/hop onto a broken spot when clicking a tool OR tapping a broken part!
  function triggerAutoToolRepair(state, tool, targetTask) {
    const toy = state.activeToy;
    if (!toy || state.phase !== 'repair') return false;
    const active = toys.getActiveTasks(toy);
    if (!active.length) return false;

    const chosenTask = targetTask
      || active.find((tk) => tool && toys.toolMatchesTask(tool.id, tk.type))
      || active[0];
    const chosenTool = tool || getToolForTaskType(state, chosenTask.type);
    const tx = toy.x + chosenTask.ox * toy.scale;
    const ty = toy.y + chosenTask.oy * toy.scale;

    // Immediately apply visible repair progress so feedback is instant AND animate the tool flying there!
    advanceTask(state, toy, chosenTask, chosenTool, true, 0.25);

    // If a wheel just snapped onto the car, keep it attached (no return-to-desk animation!)
    if (chosenTool.id === 'wheel' && chosenTask.type === 'wheel' && chosenTask.done) {
      chosenTool.visible = false;
      chosenTool.x = chosenTool.hx;
      chosenTool.y = chosenTool.hy;
      state.autoToolAnim = null;
      return true;
    }

    state.autoToolAnim = {
      tool: chosenTool,
      sx: chosenTool.hx,
      sy: chosenTool.hy,
      tx,
      ty,
      t: 0,
      dur: 0.42,
    };
    return true;
  }

  // Check & apply repair progress when dragging/dropping a tool onto the active toy
  function applyToolToToy(state, tool, x, y, dt, isTap) {
    const toy = state.activeToy;
    if (!toy || state.phase !== 'repair') return false;

    const localX = (x - toy.x) / toy.scale;
    const localY = (y - toy.y) / toy.scale;
    const distCenter = Math.hypot(localX, localY);

    // Extra polish sparkle when rubbing Brush over toy
    if (tool.id === 'brush' && distCenter < 180) {
      toy.polished = Math.min(1, toy.polished + dt * 0.9);
    }

    const active = toys.getActiveTasks(toy);
    if (!active.length) return false;

    // 1. SUPER-FORGIVING WHEEL / SNAP-PART MAGNET:
    // Dragging the wheel anywhere near the car OR anywhere in the central/right half of the screen snaps it straight onto the axle!
    const exactMatch = active.find((tk) => toys.toolMatchesTask(tool.id, tk.type));
    if (exactMatch) {
      const movedTowardToy = Math.hypot(x - tool.hx, y - tool.hy) > 36;
      const inWideZone = x >= 180 && x <= 1160 && y >= 180 && y <= 700;
      if (distCenter < 240 || (tool.id === 'wheel' && (distCenter < 310 || (isTap && inWideZone && movedTowardToy)))) {
        const ok = advanceTask(state, toy, exactMatch, tool, true, dt);
        if (ok && tool.id === 'wheel') {
          tool.visible = false;
          state.heldTool = null;
        }
        return ok;
      }
    }

    // 2. ANY tool dragged anywhere near the active toy repairs the closest unfinished broken spot (no pinpoint aiming needed!)
    let closest = null;
    let bestD = Infinity;
    for (const tk of active) {
      const d = Math.hypot(localX - tk.ox, localY - tk.oy);
      if (d < bestD) {
        bestD = d;
        closest = tk;
      }
    }
    if (closest && (bestD <= closest.r + 125 || distCenter < 220)) {
      return advanceTask(state, toy, closest, tool, isTap, dt);
    }

    return false;
  }

  function onTaskCompleted(state, toy) {
    if (toys.isToyFullyRepaired(toy)) {
      state.phase = 'celebrate';
      state.phaseTimer = 2.3; // Snappy celebration: toy wakes up & dances, Cat leaps with joy!
      state.repairedCount++;
      state.owl.mood = 'happy';
      state.owl.moodTimer = 3.6;
      state.owl.hintToolId = null;
      state.customer.emotion = 'overjoyed';
      state.customer.emoTimer = 4.0;
      state.fairyRipple = 1.0;
      state.fairyRipplePos = 0;

      sound.repairComplete();
      setTimeout(() => sound.animalVoice('happy', 1.05 + (state.orderIndex % 3) * 0.08), 220);
      setTimeout(() => sound.toyPlay(toy.kind), 540);
      setTimeout(() => sound.animalVoice('happy', 1.18), 950);
      spawnSparkles(state, toy.x, toy.y - 16, 28, 'star');
      spawnSparkles(state, toy.x, toy.y - 42, 12, 'heart');
      spawnSparkles(state, state.customer.x, state.customer.y - 54, 14, 'heart');
    } else {
      sound.animalVoice('curious', 1.0 + (state.orderIndex % 3) * 0.08);
    }
  }

  function launchToyToFloor(state) {
    const toy = state.activeToy;
    if (!toy) return;
    // Place completed toys onto BOTH the sunlit display shelf (starting with Toy #1!) AND the lively wooden floor!
    const putOnShelf = state.shelfToys.length < 4 && (state.shelfToys.length === 0 || state.shelfToys.length <= state.floorToys.length);
    if (putOnShelf) {
      const slot = state.shelfToys.length;
      const shelfSlots = [
        { x: 1126, y: 384 },
        { x: 1204, y: 384 },
        { x: 1280, y: 384 },
        { x: 1340, y: 384 },
      ];
      const dest = shelfSlots[slot];
      state.leapingToy = {
        toy,
        toShelf: true,
        shelfIdx: slot,
        sx: toy.x,
        sy: toy.y,
        dx: dest.x,
        dy: dest.y,
        t: 0,
      };
    } else {
      const destX = 320 + Math.random() * 760;
      const destY = 735 + Math.random() * 130;
      state.leapingToy = {
        toy,
        toShelf: false,
        sx: toy.x,
        sy: toy.y,
        dx: destX,
        dy: destY,
        t: 0,
      };
    }
    state.activeToy = null;
  }

  function bringNextCustomer(state) {
    state.orderIndex++;
    const nextToy = toys.createToyOrder(state.orderIndex);
    // Start sliding visibly onto the workbench from the right doorway side!
    nextToy.x = 980;
    nextToy.y = 438;
    nextToy.happyBounce = 0.65;

    state.activeToy = nextToy;
    state.phase = 'repair';
    state.phaseTimer = 0;
    state.deliveryAnim = { t: 0, dur: 0.9, sx: 980, dx: 525 };
    state.customer = {
      species: nextToy.customerSpecies,
      x: 1320, // walks/hops visibly in from the right edge to 1068!
      y: 472,
      alpha: 0.2,
      emotion: 'worried',
      emoTimer: 0,
    };
    // Ring brass shop bell with golden chime sparkle!
    state.bellVel = 11.5;
    state.fairyRipple = 1.0;
    state.fairyRipplePos = 0;
    sound.shopBell();
    spawnSparkles(state, 1022, 92, 10, 'star');
    setTimeout(() => sound.animalVoice('worried', 0.96 + (state.orderIndex % 3) * 0.08), 320);

    // Wake Owl if dozing or reading!
    if (state.owl.mood === 'dozing' || state.owl.mood === 'reading') {
      state.owl.mood = 'idle';
      sound.owlHoot('gentle');
    }

    // Show spare wheel on workbench whenever the active toy needs a wheel!
    const wheelTool = state.tools.find((t) => t.id === 'wheel');
    if (wheelTool) {
      wheelTool.visible = nextToy.tasks.some((tk) => tk.type === 'wheel');
      wheelTool.x = wheelTool.hx + (wheelTool.visible ? 180 : 0);
      wheelTool.y = wheelTool.hy - (wheelTool.visible ? 28 : 0);
    }
  }

  // Update whole continuous world each frame (dt in seconds, capped at 0.05)
  function updateState(state, dt) {
    state.time += dt;
    state.idleSeconds += dt;
    // Gentle day-to-twilight-to-dawn cycle (~140s per full cycle, visible change within 35s!)
    state.dayPhase = (state.dayPhase + dt / 140) % 1;

    // 1. Dust motes drifting in sunbeams
    for (const m of state.dustMotes) {
      m.x += (m.vx - state.breeze * 48) * dt;
      m.y += (m.vy + Math.sin(state.time + m.phase) * 4) * dt;
      if (m.x < 220) m.x = 1380;
      if (m.y > 880) m.y = 110;
    }

    // 2. Swaying brass lamp & ringing shop bell (damped harmonic oscillators)
    state.lampVel += (-12 * state.lampAngle - 1.4 * state.lampVel + state.breeze * 1.4) * dt;
    state.lampAngle += state.lampVel * dt;

    state.bellVel += (-36 * state.bellAngle - 2.6 * state.bellVel) * dt;
    state.bellAngle += state.bellVel * dt;

    state.breeze = Math.max(0, state.breeze - dt * 0.55);
    if (state.fairyRipple > 0) {
      state.fairyRipplePos += dt * 7;
      if (state.fairyRipplePos > 11) state.fairyRipple = 0;
    }
    if (state.basketTeddyWave > 0) state.basketTeddyWave = Math.max(0, state.basketTeddyWave - dt);
    if (state.dino.excitedTimer > 0) state.dino.excitedTimer = Math.max(0, state.dino.excitedTimer - dt);

    // 3. Owl shopkeeper AI (blinking, guiding after pause, reading, dozing when idle!)
    const owl = state.owl;
    owl.nextBlink -= dt;
    if (owl.nextBlink <= 0) {
      owl.blinkTimer = 0.15;
      owl.nextBlink = 2.6 + Math.random() * 3.5;
    }
    if (owl.blinkTimer > 0) owl.blinkTimer -= dt;
    if (owl.moodTimer > 0) {
      owl.moodTimer -= dt;
      if (owl.moodTimer <= 0) {
        owl.mood = 'idle';
        owl.hintToolId = null;
      }
    }

    // Gentle zero-text hint if child hasn't moved for 6.5s during repair
    if (state.phase === 'repair' && state.idleSeconds > 6.5 && state.idleSeconds < 14 && owl.mood === 'idle') {
      owl.mood = 'guiding';
      owl.moodTimer = 5.5;
      owl.hintToolId = getRecommendedToolId(state.activeToy);
    } else if (state.idleSeconds > 16 && state.idleSeconds <= 27 && owl.mood === 'idle') {
      owl.mood = 'reading';
      owl.moodTimer = 9;
    } else if (state.idleSeconds > 27 && owl.mood !== 'dozing') {
      owl.mood = 'dozing';
      owl.moodTimer = 14;
    }
    owl.tilt += ((owl.mood === 'guiding' ? -0.14 : owl.mood === 'watching' ? -0.07 : 0) - owl.tilt) * Math.min(1, dt * 5);

    // 4. Animal Customer animation & smooth entry
    const cust = state.customer;
    if (cust) {
      cust.x += (1068 - cust.x) * Math.min(1, dt * 4);
      cust.alpha = Math.min(1, cust.alpha + dt * 2.2);
      if (cust.emoTimer > 0) {
        cust.emoTimer -= dt;
        if (cust.emoTimer <= 0 && state.phase === 'repair') {
          cust.emotion = state.activeToy && state.activeToy.tasks.some((tk) => tk.done) ? 'curious' : 'worried';
        }
      }
    }

    // 5. Active toy timers, theatrical delivery slide & celebration -> leap -> next customer flow
    if (state.deliveryAnim && state.activeToy) {
      const da = state.deliveryAnim;
      da.t += dt;
      const p = Math.min(1, da.t / da.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      state.activeToy.x = da.sx + (da.dx - da.sx) * ease;
      state.activeToy.y = 446 - Math.sin(p * Math.PI) * 28;
      if (p >= 1) {
        state.activeToy.x = da.dx;
        state.activeToy.y = 446;
        spawnSparkles(state, da.dx, 456, 8, 'puff');
        state.deliveryAnim = null;
      }
    }

    if (state.autoToolAnim) {
      const aa = state.autoToolAnim;
      aa.t += dt;
      const p = Math.min(1, aa.t / aa.dur);
      const wave = Math.sin(p * Math.PI);
      aa.tool.x = aa.sx + (aa.tx - aa.sx) * wave;
      aa.tool.y = aa.sy + (aa.ty - aa.sy) * wave - Math.sin(p * Math.PI) * 32;
      aa.tool.dragTilt = Math.sin(p * Math.PI * 2) * 0.65;
      if (p >= 1) {
        state.autoToolAnim = null;
      }
    }

    if (state.activeToy) {
      if (state.activeToy.shakeTimer > 0) state.activeToy.shakeTimer = Math.max(0, state.activeToy.shakeTimer - dt);
      if (state.activeToy.happyBounce > 0) state.activeToy.happyBounce = Math.max(0, state.activeToy.happyBounce - dt);
      // Update spare wheel visibility
      const wheelTool = state.tools.find((t) => t.id === 'wheel');
      if (wheelTool) {
        wheelTool.visible = state.activeToy.tasks.some((tk) => tk.type === 'wheel' && !tk.done);
      }
    }

    if (state.phase === 'celebrate') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        launchToyToFloor(state);
        state.phase = 'entering';
        state.phaseTimer = 1.05;
      }
    } else if (state.phase === 'entering') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        bringNextCustomer(state);
      }
    }

    // 6. Leaping repaired toy arc onto the sunlit display shelf OR down onto the wooden floor!
    if (state.leapingToy) {
      const lt = state.leapingToy;
      lt.t += dt * 1.15;
      const p = Math.min(1, lt.t);
      const ease = 1 - Math.pow(1 - p, 2);
      const targetScale = lt.toShelf ? 0.48 : 0.66;
      lt.toy.x = lt.sx + (lt.dx - lt.sx) * ease;
      lt.toy.y = lt.sy + (lt.dy - lt.sy) * ease - Math.sin(p * Math.PI) * 145;
      lt.toy.scale = 1.12 - (1.12 - targetScale) * ease;
      if (p >= 1) {
        const landed = lt.toy;
        landed.x = lt.dx;
        landed.y = lt.dy;
        landed.scale = targetScale;
        if (lt.toShelf) {
          landed.shelfIdx = lt.shelfIdx;
          state.shelfToys.push(landed);
        } else {
          landed.floor = {
            vx: (Math.random() > 0.5 ? 1 : -1) * (28 + Math.random() * 28),
            vy: (Math.random() - 0.5) * 16,
            dir: 1,
            bobY: 0,
            greetCooldown: 2,
            actionTimer: 2 + Math.random() * 4,
          };
          if (state.floorToys.length >= 11) state.floorToys.shift();
          state.floorToys.push(landed);
        }
        spawnSparkles(state, landed.x, landed.y, 12, 'star');
        sound.toyPlay(landed.kind);
        state.leapingToy = null;
      }
    }

    // 7. Tools spring smoothly back to pegboard/workbench when released
    for (const tool of state.tools) {
      if (state.heldTool === tool) {
        // Continuous liquid dripping if oilcan/glue/sponge is held over workbench!
        if (tool.id === 'oilcan' || tool.id === 'glue') {
          state.dripAccum += dt;
          if (state.dripAccum > 0.42) {
            state.dripAccum = 0;
            spawnLiquidDrop(state, tool.x + (tool.id === 'oilcan' ? 28 : 0), tool.y + 12, tool.id === 'oilcan' ? 'oil' : 'glue');
          }
        }
        // Sweeping bench debris with Brush!
        if (tool.id === 'brush' && tool.y > 410 && tool.y < 595) {
          for (let i = state.benchDebris.length - 1; i >= 0; i--) {
            const d = state.benchDebris[i];
            if (Math.hypot(d.x - tool.x, d.y - tool.y) < 58) {
              sound.brushSweep();
              spawnSparkles(state, d.x, d.y, 2, 'puff');
              state.benchDebris.splice(i, 1);
            }
          }
        }
        // Continuous rubbing repair on active toy!
        applyToolToToy(state, tool, tool.x, tool.y, dt, false);
      } else if (!state.autoToolAnim || state.autoToolAnim.tool !== tool) {
        tool.x += (tool.hx - tool.x) * Math.min(1, dt * 11);
        tool.y += (tool.hy - tool.y) * Math.min(1, dt * 11);
        tool.dragTilt = (tool.dragTilt || 0) * Math.pow(0.05, dt);
      }
    }

    // 8. Chugging Wooden Train on the Floor Loop Track (always moving!)
    const tr = state.train;
    tr.boost = Math.max(0, tr.boost - dt * 0.45);
    tr.t += (tr.speed + tr.boost * 0.16) * tr.dir * dt;
    if (tr.t > 1.05) { tr.t = 1.05; tr.dir = -1; }
    if (tr.t < 0.24) { tr.t = 0.24; tr.dir = 1; }
    // Emit cottony steam puffs from locomotive funnel
    if (Math.random() < dt * (3.5 + tr.boost * 6)) {
      const pos = getTrainPos(tr.t);
      tr.puffs.push({
        x: pos.x - 30 * tr.dir,
        y: pos.y - 44,
        vx: -10 * tr.dir + (Math.random() - 0.5) * 10,
        vy: -22 - Math.random() * 14,
        r: 5 + Math.random() * 4,
        alpha: 0.72,
      });
    }
    for (let i = tr.puffs.length - 1; i >= 0; i--) {
      const p = tr.puffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 7;
      p.alpha -= dt * 0.48;
      if (p.alpha <= 0) tr.puffs.splice(i, 1);
    }

    // 9. Repaired Floor Toys AI (roaming, bouncing, greeting each other, bumping blocks!)
    for (let i = 0; i < state.floorToys.length; i++) {
      const ft = state.floorToys[i];
      const fl = ft.floor;
      if (!fl) continue;
      if (ft.happyBounce > 0) ft.happyBounce = Math.max(0, ft.happyBounce - dt);
      if (fl.greetCooldown > 0) fl.greetCooldown -= dt;

      fl.actionTimer -= dt;
      if (fl.actionTimer <= 0) {
        fl.actionTimer = 2.5 + Math.random() * 4.0;
        const speedMul = ft.kind === 'car' ? 1.55 : ft.kind === 'ball' ? 1.35 : 0.95;
        fl.vx = (Math.random() - 0.5) * 95 * speedMul;
        fl.vy = (Math.random() - 0.5) * 32;
      }

      ft.x += fl.vx * dt;
      ft.y += fl.vy * dt;
      // Soft floor playground bounds
      if (ft.x < 250) { ft.x = 250; fl.vx = Math.abs(fl.vx); }
      if (ft.x > 1130) { ft.x = 1130; fl.vx = -Math.abs(fl.vx); }
      if (ft.y < 695) { ft.y = 695; fl.vy = Math.abs(fl.vy); }
      if (ft.y > 885) { ft.y = 885; fl.vy = -Math.abs(fl.vy); }

      if (Math.abs(fl.vx) > 6) fl.dir = fl.vx > 0 ? 1 : -1;
      // Distinct movement charm per toy type!
      if (ft.kind === 'bunny' || ft.kind === 'ball' || ft.kind === 'teddy') {
        fl.bobY = -Math.abs(Math.sin(state.time * (ft.kind === 'ball' ? 6.5 : 4.5) + i)) * (ft.kind === 'ball' ? 24 : 13);
      } else if (ft.kind === 'robot') {
        fl.bobY = Math.sin(state.time * 5 + i) * 4;
      } else {
        fl.bobY = Math.sin(state.time * 3.5 + i) * 2;
      }

      // Toy-to-toy adorable greetings!
      if (fl.greetCooldown <= 0) {
        for (let j = i + 1; j < state.floorToys.length; j++) {
          const other = state.floorToys[j];
          if (Math.hypot(ft.x - other.x, ft.y - other.y) < 92) {
            fl.greetCooldown = 6;
            other.floor.greetCooldown = 6;
            ft.happyBounce = 0.7;
            other.happyBounce = 0.7;
            // Gentle playful bounce apart
            const dx = ft.x - other.x || 1;
            fl.vx = Math.sign(dx) * 46;
            other.floor.vx = -Math.sign(dx) * 46;
            spawnSparkles(state, (ft.x + other.x) * 0.5, Math.min(ft.y, other.y) - 38, 4, 'heart');
          }
        }
      }

      // Occasional playful bump into block tower!
      if (!state.towerTumbled && Math.hypot(ft.x - 456, ft.y - 835) < 58 && Math.abs(fl.vx) > 30) {
        tumbleBlockTower(state, fl.vx);
      }
    }

    // 10. Physical Wooden Block Tower (crumbling gravity + Dino restacking!)
    if (state.towerTumbled) {
      state.towerRestackTimer -= dt;
      for (const b of state.blocks) {
        b.vy += 680 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.va * dt;
        const floorStop = 868 + (b.id % 3) * 10;
        if (b.y > floorStop) {
          b.y = floorStop;
          b.vy *= -0.35;
          b.vx *= 0.72;
          b.va *= 0.65;
        }
        b.x = Math.max(255, Math.min(720, b.x));
      }
      if (state.towerRestackTimer <= 0) {
        restackBlockTower(state);
      }
    } else {
      for (const b of state.blocks) {
        b.x += (b.hx - b.x) * Math.min(1, dt * 6);
        b.y += (b.hy - b.y) * Math.min(1, dt * 6);
        b.angle += (0 - b.angle) * Math.min(1, dt * 6);
      }
    }

    // 11. Falling Liquid Drops & Soaking/Curing Workbench Stains!
    for (let i = state.fallingDrops.length - 1; i >= 0; i--) {
      const d = state.fallingDrops[i];
      d.life -= dt;
      if (d.kind === 'bubble') {
        d.x += (d.vx + Math.sin(state.time * 5 + i) * 18) * dt;
        d.y += d.vy * dt;
        if (d.life <= 0) {
          spawnSparkles(state, d.x, d.y, 2, 'puff');
          state.fallingDrops.splice(i, 1);
        }
      } else {
        d.vy += 420 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y >= d.targetY) {
          addBenchStain(state, d.x, d.y, d.kind === 'oil' ? 'oil' : d.kind === 'glue' ? 'glue' : 'water');
          state.fallingDrops.splice(i, 1);
        }
      }
    }

    // Time-evolving workbench stains (oil spreads & soaks, glue cures white->translucent, water dries!)
    for (let i = state.benchStains.length - 1; i >= 0; i--) {
      const s = state.benchStains[i];
      s.age += dt;
      if (s.wobble > 0) s.wobble = Math.max(0, s.wobble - dt * 2.5);
      // Continuous organic spreading!
      if (s.r < s.maxR) {
        const rate = s.kind === 'glue' ? 1.8 : 4.2;
        s.r = Math.min(s.maxR, s.r + rate * dt);
      }
      if (s.kind === 'glue') {
        // Oozes white, slowly cures clear glossy over ~18s (never vanishes completely until old!)
        s.wet = Math.max(0.16, 1 - s.age * 0.048);
        if (s.age > 90) state.benchStains.splice(i, 1);
      } else if (s.kind === 'oil') {
        // Slowly soaks into wood grain, leaving a rich darkened oiled sheen!
        s.wet = Math.max(0.28, 1 - s.age * 0.025);
        if (s.age > 110) state.benchStains.splice(i, 1);
      } else {
        // Water dries and gradually evaporates over ~14s
        s.wet = Math.max(0, 1 - s.age * 0.072);
        if (s.wet <= 0.01) state.benchStains.splice(i, 1);
      }
    }

    // Settling workbench debris (rust flakes, wood shavings, cotton fluff)
    for (const db of state.benchDebris) {
      if (!db.settled) {
        db.vy += 380 * dt;
        db.x += db.vx * dt;
        db.y += db.vy * dt;
        db.rot += dt * 4;
        if (db.y >= db.restY) {
          db.y = db.restY;
          db.vx = 0;
          db.vy = 0;
          db.settled = true;
        }
      }
    }

    // 12. Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'heart' || p.kind === 'note' ? -18 : 110) * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // 13. Spontaneous Living Workshop Events every ~15-22s (even with ZERO player input!)
    state.nextAmbientEvent -= dt;
    if (state.nextAmbientEvent <= 0) {
      state.nextAmbientEvent = 14 + Math.random() * 8;
      triggerAmbientEvent(state);
    }
  }

  function triggerAmbientEvent(state) {
    const roll = Math.floor(Math.random() * 5);
    if (roll === 0) {
      // Soft breeze through the window rustling gingham curtains & lamp!
      state.breeze = 1.0;
      state.lampVel += 0.9;
      spawnSparkles(state, 1140, 260, 6, 'star');
    } else if (roll === 1) {
      // Stray amber oil drop drips from oil can spout onto workbench & slowly soaks in!
      const oil = state.tools.find((t) => t.id === 'oilcan');
      if (oil) {
        spawnLiquidDrop(state, oil.x + 34, oil.y - 24, 'oil', 518 + Math.random() * 24);
      }
    } else if (roll === 2) {
      // Shop bell gentle chime & peeking basket teddy waves!
      state.bellVel += 4.5;
      state.basketTeddyWave = 2.4;
      state.fairyRipple = 1;
      state.fairyRipplePos = 0;
      if (state.owl.mood === 'dozing') {
        state.owl.mood = 'idle';
      }
    } else if (roll === 3 && !state.towerTumbled) {
      // Dino playfully knocks over the block tower and then restacks it!
      tumbleBlockTower(state, 1);
    } else {
      // Train speeds up briefly with happy puffs & active customer waves
      state.train.boost = 1.0;
      if (state.customer && state.phase === 'repair') {
        state.customer.emotion = 'curious';
        state.customer.emoTimer = 2.4;
      }
    }
  }

  function getTrainPos(t) {
    const cx = 1120, cy = 770, rx = 435, ry = 132;
    const a = Math.PI * t;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    const dx = -Math.sin(a) * rx;
    const dy = Math.cos(a) * ry;
    return { x, y, angle: Math.atan2(dy, dx) };
  }

  // Unified Pointer Handlers (Tap + Drag!)
  function onPointerDown(state, x, y) {
    sound.unlock();
    state.idleSeconds = 0;
    state.interactionCount++;
    state.pointer.down = true;
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.downX = x;
    state.pointer.downY = y;
    state.pointer.prevX = x;
    state.pointer.prevY = y;

    // 1. Check draggable tools/parts first (generous touch radius for 5yo fingers!)
    for (let i = state.tools.length - 1; i >= 0; i--) {
      const tool = state.tools[i];
      if (tool.visible === false) continue;
      if (Math.hypot(x - tool.x, y - tool.y) <= tool.r + 18) {
        state.heldTool = tool;
        state.owl.mood = 'watching';
        state.owl.moodTimer = 2.5;
        sound.woodTap(1.25, 0.16);
        if (tool.id === 'button') {
          spawnSparkles(state, tool.x, tool.y - 10, 4, 'star');
        }
        return;
      }
    }

    // 1b. Tap any Completed Toy displayed on the sunlit windowsill shelf -> bounces & plays sound!
    for (let i = state.shelfToys.length - 1; i >= 0; i--) {
      const st = state.shelfToys[i];
      if (Math.hypot(x - st.x, y - st.y) < 48) {
        st.happyBounce = 1.0;
        sound.toyPlay(st.kind);
        spawnSparkles(state, st.x, st.y - 18, 8, 'star');
        return;
      }
    }

    // 2. Tap top-shelf thread spools to choose stitch thread color!
    if (y >= 62 && y <= 132 && x >= 510 && x <= 685) {
      const idx = Math.floor((x - 510) / 44) % toys.THREAD_COLORS.length;
      state.threadColorIdx = Math.max(0, idx);
      sound.chimeNote(659.25 + idx * 80, 0.14, 0.35);
      spawnSparkles(state, x, y, 8, 'star');
      return;
    }

    // 3. Tap large workbench button jar or top-shelf jars to pick button color!
    if ((x >= 35 && x <= 122 && y >= 375 && y <= 495) || (x >= 148 && x <= 505 && y >= 48 && y <= 132)) {
      state.buttonColorIdx = (state.buttonColorIdx + 1) % toys.BUTTON_COLORS.length;
      sound.chimeNote(587.33 + state.buttonColorIdx * 75, 0.14, 0.35);
      spawnSparkles(state, x, y, 8, 'star');
      return;
    }

    // 4. Tap upper-right fabric basket to cycle fabric patch pattern!
    if (x >= 680 && x <= 845 && y >= 85 && y <= 275) {
      state.patchStyleIdx = (state.patchStyleIdx + 1) % toys.PATCH_STYLES.length;
      const patchTool = state.tools.find((t) => t.id === 'patch');
      if (patchTool) patchTool.patchStyle = toys.PATCH_STYLES[state.patchStyleIdx];
      sound.stitchPull(state.patchStyleIdx);
      spawnSparkles(state, x, y, 8, 'star');
      return;
    }

    // 5. Tap Owl Shopkeeper!
    if (Math.hypot(x - state.owl.x, y - state.owl.y) < 76) {
      state.owl.mood = 'happy';
      state.owl.moodTimer = 2.4;
      sound.owlHoot('happy');
      spawnSparkles(state, state.owl.x, state.owl.y - 46, 8, 'heart');
      return;
    }

    // 6. Tap Animal Customer!
    if (state.customer && Math.hypot(x - state.customer.x, y - state.customer.y) < 72) {
      state.customer.emotion = 'excited';
      state.customer.emoTimer = 2.2;
      sound.animalVoice('curious', 1.05);
      spawnSparkles(state, state.customer.x, state.customer.y - 44, 6, 'heart');
      return;
    }

    // 7. Tap Hanging Brass Lamp -> swings and sweeps golden light!
    if (Math.hypot(x - 942, y - 96) < 78) {
      state.lampVel += (x < 942 ? 2.4 : -2.4);
      sound.chimeNote(880, 0.12, 0.45);
      return;
    }

    // 8. Tap Ceiling Fairy Lights -> musical twinkle wave!
    if (y < 78 && x < 840) {
      state.fairyRipple = 1;
      state.fairyRipplePos = 0;
      for (let i = 0; i < 5; i++) setTimeout(() => sound.twinkle(i), i * 85);
      spawnSparkles(state, x, y + 12, 8, 'star');
      return;
    }

    // 9. Tap Window or Gingham Curtains -> fresh breeze + fluttering sparkle!
    if (x >= 1040 && x <= 1390 && y >= 55 && y <= 440) {
      state.breeze = 1.0;
      state.lampVel += 1.2;
      sound.brushSweep();
      spawnSparkles(state, x, y, 8, 'star');
      return;
    }

    // 10. Tap Peeking Teddy in Right Wicker Basket!
    if (Math.hypot(x - 1340, y - 595) < 92) {
      state.basketTeddyWave = 2.8;
      sound.toyPlay('teddy');
      spawnSparkles(state, 1340, 545, 7, 'heart');
      return;
    }

    // 11. Tap Wooden Block Tower -> tumble or restack!
    if (x >= 395 && x <= 535 && y >= 640 && y <= 905) {
      if (state.towerTumbled) restackBlockTower(state);
      else tumbleBlockTower(state, x < 456 ? 1 : -1);
      return;
    }

    // 12. Tap Green Dinosaur friend!
    if (Math.hypot(x - state.dino.x, y - state.dino.y) < 76) {
      state.dino.excitedTimer = 2.0;
      sound.toyPlay('ball');
      spawnSparkles(state, state.dino.x, state.dino.y - 45, 6, 'star');
      return;
    }

    // 13. Tap Chugging Track Train!
    const tPos = getTrainPos(state.train.t);
    if (Math.hypot(x - tPos.x, y - tPos.y) < 88) {
      state.train.boost = 1.2;
      sound.toyPlay('train');
      for (let i = 0; i < 3; i++) {
        state.train.puffs.push({ x: tPos.x - 24, y: tPos.y - 44, vx: -12 + i * 6, vy: -32, r: 7, alpha: 0.85 });
      }
      return;
    }

    // 14. Tap any Repaired Toy on the Floor -> dances, honks, leaps!
    for (let i = state.floorToys.length - 1; i >= 0; i--) {
      const ft = state.floorToys[i];
      if (Math.hypot(x - ft.x, y - ft.y) < 72) {
        ft.happyBounce = 1.0;
        if (ft.floor) {
          ft.floor.vx = (Math.random() > 0.5 ? 1 : -1) * 95;
          ft.floor.vy = (Math.random() - 0.5) * 35;
        }
        sound.toyPlay(ft.kind);
        spawnSparkles(state, ft.x, ft.y - 26, 8, 'star');
        return;
      }
    }

    // 15. Tap Workbench Stains (squish glue / ripple oil!)
    for (const s of state.benchStains) {
      if (Math.hypot(x - s.x, y - s.y) < s.r + 14) {
        s.wobble = 1.0;
        s.r = Math.min(s.maxR + 4, s.r + 2.5);
        if (s.kind === 'glue') sound.glueSquish(1.1);
        else sound.oilDrip(1.15);
        return;
      }
    }

    // 16. Direct Tap on Active Toy or ANY broken part -> immediately completes 1 full stage intuitively!
    if (state.activeToy && state.phase === 'repair' && Math.hypot(x - state.activeToy.x, y - state.activeToy.y) < 185) {
      const toy = state.activeToy;
      const active = toys.getActiveTasks(toy);
      if (active.length) {
        const localX = (x - toy.x) / toy.scale;
        const localY = (y - toy.y) / toy.scale;
        let nearest = active[0];
        let bestD = Infinity;
        for (const tk of active) {
          const d = Math.hypot(localX - tk.ox, localY - tk.oy);
          if (d < bestD) { bestD = d; nearest = tk; }
        }
        triggerAutoToolRepair(state, null, nearest);
        return;
      }
      toy.happyBounce = 0.55;
      sound.toyPlay(toy.kind);
    }
  }

  function onPointerMove(state, x, y) {
    state.pointer.prevX = state.pointer.x;
    state.pointer.prevY = state.pointer.y;
    state.pointer.x = x;
    state.pointer.y = y;

    if (state.heldTool) {
      state.idleSeconds = 0;
      const dx = x - state.pointer.prevX;
      state.heldTool.x = x;
      state.heldTool.y = y;
      state.heldTool.dragTilt = Math.max(-0.55, Math.min(0.55, dx * 0.03 - 0.18));
      // Instant magnetic check during drag too (so even a quick drag snaps wheel/parts right on!)
      applyToolToToy(state, state.heldTool, x, y, 0.03, false);
    } else if (state.pointer.down && state.activeToy && state.phase === 'repair') {
      // Direct finger rubbing over the broken toy also repairs smoothly!
      const toy = state.activeToy;
      const localX = (x - toy.x) / toy.scale;
      const localY = (y - toy.y) / toy.scale;
      const active = toys.getActiveTasks(toy);
      for (const tk of active) {
        if (Math.hypot(localX - tk.ox, localY - tk.oy) <= tk.r + 55) {
          advanceTask(state, toy, tk, getToolForTaskType(state, tk.type), false, 0.055);
          break;
        }
      }
    }
  }

  function onPointerUp(state, x, y) {
    state.pointer.down = false;
    if (state.heldTool) {
      const tool = state.heldTool;
      const dragDist = Math.hypot(x - state.pointer.downX, y - state.pointer.downY);

      // Tap on ANY tool OR spare wheel (even with tiny finger wobble up to 42px!) immediately repairs 1 full stage!
      if (dragDist < 42 && state.activeToy && state.phase === 'repair') {
        triggerAutoToolRepair(state, tool, null);
        state.heldTool = null;
        return;
      }

      // Drag-and-drop onto active toy (ultra-generous snap zone!)
      const usedOnToy = applyToolToToy(state, tool, x, y, 0.3, true);
      // If oil/glue/sponge dropped on wooden workbench itself, leave a real spreading stain/bubble!
      if (!usedOnToy && y > 405 && y < 575 && x > 110 && x < 1060) {
        if (tool.id === 'oilcan') {
          sound.oilDrip(0.95);
          addBenchStain(state, x, y, 'oil');
        } else if (tool.id === 'glue') {
          sound.glueSquish(0.95);
          addBenchStain(state, x, y, 'glue');
        } else if (tool.id === 'sponge') {
          sound.soapBubble(1.0);
          spawnLiquidDrop(state, x, y, 'bubble');
          spawnLiquidDrop(state, x, y, 'bubble');
          addBenchStain(state, x, y, 'water');
        }
      }
      state.heldTool = null;
    }
  }

  // Render live world elements in proper painter's depth order
  function renderDynamicWorld(ctx, state) {
    const t = state.time;

    // 1. Dynamic Window Outside Scene + Swaying Yellow Gingham Curtains + Brass Shop Bell
    art.drawWindowScene(ctx, t, state.dayPhase, state.breeze);
    art.drawShopBell(ctx, 1022, 74, state.bellAngle);
    if (Math.abs(state.bellAngle) > 0.1) {
      ctx.save();
      const ringA = Math.min(0.85, Math.abs(state.bellAngle) * 2.2);
      ctx.strokeStyle = `rgba(255, 232, 128, ${ringA})`;
      ctx.lineWidth = 2.6;
      const rr = 22 + ((t * 55) % 26);
      ctx.beginPath(); ctx.arc(1022, 92, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 2. Completed Toys proudly displayed & gleaming on the sunlit wooden windowsill shelf!
    for (const st of state.shelfToys) {
      if (st.happyBounce > 0) st.happyBounce = Math.max(0, st.happyBounce - 0.016);
      toys.drawToy(ctx, st, t, { isOnShelf: true });
    }

    // 3. Owl Shopkeeper behind right-center of workbench
    const lookTarget = state.heldTool || (state.activeToy ? { x: state.activeToy.x, y: state.activeToy.y } : state.pointer);
    art.drawOwl(ctx, state.owl, t, lookTarget);

    // 4. Animal Customer peeking beside right end of workbench
    art.drawCustomer(ctx, state.customer, t, lookTarget);

    // 4. Persistent Workbench Surface Stains (soaking oil, curing glue, drying water!)
    for (const s of state.benchStains) {
      ctx.save();
      const wob = s.wobble > 0 ? 1 + Math.sin(t * 28) * 0.14 * s.wobble : 1;
      ctx.translate(s.x, s.y);
      ctx.scale(wob, 0.42 / wob); // perspective ellipse flat on workbench!
      if (s.kind === 'oil') {
        const og = ctx.createRadialGradient(0, 0, s.r * 0.15, 0, 0, s.r);
        og.addColorStop(0, `rgba(116, 62, 16, ${0.42 + s.wet * 0.2})`);
        og.addColorStop(0.65, `rgba(166, 104, 28, ${0.32 * s.wet})`);
        og.addColorStop(1, 'rgba(166, 104, 28, 0)');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.fill();
        // Warm oily specular shimmer
        ctx.fillStyle = `rgba(255, 224, 130, ${0.28 * s.wet})`;
        ctx.beginPath(); ctx.ellipse(-s.r * 0.25, -s.r * 0.2, s.r * 0.35, s.r * 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
      } else if (s.kind === 'glue') {
        ctx.fillStyle = `rgba(255, 252, 244, ${0.2 + s.wet * 0.68})`;
        ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + s.wet * 0.35})`;
        ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath(); ctx.ellipse(-s.r * 0.3, -s.r * 0.22, s.r * 0.28, s.r * 0.15, -0.3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(168, 220, 240, ${0.36 * s.wet})`;
        ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 5. Persistent Workbench Debris (rust specks, curled wood shavings, cotton fluff)
    for (const db of state.benchDebris) {
      ctx.save();
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      if (db.kind === 'rust') {
        ctx.fillStyle = '#9c4c22';
        ctx.beginPath(); ctx.arc(0, 0, db.r, 0, Math.PI * 2); ctx.fill();
      } else if (db.kind === 'shaving') {
        ctx.strokeStyle = '#d9a466'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, db.r + 1.5, 0.2, Math.PI * 1.4); ctx.stroke();
      } else {
        ctx.fillStyle = '#fff9ee';
        ctx.beginPath(); ctx.arc(0, 0, db.r, 0, Math.PI * 2); ctx.arc(db.r * 0.6, -1, db.r * 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(130, 96, 72, 0.35)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Big Glass Button Jar on far-left workbench (always crisp & clickable!)
    art.drawGlassButtonJar(ctx, 42, 372, 74, 96, 777, true);

    // 7. Non-held Tools & Supplies on Pegboard & Workbench
    const flyingTool = state.autoToolAnim ? state.autoToolAnim.tool : null;
    for (const tool of state.tools) {
      if (tool === state.heldTool || tool === flyingTool || tool.visible === false) continue;
      // Gently highlight the spare wheel whenever the car/train needs it so kids immediately spot it!
      const isHinted = state.owl.hintToolId === tool.id || (tool.id === 'wheel' && state.phase === 'repair');
      const selCol = tool.id === 'needle'
        ? toys.THREAD_COLORS[state.threadColorIdx]
        : tool.id === 'button'
        ? toys.BUTTON_COLORS[state.buttonColorIdx]
        : null;
      art.drawTool(ctx, tool, t, false, isHinted, selCol);
    }

    // 8. Active Toy on the Workbench Center Stage (with wooden delivery tray when sliding in!)
    if (state.activeToy) {
      if (state.deliveryAnim) {
        ctx.save();
        ctx.translate(state.activeToy.x, state.activeToy.y + 62);
        roundRect(ctx, -108, -10, 216, 20, 7);
        ctx.fillStyle = '#c88e52'; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.restore();
      }
      toys.drawToy(ctx, state.activeToy, t, {
        heldToolId: state.heldTool ? state.heldTool.id : null,
        isOnFloor: false,
      });
    }

    // 9. Floor Scene (depth-sorted by y so toys pass cleanly in front/behind blocks & train!)
    // Basket peeking teddy behind right basket rim
    art.drawBasketTeddy(ctx, t, state.basketTeddyWave);

    // Collect floor drawables sorted by y
    const drawList = [];
    drawList.push({
      y: state.dino.y,
      fn: () => toys.drawDinoFriend(ctx, state.dino.x, state.dino.y, t, state.dino.excitedTimer > 0),
    });

    const tPos = getTrainPos(state.train.t);
    drawList.push({
      y: tPos.y,
      fn: () => toys.drawTrackTrain(ctx, tPos.x, tPos.y, tPos.angle, t, state.train.puffs),
    });

    // Colorful wooden blocks
    drawList.push({
      y: 850,
      fn: () => {
        for (const b of state.blocks) {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.fillStyle = b.color;
          if (b.shape === 'tri') {
            ctx.beginPath();
            ctx.moveTo(0, -b.h * 0.65);
            ctx.lineTo(b.w * 0.55, b.h * 0.48);
            ctx.lineTo(-b.w * 0.55, b.h * 0.48);
            ctx.closePath();
            ctx.fill(); inkOutline(ctx, 2.2);
          } else {
            roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
            ctx.fill(); inkOutline(ctx, 2.2);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(-b.w / 2 + 4, -b.h / 2 + 4, b.w - 8, 6);
          }
          ctx.restore();
        }
      },
    });

    for (const ft of state.floorToys) {
      drawList.push({
        y: ft.y,
        fn: () => toys.drawToy(ctx, ft, t, { isOnFloor: true }),
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();

    // 10. Leaping newly-repaired toy soaring gracefully to the floor!
    if (state.leapingToy) {
      toys.drawToy(ctx, state.leapingToy.toy, t, { isOnFloor: false });
    }

    // 11. Falling Liquid Drops & Floating Soap Bubbles
    for (const d of state.fallingDrops) {
      ctx.save();
      if (d.kind === 'oil') {
        ctx.fillStyle = '#e89c28';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - d.r * 1.4);
        ctx.quadraticCurveTo(d.x + d.r, d.y, d.x, d.y + d.r);
        ctx.quadraticCurveTo(d.x - d.r, d.y, d.x, d.y - d.r * 1.4);
        ctx.fill(); inkOutline(ctx, 1.3);
      } else if (d.kind === 'glue') {
        ctx.fillStyle = '#fffdf6';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(130, 96, 62, 0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
      } else if (d.kind === 'bubble') {
        ctx.fillStyle = 'rgba(222, 248, 255, 0.52)';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(128, 198, 224, 0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.25, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(160, 212, 236, 0.78)';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 12. Celebratory & Feedback Particles
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'heart') {
        drawTinyHeart(ctx, p.x, p.y, p.r, p.color);
      } else if (p.kind === 'puff') {
        ctx.fillStyle = 'rgba(255, 248, 234, 0.75)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'note') {
        ctx.fillStyle = '#e89e32';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 5.5, 4, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e89e32'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x + 4.5, p.y); ctx.lineTo(p.x + 4.5, p.y - 13); ctx.stroke();
      } else {
        drawTinyStar(ctx, p.x, p.y, p.r, p.color);
      }
      ctx.restore();
    }

    // 13. Held Tool or Auto-Flying Tool always renders crisp on top of workbench & toys!
    const topTool = state.heldTool || (state.autoToolAnim ? state.autoToolAnim.tool : null);
    if (topTool) {
      const selCol = topTool.id === 'needle'
        ? toys.THREAD_COLORS[state.threadColorIdx]
        : topTool.id === 'button'
        ? toys.BUTTON_COLORS[state.buttonColorIdx]
        : null;
      art.drawTool(ctx, topTool, t, true, false, selCol);
    }

    // 14. Dynamic Lighting, Sunbeams, Dust Motes, Fairy Lights & Hanging Brass Lamp!
    art.drawLightingAndAtmosphere(ctx, state);
  }

  M06.sim = {
    createInitialState,
    updateState,
    renderDynamicWorld,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  };
})();

(function (HB) {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const soundBtn = document.getElementById('soundToggle');

  const world = new HB.World();
  const renderer = new HB.Renderer(canvas);

  function handleResize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    world.resize(w, h);
    renderer.resize(w, h, dpr);
  }

  window.addEventListener('resize', handleResize);
  handleResize();

  // Sound toggle button (icon only, zero text)
  soundBtn.addEventListener('pointerdown', function (e) {
    e.stopPropagation();
    HB.sound.unlock();
    const nextMuted = !HB.sound.muted;
    HB.sound.setMuted(nextMuted);
    soundBtn.classList.toggle('muted', nextMuted);
    soundBtn.setAttribute('aria-pressed', String(!nextMuted));
  });

  // Pointer / Touch interaction state (forgiving, joyful, mixes tap & drag!)
  const pointer = {
    down: false,
    id: null,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    moved: false,
    sandDragStarted: false,
    pouredThisDrag: false
  };

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  // Hit-test helpers with generous kid-friendly touch radii
  function hitTestBottle(x, y, padScale) {
    const pad = padScale || 1.0;
    // Check front-to-back (right/lower slots first)
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < world.slots.length; i++) {
      const slot = world.slots[i];
      if (!slot.bottle) continue;
      if (slot.extra && !world.extraUnlocked) continue;
      const pos = world.getSlotScreenPos(slot);
      const rx = pos.bw * 0.72 * pad;
      const topY = pos.y - pos.bh * 1.18 * pad;
      const botY = pos.y + pos.bh * 0.14 * pad;
      if (x >= pos.x - rx && x <= pos.x + rx && y >= topY && y <= botY) {
        const d = Math.hypot(x - pos.x, y - (pos.y - pos.bh * 0.45));
        if (d < bestDist) {
          bestDist = d;
          best = slot;
        }
      }
    }
    return best;
  }

  function hitTestEmptySlot(x, y) {
    for (let i = 0; i < world.slots.length; i++) {
      const slot = world.slots[i];
      if (slot.bottle) continue;
      if (slot.extra && !world.extraUnlocked) continue;
      const pos = world.getSlotScreenPos(slot);
      if (Math.abs(x - pos.x) <= pos.bw * 0.78 && Math.abs(y - (pos.y - pos.bh * 0.28)) <= pos.bh * 0.56) {
        return slot;
      }
    }
    return null;
  }

  function hitTestTreasure(x, y) {
    const rHit = Math.max(26, world.width * 0.028);
    for (let i = world.treasures.length - 1; i >= 0; i--) {
      const tr = world.treasures[i];
      if (Math.hypot(x - tr.nx * world.width, y - tr.ny * world.height) <= rHit) {
        return tr;
      }
    }
    return null;
  }

  function hitTestBasket(x, y) {
    const bp = world.getBasketPos();
    return Math.hypot(x - bp.x, y - (bp.y - bp.r * 0.12)) <= bp.r * 1.25;
  }

  function tryPourIfOverOpenBottle(x, y) {
    if (world.scoop.charge < 0.18 || !world.scoop.colorId) return false;
    const hitSlot = hitTestBottle(x, y, 1.22);
    if (hitSlot && hitSlot.bottle && !hitSlot.bottle.corked && hitSlot.bottle.layers.length < HB.MAX_LAYERS) {
      world.pourIntoBottle(hitSlot.bottle, world.scoop.colorId);
      world.scoop.charge = 0;
      world.scoop.colorId = null;
      pointer.pouredThisDrag = true;
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    HB.sound.unlock();
    if (pointer.down) return;

    const p = getPos(e);
    const nx = p.x / world.width;
    const ny = p.y / world.height;

    pointer.down = true;
    pointer.id = e.pointerId;
    pointer.startX = p.x;
    pointer.startY = p.y;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.moved = false;
    pointer.sandDragStarted = false;
    pointer.pouredThisDrag = false;

    try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}

    world.scoop.active = true;
    world.scoop.x = p.x;
    world.scoop.y = p.y;
    world.scoop.charge = 0;
    world.scoop.colorId = null;
    world.scoop.draggingTreasure = null;

    // Check if touching a beach treasure to pick up & drag into a bottle!
    const tr = hitTestTreasure(p.x, p.y);
    if (tr) {
      world.scoop.draggingTreasure = tr;
      HB.sound.playShellClink(false);
      return;
    }
    // Note: defer sand carving & star scooping until actual drag movement (>8px)
    // so simple star taps always find the tapped star intact on pointerup!
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    e.preventDefault();

    const p = getPos(e);
    pointer.x = p.x;
    pointer.y = p.y;
    world.scoop.x = p.x;
    world.scoop.y = p.y;

    if (!pointer.moved && Math.hypot(p.x - pointer.startX, p.y - pointer.startY) > 8) {
      pointer.moved = true;
    }

    if (world.scoop.draggingTreasure || !pointer.moved) {
      return;
    }

    const nx = p.x / world.width;
    const ny = p.y / world.height;

    // Start sand drag from initial touch point on first drag step so stars touched at drag start get scooped too!
    if (!pointer.sandDragStarted) {
      pointer.sandDragStarted = true;
      if (!hitTestBasket(pointer.startX, pointer.startY) && !hitTestBottle(pointer.startX, pointer.startY, 0.92)) {
        world.addSandDragPoint(pointer.startX / world.width, pointer.startY / world.height, true);
      }
    }

    // Carve sand drawing & scoop glowing star-sand along drag path
    world.addSandDragPoint(nx, ny, false);

    // Seamless pour as soon as finger carries scooped star-sand over any open bottle!
    tryPourIfOverOpenBottle(p.x, p.y);
  });

  function finishPointer(e) {
    if (!pointer.down || (e.pointerId !== undefined && e.pointerId !== pointer.id)) return;
    const p = getPos(e);
    const nx = p.x / world.width;
    const ny = p.y / world.height;

    // 1. Releasing a dragged beach treasure (shell / conch / star-gem / pearl)
    if (world.scoop.draggingTreasure) {
      const tr = world.scoop.draggingTreasure;
      const targetBottleSlot = hitTestBottle(p.x, p.y, 1.32);
      if (targetBottleSlot && targetBottleSlot.bottle) {
        // Embed inside open bottle OR decorate finished bottle neck!
        world.applyTreasureToBottle(tr, targetBottleSlot.bottle);
        const idx = world.treasures.indexOf(tr);
        if (idx !== -1) world.treasures.splice(idx, 1);
      } else if (Math.hypot(nx - world.crab.nx, ny - world.crab.ny) < 0.08) {
        // Gifting a shell to Kani the crab makes it super happy!
        world._setCrabEmotion('happy', 4.0, 'heart');
        HB.sound.playCrabEmotion('happy');
        world._emitBurst(world.crab.nx, world.crab.ny - 0.02, tr.type.tint || 'amber', 14);
        tr.nx = HB.clamp(nx, 0.12, 0.90);
        tr.ny = HB.clamp(ny, 0.52, 0.86);
      } else if (pointer.moved) {
        // Relocate shell cleanly onto the beach
        tr.nx = HB.clamp(nx, 0.10, 0.92);
        tr.ny = HB.clamp(ny, HB.beachTopY(nx) + 0.05, 0.88);
        HB.sound.playShellClink(false);
      } else {
        // Tapped the shell in place -> sparkly clink & scatter colored stardust!
        HB.sound.playShellClink(true);
        world._emitBurst(tr.nx, tr.ny, tr.type.tint || 'cerulean', 14);
        if (world.starPieces.length < 62) {
          world.starPieces.push({
            nx: HB.clamp(tr.nx + (Math.random() - 0.5) * 0.05, 0.09, 0.92),
            ny: HB.clamp(tr.ny + 0.025, 0.52, 0.88),
            colorId: tr.type.tint || 'cerulean',
            size: 6.8,
            rot: Math.random() * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            life: 1.0,
            fresh: 1.0
          });
        }
      }
      resetPointer();
      return;
    }

    // 2. Releasing scooped star-sand near an open bottle OR empty hollow
    if (world.scoop.charge >= 0.16 && world.scoop.colorId && !pointer.pouredThisDrag) {
      if (!tryPourIfOverOpenBottle(p.x, p.y)) {
        // Kid-friendly magic: dropping scooped sand onto an empty shelf hollow places a bottle & pours!
        const emptySlot = hitTestEmptySlot(p.x, p.y);
        if (emptySlot) {
          const nb = world.placeNewBottle(emptySlot);
          if (nb) world.pourIntoBottle(nb, world.scoop.colorId);
        } else if (world.scoop.charge >= 0.36) {
          // Even if a 5-year-old releases a full scooped star-sand cloud slightly short of a bottle,
          // let it fly joyfully in an arc into the matching-color bottle!
          const targetBottle = world.findTargetBottleForColor(world.scoop.colorId);
          if (targetBottle) {
            const slot = world.slots[targetBottle.slotIndex];
            world.flyingStars.push({
              startNx: nx,
              startNy: ny,
              ctrlNx: (nx + slot.nx) * 0.5,
              ctrlNy: Math.min(ny, slot.ny - 0.18 * slot.scale) - 0.10,
              endNx: slot.nx,
              endNy: slot.ny - 0.185 * slot.scale,
              colorId: world.scoop.colorId,
              targetBottleId: targetBottle.id,
              progress: 0,
              speed: 2.5,
              trail: []
            });
          }
        }
      }
    }

    // 3. Pure Tap Actions (when finger didn't drag far)
    if (!pointer.moved) {
      handleTap(p.x, p.y, nx, ny);
    }

    resetPointer();
  }

  function resetPointer() {
    pointer.down = false;
    pointer.id = null;
    pointer.moved = false;
    world.scoop.active = false;
    world.scoop.charge = 0;
    world.scoop.colorId = null;
    world.scoop.draggingTreasure = null;
  }

  function handleTap(x, y, nx, ny) {
    // a. Tap empty bottle basket -> place a new glass bottle on the shelf!
    if (hitTestBasket(x, y)) {
      world.placeNewBottle(null);
      return;
    }

    // b. Tap Kani (Coral Crab) -> grumpy pouty snip-snip!
    if (Math.hypot(x - world.crab.nx * world.width, y - world.crab.ny * world.height) < Math.max(36, world.width * 0.036)) {
      if (world.crab.emotion === 'grumpy') {
        world._setCrabEmotion('happy', 3.0, 'note');
        HB.sound.playCrabEmotion('happy');
      } else {
        world._setCrabEmotion('grumpy', 3.2, 'grumpy');
        HB.sound.playCrabEmotion('grumpy');
        world.crab.targetNx = HB.clamp(world.crab.nx + (world.crab.nx < 0.5 ? 0.08 : -0.08), 0.14, 0.84);
      }
      return;
    }

    // c. Tap Yado (Hermit Crab) -> shyly tucks into spiral shell & peeks out!
    if (Math.hypot(x - world.hermit.nx * world.width, y - world.hermit.ny * world.height) < Math.max(36, world.width * 0.036)) {
      world._setHermitEmotion('shy', 3.4, 'shock');
      HB.sound.playCrabEmotion('shy');
      return;
    }

    // d. Tap any placed bottle -> cork (if full), or shake, shimmer & chime!
    const bottleSlot = hitTestBottle(x, y, 1.05);
    if (bottleSlot && bottleSlot.bottle) {
      world.tapBottle(bottleSlot.bottle);
      return;
    }

    // e. Tap a glowing star-sand piece on the beach -> launches that star in a bright luminous arc into the matching bottle, visibly raising its glowing liquid/sand surface!
    let bestStar = null;
    let bestStarDist = Math.max(42, world.width * 0.044);
    for (let i = world.starPieces.length - 1; i >= 0; i--) {
      const sp = world.starPieces[i];
      const d = Math.hypot(x - sp.nx * world.width, y - sp.ny * world.height);
      if (d < bestStarDist) {
        bestStarDist = d;
        bestStar = sp;
      }
    }
    if (bestStar) {
      world.collectStarToBottle(bestStar);
      // Also leave a subtle finger dimple in the sand
      world.addSandDragPoint(nx, ny, true);
      world.addSandDragPoint(nx + 0.008, ny + 0.003, false);
      return;
    }

    // f. Tap an empty sand hollow along the diagonal shelf -> place a glass bottle right there!
    const emptySlot = hitTestEmptySlot(x, y);
    if (emptySlot) {
      world.placeNewBottle(emptySlot);
      return;
    }

    // g. Tap Full Moon -> golden lunar pulse + shooting star & tidal shimmer!
    const mx = world.width * 0.785;
    const my = world.height * 0.128;
    if (Math.hypot(x - mx, y - my) < Math.min(world.width, world.height) * 0.105) {
      world.moonPulse = 1.0;
      HB.sound.playMagicPulse(true);
      world.triggerShootingStar(false);
      world._spawnWaveStarSand(true);
      return;
    }

    // h. Tap Bioluminescent Jellyfish in the waves -> pulse, chime & scatter glowing star-sand!
    for (let i = 0; i < world.jellyfish.length; i++) {
      const jf = world.jellyfish[i];
      if (Math.hypot(x - jf.nx * world.width, y - jf.ny * world.height) < Math.max(36, world.width * 0.04)) {
        jf.pulse = 1.0;
        HB.sound.playMagicPulse(false);
        world._emitBurst(jf.nx, jf.ny, jf.colorId, 16);
        world._spawnWaveStarSand(true);
        return;
      }
    }

    // i. Tap a Firefly -> swirl playfully toward a glowing bottle!
    for (let i = 0; i < world.fireflies.length; i++) {
      const ff = world.fireflies[i];
      if (Math.hypot(x - ff.nx * world.width, y - ff.ny * world.height) < Math.max(28, world.width * 0.03)) {
        ff.excitedTimer = 4.5;
        const filled = world.slots.filter(function (s) { return s.bottle; });
        if (filled.length) {
          ff.targetBottleId = filled[Math.floor(Math.random() * filled.length)].bottle.id;
        }
        HB.sound.playBottleTap(1318.51, 1);
        world._emitBurst(ff.nx, ff.ny, 'amber', 8);
        return;
      }
    }

    // j. Tap distant moonlit ocean (right horizon) -> summon or sing with the Moonlit Whale!
    if (nx > 0.48 && ny > 0.36 && ny < 0.52) {
      world.triggerWhale(true);
      return;
    }

    // k. Tap night sky -> summon a shooting star that drops star-sand!
    if (ny < 0.37) {
      world.triggerShootingStar(false);
      world._emitBurst(nx, ny, 'pearl', 8);
      return;
    }
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  // Continuous 60fps requestAnimationFrame loop
  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    world.update(dt);
    renderer.render(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Read-only inspection hook for automated verification
  window.__HOSHI_DEBUG__ = {
    getState: function () {
      const bottles = [];
      for (let i = 0; i < world.slots.length; i++) {
        const sl = world.slots[i];
        if (sl.bottle) {
          bottles.push({
            slotIndex: i,
            id: sl.bottle.id,
            layers: sl.bottle.layers.map(function (l) { return l.colorId; }),
            embeds: sl.bottle.layers.filter(function (l) { return !!l.embed; }).length,
            corked: sl.bottle.corked,
            glowMode: sl.bottle.glowMode,
            neckCharm: sl.bottle.neckCharm ? sl.bottle.neckCharm.id : null
          });
        }
      }
      return {
        time: Number(world.time.toFixed(2)),
        width: world.width,
        height: world.height,
        tideLevel: Number(world.tideLevel.toFixed(3)),
        waveSurge: Number(world.waveSurge.toFixed(3)),
        completedCount: world.completedCount,
        totalLayersPoured: world.totalLayersPoured,
        flyingStarCount: world.flyingStars.length,
        bottleCount: bottles.length,
        bottles: bottles,
        sandStrokeCount: world.sandStrokes.length,
        starPieceCount: world.starPieces.length,
        treasureCount: world.treasures.length,
        fireflyCount: world.fireflies.length,
        crab: { nx: Number(world.crab.nx.toFixed(3)), ny: Number(world.crab.ny.toFixed(3)), emotion: world.crab.emotion },
        hermit: { nx: Number(world.hermit.nx.toFixed(3)), ny: Number(world.hermit.ny.toFixed(3)), emotion: world.hermit.emotion },
        whaleActive: world.whale.active
      };
    },
    getTargets: function () {
      const bp = world.getBasketPos();
      const s1 = world.getSlotScreenPos(world.slots[1]);
      const s2 = world.getSlotScreenPos(world.slots[2]);
      const stars = world.starPieces.slice(0, 20).map(function (sp) {
        return { x: sp.nx * world.width, y: sp.ny * world.height, colorId: sp.colorId };
      });
      const firstStar = stars[0] || { x: world.width * 0.45, y: world.height * 0.72, colorId: 'cerulean' };
      const firstTreasure = world.treasures[0]
        ? { x: world.treasures[0].nx * world.width, y: world.treasures[0].ny * world.height }
        : null;
      return {
        basket: { x: bp.x, y: bp.y },
        slot0: world.getSlotScreenPos(world.slots[0]),
        slot1: s1,
        slot2: s2,
        firstStar: firstStar,
        stars: stars,
        firstTreasure: firstTreasure,
        crab: { x: world.crab.nx * world.width, y: world.crab.ny * world.height },
        hermit: { x: world.hermit.nx * world.width, y: world.hermit.ny * world.height },
        moon: { x: world.width * 0.785, y: world.height * 0.128 }
      };
    }
  };
})(window.HoshiBeach);

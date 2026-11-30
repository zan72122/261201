(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});
  const L = M02.LAYOUT;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const soundBtn = document.getElementById('sound-btn');
  const iconOn = document.getElementById('sound-icon-on');
  const iconOff = document.getElementById('sound-icon-off');

  const audio = new M02.SoundEngine();
  const art = M02.createSceneArt();
  const world = new M02.World(art, audio);

  // Responsive viewport transform (fits full 1440x960 interactive area on iPad 4:3 AND 16:9 with zero letterboxing!)
  const view = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    dpr: 1,
  };

  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.dpr = dpr;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);

    // Ensure all 1440x960 interactive items fit inside the screen while overscanned art fills edge-to-edge
    const scale = Math.min(vw / M02.LOGICAL_W, vh / M02.LOGICAL_H);
    view.scale = scale;
    view.offsetX = (vw - M02.LOGICAL_W * scale) * 0.5;
    view.offsetY = (vh - M02.LOGICAL_H * scale) * 0.5;
  }

  window.addEventListener('resize', resize);
  resize();

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.offsetX) / view.scale,
      y: (clientY - rect.top - view.offsetY) / view.scale,
    };
  }

  // Sound toggle button (icon-only, zero text)
  soundBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    iconOn.style.display = nextMuted ? 'none' : 'block';
    iconOff.style.display = nextMuted ? 'block' : 'none';
  });

  // Hit-testing helper returning the interactive target under (x, y)
  function hitTest(x, y) {
    // 1. Active dorodango on the work mat (generous touch radius for kids!)
    if (world.activeBall) {
      const d = M02.dist(x, y, world.activeBallPos.x, world.activeBallPos.y);
      if (d <= Math.max(92, world.activeBall.radius + 36)) {
        return { kind: 'activeBall' };
      }
    }

    // 2. Workbench tools & bowls
    if (Math.hypot((x - L.waterBowl.x) / (L.waterBowl.rx + 8), (y - L.waterBowl.y) / (L.waterBowl.ry + 18)) <= 1.05) {
      return { kind: 'waterBowl' };
    }
    if (M02.dist(x, y, L.cloth.x, L.cloth.y) <= L.cloth.r + 6) {
      return { kind: 'cloth' };
    }
    if (M02.dist(x, y, L.brush.x, L.brush.y) <= L.brush.r + 8) {
      return { kind: 'brush' };
    }
    if (M02.dist(x, y, L.slipTray.x, L.slipTray.y) <= L.slipTray.r + 6) {
      return { kind: 'slipTray' };
    }
    if (M02.dist(x, y, L.spoon.x, L.spoon.y) <= L.spoon.r + 6) {
      return { kind: 'spoon' };
    }
    if (M02.dist(x, y, L.micaDish.x, L.micaDish.y) <= L.micaDish.r + 6) {
      return { kind: 'micaDish' };
    }

    // 3. Soil mounds on workbench
    for (let i = 0; i < L.mounds.length; i++) {
      const m = L.mounds[i];
      if (Math.hypot((x - m.x) / (m.rx + 6), (y - (m.y - 16)) / (m.ry + 24)) <= 1.0) {
        return { kind: 'mound', mound: m };
      }
    }

    // 4. Bucket & moss tuft & dandelions
    if (M02.dist(x, y, L.bucket.x, L.bucket.y) <= 84) {
      return { kind: 'bucket' };
    }
    if (M02.dist(x, y, L.mossTuft.x, L.mossTuft.y) <= L.mossTuft.r + 8) {
      return { kind: 'moss' };
    }
    for (let i = 0; i < L.dandelions.length; i++) {
      const d = L.dandelions[i];
      if (M02.dist(x, y, d.x, d.y) <= d.r + 14) {
        return { kind: 'dandelion', idx: i };
      }
    }

    // 5. Watering can
    if (M02.dist(x, y, L.wateringCan.x, L.wateringCan.y) <= L.wateringCan.r + 8) {
      return { kind: 'wateringCan' };
    }

    // 6. Resident Mole
    if (M02.dist(x, y, world.mole.x, world.mole.y - 18) <= 62) {
      return { kind: 'mole' };
    }

    // 7. Shelf slots (front row checked first for natural overlap, generous touch zone!)
    for (let i = L.shelfSlots.length - 1; i >= 0; i--) {
      const s = L.shelfSlots[i];
      if (M02.dist(x, y, s.x, s.y) <= 64) {
        return { kind: 'shelfSlot', idx: i };
      }
    }

    // 8. Garden flowers (lavender -> plum clay, daisies -> petals)
    if (M02.dist(x, y, L.lavenderPatch.x, L.lavenderPatch.y) <= L.lavenderPatch.r) {
      return { kind: 'lavender' };
    }
    if (M02.dist(x, y, L.daisyPatchRight.x, L.daisyPatchRight.y) <= L.daisyPatchRight.r) {
      return { kind: 'daisy' };
    }

    // 9. Butterflies!
    for (let i = 0; i < world.butterflies.length; i++) {
      const b = world.butterflies[i];
      if (M02.dist(x, y, b.x, b.y) <= 44) {
        return { kind: 'butterfly', idx: i };
      }
    }

    return null;
  }

  // Unified Pointer State (supports seamless Tap, Circular Rub, and Drag-and-Drop!)
  const ptr = {
    active: false,
    id: null,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    lastX: 0,
    lastY: 0,
    totalDist: 0,
    hit: null,
    mode: null, // 'rub', 'carryBall', 'carryShelfBall', 'dragSoil', 'dragWater', 'dragCloth', 'dragBrush', 'dragSlip', 'dragSpoon', 'dragMica', 'dragPetal'
    carriedBall: null,
    carriedFromSlot: -1,
    pigmentId: null,
    petalKind: null,
    petalColor: null,
    lastMoveTime: 0,
  };

  function onPointerDown(e) {
    if (ptr.active) return;
    e.preventDefault();
    audio.unlock();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    const pt = clientToLogical(e.clientX, e.clientY);
    world.onPlayerActivity(pt.x, pt.y);

    ptr.active = true;
    ptr.id = e.pointerId;
    ptr.startX = pt.x;
    ptr.startY = pt.y;
    ptr.x = pt.x;
    ptr.y = pt.y;
    ptr.lastX = pt.x;
    ptr.lastY = pt.y;
    ptr.totalDist = 0;
    ptr.lastMoveTime = performance.now();
    ptr.hit = hitTest(pt.x, pt.y);
    ptr.mode = null;
    ptr.carriedBall = null;
    ptr.carriedFromSlot = -1;

    if (!ptr.hit) return;

    const k = ptr.hit.kind;
    if (k === 'activeBall') {
      ptr.mode = 'rub';
      world.dragVisual = { kind: 'rubHand', x: pt.x, y: pt.y };
    } else if (k === 'mound') {
      ptr.mode = 'dragSoil';
      ptr.pigmentId = ptr.hit.mound.pigmentId;
      world.moundBounce[ptr.hit.mound.id] = 0.85;
      audio.playSoilScoop(M02.PIGMENTS[ptr.pigmentId].isFineSand);
      world.dragVisual = { kind: 'soil', pigmentId: ptr.pigmentId, x: pt.x, y: pt.y };
    } else if (k === 'moss') {
      ptr.mode = 'dragSoil';
      ptr.pigmentId = 'sage';
      audio.playSoilScoop(false);
      world.dragVisual = { kind: 'soil', pigmentId: 'sage', x: pt.x, y: pt.y };
    } else if (k === 'waterBowl') {
      ptr.mode = 'dragWater';
      world.addRipple(pt.x, pt.y, 42);
      audio.playWaterDrop(1.0);
      world.dragVisual = { kind: 'water', x: pt.x, y: pt.y };
    } else if (k === 'cloth') {
      ptr.mode = 'dragCloth';
      world.dragVisual = { kind: 'cloth', x: pt.x, y: pt.y };
    } else if (k === 'brush') {
      ptr.mode = 'dragBrush';
      world.dragVisual = { kind: 'brush', x: pt.x, y: pt.y };
    } else if (k === 'slipTray') {
      ptr.mode = 'dragSlip';
      audio.playMudPlop(0.4);
      world.dragVisual = { kind: 'soil', pigmentId: 'cocoa', x: pt.x, y: pt.y };
    } else if (k === 'spoon') {
      ptr.mode = 'dragSpoon';
      audio.playSoilScoop(true);
      world.dragVisual = { kind: 'soil', pigmentId: 'ochre', x: pt.x, y: pt.y };
    } else if (k === 'micaDish') {
      ptr.mode = 'dragMica';
      audio.playSparkle(0.8);
      world.dragVisual = { kind: 'mica', x: pt.x, y: pt.y };
    } else if (k === 'lavender') {
      ptr.mode = 'dragPetal';
      ptr.petalKind = 'lavender';
      ptr.petalColor = '#b79be0';
      world.dragVisual = { kind: 'petal', color: '#b79be0', x: pt.x, y: pt.y };
    } else if (k === 'daisy') {
      ptr.mode = 'dragPetal';
      ptr.petalKind = 'daisy';
      ptr.petalColor = '#fffdf2';
      world.dragVisual = { kind: 'petal', color: '#fffdf2', x: pt.x, y: pt.y };
    } else if (k === 'shelfSlot' && world.shelf[ptr.hit.idx]) {
      ptr.mode = 'shelfHold';
    }
  }

  function onPointerMove(e) {
    if (!ptr.active || e.pointerId !== ptr.id) return;
    e.preventDefault();

    const now = performance.now();
    const dt = Math.max(0.008, Math.min(0.06, (now - ptr.lastMoveTime) / 1000));
    ptr.lastMoveTime = now;

    const pt = clientToLogical(e.clientX, e.clientY);
    const dx = pt.x - ptr.x;
    const dy = pt.y - ptr.y;
    const step = Math.hypot(dx, dy);
    const speedPx = step / dt;

    ptr.lastX = ptr.x;
    ptr.lastY = ptr.y;
    ptr.x = pt.x;
    ptr.y = pt.y;
    ptr.totalDist += step;

    world.onPlayerActivity(pt.x, pt.y);

    if (world.dragVisual) {
      world.dragVisual.x = pt.x;
      world.dragVisual.y = pt.y;
    }

    // If player started dragging slightly beside the ball and swipes left-right across it -> auto-engage rubbing!
    if (!ptr.mode && world.activeBall && step > 1.0) {
      const dBall = M02.dist(pt.x, pt.y, world.activeBallPos.x, world.activeBallPos.y);
      if (dBall < 128) {
        ptr.mode = 'rub';
        world.dragVisual = { kind: 'rubHand', x: pt.x, y: pt.y };
      }
    }

    // Active dorodango rubbing vs lifting up toward the shelf!
    if (ptr.mode === 'rub' && world.activeBall) {
      // If child drags the ball clearly upward off the workbench toward the shelf -> carry it!
      if (pt.y < 555 && ptr.totalDist > 75 && pt.y < ptr.startY - 120) {
        ptr.mode = 'carryBall';
        ptr.carriedBall = world.activeBall;
        world.activeBall = null;
        audio.updateRub(0, 0, 0, false);
        world.dragVisual = { kind: 'carryBall', ball: ptr.carriedBall, x: pt.x, y: pt.y };
      } else if (step > 1.0) {
        const dBall = M02.dist(pt.x, pt.y, world.activeBallPos.x, world.activeBallPos.y);
        if (dBall < 185) {
          world.rubActiveBall(speedPx, dt, 'hand', pt.x, pt.y);
        } else {
          audio.updateRub(0, 0, 0, false);
        }
      }
    } else if (ptr.mode === 'dragCloth') {
      if (world.activeBall && step > 1.0 && M02.dist(pt.x, pt.y, world.activeBallPos.x, world.activeBallPos.y) < 155) {
        world.rubActiveBall(speedPx, dt, 'cloth', pt.x, pt.y);
      } else {
        audio.updateRub(0, 0, 0, false);
      }
    } else if (ptr.mode === 'dragBrush') {
      if (step > 1.2) {
        if (world.activeBall && M02.dist(pt.x, pt.y, world.activeBallPos.x, world.activeBallPos.y) < 150) {
          world.rubActiveBall(speedPx, dt, 'brush', pt.x, pt.y);
          if (Math.random() < dt * 8) audio.playBrush();
        } else if (M02.pointInPoly(pt.x, pt.y, L.tablePoly)) {
          // Sweep loose crumbs on the wooden tabletop!
          world.sweepArea(pt.x, pt.y, 26);
          if (Math.random() < dt * 10) {
            world.spawnParticles('dust', pt.x, pt.y, 1, { color: '#d4b48c', minR: 3, maxR: 7 });
            audio.playBrush();
          }
        }
      }
    } else if (ptr.mode === 'dragWater') {
      // Gently smearing wet fingers over the dorodango heals cracks & moistens continuously!
      if (world.activeBall && step > 1.5 && M02.dist(pt.x, pt.y, world.activeBallPos.x, world.activeBallPos.y) < 130) {
        if (Math.random() < dt * 7) {
          world.applyWaterDirect(pt.x, pt.y, 0.08);
        }
      } else if (M02.dist(pt.x, pt.y, world.mole.x, world.mole.y - 24) < 68 && Math.random() < dt * 5) {
        world.applyWaterDirect(pt.x, pt.y, 0.1);
      }
    } else if (ptr.mode === 'shelfHold' && ptr.totalDist > 26 && pt.y > ptr.startY + 20) {
      // Dragging a placed dorodango down from the shelf to rework it!
      const idx = ptr.hit.idx;
      if (world.shelf[idx]) {
        ptr.mode = 'carryShelfBall';
        ptr.carriedBall = world.shelf[idx];
        ptr.carriedFromSlot = idx;
        world.shelf[idx] = null;
        world.dragVisual = { kind: 'carryBall', ball: ptr.carriedBall, x: pt.x, y: pt.y };
      }
    }
  }

  function onPointerUp(e) {
    if (!ptr.active || e.pointerId !== ptr.id) return;
    e.preventDefault();
    audio.updateRub(0, 0, 0, false);

    const pt = clientToLogical(e.clientX, e.clientY);
    const isTap = ptr.totalDist < 22;
    const hit = ptr.hit;

    if (ptr.mode === 'carryBall' && ptr.carriedBall) {
      // Dropped on or near the shelf -> place into nearest empty slot (or swap)!
      if (pt.y < 465) {
        world.activeBall = ptr.carriedBall;
        world.activeBallPos.x = pt.x;
        world.activeBallPos.y = pt.y;
        const slot = world.findNearestEmptyShelfSlot(pt.x, pt.y);
        world.placeActiveBallOnShelf(slot);
      } else {
        // Return gently to workbench craft mat
        world.activeBall = ptr.carriedBall;
        world.activeBallPos.x = L.workSpot.x;
        world.activeBallPos.y = L.workSpot.y;
        world.activeBall.wobbleAmp = 0.15;
        audio.playMudPlop(0.5);
      }
    } else if (ptr.mode === 'carryShelfBall' && ptr.carriedBall) {
      if (pt.y > 460) {
        // Brought down to workbench to polish/remix!
        const prev = world.activeBall;
        if (prev) {
          world.shelf[ptr.carriedFromSlot] = prev;
        }
        world.activeBall = ptr.carriedBall;
        world.activeBallPos.x = L.workSpot.x;
        world.activeBallPos.y = L.workSpot.y;
        world.activeBall.wobbleAmp = 0.16;
        audio.playMudPlop(0.45);
        world.setMoleMood('curious', 2.0);
      } else {
        // Moved to another shelf slot or put back!
        const slot = world.findNearestEmptyShelfSlot(pt.x, pt.y);
        const dest = slot >= 0 ? slot : ptr.carriedFromSlot;
        world.shelf[dest] = ptr.carriedBall;
        ptr.carriedBall.wobbleAmp = 0.14;
        audio.playShelfPlace(ptr.carriedBall.polish, ptr.carriedBall.radius);
      }
    } else if (ptr.mode === 'dragSoil') {
      if (isTap) {
        world.tossSoilToBall(ptr.pigmentId, ptr.startX, ptr.startY);
      } else {
        world.consumeMound(ptr.pigmentId);
        world.applySoilDirect(ptr.pigmentId, pt.x, pt.y, M02.PIGMENTS[ptr.pigmentId].isFineSand ? 'dust' : 'clump');
      }
    } else if (ptr.mode === 'dragWater') {
      if (isTap) {
        world.splashWaterToBall(L.waterBowl.x, L.waterBowl.y);
      } else {
        world.applyWaterDirect(pt.x, pt.y, 0.16);
      }
    } else if (ptr.mode === 'dragSlip') {
      if (isTap) {
        world.tossSoilToBall('cocoa', L.slipTray.x, L.slipTray.y, 'slip');
      } else {
        world.applySoilDirect('cocoa', pt.x, pt.y, 'slip');
      }
    } else if (ptr.mode === 'dragSpoon') {
      if (isTap) {
        world.tossSoilToBall('ochre', L.spoon.x, L.spoon.y, 'dust');
      } else {
        world.applySoilDirect('ochre', pt.x, pt.y, 'dust');
      }
    } else if (ptr.mode === 'dragMica') {
      if (isTap) {
        world.applyPetalOrMica('mica', L.workSpot.x, L.workSpot.y);
      } else {
        world.applyPetalOrMica('mica', pt.x, pt.y);
      }
    } else if (ptr.mode === 'dragPetal') {
      if (isTap) {
        world.applyPetalOrMica(ptr.petalKind, L.workSpot.x, L.workSpot.y, ptr.petalColor);
      } else {
        world.applyPetalOrMica(ptr.petalKind, pt.x, pt.y, ptr.petalColor);
      }
    } else if (ptr.mode === 'dragCloth' && isTap && world.activeBall) {
      // Friendly quick tap on cloth gives a big shiny polish burst!
      world.rubActiveBall(480, 0.36, 'cloth', L.workSpot.x, L.workSpot.y);
      world.spawnParticles('sparkle', L.workSpot.x, L.workSpot.y - 12, 8, { color: '#fff8cf', minR: 5, maxR: 10, lift: 42, gravity: -12 });
    } else if (ptr.mode === 'dragBrush' && isTap && world.activeBall) {
      world.rubActiveBall(440, 0.32, 'brush', L.workSpot.x, L.workSpot.y);
      audio.playBrush();
    } else if (isTap && hit) {
      // Pure tap interactions!
      if (hit.kind === 'activeBall' && world.activeBall) {
        world.activeBall.wobbleAmp = 0.2;
        world.ballBounceY = -10;
        world.rubActiveBall(460, 0.34, 'hand', pt.x, pt.y);
        world.spawnParticles(world.activeBall.polish > 0.38 ? 'sparkle' : 'dust', pt.x, pt.y - 10, 6, {
          color: world.activeBall.polish > 0.38 ? '#fff8cf' : M02.rgb(M02.shadeColor(world.activeBall.color, 0.22)),
          minR: 4,
          maxR: 9,
          lift: 35,
          gravity: -12,
        });
        audio.playMudPlop(0.35);
      } else if (hit.kind === 'bucket') {
        world.bucketBounce = 1.0;
        world.refillMounds(0.35);
        world.tossSoilToBall('cocoa', L.bucket.x, L.bucket.y - 18, 'bucket');
      } else if (hit.kind === 'wateringCan') {
        world.triggerWateringCan();
      } else if (hit.kind === 'dandelion') {
        world.blowDandelion(hit.idx);
      } else if (hit.kind === 'mole') {
        world.patMole();
      } else if (hit.kind === 'shelfSlot') {
        if (world.shelf[hit.idx]) {
          // Tap existing shelf ball -> chimes, wobbles & sparkles!
          const b = world.shelf[hit.idx];
          b.wobbleAmp = 0.14;
          const s = L.shelfSlots[hit.idx];
          audio.playShelfTap(b.polish, hit.idx);
          world.spawnParticles('sparkle', s.x, s.y - 14, 7, { color: '#fffbe0', minR: 4, maxR: 9, lift: 32, gravity: -12 });
        } else if (world.activeBall) {
          // Tap open shelf spot -> places active dorodango onto that spot!
          world.placeActiveBallOnShelf(hit.idx);
        }
      } else if (hit.kind === 'butterfly') {
        const b = world.butterflies[hit.idx];
        b.perchTimer = 0;
        b.vy = -120;
        b.tx = M02.rand(180, 1260);
        b.ty = M02.rand(70, 260);
        audio.playSparkle(0.6);
        world.spawnParticles('sparkle', b.x, b.y, 5, { color: '#fff8cf', minR: 3, maxR: 6 });
      }
    } else if (isTap && !hit) {
      // Tapping empty wooden workbench gently tosses a little sparkle/dust or if empty table creates nothing intrusive
      if (M02.pointInPoly(pt.x, pt.y, L.tablePoly) && !world.activeBall) {
        world.ensureActiveBall(M02.PIGMENTS.cocoa);
      }
    }

    ptr.active = false;
    ptr.id = null;
    ptr.mode = null;
    ptr.carriedBall = null;
    world.dragVisual = null;
  }

  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  canvas.addEventListener('pointermove', onPointerMove, { passive: false });
  canvas.addEventListener('pointerup', onPointerUp, { passive: false });
  canvas.addEventListener('pointercancel', onPointerUp, { passive: false });

  // Main continuous requestAnimationFrame simulation loop!
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    world.update(dt);

    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / view.dpr, canvas.height / view.dpr);
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    world.render(ctx);

    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Clean read-only debug handle for automated headless browser verification
  window.__m02Debug = {
    getState: function () {
      const b = world.activeBall;
      const shelfCount = world.shelf.filter(Boolean).length;
      return {
        time: Number(world.time.toFixed(2)),
        idleTime: Number(world.idleTime.toFixed(2)),
        shelfCount: shelfCount,
        puddleCount: world.puddles.length,
        particleCount: world.particles.length,
        moleMood: world.mole.mood,
        moleX: Math.round(world.mole.x),
        rainStrength: Number(world.weather.rainStrength.toFixed(2)),
        moundAmount: {
          cocoa: Number(world.moundAmount.cocoa.toFixed(2)),
          terracotta: Number(world.moundAmount.terracotta.toFixed(2)),
          ochre: Number(world.moundAmount.ochre.toFixed(2)),
          cream: Number(world.moundAmount.cream.toFixed(2)),
        },
        activeBall: b
          ? {
              radius: Number(b.radius.toFixed(1)),
              roundness: Number(b.roundness.toFixed(3)),
              polish: Number(b.polish.toFixed(3)),
              stage: b.getPolishStage(),
              moisture: Number(b.moisture.toFixed(3)),
              slump: Number(b.slump.toFixed(3)),
              cracks: b.cracks.length,
              mica: Number(b.mica.toFixed(2)),
              color: { r: Math.round(b.color.r), g: Math.round(b.color.g), b: Math.round(b.color.b) },
            }
          : null,
      };
    },
    logicalToClient: function (lx, ly) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + view.offsetX + lx * view.scale,
        y: rect.top + view.offsetY + ly * view.scale,
      };
    },
    layout: L,
  };
})();

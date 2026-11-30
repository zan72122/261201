(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  function boot() {
    const tBootStart = performance.now();
    const canvas = document.getElementById('garden-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const world = new Garden.World();
    const flowerMgr = new Garden.FlowerManager(world);
    const creatures = new Garden.CreatureManager(world, flowerMgr);
    const tools = new Garden.ToolManager(world, flowerMgr, creatures);

    flowerMgr.onFlowerBloomed = function (plant) {
      creatures.onFlowerBloomed(plant);
    };

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = window.innerWidth;
    let H = window.innerHeight;

    function handleResize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(320, window.innerWidth);
      H = Math.max(240, window.innerHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      world.resize(W, H);
      tools.layout(W, H);
    }

    handleResize();
    flowerMgr.seedStarterGarden();
    creatures.initStarterCreatures();
    window.addEventListener('resize', handleResize);

    // =========================================================================
    // Unified Touch & Pointer Interaction
    //   Supports BOTH:
    //   (A) Tap tool/seed to SELECT (glows/bounces!) -> Tap/Drag/Hold anywhere on garden!
    //   (B) Direct drag from watering can / seed pouch onto soil/flowers!
    // =========================================================================
    const dragState = {
      active: false,
      pointerId: null,
      kind: null, // 'can' | 'pouch' | 'bee' | 'cloud' | 'remote_water' | 'remote_sow'
      target: null,
      startX: 0,
      startY: 0,
      offsetX: 0,
      offsetY: 0,
      lastSowX: 0,
      lastSowY: 0,
      moved: false
    };

    function getPointerPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      Garden.Sound.unlock();
      const pt = getPointerPos(e);

      // 1. Tap or drag Watering Can -> SELECT it immediately & prepare drag!
      if (tools.wateringCan.hitTest(pt.x, pt.y)) {
        tools.selectWateringCan();
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'can';
        dragState.target = tools.wateringCan;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.offsetX = tools.wateringCan.x - pt.x;
        dragState.offsetY = tools.wateringCan.y - pt.y;
        dragState.moved = false;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 2. Tap or drag any Seed Pouch -> SELECT it immediately & prepare drag!
      for (let i = tools.pouches.length - 1; i >= 0; i--) {
        const pouch = tools.pouches[i];
        if (pouch.hitTest(pt.x, pt.y)) {
          tools.selectPouch(pouch);
          dragState.active = true;
          dragState.pointerId = e.pointerId;
          dragState.kind = 'pouch';
          dragState.target = pouch;
          dragState.startX = pt.x;
          dragState.startY = pt.y;
          dragState.offsetX = pouch.x - pt.x;
          dragState.offsetY = pouch.y - pt.y;
          dragState.moved = false;
          if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      // 3. Resident creatures & sky always stay interactive!
      const bird = creatures.hitTestBird(pt.x, pt.y);
      if (bird) {
        bird.tapSing(flowerMgr.getBloomingPlants().length);
        return;
      }

      const cloud = world.hitTestCloud(pt.x, pt.y);
      if (cloud) {
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'cloud';
        dragState.target = cloud;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.offsetX = cloud.x - pt.x;
        dragState.offsetY = cloud.y - pt.y;
        dragState.moved = false;
        cloud.dragging = true;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      if (world.hitTestSun(pt.x, pt.y)) {
        world.triggerSunPulse();
        flowerMgr.getAllPlants().forEach((pl) => {
          pl.tapBounce = Math.max(pl.tapBounce, 0.55);
          if (!pl.bloomed && pl.plot.moisture > 0.25) {
            pl.growth = Math.min(0.99, pl.growth + 0.25);
          }
          if (Math.random() < 0.5) {
            const h = pl.getHeadPosition(world);
            flowerMgr.spawnFragranceSparkles(h.x, h.y, { r: 255, g: 244, b: 170 }, 4);
          }
        });
        return;
      }

      // 4. If WATERING CAN IS SELECTED -> Tap / Drag / Long-press ANY flower, soil, or grass pours water right there!
      if (tools.selected && tools.selected.kind === 'can' && pt.y > H * 0.30) {
        tools.wateringCan.startRemotePour(pt.x, pt.y, true);
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'remote_water';
        dragState.target = tools.wateringCan;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.moved = false;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 5. If A SEED POUCH IS SELECTED -> Tap / Drag ANY empty soil or meadow grass plants right there!
      if (tools.selected && tools.selected.kind === 'pouch' && pt.y > H * 0.33 && pt.y < H * 0.87) {
        const pouch = tools.selected.pouch;
        tools.sowAtSpot(pt.x, pt.y, pouch);
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'remote_sow';
        dragState.target = pouch;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.lastSowX = pt.x;
        dragState.lastSowY = pt.y;
        dragState.moved = false;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 6. Otherwise (no tool selected), tap/drag bees, butterflies, ladybugs, flowers, soil, meadow!
      const bee = creatures.hitTestBee(pt.x, pt.y);
      if (bee) {
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'bee';
        dragState.target = bee;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.offsetX = bee.x - pt.x;
        dragState.offsetY = bee.y - pt.y;
        dragState.moved = false;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      const bfly = creatures.hitTestButterfly(pt.x, pt.y);
      if (bfly) {
        bfly.tapFlutter(flowerMgr);
        return;
      }
      const bug = creatures.hitTestLadybug(pt.x, pt.y);
      if (bug) {
        bug.tapPlay(flowerMgr, world);
        return;
      }

      const plantHit = flowerMgr.tapPlantAt(pt.x, pt.y);
      if (plantHit) {
        if (plantHit.type === 'bloom') {
          const freeBee = creatures.bees.find((b) => b.mood === 'curious' || b.mood === 'flying');
          if (freeBee) {
            freeBee.targetPlant = plantHit.plant;
            freeBee.mood = 'flying';
          }
        }
        return;
      }

      if (world.isPointOnFurrow(pt.x, pt.y, 1.15)) {
        world.spawnSoilCrumble(pt.x, pt.y, 8);
        Garden.Sound.playSoilCrumble();
        return;
      }

      world.triggerBreeze(0.85);
      flowerMgr.triggerBreezePetals();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      e.preventDefault();
      const pt = getPointerPos(e);
      if (U.dist(pt.x, pt.y, dragState.startX, dragState.startY) > 10) {
        dragState.moved = true;
      }

      if (dragState.kind === 'can') {
        if (dragState.moved) {
          tools.wateringCan.dragging = true;
          tools.wateringCan.x = U.clamp(pt.x + dragState.offsetX, 40, W - 50);
          tools.wateringCan.y = U.clamp(pt.y + dragState.offsetY, 60, H - 30);
        }
      } else if (dragState.kind === 'pouch') {
        if (dragState.moved) {
          dragState.target.dragging = true;
          dragState.target.x = U.clamp(pt.x + dragState.offsetX, 30, W - 30);
          dragState.target.y = U.clamp(pt.y + dragState.offsetY, 60, H - 30);
        }
      } else if (dragState.kind === 'remote_water') {
        tools.wateringCan.updateRemotePour(U.clamp(pt.x, 30, W - 30), U.clamp(pt.y, H * 0.33, H * 0.94));
      } else if (dragState.kind === 'remote_sow') {
        if (pt.y > H * 0.33 && pt.y < H * 0.87 && U.dist(pt.x, pt.y, dragState.lastSowX, dragState.lastSowY) > 58 * (H / 800)) {
          tools.sowAtSpot(pt.x, pt.y, dragState.target);
          dragState.lastSowX = pt.x;
          dragState.lastSowY = pt.y;
        }
      } else if (dragState.kind === 'bee' && dragState.moved) {
        const bee = dragState.target;
        if (bee.mood !== 'guided') {
          bee.mood = 'guided';
          Garden.Sound.playBeeVoice('guide');
        }
        const nx = U.clamp(pt.x, 30, W - 30);
        const ny = U.clamp(pt.y, 30, H - 30);
        if (Math.abs(nx - bee.x) > 1.5) bee.facing = nx >= bee.x ? 1 : -1;
        bee.x = nx;
        bee.y = ny;
      } else if (dragState.kind === 'cloud' && dragState.moved) {
        dragState.target.x = U.clamp(pt.x + dragState.offsetX, -40, W + 40);
        dragState.target.y = U.clamp(pt.y + dragState.offsetY, H * 0.04, H * 0.22);
        dragState.target.ny = dragState.target.y / H;
      }
    });

    function endDrag(e) {
      if (!dragState.active || e.pointerId !== dragState.pointerId) return;
      if (dragState.kind === 'can') {
        tools.wateringCan.dragging = false;
        if (!dragState.moved) {
          tools.wateringCan.triggerTapSplash();
        }
      } else if (dragState.kind === 'pouch') {
        dragState.target.dragging = false;
      } else if (dragState.kind === 'remote_water') {
        tools.wateringCan.endRemotePourHold();
      } else if (dragState.kind === 'bee') {
        if (!dragState.moved) {
          dragState.target.tapSurprise(flowerMgr, world);
        } else {
          dragState.target.releaseGuide(flowerMgr, world, creatures);
        }
      } else if (dragState.kind === 'cloud') {
        dragState.target.dragging = false;
        if (!dragState.moved) {
          world.triggerSunshower(dragState.target);
          Garden.Sound.playWaterDrop(0.5);
        }
      }

      dragState.active = false;
      dragState.pointerId = null;
      dragState.kind = null;
      dragState.target = null;
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // =========================================================================
    // Living World Event Director (continuous joyful autonomous life!)
    // =========================================================================
    let breezeTimer = 15;
    let sunshowerTimer = 36;
    let idleSeedTimer = 30;

    function updateWorldEvents(dt) {
      breezeTimer -= dt;
      if (breezeTimer <= 0) {
        breezeTimer = 20 + Math.random() * 12;
        world.triggerBreeze(1.15);
        flowerMgr.triggerBreezePetals();
      }

      sunshowerTimer -= dt;
      if (sunshowerTimer <= 0) {
        sunshowerTimer = 44 + Math.random() * 16;
        const midClouds = world.clouds.filter((c) => c.x > W * 0.15 && c.x < W * 0.85);
        world.triggerSunshower(midClouds.length > 0 ? U.pick(midClouds) : world.clouds[0]);
      }

      idleSeedTimer -= dt;
      if (idleSeedTimer <= 0) {
        idleSeedTimer = 50 + Math.random() * 18;
        const blooms = flowerMgr.getBloomingPlants();
        const backEmpties = world.plots.filter((p) => !p.isLawnPlot && !p.plant && p.furrowIndex <= 1);
        if (blooms.length >= 2 && backEmpties.length > 6 && flowerMgr.floatingSeeds.length === 0) {
          const b1 = U.pick(blooms);
          const b2 = U.pick(blooms);
          const h = b1.getHeadPosition(world);
          flowerMgr.spawnFloatingHybridSeed(h.x, h.y, b1.species, {
            primaryColor: U.mixFloralColors(b1.primaryColor, b2.primaryColor, 0.45),
            secondaryColor: { ...b2.primaryColor },
            centerColor: { ...b1.centerColor },
            pattern: U.pick(['ombre', 'bicolor', 'speckled']),
            generation: Math.min(6, Math.max(b1.generation, b2.generation) + 1),
            isHybrid: true,
            fromBee: true
          }, true);
        }
      }
    }

    // =========================================================================
    // Render & Continuous requestAnimationFrame Loop (Instant First Paint!)
    // =========================================================================
    let lastTs = performance.now();
    let frameCount = 0;

    function renderScene() {
      ctx.save();
      ctx.scale(dpr, dpr);
      world.drawSkyAndBackdrop(ctx);
      creatures.drawBirds(ctx);
      world.drawGrassLayer(ctx);
      flowerMgr.drawAllPlantsAndBorders(ctx);
      creatures.drawLadybugs(ctx);
      flowerMgr.drawParticles(ctx);
      creatures.drawFlyingCreaturesAndPollen(ctx);
      tools.draw(ctx, world.time);
      world.drawRainAndSunOverlay(ctx);
      ctx.restore();
    }

    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      frameCount++;

      const bloomCount = flowerMgr.getBloomingPlants().length;
      world.update(dt, bloomCount);
      flowerMgr.update(dt);
      creatures.update(dt);
      tools.update(dt);
      updateWorldEvents(dt);
      Garden.Sound.update(dt);

      renderScene();
      requestAnimationFrame(tick);
    }

    // Paint frame 1 SYNCHRONOUSLY right away so the screen is NEVER blank on load!
    renderScene();
    frameCount = 1;
    const firstPaintMs = Math.round(performance.now() - tBootStart);
    requestAnimationFrame(tick);

    // Read-only telemetry hook for automated headless browser verification
    global.__GARDEN__ = {
      getState: function () {
        const plants = flowerMgr.getAllPlants();
        const blooms = flowerMgr.getBloomingPlants();
        const emptyFurrowPlots = world.plots.filter((p) => !p.isLawnPlot && !p.plant);
        const tiers = { dry: 0, balanced: 0, lush: 0 };
        const speciesSet = new Set();
        blooms.forEach((b) => {
          tiers[b.waterTier] = (tiers[b.waterTier] || 0) + 1;
          speciesSet.add(b.species);
        });
        return {
          firstPaintMs,
          frameCount,
          time: world.time,
          width: W,
          height: H,
          selectedTool: tools.getSelectedSummary(),
          wateringCanPouring: !!(tools.wateringCan.dragging || tools.wateringCan.remotePourTarget || tools.wateringCan.tapPourTimer > 0),
          waterDropCount: tools.wateringCan.drops.length,
          totalPlots: world.plots.length,
          emptyFurrowCount: emptyFurrowPlots.length,
          plantsPerFurrow: [0, 1, 2, 3].map((fi) => world.plots.filter((p) => p.furrowIndex === fi && p.plant).length),
          lawnPlotCount: world.plots.filter((p) => p.isLawnPlot).length,
          plantCount: plants.length,
          bloomCount: blooms.length,
          speciesBloomed: Array.from(speciesSet),
          waterTiers: tiers,
          wetPatchDetails: world.wetPatches.slice(0, 6).map((wp) => ({
            x: Math.round(wp.x),
            y: Math.round(wp.y),
            onSoil: wp.onSoil,
            age: Number((wp.age || 0).toFixed(1)),
            displayAlpha: Number((wp.displayAlpha !== undefined ? wp.displayAlpha : 1).toFixed(2)),
            displayPuddle: Number((wp.displayPuddle !== undefined ? wp.displayPuddle : wp.puddle).toFixed(2))
          })),
          plantDetails: plants.map((p) => ({
            id: p.plot.id,
            isLawn: !!p.plot.isLawnPlot,
            x: Math.round(p.x),
            y: Math.round(p.y),
            species: p.species,
            growth: Number(p.growth.toFixed(2)),
            bloomed: p.bloomed,
            waterTier: p.waterTier,
            sizeMultiplier: Number(p.sizeMultiplier.toFixed(2)),
            stemStretch: Number(p.stemStretch.toFixed(2)),
            companions: p.companionCount,
            dewdrops: p.dewdrops.length + p.leafDewdrops.length,
            moisture: Number(p.plot.moisture.toFixed(2))
          })),
          hybridCount: flowerMgr.getHybridCount(),
          beeSpawnedPlants: plants.filter((p) => p.fromBee).length,
          floatingSeedCount: flowerMgr.floatingSeeds.length,
          wetPatchCount: world.wetPatches.length,
          avgMoisture: world.plots.reduce((s, p) => s + p.moisture, 0) / world.plots.length,
          beeCount: creatures.bees.length,
          beePositions: creatures.bees.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), mood: b.mood })),
          butterflyCount: creatures.butterflies.length,
          ladybugCount: creatures.ladybugs.length,
          birdMood: creatures.guardianBird.mood,
          friendBirdActive: creatures.friendBird.active,
          birdPos: { x: Math.round(creatures.guardianBird.x), y: Math.round(creatures.guardianBird.y) },
          wateringCan: { x: Math.round(tools.wateringCan.x), y: Math.round(tools.wateringCan.y), selected: tools.wateringCan.selected },
          pouches: tools.pouches.map((p) => ({ species: p.species, x: Math.round(p.x), y: Math.round(p.y), selected: p.selected })),
          sampleEmptyPlot: emptyFurrowPlots[0] ? { id: emptyFurrowPlots[0].id, x: Math.round(emptyFurrowPlots[0].x), y: Math.round(emptyFurrowPlots[0].y) } : null,
          sampleBloomHead: blooms[0] ? blooms[0].getHeadPosition(world) : null,
          cloudPos: world.clouds[0] ? { x: Math.round(world.clouds[0].x), y: Math.round(world.clouds[0].y) } : null
        };
      }
    };
  }

  // Boot immediately if canvas is already in DOM (avoids waiting for extra lifecycle delay!)
  if (document.getElementById('garden-canvas')) {
    boot();
  } else {
    document.addEventListener('DOMContentLoaded', boot);
  }
})(window);

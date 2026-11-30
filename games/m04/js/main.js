(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  function boot() {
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
    // Unified Touch & Pointer Interaction (Tap + Drag seamlessly mixed!)
    // =========================================================================
    const dragState = {
      active: false,
      pointerId: null,
      kind: null, // 'can' | 'pouch' | 'bee' | 'cloud'
      target: null,
      startX: 0,
      startY: 0,
      offsetX: 0,
      offsetY: 0,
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

      // 1. Check watering can first
      if (tools.wateringCan.hitTest(pt.x, pt.y)) {
        dragState.active = true;
        dragState.pointerId = e.pointerId;
        dragState.kind = 'can';
        dragState.target = tools.wateringCan;
        dragState.startX = pt.x;
        dragState.startY = pt.y;
        dragState.offsetX = tools.wateringCan.x - pt.x;
        dragState.offsetY = tools.wateringCan.y - pt.y;
        dragState.moved = false;
        tools.wateringCan.dragging = true;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 2. Check seed pouches
      for (let i = tools.pouches.length - 1; i >= 0; i--) {
        const pouch = tools.pouches[i];
        if (pouch.hitTest(pt.x, pt.y)) {
          dragState.active = true;
          dragState.pointerId = e.pointerId;
          dragState.kind = 'pouch';
          dragState.target = pouch;
          dragState.startX = pt.x;
          dragState.startY = pt.y;
          dragState.offsetX = pouch.x - pt.x;
          dragState.offsetY = pouch.y - pt.y;
          dragState.moved = false;
          pouch.dragging = true;
          if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      // 3. Check bumblebees (tap = surprise zip, drag = gentle guided pollination!)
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

      // 4. Check Guardian Bird (and companion bird!)
      const bird = creatures.hitTestBird(pt.x, pt.y);
      if (bird) {
        bird.tapSing(flowerMgr.getBloomingPlants().length);
        return;
      }

      // 5. Check butterflies & ladybugs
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

      // 6. Check sky clouds (tap = squeeze sunshower, drag = slide cloud!)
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

      // 7. Check golden sun (warm sunbeam shimmer ripple -> watered buds burst toward bloom!)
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

      // 8. Tap flowers, buds, or border flowers
      const plantHit = flowerMgr.tapPlantAt(pt.x, pt.y);
      if (plantHit) {
        if (plantHit.type === 'bloom') {
          // Nearby bee notices the fragrant flower!
          const freeBee = creatures.bees.find((b) => b.mood === 'curious' || b.mood === 'flying');
          if (freeBee) {
            freeBee.targetPlant = plantHit.plant;
            freeBee.mood = 'flying';
          }
        }
        return;
      }

      // 9. Tap bare soil furrow -> crumbling dirt clods & tiny dampness puff
      if (world.isPointOnFurrow(pt.x, pt.y, 1.15)) {
        world.spawnSoilCrumble(pt.x, pt.y, 8);
        Garden.Sound.playSoilCrumble();
        return;
      }

      // 10. Gentle tap on meadow grass or sky -> soft fragrant breeze!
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
        tools.wateringCan.x = U.clamp(pt.x + dragState.offsetX, 40, W - 50);
        tools.wateringCan.y = U.clamp(pt.y + dragState.offsetY, 60, H - 30);
      } else if (dragState.kind === 'pouch') {
        dragState.target.x = U.clamp(pt.x + dragState.offsetX, 30, W - 30);
        dragState.target.y = U.clamp(pt.y + dragState.offsetY, 60, H - 30);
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
        if (!dragState.moved) {
          tools.tapSeedPouch(dragState.target);
        }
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
    // Living World Event Director ("次々と新しいことが起きる" — every 18-32s!)
    // =========================================================================
    let breezeTimer = 14;
    let sunshowerTimer = 32;
    let idleSeedTimer = 24;

    function updateWorldEvents(dt) {
      breezeTimer -= dt;
      if (breezeTimer <= 0) {
        breezeTimer = 20 + Math.random() * 12;
        world.triggerBreeze(1.15);
        flowerMgr.triggerBreezePetals();
      }

      sunshowerTimer -= dt;
      if (sunshowerTimer <= 0) {
        sunshowerTimer = 42 + Math.random() * 16;
        // Pick a cloud over the central garden to sprinkle a refreshing sunshower + rainbow!
        const midClouds = world.clouds.filter((c) => c.x > W * 0.15 && c.x < W * 0.85);
        world.triggerSunshower(midClouds.length > 0 ? U.pick(midClouds) : world.clouds[0]);
      }

      // Even during long idle periods, blooming flowers occasionally drift a tiny hybrid seed on the breeze!
      idleSeedTimer -= dt;
      if (idleSeedTimer <= 0) {
        idleSeedTimer = 26 + Math.random() * 14;
        const blooms = flowerMgr.getBloomingPlants();
        const empties = world.plots.filter((p) => !p.plant);
        if (blooms.length >= 2 && empties.length > 6 && flowerMgr.floatingSeeds.length === 0) {
          const b1 = U.pick(blooms);
          const b2 = U.pick(blooms);
          const h = b1.getHeadPosition(world);
          flowerMgr.spawnFloatingHybridSeed(h.x, h.y, b1.species, {
            primaryColor: U.mixFloralColors(b1.primaryColor, b2.primaryColor, 0.45),
            secondaryColor: { ...b2.primaryColor },
            centerColor: { ...b1.centerColor },
            pattern: U.pick(['ombre', 'bicolor', 'speckled']),
            generation: Math.min(6, Math.max(b1.generation, b2.generation) + 1),
            isHybrid: true
          });
        }
      }
    }

    // =========================================================================
    // Main Continuous requestAnimationFrame Loop
    // =========================================================================
    let lastTs = performance.now();
    let frameCount = 0;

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

      // Render complete storybook watercolor painting
      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Sky, drifting clouds, rainbow, golden sunbeams, rolling hills, shed, furrows & liquid wet soil
      world.drawSkyAndBackdrop(ctx);

      // 2. Guardian Bird(s) perched on the cozy shed
      creatures.drawBirds(ctx);

      // 3. Swaying meadow grass layer
      world.drawGrassLayer(ctx);

      // 4. Depth-sorted furrow flowers + lush framing border flowers
      flowerMgr.drawAllPlantsAndBorders(ctx);

      // 5. Cute spotted ladybugs crawling on stems & blooms
      creatures.drawLadybugs(ctx);

      // 6. Detached drifting petals, floating hybrid seeds & fragrance sparkles
      flowerMgr.drawParticles(ctx);

      // 7. Flying bumblebees (with golden stardust pollen trails) & watercolor butterflies
      creatures.drawFlyingCreaturesAndPollen(ctx);

      // 8. Interactive picture-book watering can & cloth seed pouches (+ falling water/seeds)
      tools.draw(ctx);

      // 9. Sunshower rain streaks, subtle golden-hour glaze & cold-press watercolor paper grain
      world.drawRainAndSunOverlay(ctx);

      ctx.restore();
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);

    // Lightweight read-only telemetry hook for automated headless browser verification
    global.__GARDEN__ = {
      getState: function () {
        const plants = flowerMgr.getAllPlants();
        const blooms = flowerMgr.getBloomingPlants();
        const emptyPlots = world.plots.filter((p) => !p.plant);
        const tiers = { dry: 0, balanced: 0, lush: 0 };
        const speciesSet = new Set();
        blooms.forEach((b) => {
          tiers[b.waterTier] = (tiers[b.waterTier] || 0) + 1;
          speciesSet.add(b.species);
        });
        return {
          frameCount,
          time: world.time,
          width: W,
          height: H,
          totalPlots: world.plots.length,
          plantCount: plants.length,
          bloomCount: blooms.length,
          speciesBloomed: Array.from(speciesSet),
          waterTiers: tiers,
          plantDetails: plants.slice(0, 8).map((p) => ({
            id: p.plot.id,
            x: Math.round(p.x),
            y: Math.round(p.y),
            species: p.species,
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
          wateringCan: { x: Math.round(tools.wateringCan.x), y: Math.round(tools.wateringCan.y) },
          pouches: tools.pouches.map((p) => ({ species: p.species, x: Math.round(p.x), y: Math.round(p.y) })),
          sampleEmptyPlot: emptyPlots[0] ? { id: emptyPlots[0].id, x: Math.round(emptyPlots[0].x), y: Math.round(emptyPlots[0].y) } : null,
          sampleBloomHead: blooms[0] ? blooms[0].getHeadPosition(world) : null,
          cloudPos: world.clouds[0] ? { x: Math.round(world.clouds[0].x), y: Math.round(world.clouds[0].y) } : null
        };
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);

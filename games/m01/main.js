// Main Loop & Unified Touch/Mouse Input for Magic Soup Cauldron
(function () {
  'use strict';

  const canvas = document.getElementById('game');
  const sound = new window.SoundEngine();
  const sim = new window.MagicSoupSim(sound);
  const renderer = new window.MagicSoupRenderer(canvas, sim);

  function handleResize() {
    renderer.resize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  // Pointer interaction state
  let activePointerId = null;
  let pointerStart = null;
  let pointerMoved = false;
  let pendingSoupDrag = false;
  let lastMoveTime = 0;

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function hitTestLadle(x, y) {
    const l = sim.ladle;
    // Check spoon bowl and along the handle!
    if (dist(x, y, l.x, l.y) < 58) return true;
    const cos = Math.cos(l.angle);
    const sin = Math.sin(l.angle);
    // Mid-handle and tip of handle in world coordinates
    const h1x = l.x + cos * 68 - sin * (-36);
    const h1y = l.y + sin * 68 + cos * (-36);
    const h2x = l.x + cos * 116 - sin * (-72);
    const h2y = l.y + sin * 116 + cos * (-72);
    return dist(x, y, h1x, h1y) < 46 || dist(x, y, h2x, h2y) < 44;
  }

  function hitTestStation(x, y) {
    for (const st of sim.stations) {
      if (dist(x, y, st.x, st.y) < st.r + 16) return st;
    }
    return null;
  }

  function hitTestGuest(x, y) {
    for (const g of sim.guests) {
      if (g.state === 'entering' || g.state === 'leaving') continue;
      if (dist(x, y, g.x, g.y - 10) < 76) return g;
    }
    return null;
  }

  function hitTestLantern(x, y) {
    for (const l of sim.lanterns) {
      const lx = l.x - Math.sin(l.angle) * (l.len + 18);
      const ly = l.y + Math.cos(l.angle) * (l.len + 18);
      if (dist(x, y, lx, ly) < 46) return l;
    }
    return null;
  }

  function hitTestCampfire(x, y) {
    return Math.abs(x - window.WORLD.FIRE_CX) < 138 && Math.abs(y - window.WORLD.FIRE_CY) < 62;
  }

  function hitTestCauldronBelly(x, y) {
    const dx = (x - window.WORLD.POT_CX) / 310;
    const dy = (y - (window.WORLD.POT_RIM_Y + 175)) / 145;
    return dx * dx + dy * dy <= 1 && y > window.WORLD.POT_RIM_Y + 75;
  }

  function onPointerDown(e) {
    e.preventDefault();
    sound.unlock();
    if (activePointerId !== null) return;

    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    const pt = renderer.screenToWorld(e.clientX, e.clientY);
    sim.markInteraction(pt.x, pt.y);
    pointerStart = { x: pt.x, y: pt.y, time: performance.now() };
    pointerMoved = false;
    pendingSoupDrag = false;
    lastMoveTime = performance.now();

    // 1. Check floating giant bubbles & glowing butterflies first (high delight!)
    for (let i = sim.floatingBubbles.length - 1; i >= 0; i--) {
      const fb = sim.floatingBubbles[i];
      if (dist(pt.x, pt.y, fb.x, fb.y) < fb.r + 24) {
        sim.tapFloatingBubble(i);
        activePointerId = null;
        return;
      }
    }
    for (let i = sim.butterflies.length - 1; i >= 0; i--) {
      const bf = sim.butterflies[i];
      if (dist(pt.x, pt.y, bf.x, bf.y) < 44) {
        sim.tapButterfly(i);
        activePointerId = null;
        return;
      }
    }

    // 2. Check Wooden Ladle grab
    if (hitTestLadle(pt.x, pt.y)) {
      sim.ladle.dragging = true;
      sim.ladle.autoPourTimer = 0;
      sim.drag = { type: 'ladle', x: pt.x, y: pt.y };
      sound.playPickup(0.85);
      return;
    }

    // 3. Check Ingredient Stations (drag OR tap!)
    const station = hitTestStation(pt.x, pt.y);
    if (station) {
      station.bounce = 0.85;
      sim.drag = { type: 'ingredient', spec: station, x: pt.x, y: pt.y };
      sound.playPickup(1.0 + Math.random() * 0.2);
      return;
    }

    // 4. Inside soup surface: tap pops bubbles, drag seamlessly engages ladle stirring!
    if (sim.isPointInSoup(pt.x, pt.y, 12)) {
      pendingSoupDrag = true;
      return;
    }

    // 5. Hanging Lanterns
    const lantern = hitTestLantern(pt.x, pt.y);
    if (lantern) {
      sim.tapLantern(lantern);
      activePointerId = null;
      return;
    }

    // 6. Animal Guests (pet/greet/re-taste!)
    const guest = hitTestGuest(pt.x, pt.y);
    if (guest) {
      sim.tapGuest(guest);
      activePointerId = null;
      return;
    }

    // 7. Campfire stoking
    if (hitTestCampfire(pt.x, pt.y)) {
      sim.tapCampfire();
      activePointerId = null;
      return;
    }

    // 8. Cauldron engraved belly chime
    if (hitTestCauldronBelly(pt.x, pt.y)) {
      sim.tapCauldronBody(pt.x, pt.y);
      activePointerId = null;
      return;
    }
  }

  function onPointerMove(e) {
    const pt = renderer.screenToWorld(e.clientX, e.clientY);

    // Update subtle hover highlight on ingredient stations for pointer/mouse
    if (activePointerId === null) {
      for (const st of sim.stations) {
        st.hover = dist(pt.x, pt.y, st.x, st.y) < st.r + 12 ? 1 : 0;
      }
      sim.gaze.x = pt.x;
      sim.gaze.y = pt.y;
      return;
    }

    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    sim.markInteraction(pt.x, pt.y);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - lastMoveTime) / 1000));
    lastMoveTime = now;

    if (pointerStart && dist(pt.x, pt.y, pointerStart.x, pointerStart.y) > 14) {
      pointerMoved = true;
    }

    // Promote direct soup drag to effortless ladle stirring!
    if (pendingSoupDrag && pointerMoved) {
      pendingSoupDrag = false;
      sim.ladle.dragging = true;
      sim.ladle.autoPourTimer = 0;
      sim.ladle.x = pt.x;
      sim.ladle.y = pt.y;
      sim.drag = { type: 'ladle', x: pt.x, y: pt.y };
    }

    if (sim.drag) {
      sim.drag.x = pt.x;
      sim.drag.y = pt.y;
      if (sim.drag.type === 'ladle') {
        sim.moveLadleTo(pt.x, pt.y, dt);
      }
    }
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    const pt = renderer.screenToWorld(e.clientX, e.clientY);
    sim.markInteraction(pt.x, pt.y);

    if (pendingSoupDrag) {
      // Quick tap inside soup -> pop bubbles & ripple!
      sim.tapSoup(pt.x, pt.y);
      pendingSoupDrag = false;
    } else if (sim.drag) {
      if (sim.drag.type === 'ingredient') {
        const spec = sim.drag.spec;
        if (!pointerMoved) {
          // Tap on ingredient -> joyful arc hop right into the cauldron!
          sim.tapIngredientStation(spec);
        } else if (sim.isPointInSoup(pt.x, pt.y, 64)) {
          // Dragged & dropped over cauldron -> immediate splash right where dropped!
          spec.regrow = 0.25;
          sim.addIngredientToSoup(spec, pt.x, pt.y);
        } else {
          // Released outside pot -> gently arcs into cauldron if pulled partway toward center!
          if (Math.abs(pt.x - window.WORLD.POT_CX) < 390 && pt.y < 520) {
            sim.flyingItems.push({
              spec,
              startX: pt.x,
              startY: pt.y,
              x: pt.x,
              y: pt.y,
              targetX: window.WORLD.POT_CX + (pt.x - window.WORLD.POT_CX) * 0.45,
              targetY: sim.getSoupCenterY(),
              t: 0,
              dur: 0.36,
              arcHeight: 60,
              rot: 0,
              vRot: 4
            });
          }
        }
      } else if (sim.drag.type === 'ladle') {
        if (!pointerMoved) {
          // Tap on ladle -> playful quick stir spin!
          sim.soup.swirlVel += 2.2;
          sim.soup.stirProgress = Math.min(1, sim.soup.stirProgress + 0.18);
          sound.playStir(1.5, sim.soup.thickness);
        }
        sim.releaseLadle();
      }
      sim.drag = null;
    }

    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
    activePointerId = null;
    pointerStart = null;
  }

  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  canvas.addEventListener('pointermove', onPointerMove, { passive: false });
  canvas.addEventListener('pointerup', onPointerUp, { passive: false });
  canvas.addEventListener('pointercancel', onPointerUp, { passive: false });

  // Prevent accidental touch scroll / double-tap zoom on iPad Safari
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // Expose read-only inspection helper (zero visuals, zero text) for automated verification
  window.__M01_DEBUG__ = {
    getState() {
      return {
        time: sim.time,
        timeOfDay: sim.timeOfDay,
        soupColor: { ...sim.soup.color },
        fillLevel: sim.soup.fillLevel,
        thickness: sim.soup.thickness,
        cheeseMelt: sim.soup.cheeseMelt,
        spiceEnergy: sim.soup.spiceEnergy,
        rainbowPower: sim.soup.rainbowPower,
        heat: sim.soup.heat,
        swirlVel: sim.soup.swirlVel,
        stirProgress: sim.soup.stirProgress,
        totalAdded: sim.soup.totalAdded,
        chunkCount: sim.soup.chunks.length,
        simmerRingCount: sim.cauldron.simmerRings.length,
        dripCount: sim.cauldron.drips.length + sim.cauldron.stains.length,
        totalServed: sim.totalServed,
        servedBowlsCount: sim.servedBowls.length,
        fireIntensity: sim.fire.intensity,
        guests: sim.guests.map((g) => ({
          species: g.species,
          state: g.state,
          emotion: g.emotion,
          bowlFill: g.bowlFill,
          servedCount: g.servedCount
        }))
      };
    },
    worldToClient(wx, wy) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + renderer.view.offsetX + wx * renderer.view.scale,
        y: rect.top + renderer.view.offsetY + wy * renderer.view.scale
      };
    }
  };

  // Main continuous requestAnimationFrame loop
  let lastFrame = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    sim.update(dt);
    renderer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

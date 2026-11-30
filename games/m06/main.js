(function () {
  'use strict';
  const M06 = (window.M06 = window.M06 || {});
  const { art, sim } = M06;

  const LOGICAL_W = 1440;
  const LOGICAL_H = 960;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  // Pre-build watercolor room backdrop & subtle paper grain pattern once at startup
  const backdropCanvas = art.buildBackdropCache();
  const paperCanvas = art.createPaperPattern();
  let paperPattern = null;

  const state = sim.createInitialState();

  // Viewport transform synced directly from canvas.getBoundingClientRect()
  let viewScale = 1;
  let viewOffX = 0;
  let viewOffY = 0;
  let dpr = 1;
  let lastCssW = 0;
  let lastCssH = 0;

  function resize(force) {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth);
    const cssH = Math.max(1, rect.height || window.innerHeight);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (!force && cssW === lastCssW && cssH === lastCssH && nextDpr === dpr) return;
    lastCssW = cssW;
    lastCssH = cssH;
    dpr = nextDpr;

    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    viewScale = Math.min(cssW / LOGICAL_W, cssH / LOGICAL_H);
    viewOffX = (cssW - LOGICAL_W * viewScale) * 0.5;
    viewOffY = (cssH - LOGICAL_H * viewScale) * 0.5;
    paperPattern = ctx.createPattern(paperCanvas, 'repeat');
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || window.innerWidth);
    const cssH = Math.max(1, rect.height || window.innerHeight);
    if (cssW !== lastCssW || cssH !== lastCssH) resize(true);
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
      x: (cx - viewOffX) / viewScale,
      y: (cy - viewOffY) / viewScale,
    };
  }

  // Bulletproof unified input layer: supports PointerEvents, MouseEvents, TouchEvents, AND synthetic click
  // without ever getting stuck on a stale pointerId or double-firing!
  let isDown = false;
  let lastPointerDownTs = 0;
  let lastPointerMoveTs = 0;
  let lastPointerUpTs = 0;

  function handleDown(clientX, clientY) {
    isDown = true;
    const pt = clientToWorld(clientX, clientY);
    sim.onPointerDown(state, pt.x, pt.y);
  }

  function handleMove(clientX, clientY) {
    const pt = clientToWorld(clientX, clientY);
    sim.onPointerMove(state, pt.x, pt.y);
  }

  function handleUp(clientX, clientY) {
    if (!isDown) return;
    isDown = false;
    const pt = clientToWorld(clientX, clientY);
    sim.onPointerUp(state, pt.x, pt.y);
  }

  // 1. Primary Pointer Events (modern Chrome, Safari, iPad Pro, Playwright)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    lastPointerDownTs = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    handleDown(e.clientX, e.clientY);
  }, { passive: false });

  window.addEventListener('pointermove', (e) => {
    if (!isDown && e.target !== canvas) return;
    lastPointerMoveTs = performance.now();
    handleMove(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pointerup', (e) => {
    lastPointerUpTs = performance.now();
    handleUp(e.clientX, e.clientY);
  });

  window.addEventListener('pointercancel', (e) => {
    lastPointerUpTs = performance.now();
    handleUp(e.clientX, e.clientY);
  });

  // 2. Fallback Mouse Events (for synthetic MouseEvent dispatch without PointerEvent)
  canvas.addEventListener('mousedown', (e) => {
    if (performance.now() - lastPointerDownTs < 60) return;
    if (e.button !== 0) return;
    e.preventDefault();
    handleDown(e.clientX, e.clientY);
  });

  window.addEventListener('mousemove', (e) => {
    if (performance.now() - lastPointerMoveTs < 40) return;
    if (!isDown && e.target !== canvas) return;
    handleMove(e.clientX, e.clientY);
  });

  window.addEventListener('mouseup', (e) => {
    if (performance.now() - lastPointerUpTs < 60) return;
    handleUp(e.clientX, e.clientY);
  });

  // 3. Fallback Touch Events (for touch emulation without PointerEvent)
  canvas.addEventListener('touchstart', (e) => {
    if (performance.now() - lastPointerDownTs < 60) return;
    if (!e.touches || !e.touches.length) return;
    e.preventDefault();
    const t = e.touches[0];
    handleDown(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (performance.now() - lastPointerMoveTs < 40) return;
    if (!isDown || !e.touches || !e.touches.length) return;
    const t = e.touches[0];
    handleMove(t.clientX, t.clientY);
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (performance.now() - lastPointerUpTs < 60) return;
    const t = (e.changedTouches && e.changedTouches[0]) || null;
    if (t) handleUp(t.clientX, t.clientY);
    else if (isDown) {
      isDown = false;
      sim.onPointerUp(state, state.pointer.x, state.pointer.y);
    }
  });

  // 4. Fallback synthetic click (if a tool calls el.click() directly without down/up!)
  canvas.addEventListener('click', (e) => {
    if (performance.now() - lastPointerDownTs < 400) return;
    if (performance.now() - lastPointerUpTs < 400) return;
    handleDown(e.clientX, e.clientY);
    handleUp(e.clientX, e.clientY);
  });

  window.addEventListener('resize', () => resize(true));
  resize(true);

  // Read-only telemetry handle for automated headless verification (invisible to player)
  window.__M06_DEBUG__ = {
    getSnapshot() {
      return {
        time: Number(state.time.toFixed(2)),
        dayPhase: Number(state.dayPhase.toFixed(4)),
        phase: state.phase,
        repairedCount: state.repairedCount,
        shelfToyCount: state.shelfToys.length,
        floorToyCount: state.floorToys.length,
        stainCount: state.benchStains.length,
        debrisCount: state.benchDebris.length,
        towerTumbled: state.towerTumbled,
        owlMood: state.owl.mood,
        customerEmotion: state.customer ? state.customer.emotion : null,
        trainT: Number(state.train.t.toFixed(4)),
        activeToy: state.activeToy ? {
          kind: state.activeToy.kind,
          tasks: state.activeToy.tasks.map((tk) => ({ id: tk.id, type: tk.type, progress: Number(tk.progress.toFixed(2)), done: tk.done })),
        } : null,
        worldToClient(wx, wy) {
          const rect = canvas.getBoundingClientRect();
          return { x: rect.left + viewOffX + wx * viewScale, y: rect.top + viewOffY + wy * viewScale };
        },
      };
    },
  };

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    resize(false);
    sim.updateState(state, dt);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#c8965d';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.translate(viewOffX, viewOffY);
    ctx.scale(viewScale, viewScale);

    // 1. Pre-rendered hand-painted watercolor workshop room
    ctx.drawImage(backdropCanvas, -art.OVERSCAN_X, -art.OVERSCAN_Y);

    // 2. Live animated workshop world (window, owl, customer, tools, toys, liquids, shelf, floor!)
    sim.renderDynamicWorld(ctx, state);

    // 3. Subtle storybook watercolor paper grain & warm vignette
    if (paperPattern) {
      ctx.fillStyle = paperPattern;
      ctx.fillRect(-art.OVERSCAN_X, -art.OVERSCAN_Y, art.FULL_W, art.FULL_H);
    }

    // Gentle warm storybook edge vignette
    const vg = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.48, LOGICAL_W * 0.36, LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_W * 0.72);
    vg.addColorStop(0, 'rgba(65, 36, 14, 0)');
    vg.addColorStop(1, 'rgba(65, 36, 14, 0.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(-art.OVERSCAN_X, -art.OVERSCAN_Y, art.FULL_W, art.FULL_H);

    ctx.restore();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();

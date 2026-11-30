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

  // Viewport transform (fits 1440x960 safely inside any landscape/portrait aspect ratio,
  // while painted overscan fills the entire screen edge-to-edge with zero black bars!)
  let viewScale = 1;
  let viewOffX = 0;
  let viewOffY = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    viewScale = Math.min(cssW / LOGICAL_W, cssH / LOGICAL_H);
    viewOffX = (cssW - LOGICAL_W * viewScale) * 0.5;
    viewOffY = (cssH - LOGICAL_H * viewScale) * 0.5;
    paperPattern = ctx.createPattern(paperCanvas, 'repeat');
  }

  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
      x: (cx - viewOffX) / viewScale,
      y: (cy - viewOffY) / viewScale,
    };
  }

  // Unified Pointer Events (smooth touch + mouse + Apple Pencil on iPad Pro)
  let activePointerId = null;

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    activePointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    const pt = clientToWorld(e.clientX, e.clientY);
    sim.onPointerDown(state, pt.x, pt.y);
  }, { passive: false });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    sim.onPointerMove(state, pt.x, pt.y);
  }, { passive: true });

  function finishPointer(e) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    sim.onPointerUp(state, pt.x, pt.y);
    activePointerId = null;
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  window.addEventListener('resize', resize);
  resize();

  // Read-only telemetry handle for automated headless verification (invisible to player)
  window.__M06_DEBUG__ = {
    getSnapshot() {
      return {
        time: Number(state.time.toFixed(2)),
        dayPhase: Number(state.dayPhase.toFixed(4)),
        phase: state.phase,
        repairedCount: state.repairedCount,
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
          return { x: viewOffX + wx * viewScale, y: viewOffY + wy * viewScale };
        },
      };
    },
  };

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    sim.updateState(state, dt);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#c8965d';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    ctx.translate(viewOffX, viewOffY);
    ctx.scale(viewScale, viewScale);

    // 1. Pre-rendered hand-painted watercolor workshop room
    ctx.drawImage(backdropCanvas, -art.OVERSCAN_X, -art.OVERSCAN_Y);

    // 2. Live animated workshop world (window, owl, customer, tools, toys, liquids, floor!)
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

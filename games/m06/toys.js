(function () {
  'use strict';
  const M06 = (window.M06 = window.M06 || {});
  const { INK, roundRect, inkOutline, drawGear, drawPatchSwatch, drawTinyStar } = M06.art;

  const THREAD_COLORS = ['#e07a3d', '#8d5ea3', '#5f9e59', '#d95757'];
  const BUTTON_COLORS = ['#e45a4f', '#4e96c7', '#f0c24b', '#69b06a', '#9c6bb8'];
  const PATCH_STYLES = [
    { c1: '#6893b5', c2: '#d7e8f5', pat: 'plaid' },
    { c1: '#e3964d', c2: '#fae6c2', pat: 'plaid' },
    { c1: '#df7888', c2: '#fde2e6', pat: 'dots' },
    { c1: '#6ca676', c2: '#dff2e2', pat: 'stripe' },
  ];

  // Toy blueprints: iconic m06.jpg toys first, then diverse rich toys, then varied endless remixes!
  function createToyOrder(orderIndex) {
    const seq = ['car', 'robot', 'bunny', 'musicbox', 'ball', 'duck', 'teddy', 'train'];
    const kind = orderIndex < seq.length ? seq[orderIndex] : seq[orderIndex % seq.length];
    const variant = Math.floor(orderIndex / seq.length);
    // Start with the adorable Cat customer right away, and bring her & animal friends back!
    const customers = ['kitten', 'bunny', 'bear', 'kitten', 'fox', 'puppy', 'squirrel'];
    const customerSpecies = customers[orderIndex % customers.length];

    const paletteOverrides = {
      car: ['#d84434', '#4b86b4', '#589c68', '#e0983b'][variant % 4],
      robot: ['#7fa8bd', '#92b38c', '#c78c82', '#9d8fb8'][variant % 4],
      bunny: ['#f0c5bf', '#ebd4b0', '#cfdcf0', '#f4d9df'][variant % 4],
      musicbox: ['#b57342', '#7a8fb0', '#c46c64', '#6d9976'][variant % 4],
      ball: ['#e55e50', '#4f96c4', '#74ad64', '#9c6eb4'][variant % 4],
      duck: ['#f2ce56', '#f4b566', '#f2e28c', '#e8a484'][variant % 4],
      teddy: ['#c78d52', '#a87144', '#d9ad76', '#b88368'][variant % 4],
      train: ['#4f81a8', '#c7584a', '#5f9668', '#9c6ea3'][variant % 4],
    };

    const toy = {
      id: 'toy_' + orderIndex + '_' + kind,
      kind,
      variant,
      mainColor: paletteOverrides[kind],
      accentColor: '#f2c84b',
      customerSpecies,
      x: 525,
      y: 446,
      scale: 1.12,
      shakeTimer: 0,
      happyBounce: 0,
      celebrateTime: 0,
      blinkTimer: 0,
      oiledShine: 0,
      polished: 0,
      glueSpots: [],
      custom: {
        stitchColor: THREAD_COLORS[orderIndex % THREAD_COLORS.length],
        buttonColor: BUTTON_COLORS[orderIndex % BUTTON_COLORS.length],
        patchStyle: PATCH_STYLES[orderIndex % PATCH_STYLES.length],
      },
      tasks: [],
      floor: null,
    };

    // Every broken spot is visually separated & independent (NO prerequisite order locks!)
    if (kind === 'car') {
      toy.tasks = [
        { id: 'front_wheel', type: 'wheel', ox: 56, oy: 40, r: 58, progress: 0, done: false },
        { id: 'hood_wash', type: 'wash', ox: -16, oy: -12, r: 54, progress: 0, done: false },
        { id: 'bumper_rust', type: 'oil', ox: -78, oy: 12, r: 52, progress: 0, done: false },
      ];
      if (variant > 0) {
        toy.tasks[2] = { id: 'bumper_screw', type: 'screw', ox: -78, oy: 12, r: 52, progress: 0, done: false };
      }
    } else if (kind === 'robot') {
      toy.tasks = [
        { id: 'chest_screw', type: 'screw', ox: -16, oy: 18, r: 52, progress: 0, done: false },
        { id: 'joint_oil', type: 'oil', ox: 44, oy: 10, r: 52, progress: 0, done: false },
        { id: 'antenna_hammer', type: 'hammer', ox: 0, oy: -94, r: 54, progress: 0, done: false },
      ];
      if (variant > 0) {
        toy.tasks.push({ id: 'panel_wash', type: 'wash', ox: 14, oy: -40, r: 48, progress: 0, done: false });
      }
    } else if (kind === 'bunny') {
      toy.tasks = [
        { id: 'arm_stitch', type: 'stitch', ox: 36, oy: 24, r: 54, progress: 0, done: false },
        { id: 'ear_patch', type: 'patch', ox: 52, oy: -52, r: 54, progress: 0, done: false },
        { id: 'belly_button', type: 'button', ox: -6, oy: 28, r: 50, progress: 0, done: false },
      ];
    } else if (kind === 'musicbox') {
      toy.tasks = [
        { id: 'gear_oil', type: 'oil', ox: -32, oy: 18, r: 52, progress: 0, done: false },
        { id: 'box_wind', type: 'wind', ox: 64, oy: 16, r: 54, progress: 0, done: false },
        { id: 'lid_glue', type: 'glue', ox: 4, oy: -40, r: 52, progress: 0, done: false },
      ];
    } else if (kind === 'ball') {
      toy.tasks = [
        { id: 'hole_patch', type: 'patch', ox: 28, oy: -10, r: 54, progress: 0, done: false },
        { id: 'ball_pump', type: 'pump', ox: -24, oy: 12, r: 64, progress: 0, done: false },
        { id: 'mud_wash', type: 'wash', ox: -8, oy: -18, r: 52, progress: 0, done: false },
      ];
    } else if (kind === 'duck') {
      toy.tasks = [
        { id: 'mud_wash', type: 'wash', ox: -14, oy: 12, r: 56, progress: 0, done: false },
        { id: 'duck_wind', type: 'wind', ox: 54, oy: 18, r: 52, progress: 0, done: false },
        { id: 'wing_stitch', type: 'stitch', ox: 12, oy: 18, r: 50, progress: 0, done: false },
      ];
    } else if (kind === 'teddy') {
      toy.tasks = [
        { id: 'belly_stitch', type: 'stitch', ox: -22, oy: 28, r: 54, progress: 0, done: false },
        { id: 'eye_button', type: 'button', ox: 18, oy: -38, r: 50, progress: 0, done: false },
        { id: 'mud_wash', type: 'wash', ox: 22, oy: 34, r: 52, progress: 0, done: false },
      ];
    } else if (kind === 'train') {
      toy.tasks = [
        { id: 'wheel_attach', type: 'wheel', ox: -40, oy: 44, r: 56, progress: 0, done: false },
        { id: 'boiler_screw', type: 'screw', ox: 36, oy: 10, r: 52, progress: 0, done: false },
        { id: 'stack_hammer', type: 'hammer', ox: 52, oy: -48, r: 52, progress: 0, done: false },
      ];
    }

    return toy;
  }

  function getRepairRatio(toy) {
    if (!toy || !toy.tasks.length) return 1;
    let sum = 0;
    for (const tk of toy.tasks) sum += tk.done ? 1 : tk.progress;
    return sum / toy.tasks.length;
  }

  // Fast, zero-cost color restoration lerp (faded dusty -> vibrant storybook color, no slow ctx.filter!)
  function mixHex(hexA, hexB, k) {
    const t = Math.max(0, Math.min(1, k));
    const pa = parseInt(hexA.slice(1), 16);
    const pb = parseInt(hexB.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    const b = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return `rgb(${r},${g},${b})`;
  }

  function isTaskActive(toy, task) {
    if (task.done) return false;
    if (!task.requires) return true;
    const req = toy.tasks.find((t) => t.id === task.requires);
    return !req || req.done;
  }

  function isToyFullyRepaired(toy) {
    return toy.tasks.every((t) => t.done);
  }

  function getActiveTasks(toy) {
    return toy.tasks.filter((t) => isTaskActive(toy, t));
  }

  // Helper: clearly visible warm inviting target ring on every broken part (zero text!)
  function drawTaskCue(ctx, x, y, r, t, isMatch) {
    ctx.save();
    const pulse = 0.65 + 0.35 * Math.sin(t * (isMatch ? 9 : 4.2));
    // Soft luminous glow disk so broken spots stand out immediately!
    const gg = ctx.createRadialGradient(x, y, 4, x, y, r * 0.72);
    gg.addColorStop(0, isMatch ? 'rgba(255, 240, 148, 0.42)' : 'rgba(255, 242, 178, 0.24)');
    gg.addColorStop(1, 'rgba(255, 240, 148, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isMatch
      ? `rgba(255, 224, 88, ${0.82 + pulse * 0.18})`
      : `rgba(255, 246, 200, ${0.48 + pulse * 0.34})`;
    ctx.lineWidth = isMatch ? 4.2 : 2.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r * (0.58 + pulse * 0.09), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Helper: draw rust, mud, stitches, screws, glue puddles directly on toy
  function drawRustSpot(ctx, x, y, amount, t) {
    if (amount <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, amount);
    const blobs = [[-8, -4, 11], [6, -6, 9], [2, 6, 10], [-6, 7, 8], [10, 4, 7]];
    for (const [bx, by, br] of blobs) {
      ctx.fillStyle = '#9c4e24';
      ctx.beginPath();
      ctx.arc(x + bx, y + by, br * (0.5 + amount * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c46c36';
    ctx.beginPath();
    ctx.arc(x - 2, y + 1, 7 * amount, 0, Math.PI * 2);
    ctx.fill();
    // Little wobbling squeak arcs
    if (amount > 0.35) {
      ctx.strokeStyle = 'rgba(156, 78, 36, 0.55)';
      ctx.lineWidth = 1.6;
      const w = Math.sin(t * 7) * 2;
      ctx.beginPath();
      ctx.arc(x, y, 17 + w, -0.7, 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMudSpot(ctx, x, y, amount) {
    if (amount <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.92, amount);
    ctx.fillStyle = '#7c5736';
    ctx.beginPath();
    ctx.ellipse(x, y, 24 * (0.55 + amount * 0.45), 16 * (0.55 + amount * 0.45), 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 14, y - 6, 11 * amount, 8 * amount, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x - 14, y + 7, 12 * amount, 7 * amount, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5e3f24';
    ctx.beginPath();
    ctx.ellipse(x - 2, y + 2, 11 * amount, 7 * amount, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLooseScrew(ctx, x, y, progress, t) {
    const out = (1 - progress) * 16;
    const wobble = progress < 1 ? Math.sin(t * 7) * 0.18 * (1 - progress) : 0;
    const rot = progress * Math.PI * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wobble);
    // Thread shaft sticking out when loose
    if (out > 1.5) {
      ctx.fillStyle = '#9aa3a8';
      ctx.fillRect(-4, -2, 8, out + 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.strokeRect(-4, -2, 8, out + 2);
    }
    // Screw head
    ctx.translate(0, -out);
    ctx.fillStyle = progress >= 1 ? '#d4dce0' : '#bcc5ca';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    inkOutline(ctx, 2);
    // Rotating cross slot!
    ctx.rotate(rot);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
    ctx.moveTo(0, -6); ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawSeamRip(ctx, x, y, progress, threadColor) {
    ctx.save();
    ctx.translate(x, y);
    const open = (1 - progress) * 11;
    // Open cotton gap shrinks smoothly as stitches weave in!
    if (open > 1.2) {
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.ellipse(0, 0, open, 22, 0.12, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 1.8);
      // Soft peeking cotton puffs
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2, -6, open * 0.65, 0, Math.PI * 2);
      ctx.arc(3, 5, open * 0.58, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Closed neat seam line
      ctx.strokeStyle = 'rgba(59, 36, 22, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -19); ctx.lineTo(2, 19);
      ctx.stroke();
    }

    // Progressive colorful cross-stitches appearing one by one!
    const totalStitches = 5;
    const count = Math.round(progress * totalStitches);
    ctx.strokeStyle = threadColor || '#e07a3d';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const sy = -15 + i * 7.5;
      ctx.beginPath();
      ctx.moveTo(-8, sy - 2.5);
      ctx.lineTo(8, sy + 2.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGluePuddleOnToy(ctx, x, y, progress, wet) {
    if (progress <= 0.01) return;
    ctx.save();
    const r = 10 + progress * 11;
    // Milky white when wet -> clear glossy sheen as it cures!
    const alpha = 0.26 + wet * 0.62;
    ctx.fillStyle = `rgba(255, 253, 245, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.15, r * 0.85, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + wet * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Glossy droplet shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.35, y - r * 0.25, r * 0.26, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Main Toy Renderer (used on Workbench, Completed Display Shelf, AND alive on Floor!)
  function drawToy(ctx, toy, t, opts = {}) {
    const { heldToolId = null, isOnFloor = false, isOnShelf = false } = opts;
    ctx.save();

    const fullyFixed = isToyFullyRepaired(toy);
    const repairRatio = getRepairRatio(toy);
    const isCompletedDisplay = isOnFloor || isOnShelf;

    const shake = toy.shakeTimer > 0 ? Math.sin(toy.shakeTimer * 42) * 7 * Math.min(1, toy.shakeTimer * 2) : 0;
    const bounce = toy.happyBounce > 0 ? -Math.abs(Math.sin(toy.happyBounce * 10)) * 22 * Math.min(1, toy.happyBounce) : 0;
    const floorBob = isOnFloor && toy.floor ? toy.floor.bobY : isOnShelf ? Math.sin(t * 2.8 + (toy.shelfIdx || 0) * 1.4) * 3.2 : 0;
    const faceDir = isOnFloor && toy.floor ? toy.floor.dir : 1;

    // Lively wake-up celebration animation right on the workbench once fully fixed!
    let wakeX = 0, wakeY = 0, wakeRot = 0;
    if (fullyFixed && !isCompletedDisplay) {
      if (toy.kind === 'car' || toy.kind === 'train') {
        wakeX = Math.sin(t * 7.5) * 28;
        wakeY = -Math.abs(Math.sin(t * 15)) * 10;
      } else if (toy.kind === 'ball' || toy.kind === 'bunny' || toy.kind === 'teddy') {
        wakeY = -Math.abs(Math.sin(t * 9.5)) * 36;
        wakeRot = Math.sin(t * 4.5) * 0.13;
      } else {
        wakeY = -Math.abs(Math.sin(t * 8.5)) * 20;
        wakeRot = Math.sin(t * 10.5) * 0.15;
      }
    }

    ctx.translate(toy.x + shake + wakeX, toy.y + bounce + floorBob + wakeY);
    ctx.rotate(wakeRot);
    ctx.scale(toy.scale * faceDir, toy.scale);

    // Warm golden glow halo growing as the toy comes back to life!
    if ((repairRatio > 0.2 && !isCompletedDisplay) || isOnShelf) {
      const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 125);
      aura.addColorStop(0, isOnShelf ? 'rgba(255, 244, 178, 0.34)' : `rgba(255, 240, 152, ${(repairRatio - 0.15) * 0.5})`);
      aura.addColorStop(1, 'rgba(255, 240, 152, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 125, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground/workbench soft contact shadow
    ctx.fillStyle = 'rgba(54, 30, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 62 - wakeY * 0.5, 78, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    const taskBy = (id) => toy.tasks.find((tk) => tk.id === id);

    // Zero-cost vivid color restoration (faded dusty -> bright rich paint at every repair stage!)
    const origColor = toy.mainColor;
    if (!isCompletedDisplay && repairRatio < 1) {
      toy.mainColor = mixHex('#9a897a', origColor, 0.28 + repairRatio * 0.72);
    }

    // Draw specific toy illustration
    if (toy.kind === 'car') {
      drawRedSportsCar(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'robot') {
      drawTinRobot(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'bunny') {
      drawPlushBunny(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'musicbox') {
      drawMusicBox(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'ball') {
      drawRubberBall(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'duck') {
      drawClockworkDuck(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'teddy') {
      drawPatchworkTeddy(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    } else if (toy.kind === 'train') {
      drawWoodenTrainToy(ctx, toy, t, fullyFixed, taskBy, isCompletedDisplay);
    }

    toy.mainColor = origColor;

    // Glossy oiled / brushed / restored sparkles!
    if (toy.polished > 0 || toy.oiledShine > 0 || repairRatio >= 0.32 || isOnShelf) {
      const spCount = fullyFixed ? 4 : repairRatio >= 0.65 ? 3 : 2;
      for (let i = 0; i < spCount; i++) {
        const a = t * 1.6 + i * 1.8;
        const sx = Math.cos(a) * 58;
        const sy = -22 + Math.sin(a * 1.3) * 32;
        const sr = (0.45 + 0.55 * Math.abs(Math.sin(t * 3.5 + i))) * (fullyFixed ? 10 : 7);
        if (sr > 2.5) drawTinyStar(ctx, sx, sy, sr, 'rgba(255, 249, 206, 0.92)');
      }
    }

    // Clear inviting rings on EVERY unfinished broken spot so kids see what to tap/drag immediately!
    if (!isCompletedDisplay) {
      for (const tk of toy.tasks) {
        if (!isTaskActive(toy, tk)) continue;
        const match = Boolean(heldToolId);
        drawTaskCue(ctx, tk.ox, tk.oy, tk.r, t, match);
      }
    }

    ctx.restore();
  }

  function toolMatchesTask(toolId, taskType) {
    if (toolId === 'wheel' && taskType === 'wheel') return true;
    if ((toolId === 'screwdriver' || toolId === 'wrench') && taskType === 'screw') return true;
    if (toolId === 'needle' && taskType === 'stitch') return true;
    if (toolId === 'oilcan' && taskType === 'oil') return true;
    if (toolId === 'glue' && taskType === 'glue') return true;
    if (toolId === 'patch' && taskType === 'patch') return true;
    if (toolId === 'button' && taskType === 'button') return true;
    if (toolId === 'key' && taskType === 'wind') return true;
    if (toolId === 'pump' && taskType === 'pump') return true;
    if (toolId === 'sponge' && taskType === 'wash') return true;
    if (toolId === 'hammer' && taskType === 'hammer') return true;
    return false;
  }

  // 1. Iconic Red Vintage Sports Car (matching m06.jpg workbench hero!)
  function drawRedSportsCar(ctx, toy, t, fixed, taskBy, isOnFloor) {
    const wheelTask = taskBy('front_wheel');
    const rustTask = taskBy('bumper_rust');
    const washTask = taskBy('hood_wash');
    const screwTask = taskBy('bumper_screw');
    const hasFrontWheel = !wheelTask || wheelTask.done;
    const tilt = hasFrontWheel ? 0 : 0.085;
    const spin = isOnFloor ? t * 6.5 : fixed ? t * 7.5 : 0;

    ctx.save();
    ctx.rotate(tilt);

    // Lower chassis shadow
    ctx.fillStyle = '#3a2c26';
    roundRect(ctx, -108, 18, 212, 26, 10);
    ctx.fill();

    // Car body silhouette (vintage curvy coupe matching m06.jpg!)
    ctx.beginPath();
    ctx.moveTo(-114, 24);
    ctx.quadraticCurveTo(-118, -6, -82, -16);
    ctx.quadraticCurveTo(-56, -54, -12, -56);
    ctx.quadraticCurveTo(30, -56, 52, -18);
    ctx.quadraticCurveTo(106, -12, 114, 14);
    ctx.quadraticCurveTo(116, 36, 94, 38);
    ctx.lineTo(-100, 38);
    ctx.quadraticCurveTo(-116, 36, -114, 24);
    ctx.closePath();

    const rr = getRepairRatio(toy);
    const cg = ctx.createLinearGradient(0, -56, 0, 40);
    cg.addColorStop(0, mixHex('#b59f94', '#ff7b66', 0.28 + rr * 0.72));
    cg.addColorStop(0.38, toy.mainColor);
    cg.addColorStop(1, mixHex('#75645b', '#9c251c', 0.32 + rr * 0.68));
    ctx.fillStyle = cg;
    ctx.fill();
    inkOutline(ctx, 2.8);

    // Yellow racing stripe along side (signature m06.jpg detail!)
    ctx.fillStyle = '#f2c84b';
    ctx.beginPath();
    ctx.moveTo(-108, 8);
    ctx.lineTo(106, 12);
    ctx.lineTo(106, 22);
    ctx.lineTo(-108, 17);
    ctx.closePath();
    ctx.fill();
    inkOutline(ctx, 1.5);

    // Cabin windows (warm woody interior visible inside)
    ctx.beginPath();
    ctx.moveTo(-68, -16);
    ctx.quadraticCurveTo(-48, -46, -14, -47);
    ctx.lineTo(-14, -16);
    ctx.closePath();
    ctx.fillStyle = '#7e5332'; ctx.fill(); inkOutline(ctx, 2);

    ctx.beginPath();
    ctx.moveTo(-6, -47);
    ctx.quadraticCurveTo(22, -46, 40, -16);
    ctx.lineTo(-6, -16);
    ctx.closePath();
    ctx.fillStyle = '#9e7048'; ctx.fill(); inkOutline(ctx, 2);
    // Window highlight
    ctx.strokeStyle = 'rgba(255,250,235,0.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(4, -38); ctx.lineTo(22, -22); ctx.stroke();

    // Cute expressive headlights (happy eyes when fixed!)
    ctx.fillStyle = fixed ? '#fff8cc' : '#e0dcc8';
    ctx.beginPath(); ctx.ellipse(98, 6, 11, 13, 0.2, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
    if (fixed) {
      ctx.fillStyle = '#3a2416';
      ctx.beginPath(); ctx.arc(100, 5, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(98.5, 3, 1.5, 0, Math.PI * 2); ctx.fill();
    }

    // Front grille smile
    roundRect(ctx, 84, 21, 24, 11, 5);
    ctx.fillStyle = '#4a3f3a'; ctx.fill(); inkOutline(ctx, 1.8);

    // Back Wheel (always attached)
    drawCarWheel(ctx, -68, 38, 28, spin);

    // Front Axle / Front Wheel
    if (hasFrontWheel) {
      drawCarWheel(ctx, 56, 40, 28, spin);
    } else {
      // Dark wheel well + exposed metal axle!
      ctx.fillStyle = '#2d221c';
      ctx.beginPath(); ctx.arc(56, 36, 26, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b9398';
      roundRect(ctx, 44, 34, 24, 12, 4); ctx.fill(); inkOutline(ctx, 2);
      ctx.beginPath(); ctx.arc(56, 40, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#b4bdc2'; ctx.fill(); inkOutline(ctx, 1.8);
    }

    if (rustTask && !rustTask.done) {
      drawRustSpot(ctx, rustTask.ox, rustTask.oy, 1 - rustTask.progress, t);
    }
    if (washTask && !washTask.done) {
      drawMudSpot(ctx, washTask.ox, washTask.oy, 1 - washTask.progress);
    }
    if (screwTask) {
      drawLooseScrew(ctx, screwTask.ox, screwTask.oy, screwTask.progress, t);
    }
    ctx.restore();
  }

  function drawCarWheel(ctx, x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#464340';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.4);
    ctx.fillStyle = '#dbd5c5';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
    // Spokes so rolling rotation is clearly visible
    ctx.strokeStyle = '#7e786d'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0); ctx.lineTo(r * 0.45, 0);
    ctx.moveTo(0, -r * 0.45); ctx.lineTo(0, r * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#a0a8ac';
    ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.4);
    ctx.restore();
  }

  // 2. Light-Blue Tin Robot (matching m06.jpg workbench center-right!)
  function drawTinRobot(ctx, toy, t, fixed, taskBy, isOnFloor) {
    const screwTask = taskBy('chest_screw');
    const oilTask = taskBy('joint_oil');
    const antTask = taskBy('antenna_hammer');
    const washTask = taskBy('panel_wash');
    const dance = isOnFloor || fixed ? Math.sin(t * 6) * 0.14 : 0;

    ctx.save();
    ctx.rotate(dance * 0.35);

    // Sturdy tin legs & boots
    for (const side of [-1, 1]) {
      const step = isOnFloor ? Math.sin(t * 7 + side * Math.PI) * 5 : 0;
      roundRect(ctx, side * 18 - 11, 24 + step, 22, 26, 4);
      ctx.fillStyle = '#6f94a8'; ctx.fill(); inkOutline(ctx, 2.2);
      roundRect(ctx, side * 18 - 15, 45 + step, 30, 14, 6);
      ctx.fillStyle = '#5c7c8e'; ctx.fill(); inkOutline(ctx, 2.2);
    }

    // Left & Right articulated arms
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 42, -2);
      const armRot = fixed ? side * (-0.35 + Math.sin(t * 6 + side) * 0.35) : side * 0.25;
      ctx.rotate(armRot);
      roundRect(ctx, -9, -4, 18, 42, 7);
      ctx.fillStyle = '#7fa6ba'; ctx.fill(); inkOutline(ctx, 2.1);
      // C-clamp hand
      ctx.beginPath(); ctx.arc(0, 42, 9, 0.2 * Math.PI, 1.8 * Math.PI);
      ctx.fillStyle = '#5c7c8e'; ctx.fill(); inkOutline(ctx, 2);
      ctx.restore();
    }

    // Torso box
    roundRect(ctx, -38, -14, 76, 54, 9);
    const rg = ctx.createLinearGradient(-38, -14, 38, 40);
    rg.addColorStop(0, '#9bc2d4');
    rg.addColorStop(0.55, toy.mainColor);
    rg.addColorStop(1, '#5d8398');
    ctx.fillStyle = rg; ctx.fill(); inkOutline(ctx, 2.6);

    // Chest control panel
    roundRect(ctx, -26, -3, 52, 34, 5);
    ctx.fillStyle = '#cfe2ea'; ctx.fill(); inkOutline(ctx, 1.8);
    // Spinning little gear inside chest!
    drawGear(ctx, 12, 14, 10, '#d9a44c', 7, fixed ? t * 2.8 : 0.2);

    // Colorful tangled wires when joint is rusty/unfixed (signature detail from m06.jpg!)
    if (oilTask && !oilTask.done) {
      ctx.strokeStyle = '#d95448'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(36, 6); ctx.bezierCurveTo(64, -6, 66, 36, 40, 28); ctx.stroke();
      ctx.strokeStyle = '#569c60'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(36, 16); ctx.bezierCurveTo(60, 12, 58, 48, 38, 38); ctx.stroke();
      drawRustSpot(ctx, oilTask.ox, oilTask.oy, 1 - oilTask.progress, t);
    }

    if (screwTask) {
      drawLooseScrew(ctx, screwTask.ox, screwTask.oy, screwTask.progress, t);
    }

    // Neck collar
    roundRect(ctx, -14, -24, 28, 12, 4);
    ctx.fillStyle = '#638699'; ctx.fill(); inkOutline(ctx, 2);

    // Square Tin Head
    roundRect(ctx, -40, -78, 80, 58, 12);
    ctx.fillStyle = rg; ctx.fill(); inkOutline(ctx, 2.6);

    // Side ear bolts
    for (const side of [-1, 1]) {
      roundRect(ctx, side * 40 - 4, -56, 8, 16, 3);
      ctx.fillStyle = '#638699'; ctx.fill(); inkOutline(ctx, 1.8);
    }

    // Antenna (bent crooked until tapped straight with wooden hammer!)
    const antBend = antTask ? (1 - antTask.progress) * 0.72 : 0;
    ctx.save();
    ctx.translate(0, -78);
    ctx.rotate(antBend);
    ctx.strokeStyle = '#5e7a8a'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
    ctx.fillStyle = fixed ? '#ffdd66' : '#c95c4e';
    ctx.beginPath(); ctx.arc(0, -27, 8, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    if (fixed) {
      ctx.fillStyle = 'rgba(255, 240, 148, 0.55)';
      ctx.beginPath(); ctx.arc(0, -27, 15 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Expressive Robot Eyes & Smile
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#f8f5e8';
      ctx.beginPath(); ctx.arc(side * 16, -54, 10, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
      ctx.fillStyle = '#2c1e14';
      ctx.beginPath(); ctx.arc(side * 16, -54, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(side * 16 - 1.8, -56, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (fixed) {
      ctx.arc(0, -40, 11, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.moveTo(-10, -36); ctx.quadraticCurveTo(0, -40, 10, -36);
    }
    ctx.stroke();

    if (washTask && !washTask.done) {
      drawMudSpot(ctx, washTask.ox, washTask.oy, 1 - washTask.progress);
    }
    ctx.restore();
  }

  // 3. Soft Pink Plush Bunny (matching m06.jpg workbench right!)
  function drawPlushBunny(ctx, toy, t, fixed, taskBy, isOnFloor) {
    const stitchTask = taskBy('arm_stitch');
    const glueTask = taskBy('ear_glue');
    const patchTask = taskBy('ear_patch');
    const btnTask = taskBy('belly_button');
    const earWiggle = Math.sin(t * (fixed ? 5 : 2)) * 0.08;

    ctx.save();
    // Long floppy bunny ears
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 24, -68);
      ctx.rotate(side * (fixed ? 0.28 : 0.56) + earWiggle * side);
      ctx.beginPath();
      ctx.ellipse(side * 18, 12, 16, 44, side * -0.45, 0, Math.PI * 2);
      ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.4);
      ctx.beginPath();
      ctx.ellipse(side * 18, 14, 8, 28, side * -0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#f8dcd8'; ctx.fill();
      ctx.restore();
    }

    // Chubby sitting plush body
    ctx.beginPath();
    ctx.ellipse(0, 22, 46, 48, 0, 0, Math.PI * 2);
    const bg = ctx.createRadialGradient(-12, 8, 8, 0, 22, 54);
    bg.addColorStop(0, '#fae0dc');
    bg.addColorStop(0.6, toy.mainColor);
    bg.addColorStop(1, '#d9a49c');
    ctx.fillStyle = bg; ctx.fill(); inkOutline(ctx, 2.6);

    // Center belly seam stitching line
    ctx.strokeStyle = 'rgba(110, 68, 56, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 60); ctx.stroke();
    ctx.setLineDash([]);

    // Feet sticking forward
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 34, 52, 20, 15, side * -0.2, 0, Math.PI * 2);
      ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.4);
      ctx.fillStyle = '#f8dcd8';
      ctx.beginPath(); ctx.ellipse(side * 36, 53, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Soft arms
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 38, 18, 16, 26, side * -0.28, 0, Math.PI * 2);
      ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.4);
    }

    // Ripped arm seam -> stitched closed with player's chosen thread color!
    if (stitchTask) {
      drawSeamRip(ctx, stitchTask.ox, stitchTask.oy, stitchTask.progress, toy.custom.stitchColor);
    }

    // Optional belly button task (variant)
    if (btnTask) {
      if (btnTask.done) {
        drawAppliedButton(ctx, btnTask.ox, btnTask.oy, 13, toy.custom.buttonColor);
      } else {
        ctx.strokeStyle = 'rgba(120, 72, 60, 0.55)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(btnTask.ox - 6, btnTask.oy - 6); ctx.lineTo(btnTask.ox + 6, btnTask.oy + 6);
        ctx.moveTo(btnTask.ox + 6, btnTask.oy - 6); ctx.lineTo(btnTask.ox - 6, btnTask.oy + 6);
        ctx.stroke();
      }
    }

    // Round adorable plush head
    ctx.beginPath();
    ctx.ellipse(0, -40, 44, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = bg; ctx.fill(); inkOutline(ctx, 2.6);

    // Ear tear / glue / chosen fabric patch!
    if (glueTask || patchTask) {
      const px = 52, py = -52;
      if (patchTask && patchTask.done) {
        const ps = toy.custom.patchStyle;
        drawPatchSwatch(ctx, px, py, 26, 22, 0.25, ps.c1, ps.c2, ps.pat);
      } else {
        // Torn little hole on ear tip
        ctx.fillStyle = '#fff9ee';
        ctx.beginPath(); ctx.ellipse(px, py, 10, 7, 0.2, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.5);
        if (glueTask && glueTask.progress > 0) {
          drawGluePuddleOnToy(ctx, px, py, glueTask.progress, 0.75);
        }
      }
    }

    // Expressive eyes & sad -> joyful smile!
    for (const side of [-1, 1]) {
      const ex = side * 14, ey = -42;
      if (fixed && isOnFloor && Math.sin(t * 2) > 0.85) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(ex, ey + 2, 5.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else {
        ctx.fillStyle = '#2d1c12';
        ctx.beginPath(); ctx.arc(ex, ey, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ex - 1.7, ey - 2, 1.9, 0, Math.PI * 2); ctx.fill();
        if (!fixed) {
          // Sweet sad slanted brows (/ \) like m06.jpg sad bunny!
          ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ex - side * 7, ey - 14);
          ctx.lineTo(ex + side * 6, ey - 9);
          ctx.stroke();
        }
      }
    }

    // Rosy cheeks when happy
    if (fixed) {
      ctx.fillStyle = 'rgba(235, 112, 120, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-24, -30, 8, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(24, -30, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little pink nose & mouth
    ctx.fillStyle = '#c87272';
    ctx.beginPath(); ctx.ellipse(0, -33, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    if (fixed) {
      ctx.arc(0, -28, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.arc(0, -20, 6, Math.PI * 1.2, Math.PI * 1.8);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawAppliedButton(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.2, 1.8, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.2, 1.8, 0, Math.PI * 2);
    ctx.arc(-r * 0.28, r * 0.25, 1.8, 0, Math.PI * 2);
    ctx.arc(r * 0.28, r * 0.25, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Ornate Wooden Wind-Up Music Box (with spinning tiny golden bird!)
  function drawMusicBox(ctx, toy, t, fixed, taskBy) {
    const oilTask = taskBy('gear_oil');
    const windTask = taskBy('box_wind');
    const glueTask = taskBy('lid_glue');
    const spin = fixed ? t * 2.6 : (windTask ? windTask.progress * 5 : 0);

    ctx.save();
    // Wooden carved box body
    roundRect(ctx, -64, -18, 128, 72, 10);
    const wg = ctx.createLinearGradient(-64, -18, 64, 54);
    wg.addColorStop(0, '#cf8f56');
    wg.addColorStop(0.5, toy.mainColor);
    wg.addColorStop(1, '#7e4c26');
    ctx.fillStyle = wg; ctx.fill(); inkOutline(ctx, 2.6);

    // Ornate golden trim frame
    roundRect(ctx, -52, -6, 104, 48, 6);
    ctx.fillStyle = '#f2deb6'; ctx.fill(); inkOutline(ctx, 1.8);

    // Visible brass clockwork gear window!
    drawGear(ctx, -28, 18, 16, '#d9a448', 8, spin);
    drawGear(ctx, 2, 22, 11, '#c48f3a', 7, -spin * 1.3);
    if (oilTask && !oilTask.done) {
      drawRustSpot(ctx, oilTask.ox, oilTask.oy, 1 - oilTask.progress, t);
    }

    // Open hinged lid with crack until glued
    ctx.save();
    ctx.translate(0, -18);
    ctx.beginPath();
    ctx.moveTo(-62, 0);
    ctx.lineTo(-52, -48);
    ctx.lineTo(52, -48);
    ctx.lineTo(62, 0);
    ctx.closePath();
    ctx.fillStyle = '#c27e46'; ctx.fill(); inkOutline(ctx, 2.4);
    ctx.fillStyle = '#fae7c4';
    ctx.fillRect(-44, -40, 88, 32);
    inkOutline(ctx, 1.5);
    if (glueTask && !glueTask.done) {
      // Visible zig-zag wood crack
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-6, -46); ctx.lineTo(4, -30); ctx.lineTo(-4, -14); ctx.lineTo(6, -2); ctx.stroke();
      if (glueTask.progress > 0) drawGluePuddleOnToy(ctx, 2, -24, glueTask.progress, 0.8);
    }
    ctx.restore();

    // Cute spinning music-box bird perched on top!
    ctx.save();
    ctx.translate(0, -24);
    const birdScaleX = Math.cos(spin * 0.9);
    const birdBob = fixed ? -Math.abs(Math.sin(t * 5)) * 6 : 0;
    ctx.translate(0, birdBob);
    ctx.scale(Math.abs(birdScaleX) < 0.25 ? 0.25 * Math.sign(birdScaleX || 1) : birdScaleX, 1);
    ctx.fillStyle = '#e8b648';
    ctx.beginPath(); ctx.ellipse(0, -10, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.beginPath(); ctx.arc(10, -20, 9, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    // Beak & eye
    ctx.fillStyle = '#d96444';
    ctx.beginPath(); ctx.moveTo(18, -21); ctx.lineTo(26, -18); ctx.lineTo(18, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(12, -22, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Floating musical notes when wound!
    if (fixed) {
      for (let i = 0; i < 2; i++) {
        const np = ((t * 0.65 + i * 0.5) % 1);
        const nx = -18 + i * 38 + Math.sin(t * 3 + i) * 10;
        const ny = -54 - np * 42;
        ctx.save();
        ctx.globalAlpha = 1 - np;
        ctx.fillStyle = '#e8a238';
        ctx.beginPath(); ctx.ellipse(nx, ny, 5.5, 4, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e8a238'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(nx + 4.5, ny); ctx.lineTo(nx + 4.5, ny - 14); ctx.lineTo(nx + 12, ny - 11); ctx.stroke();
        ctx.restore();
      }
    }

    // Wind-up key socket on right side!
    ctx.fillStyle = '#5c4128';
    ctx.beginPath(); ctx.arc(64, 16, 8, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
    if (windTask && (windTask.progress > 0 || windTask.done)) {
      ctx.save();
      ctx.translate(72, 16);
      ctx.rotate(spin * 2);
      ctx.fillStyle = '#e5b94c';
      ctx.beginPath(); ctx.arc(0, -10, 9, 0, Math.PI * 2); ctx.arc(0, 10, 9, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
      ctx.restore();
    }
    ctx.restore();
  }

  // 5. Bouncy Striped Rubber Ball (deflates wrinkled -> visibly inflates plump & bouncy!)
  function drawRubberBall(ctx, toy, t, fixed, taskBy) {
    const glueTask = taskBy('hole_glue');
    const patchTask = taskBy('hole_patch');
    const pumpTask = taskBy('ball_pump');
    const washTask = taskBy('mud_wash');
    const inflate = pumpTask ? pumpTask.progress : 1;

    ctx.save();
    // Squished flat oval when deflated -> round plump circle as pumped!
    const rx = 52 + inflate * 12;
    const ry = 26 + inflate * 38;
    const cy = (1 - inflate) * 28;
    ctx.translate(0, cy);

    // Ball base circle
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    const bg = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, 8, 0, 0, rx * 1.1);
    bg.addColorStop(0, '#fff7dc');
    bg.addColorStop(0.55, toy.mainColor);
    bg.addColorStop(1, '#9c362c');
    ctx.fillStyle = bg; ctx.fill();

    // Cheerful curved beach-ball stripes clipped inside
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f2c84b';
    ctx.beginPath(); ctx.ellipse(-rx * 0.45, 0, rx * 0.38, ry * 1.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c9ec4';
    ctx.beginPath(); ctx.ellipse(rx * 0.45, 0, rx * 0.38, ry * 1.1, 0, 0, Math.PI * 2); ctx.fill();
    // Specular rubber gloss
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.ellipse(-rx * 0.28, -ry * 0.36, rx * 0.28, ry * 0.16, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    inkOutline(ctx, 2.8);

    // Deflated wrinkle creases fading out as air fills!
    if (inflate < 0.85) {
      ctx.strokeStyle = `rgba(59, 36, 22, ${(1 - inflate) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, -4); ctx.quadraticCurveTo(0, 8, 22, -6);
      ctx.moveTo(-18, 12); ctx.quadraticCurveTo(4, 2, 26, 10);
      ctx.stroke();
    }

    // Air valve circle
    ctx.fillStyle = '#4e4842';
    ctx.beginPath(); ctx.arc(-24, 6, 5.5, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.4);

    // Puncture / Glue / Chosen Patch!
    const px = 26, py = -10;
    if (patchTask && patchTask.done) {
      const ps = toy.custom.patchStyle;
      drawPatchSwatch(ctx, px, py, 30, 24, -0.15, ps.c1, ps.c2, ps.pat);
    } else {
      // Little star puncture tear
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px - 8, py - 6); ctx.lineTo(px + 8, py + 6);
      ctx.moveTo(px + 7, py - 7); ctx.lineTo(px - 7, py + 7);
      ctx.stroke();
      if (glueTask && glueTask.progress > 0) {
        drawGluePuddleOnToy(ctx, px, py, glueTask.progress, 0.8);
      }
    }

    if (washTask && !washTask.done) {
      drawMudSpot(ctx, washTask.ox, washTask.oy, 1 - washTask.progress);
    }

    // Cute happy painted face once inflated!
    if (fixed) {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-12, -8, 4.5, 0, Math.PI * 2); ctx.arc(10, -8, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-13.5, -9.5, 1.6, 0, Math.PI * 2); ctx.arc(8.5, -9.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-1, -2, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Clockwork Yellow Duck (matching the waddling duck in m06.jpg foreground!)
  function drawClockworkDuck(ctx, toy, t, fixed, taskBy, isOnFloor) {
    const washTask = taskBy('mud_wash');
    const windTask = taskBy('duck_wind');
    const stitchTask = taskBy('wing_stitch');
    const waddle = isOnFloor || fixed ? Math.sin(t * 8) * 0.12 : 0;

    ctx.save();
    ctx.rotate(waddle);
    // Orange webbed feet
    for (const side of [-1, 1]) {
      const fOff = isOnFloor ? Math.sin(t * 8 + side * Math.PI) * 5 : 0;
      ctx.fillStyle = '#e58636';
      ctx.beginPath(); ctx.ellipse(side * 16, 52 + fOff, 17, 8, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
    }
    // Plump duck body
    ctx.beginPath();
    ctx.ellipse(4, 16, 52, 38, -0.08, 0, Math.PI * 2);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.5);
    // Tail tuft
    ctx.beginPath();
    ctx.moveTo(46, 6); ctx.quadraticCurveTo(68, -8, 56, 18); ctx.closePath();
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.2);
    // Head
    ctx.beginPath();
    ctx.arc(-28, -26, 30, 0, Math.PI * 2);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.5);
    // Orange duck bill
    ctx.beginPath();
    ctx.ellipse(-56, -20, 18, 9, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#eb8934'; ctx.fill(); inkOutline(ctx, 2.2);
    // Eye
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-34, -32, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-35.5, -33.5, 1.8, 0, Math.PI * 2); ctx.fill();
    // Wing + optional stitch seam
    ctx.beginPath();
    ctx.ellipse(12, 16, 26, 17, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#e3bc42'; ctx.fill(); inkOutline(ctx, 2.2);
    if (stitchTask) drawSeamRip(ctx, stitchTask.ox, stitchTask.oy, stitchTask.progress, toy.custom.stitchColor);
    if (washTask && !washTask.done) drawMudSpot(ctx, washTask.ox, washTask.oy, 1 - washTask.progress);

    // Wind-up key on back!
    ctx.save();
    ctx.translate(54, 18);
    const kSpin = fixed ? t * 4 : (windTask ? windTask.progress * 6 : 0);
    ctx.rotate(kSpin);
    ctx.fillStyle = '#e5b94c';
    ctx.beginPath(); ctx.arc(0, -9, 8.5, 0, Math.PI * 2); ctx.arc(0, 9, 8.5, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.9);
    ctx.restore();
    ctx.restore();
  }

  // 7. Patchwork Teddy Bear
  function drawPatchworkTeddy(ctx, toy, t, fixed, taskBy) {
    const stitchTask = taskBy('belly_stitch');
    const btnTask = taskBy('eye_button');
    const washTask = taskBy('mud_wash');

    ctx.save();
    // Ears
    for (const s of [-1, 1]) {
      ctx.fillStyle = toy.mainColor;
      ctx.beginPath(); ctx.arc(s * 30, -64, 16, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.4);
      ctx.fillStyle = '#ebd0a8';
      ctx.beginPath(); ctx.arc(s * 30, -64, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Body
    ctx.beginPath(); ctx.ellipse(0, 22, 46, 46, 0, 0, Math.PI * 2);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.6);
    // Arms & Feet
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * 42, 12, 16, 22, s * -0.3, 0, Math.PI * 2);
      ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.3);
      ctx.beginPath(); ctx.ellipse(s * 28, 54, 20, 14, s * -0.15, 0, Math.PI * 2);
      ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.3);
      ctx.fillStyle = '#ebd0a8';
      ctx.beginPath(); ctx.ellipse(s * 30, 55, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Head
    ctx.beginPath(); ctx.ellipse(0, -34, 42, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.6);
    // Snout
    ctx.beginPath(); ctx.ellipse(0, -24, 18, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f2dbb8'; ctx.fill(); inkOutline(ctx, 1.8);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, -28, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    if (fixed) ctx.arc(0, -22, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(0, -15, 6, Math.PI * 1.2, Math.PI * 1.8);
    inkOutline(ctx, 1.9);

    // Left eye (always) & Right eye (missing button!)
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-16, -38, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-17.5, -39.5, 1.9, 0, Math.PI * 2); ctx.fill();

    if (btnTask) {
      if (btnTask.done) {
        drawAppliedButton(ctx, btnTask.ox, btnTask.oy, 9.5, toy.custom.buttonColor);
      } else {
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(btnTask.ox - 5, btnTask.oy - 5); ctx.lineTo(btnTask.ox + 5, btnTask.oy + 5);
        ctx.moveTo(btnTask.ox + 5, btnTask.oy - 5); ctx.lineTo(btnTask.ox - 5, btnTask.oy + 5);
        ctx.stroke();
      }
    }

    if (stitchTask) drawSeamRip(ctx, stitchTask.ox, stitchTask.oy, stitchTask.progress, toy.custom.stitchColor);
    if (washTask && !washTask.done) drawMudSpot(ctx, washTask.ox, washTask.oy, 1 - washTask.progress);
    ctx.restore();
  }

  // 8. Wooden Toy Train Engine
  function drawWoodenTrainToy(ctx, toy, t, fixed, taskBy, isOnFloor) {
    const wheelTask = taskBy('wheel_attach');
    const screwTask = taskBy('boiler_screw');
    const hamTask = taskBy('stack_hammer');
    const spin = isOnFloor || fixed ? t * 4 : 0;

    ctx.save();
    // Wooden base platform
    roundRect(ctx, -84, 24, 168, 18, 6);
    ctx.fillStyle = '#c88c4e'; ctx.fill(); inkOutline(ctx, 2.4);
    // Cab
    roundRect(ctx, -72, -44, 62, 70, 7);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.5);
    // Cab roof
    roundRect(ctx, -78, -54, 74, 14, 5);
    ctx.fillStyle = '#c95244'; ctx.fill(); inkOutline(ctx, 2.3);
    // Cab window
    roundRect(ctx, -56, -32, 30, 26, 4);
    ctx.fillStyle = '#f8ebc8'; ctx.fill(); inkOutline(ctx, 2);
    // Boiler cylinder
    roundRect(ctx, -10, -14, 82, 42, 10);
    ctx.fillStyle = toy.mainColor; ctx.fill(); inkOutline(ctx, 2.5);
    // Smokestack (crooked until hammered straight!)
    const stackTilt = hamTask ? (1 - hamTask.progress) * 0.45 : 0;
    ctx.save();
    ctx.translate(50, -14);
    ctx.rotate(stackTilt);
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(-14, -36); ctx.lineTo(14, -36); ctx.lineTo(10, 0); ctx.closePath();
    ctx.fillStyle = '#c95244'; ctx.fill(); inkOutline(ctx, 2.2);
    ctx.restore();

    // Wheels
    drawCarWheel(ctx, 44, 44, 22, spin);
    if (!wheelTask || wheelTask.done) {
      drawCarWheel(ctx, -40, 44, 24, spin);
    } else {
      ctx.fillStyle = '#8b9398';
      ctx.beginPath(); ctx.arc(-40, 44, 8, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    }
    if (screwTask) drawLooseScrew(ctx, screwTask.ox, screwTask.oy, screwTask.progress, t);
    ctx.restore();
  }

  // Ambient Starter Floor Characters (Green Dinosaur, Ragdoll, Chugging Track Train from m06.jpg!)
  function drawDinoFriend(ctx, x, y, t, excited) {
    ctx.save();
    const bob = Math.sin(t * (excited ? 9 : 2.6)) * (excited ? 8 : 2.5);
    ctx.translate(x, y + bob);
    // Contact shadow
    ctx.fillStyle = 'rgba(54, 30, 12, 0.24)';
    ctx.beginPath(); ctx.ellipse(0, 62, 52, 13, 0, 0, Math.PI * 2); ctx.fill();

    // Yellow back spikes
    ctx.fillStyle = '#f0c850';
    for (const [sx, sy] of [[-26, -42], [-34, -22], [-38, -2], [-36, 18]]) {
      ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx - 12, sy); ctx.lineTo(sx, sy + 8); ctx.closePath();
      ctx.fill(); inkOutline(ctx, 1.8);
    }
    // Tail
    ctx.beginPath();
    ctx.moveTo(-24, 30); ctx.quadraticCurveTo(-72, 46, -64, 18); ctx.quadraticCurveTo(-50, 26, -24, 10); ctx.closePath();
    ctx.fillStyle = '#6da85e'; ctx.fill(); inkOutline(ctx, 2.4);
    // Body
    ctx.beginPath(); ctx.ellipse(-4, 18, 36, 42, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#79b568'; ctx.fill(); inkOutline(ctx, 2.5);
    ctx.beginPath(); ctx.ellipse(10, 22, 20, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#cbe09c'; ctx.fill();
    // Legs
    ctx.fillStyle = '#6da85e';
    ctx.beginPath(); ctx.ellipse(-18, 52, 16, 12, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
    ctx.beginPath(); ctx.ellipse(14, 54, 16, 12, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
    // Head
    ctx.beginPath(); ctx.ellipse(10, -34, 34, 26, 0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#79b568'; ctx.fill(); inkOutline(ctx, 2.5);
    // Happy smile & eye
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(16, -42, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(14.5, -43.5, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d96b6b';
    ctx.beginPath(); ctx.arc(28, -26, 9, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fill(); inkOutline(ctx, 1.8);
    // Cute arms reaching toward blocks
    ctx.fillStyle = '#79b568';
    ctx.beginPath(); ctx.ellipse(32, 4, 16, 9, -0.3 + Math.sin(t * 4) * 0.15, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.1);
    ctx.restore();
  }

  function drawTrackTrain(ctx, x, y, angle, t, puffs) {
    // Draw drifting cotton steam puffs first
    ctx.save();
    for (const p of puffs) {
      ctx.fillStyle = `rgba(255, 250, 238, ${p.alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * 0.25);
    const chug = Math.sin(t * 14) * 1.8;
    ctx.translate(0, chug);

    // Shadow
    ctx.fillStyle = 'rgba(54, 30, 12, 0.26)';
    ctx.beginPath(); ctx.ellipse(22, 22, 74, 14, 0, 0, Math.PI * 2); ctx.fill();

    // Wooden wagon behind engine
    ctx.save();
    ctx.translate(64, 2);
    roundRect(ctx, -30, -24, 58, 34, 5);
    ctx.fillStyle = '#c4864b'; ctx.fill(); inkOutline(ctx, 2.2);
    for (const wx of [-16, 14]) {
      ctx.fillStyle = '#5c4b42';
      ctx.beginPath(); ctx.arc(wx, 14, 10, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
    }
    ctx.restore();

    // Coupling bar
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 8); ctx.lineTo(36, 8); ctx.stroke();

    // Locomotive engine (blue & red matching m06.jpg!)
    roundRect(ctx, -44, -22, 66, 32, 7);
    ctx.fillStyle = '#5280a6'; ctx.fill(); inkOutline(ctx, 2.3);
    // Cab
    roundRect(ctx, -8, -42, 34, 48, 5);
    ctx.fillStyle = '#7e9cb5'; ctx.fill(); inkOutline(ctx, 2.3);
    roundRect(ctx, 0, -34, 18, 16, 3);
    ctx.fillStyle = '#f8ebd0'; ctx.fill(); inkOutline(ctx, 1.6);
    // Red funnel
    ctx.beginPath();
    ctx.moveTo(-34, -22); ctx.lineTo(-39, -46); ctx.lineTo(-21, -46); ctx.lineTo(-26, -22); ctx.closePath();
    ctx.fillStyle = '#cc4c3e'; ctx.fill(); inkOutline(ctx, 2.1);
    // Red nose bumper
    ctx.fillStyle = '#cc4c3e';
    ctx.beginPath(); ctx.arc(-44, -4, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); inkOutline(ctx, 2);
    // Wheels
    for (const wx of [-30, -8, 14]) {
      ctx.fillStyle = '#c25444';
      ctx.beginPath(); ctx.arc(wx, 14, 11, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
      ctx.fillStyle = '#f2d9a8';
      ctx.beginPath(); ctx.arc(wx, 14, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  M06.toys = {
    THREAD_COLORS,
    BUTTON_COLORS,
    PATCH_STYLES,
    createToyOrder,
    getRepairRatio,
    isTaskActive,
    isToyFullyRepaired,
    getActiveTasks,
    toolMatchesTask,
    drawToy,
    drawDinoFriend,
    drawTrackTrain,
  };
})();

(function () {
  const { AIR_TYPES, audio, art } = window.Kuuki;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth || 1024;
  let H = window.innerHeight || 768;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let uiScale = 1;

  // World entities (clean, uncluttered!)
  const airTools = [];
  const objects = [];
  const puffs = [];
  const bubbles = [];
  const particles = [];
  const ribbons = [];
  const clouds = [];
  const dustMotes = [];

  const pointers = new Map();

  let onboardingAlpha = 1;
  let hasInflatedOnce = false;
  let time = 0;
  let nextId = 1;

  const cornerButtons = {
    sound: { x: 44, y: 44, r: 26 },
    reset: { x: 980, y: 44, r: 26 }
  };

  // Single-Focus Physical Climax: The Big Living-Room Stand Fan (OFF -> LOW -> FULL BLAST!)
  const room = {
    fanPower: 0, // 0 = OFF (still), 1 = LOW (preview), 2 = HIGH (BIG FAN BLAST!)
    charge: 0, // 0..1 triggers FULL BLAST within 60s
    hasHighTriggered: false,
    windStrength: 0,
    targetWindStrength: 0,
    fanSoundTimer: 0,
    lastSwipeChargeTime: -1,
    fan: {
      x: 120,
      baseY: 560,
      scale: 0.94,
      bladeAngle: 0.35,
      bladeSpeed: 0
    }
  };

  const TOOL_ORDER = ['pump', 'helium', 'soap', 'warm', 'horn'];
  const OBJECT_ORDER = ['balloon', 'beachball', 'glove', 'bag', 'ring', 'kamifusen'];

  // Authentic material weight, bounce, air-drag, and how strongly each object catches the fan wind
  const OBJ_PHYSICS = {
    balloon:   { gravity: 175, bounce: 0.62, drag: 0.978, windCatch: 1.45 },
    beachball: { gravity: 320, bounce: 0.80, drag: 0.982, windCatch: 1.15 },
    glove:     { gravity: 235, bounce: 0.64, drag: 0.976, windCatch: 1.25 },
    bag:       { gravity: 110, bounce: 0.42, drag: 0.955, windCatch: 1.95 },
    ring:      { gravity: 340, bounce: 0.70, drag: 0.980, windCatch: 1.05 },
    kamifusen: { gravity: 130, bounce: 0.58, drag: 0.962, windCatch: 1.75 }
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function initWorld() {
    clouds.length = 0;
    for (let i = 0; i < 3; i++) {
      clouds.push({
        x: i * 0.34 + 0.08,
        y: rand(0.16, 0.44),
        s: rand(0.8, 1.1),
        speed: rand(0.008, 0.014)
      });
    }

    // Subtle sunlit dust motes (still in calm air, sweep smoothly rightward when Big Fan is ON)
    dustMotes.length = 0;
    for (let i = 0; i < 24; i++) {
      dustMotes.push({
        x: rand(0, W),
        y: rand(0, H * 0.78),
        vx: 0,
        vy: 0,
        r: rand(1.4, 2.8),
        alpha: rand(0.22, 0.48)
      });
    }

    // 5 Real Household Air Tools
    airTools.length = 0;
    TOOL_ORDER.forEach((airType, i) => {
      airTools.push({
        id: 'tool_' + airType,
        airType,
        index: i,
        x: 0,
        y: 0,
        radius: 46,
        scaleX: 1,
        scaleY: 1,
        pressAnim: 0,
        phase: i * 1.1
      });
    });

    // 6 Real Household Inflatable Objects
    objects.length = 0;
    OBJECT_ORDER.forEach((kind, i) => {
      objects.push({
        id: 'obj_' + kind,
        kind,
        slotIndex: i,
        x: 0,
        y: 0,
        homeX: 0,
        homeY: 0,
        vx: 0,
        vy: 0,
        rotation: 0,
        vRot: 0,
        airs: [],
        inflationVisual: 0,
        scaleX: 1,
        scaleY: 1,
        baseScale: 1,
        anticipation: 0,
        squishProgress: 0,
        overTimer: 0,
        overSqueakStep: 0,
        zipping: false,
        zipTime: 0,
        zipDuration: 2.05,
        zipSeed: rand(0, 10),
        zipEjected: false,
        performTimer: rand(2.4, 4.2),
        bumpCooldown: 0,
        phase: i * 1.13
      });
    });

    resize(true);

    // 1 subtle starter air puff hovering above the flat Red Latex Balloon for zero-text onboarding
    const balloon = objects[0];
    const starter = spawnPuff(['helium'], balloon.homeX + 12, balloon.homeY - 122 * uiScale, 0, 0);
    starter.isStarter = true;
  }

  function resize(initial = false) {
    W = window.innerWidth || 1024;
    H = window.innerHeight || 768;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    uiScale = clamp(Math.min(W / 1024, H / 740), 0.62, 1.3);

    const btnR = Math.round(26 * clamp(uiScale, 0.85, 1.15));
    const margin = Math.round(42 * clamp(uiScale, 0.85, 1.15));
    cornerButtons.sound = { x: margin, y: margin, r: btnR };
    cornerButtons.reset = { x: W - margin, y: margin, r: btnR };

    // Big Stand Fan standing prominently on the left oak floor pointing RIGHT across the living room!
    room.fan.x = W * 0.105;
    room.fan.baseY = H * 0.725;
    room.fan.scale = clamp(uiScale * 0.94, 0.6, 1.15);

    // 5 Air Tools evenly across the foreground wooden tray
    const toolMarginX = W * 0.13;
    const toolSpan = W - toolMarginX * 2;
    const toolY = H * 0.898;
    airTools.forEach((m, i) => {
      m.x = toolMarginX + (toolSpan * i) / (airTools.length - 1);
      m.y = toolY;
      m.radius = 46 * uiScale;
    });

    // 6 Real Household Objects neatly arranged on the cream woven rug to the right of the Big Fan!
    const objStartX = W * 0.265;
    const objEndX = W * 0.89;
    const objSpan = objEndX - objStartX;
    const rugFloorY = H * 0.725;
    objects.forEach((v) => {
      v.homeX = objStartX + (objSpan * v.slotIndex) / (OBJECT_ORDER.length - 1);
      v.homeY = rugFloorY + (v.slotIndex % 2 === 0 ? 5 : -5);
      v.baseScale = 0.92 * uiScale;
      if (initial) {
        v.x = v.homeX;
        v.y = v.homeY;
      } else {
        v.x = clamp(v.x, W * 0.19, W - 52);
        v.y = clamp(v.y, 52, H * 0.76);
      }
    });
  }

  function spawnPuff(airs, x, y, vx = 0, vy = -120) {
    if (puffs.length >= 14) {
      const oldest = puffs.find((p) => p.grabbedBy === null && !p.isStarter);
      if (oldest) puffs.splice(puffs.indexOf(oldest), 1);
    }
    const p = {
      id: nextId++,
      airs: [...airs],
      x,
      y,
      vx,
      vy,
      radius: (airs.length > 1 ? 42 : 35) * uiScale,
      phase: rand(0, Math.PI * 2),
      age: 0,
      grabbedBy: null,
      justLeftObjId: null,
      leaveCooldown: 0,
      isStarter: false
    };
    puffs.push(p);
    return p;
  }

  function spawnBubble(x, y, vx = 0, vy = -45, r = null) {
    if (bubbles.length >= 20) bubbles.shift();
    bubbles.push({
      x,
      y,
      vx: vx + rand(-20, 20),
      vy: vy + rand(-20, -4),
      r: (r || rand(14, 28)) * uiScale,
      hue: rand(155, 325),
      phase: rand(0, Math.PI * 2),
      life: rand(8, 14)
    });
  }

  function burstParticles(x, y, color, kind = 'dot', count = 5) {
    if (particles.length > 100) particles.splice(0, count);
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(30, 140);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        size: kind === 'ring' ? 28 * uiScale : rand(4, 8) * uiScale,
        color,
        kind,
        life: kind === 'ring' ? 0.42 : rand(0.4, 0.8),
        maxLife: kind === 'ring' ? 0.42 : 0.8
      });
    }
  }

  function popBubbleAt(index) {
    const b = bubbles[index];
    if (!b) return;
    bubbles.splice(index, 1);
    audio.playBubblePop();
    burstParticles(b.x, b.y, 'rgba(255,255,255,0.88)', 'ring', 1);
    burstParticles(b.x, b.y, `hsla(${b.hue}, 80%, 82%, 0.85)`, 'dot', 5);
    addFanCharge(0.04);
  }

  // === SINGLE-FOCUS BIG CHANGE: BIG STAND FAN POWER SWITCH (0=OFF, 1=LOW, 2=FULL BLAST!) ===
  function setFanPower(level) {
    if (room.fanPower === level) return;
    room.fanPower = level;
    audio.playFanClick(level);

    if (level === 0) {
      room.targetWindStrength = 0;
    } else if (level === 1) {
      room.targetWindStrength = 0.24;
    } else if (level === 2) {
      room.targetWindStrength = 1.0;
      room.hasHighTriggered = true;
      room.charge = 1;
      room.fanSoundTimer = 1.5;
      hasInflatedOnce = true;

      // ONE unified, unmistakable physical sweep from the Big Fan!
      // Light objects resting flat (bag, kamifusen, balloon) catch the strong draft and billow up into the airflow!
      objects.forEach((v) => {
        if (v.zipping) return;
        if (v.airs.length === 0 && (v.kind === 'bag' || v.kind === 'kamifusen' || v.kind === 'balloon')) {
          v.airs.push('warm');
        }
        const p = OBJ_PHYSICS[v.kind];
        v.vx += rand(200, 340) * p.windCatch;
        v.vy -= rand(150, 260) * p.windCatch;
        v.vRot += rand(1.5, 3.8);
      });
    }
  }

  function addFanCharge(amount) {
    if (room.hasHighTriggered) return;
    room.charge = Math.min(1, room.charge + amount);

    // Keep room DEAD STILL (fanPower=0) up to 0.68 for maximum Before/After contrast!
    // Brief clear LOW preview at 0.68 -> FULL BLAST at 1.0!
    if (room.charge >= 1.0) {
      setFanPower(2);
    } else if (room.charge >= 0.68 && room.fanPower === 0) {
      setFanPower(1);
    }
  }

  function objectRadius(v) {
    return (40 + v.inflationVisual * 12) * v.baseScale;
  }

  function inflateObject(v, puff) {
    const idx = puffs.indexOf(puff);
    if (idx !== -1) puffs.splice(idx, 1);

    if (puff.grabbedBy !== null) {
      const ptr = pointers.get(puff.grabbedBy);
      if (ptr && ptr.target === puff) {
        ptr.mode = 'done';
        ptr.target = null;
      }
    }

    hasInflatedOnce = true;
    puff.airs.forEach((a) => v.airs.push(a));

    const primary = puff.airs[0];
    const lvl = v.airs.length;

    v.scaleX = 1.28;
    v.scaleY = 0.76;
    v.vy -= primary === 'helium' ? 130 : 80;
    v.performTimer = 2.0;

    audio.playInflate(Math.min(3, lvl), v.kind, primary);
    burstParticles(v.x, v.y, AIR_TYPES[primary].stroke, 'ring', 1);

    if (primary === 'soap') {
      for (let i = 0; i < 3; i++) {
        spawnBubble(v.x + rand(-18, 18), v.y - 18, rand(-40, 40), rand(-90, -40));
      }
    }

    // 4 inflations -> BIG STAND FAN FULL BLAST!
    addFanCharge(0.22);

    // 3+ puffs -> over-inflated taut rubber/vinyl -> wild let-go balloon zip!
    if (v.airs.length >= 3 && !v.zipping) {
      v.overTimer = 0.01;
      v.overSqueakStep = 0;
      audio.playOverinflateSqueak();
    }
  }

  function launchBalloonZip(v) {
    if (v.zipping) return;
    v.zipping = true;
    v.zipTime = 0;
    v.zipDuration = 2.0;
    v.zipSeed = rand(0, Math.PI * 2);
    v.zipEjected = false;
    v.overTimer = 0;

    for (const [, ptr] of pointers) {
      if (ptr.target === v) {
        ptr.mode = 'done';
        ptr.target = null;
      }
    }

    audio.playBalloonZip();
    burstParticles(v.x, v.y, 'rgba(255,255,255,0.88)', 'ring', 1);
  }

  function triggerResetButton() {
    setFanPower(0);
    room.charge = 0;
    room.hasHighTriggered = false;
    bubbles.length = 0;
    puffs.length = 0;
    objects.forEach((v) => {
      v.airs = [];
      v.zipping = false;
      v.overTimer = 0;
      v.vx = 0;
      v.vy = 0;
    });
    const balloon = objects[0];
    const starter = spawnPuff(['helium'], balloon.homeX + 12, balloon.homeY - 122 * uiScale, 0, 0);
    starter.isStarter = true;
  }

  // Hit-test helpers
  function hitTestCornerButton(x, y) {
    if (dist(x, y, cornerButtons.sound.x, cornerButtons.sound.y) <= cornerButtons.sound.r + 14) return 'sound';
    if (dist(x, y, cornerButtons.reset.x, cornerButtons.reset.y) <= cornerButtons.reset.r + 14) return 'reset';
    return null;
  }

  function hitTestBigFan(x, y) {
    const f = room.fan;
    const sc = f.scale;
    // Generous hitbox covering both the fan head & the mechanical button base!
    const inHead = dist(x, y, f.x + 12 * sc, f.baseY - 228 * sc) <= 84 * sc;
    const inBase = Math.abs(x - f.x) <= 74 * sc && y >= f.baseY - 160 * sc && y <= f.baseY + 26 * sc;
    return inHead || inBase;
  }

  function findHitBubble(x, y) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      if (dist(x, y, bubbles[i].x, bubbles[i].y) <= bubbles[i].r + 18) return i;
    }
    return -1;
  }

  function findHitPuff(x, y) {
    let best = null;
    let bestD = Infinity;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      if (p.grabbedBy !== null) continue;
      const d = dist(x, y, p.x, p.y);
      if (d <= p.radius + 24 && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  function findHitTool(x, y) {
    for (const m of airTools) {
      if (dist(x, y, m.x, m.y) <= m.radius + 22) return m;
    }
    return null;
  }

  function findHitObject(x, y) {
    let best = null;
    let bestD = Infinity;
    for (let i = objects.length - 1; i >= 0; i--) {
      const v = objects[i];
      if (v.zipping) continue;
      const d = dist(x, y, v.x, v.y);
      if (d <= objectRadius(v) + 18 && d < bestD) {
        best = v;
        bestD = d;
      }
    }
    return best;
  }

  function findSnapObjectForPuff(puff) {
    let best = null;
    let bestD = Infinity;
    for (const v of objects) {
      if (v.zipping) continue;
      if (puff.leaveCooldown > 0 && puff.justLeftObjId === v.id) continue;
      const snapR = objectRadius(v) + puff.radius + 46 * uiScale;
      const d = dist(puff.x, puff.y, v.x, v.y);
      if (d <= snapR && d < bestD) {
        best = v;
        bestD = d;
      }
    }
    return best;
  }

  function findMergePuff(puff) {
    if (puff.airs.length >= 2) return null;
    for (const other of puffs) {
      if (other === puff || other.grabbedBy !== null || other.airs.length >= 2) continue;
      if (dist(puff.x, puff.y, other.x, other.y) <= puff.radius + other.radius + 16) return other;
    }
    return null;
  }

  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  // Multi-Touch Pointer Events
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    const { x, y } = getCanvasPos(e);

    // 1) Top-corner icon buttons
    const btn = hitTestCornerButton(x, y);
    if (btn === 'sound') { audio.toggleMute(); return; }
    if (btn === 'reset') { triggerResetButton(); return; }

    // 2) Floating Air Puffs (highest grab priority)
    const puff = findHitPuff(x, y);
    if (puff) {
      puff.grabbedBy = e.pointerId;
      puff.isStarter = false;
      puff.vx = 0;
      puff.vy = 0;
      audio.playBubblePop();
      pointers.set(e.pointerId, {
        mode: 'puff', target: puff,
        x, y, lastX: x, lastY: y, startX: x, startY: y, startTime: time
      });
      return;
    }

    // 3) Over-inflated object -> instant let-go balloon zip!
    const overObj = findHitObject(x, y);
    if (overObj && overObj.overTimer > 0) {
      const bIdx = findHitBubble(x, y);
      if (bIdx !== -1) popBubbleAt(bIdx);
      launchBalloonZip(overObj);
      return;
    }

    // 4) Soap Bubbles (instant pop!)
    const bIdx = findHitBubble(x, y);
    if (bIdx !== -1) {
      popBubbleAt(bIdx);
      const rb = { points: [{ x, y, life: 1 }] };
      ribbons.push(rb);
      pointers.set(e.pointerId, {
        mode: 'wind', x, y, lastX: x, lastY: y, startX: x, startY: y, startTime: time, ribbon: rb
      });
      return;
    }

    // 5) The Big Stand Fan -> direct crisp ON (FULL BLAST) <-> OFF toggle!
    if (hitTestBigFan(x, y)) {
      if (room.fanPower < 2) setFanPower(2);
      else setFanPower(0);
      return;
    }

    // 6) The 5 Real Household Air Tools
    const tool = findHitTool(x, y);
    if (tool) {
      tool.scaleX = 1.18;
      tool.scaleY = 0.84;
      tool.pressAnim = 1.0;
      audio.playToolPuff(tool.airType);
      addFanCharge(0.06);

      if (tool.airType === 'soap') {
        for (let i = 0; i < 2; i++) {
          spawnBubble(tool.x + rand(-16, 16), tool.y - 46, rand(-35, 35), rand(-120, -60));
        }
      }

      const newPuff = spawnPuff(
        [tool.airType],
        tool.x,
        tool.y - tool.radius * 0.95,
        rand(-30, 30),
        -220 * uiScale
      );
      newPuff.grabbedBy = e.pointerId;

      pointers.set(e.pointerId, {
        mode: 'toolPuff', target: newPuff, tool,
        x, y, lastX: x, lastY: y, startX: x, startY: y, startTime: time,
        draggedAway: false
      });
      return;
    }

    // 7) The 6 Real Household Inflatable Objects
    const obj = findHitObject(x, y);
    if (obj) {
      pointers.set(e.pointerId, {
        mode: 'object', target: obj,
        x, y, lastX: x, lastY: y, startX: x, startY: y, startTime: time,
        dragging: false, squishPopped: false
      });
      return;
    }

    // 8) Empty Room Space -> Swipe to stir a gentle hand-breeze
    const rb = { points: [{ x, y, life: 1 }] };
    ribbons.push(rb);
    pointers.set(e.pointerId, {
      mode: 'wind', x, y, lastX: x, lastY: y, startX: x, startY: y, startTime: time, ribbon: rb
    });
  });

  canvas.addEventListener('pointermove', (e) => {
    const ptr = pointers.get(e.pointerId);
    if (!ptr) return;
    e.preventDefault();
    const { x, y } = getCanvasPos(e);
    const dx = x - ptr.lastX;
    const dy = y - ptr.lastY;
    const moveFromStart = dist(x, y, ptr.startX, ptr.startY);

    ptr.lastX = ptr.x;
    ptr.lastY = ptr.y;
    ptr.x = x;
    ptr.y = y;

    if (ptr.mode === 'wind' || ptr.mode === 'puff') {
      const bIdx = findHitBubble(x, y);
      if (bIdx !== -1) popBubbleAt(bIdx);
    }

    if (ptr.mode === 'toolPuff' && ptr.target) {
      if (moveFromStart > 22) ptr.draggedAway = true;
      if (ptr.draggedAway) {
        ptr.target.x += (x - ptr.target.x) * 0.65;
        ptr.target.y += (y - ptr.target.y) * 0.65;
      }
    } else if (ptr.mode === 'puff' && ptr.target) {
      ptr.target.x += (x - ptr.target.x) * 0.68;
      ptr.target.y += (y - ptr.target.y) * 0.68;
      ptr.target.vx = dx * 14;
      ptr.target.vy = dy * 14;
    } else if (ptr.mode === 'object' && ptr.target && !ptr.squishPopped) {
      const v = ptr.target;
      if (moveFromStart > 26 && !ptr.dragging) {
        ptr.dragging = true;
        v.squishProgress = 0;
      }
      if (ptr.dragging) {
        if (v.airs.length > 0) {
          v.x = clamp(x, W * 0.18, W - 52);
          v.y = clamp(y, 52, H * 0.76);
          v.vx = clamp(dx * 22, -520, 520);
          v.vy = clamp(dy * 22, -520, 520);
        } else {
          v.x = v.homeX + clamp(x - ptr.startX, -30, 30);
          v.y = v.homeY + clamp(y - ptr.startY, -14, 14);
        }
      }
    } else if (ptr.mode === 'wind') {
      const speed = Math.hypot(dx, dy);
      if (speed > 2.5) {
        ptr.ribbon.points.push({ x, y, life: 1 });
        if (ptr.ribbon.points.length > 22) ptr.ribbon.points.shift();
        if (speed > 8) {
          audio.playWindSwish(speed);
          if (time - room.lastSwipeChargeTime > 0.45) {
            room.lastSwipeChargeTime = time;
            addFanCharge(0.04);
          }
        }
        applyHandWind(x, y, dx, dy);
      }
    }
  });

  function applyHandWind(wx, wy, dx, dy) {
    const pushX = clamp(dx * 14, -260, 260);
    const pushY = clamp(dy * 14, -260, 260);

    puffs.forEach((p) => {
      if (p.grabbedBy !== null) return;
      const d = dist(wx, wy, p.x, p.y);
      if (d < 165 * uiScale) {
        const f = 1 - d / (165 * uiScale);
        p.vx += pushX * f * 0.75;
        p.vy += pushY * f * 0.75;
        p.isStarter = false;
      }
    });

    bubbles.forEach((b) => {
      const d = dist(wx, wy, b.x, b.y);
      if (d < 175 * uiScale) {
        const f = 1 - d / (175 * uiScale);
        b.vx += pushX * f * 0.9;
        b.vy += pushY * f * 0.9;
      }
    });

    objects.forEach((v) => {
      if (v.zipping) return;
      if (v.airs.length === 0 && v.kind !== 'bag') return;
      const d = dist(wx, wy, v.x, v.y);
      if (d < 185 * uiScale) {
        const f = (1 - d / (185 * uiScale)) * OBJ_PHYSICS[v.kind].windCatch;
        v.vx += pushX * f * 0.42;
        v.vy += pushY * f * 0.42;
        v.vRot += clamp(dx * 0.015 * f, -1.6, 1.6);
      }
    });
  }

  function finishPointer(pointerId) {
    const ptr = pointers.get(pointerId);
    if (!ptr) return;
    pointers.delete(pointerId);

    if (ptr.mode === 'toolPuff' && ptr.target) {
      const p = ptr.target;
      p.grabbedBy = null;
      if (!ptr.draggedAway) {
        p.vx = rand(-40, 40);
        p.vy = -240 * uiScale;
      } else {
        handlePuffRelease(p);
      }
    } else if (ptr.mode === 'puff' && ptr.target) {
      const p = ptr.target;
      p.grabbedBy = null;
      handlePuffRelease(p);
    } else if (ptr.mode === 'object' && ptr.target) {
      const v = ptr.target;
      v.squishProgress = 0;
      if (!ptr.dragging && !ptr.squishPopped) {
        const inflated = v.airs.length > 0;
        audio.playTapObject(v.kind, inflated, v.airs);
        if (!inflated) {
          v.scaleX = 1.18;
          v.scaleY = 0.8;
          particles.push({
            x: v.x, y: v.y - 22 * uiScale, vx: rand(-8, 8), vy: -48,
            size: 18 * uiScale, color: '#FFFFFF', kind: 'ghost', life: 0.9, maxLife: 0.9
          });
        } else {
          v.scaleX = 1.2;
          v.scaleY = 0.82;
          v.vy -= v.kind === 'kamifusen' || v.kind === 'balloon' ? 185 : 155;
          v.vx += rand(-40, 40);
          if (v.airs.includes('soap')) {
            for (let i = 0; i < 2; i++) {
              spawnBubble(v.x + rand(-16, 16), v.y - 16, rand(-35, 35), rand(-85, -35));
            }
          }
          addFanCharge(0.04);
        }
      }
    }
  }

  function handlePuffRelease(p) {
    const snapV = findSnapObjectForPuff(p);
    if (snapV) {
      inflateObject(snapV, p);
      return;
    }
    const mergeOther = findMergePuff(p);
    if (mergeOther) {
      const combined = [...new Set([...mergeOther.airs, ...p.airs])].slice(0, 2);
      if (combined.length === 1) combined.push(p.airs[0]);
      mergeOther.airs = combined;
      mergeOther.radius = 42 * uiScale;
      mergeOther.x = (mergeOther.x + p.x) * 0.5;
      mergeOther.y = (mergeOther.y + p.y) * 0.5;
      const idx = puffs.indexOf(p);
      if (idx !== -1) puffs.splice(idx, 1);
      audio.playBubblePop();
      burstParticles(mergeOther.x, mergeOther.y, 'rgba(255,255,255,0.85)', 'ring', 1);
    }
  }

  canvas.addEventListener('pointerup', (e) => finishPointer(e.pointerId));
  canvas.addEventListener('pointercancel', (e) => finishPointer(e.pointerId));
  window.addEventListener('resize', () => resize(false));

  // Main Simulation Step
  function update(dt) {
    time += dt;

    if (hasInflatedOnce && onboardingAlpha > 0) {
      onboardingAlpha = Math.max(0, onboardingAlpha - dt * 2.2);
    }

    // 1) Guaranteed <60s Progression to BIG STAND FAN FULL BLAST (~34s max even passive, ~12-25s active!)
    if (!room.hasHighTriggered) {
      addFanCharge(0.029 * dt);
    }

    // Smooth physical spin-up / spin-down of the Big Stand Fan!
    room.windStrength += (room.targetWindStrength - room.windStrength) * Math.min(1, dt * 3.8);
    const targetBladeSpd = room.fanPower === 2 ? 26 : room.fanPower === 1 ? 6.5 : 0;
    room.fan.bladeSpeed += (targetBladeSpd - room.fan.bladeSpeed) * Math.min(1, dt * 3.2);
    room.fan.bladeAngle += room.fan.bladeSpeed * dt;

    // Gentle rhythmic fan wind sound while ON FULL POWER
    if (room.fanPower === 2) {
      room.fanSoundTimer -= dt;
      if (room.fanSoundTimer <= 0) {
        room.fanSoundTimer = 1.15;
        audio.playFanWindPulse();
      }
    }

    // Calm slow clouds outside the closed veranda window
    clouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > 1.25) c.x = -0.25;
    });

    // Sunlit dust motes: almost still when fan OFF; sweep cleanly rightward when fan ON!
    dustMotes.forEach((m) => {
      m.vx += room.windStrength * 120 * dt;
      m.vy += Math.sin(time * 0.9 + m.x * 0.01) * (1.5 + room.windStrength * 6) * dt;
      m.vx *= 0.94;
      m.vy *= 0.95;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > W + 10) m.x = room.fan.x + 40;
      if (m.x < -10) m.x = W - 10;
      if (m.y > H * 0.79) m.y = 14;
      if (m.y < 10) m.y = H * 0.77;
    });

    // Tool spring animations
    airTools.forEach((m) => {
      m.scaleX += (1 - m.scaleX) * Math.min(1, dt * 11);
      m.scaleY += (1 - m.scaleY) * Math.min(1, dt * 11);
      if (m.pressAnim > 0) m.pressAnim = Math.max(0, m.pressAnim - dt * 2.6);
    });

    // Press-and-Hold Squish-Out on inflated objects
    for (const [pid, ptr] of pointers) {
      if (ptr.mode === 'object' && ptr.target && !ptr.dragging && !ptr.squishPopped) {
        const v = ptr.target;
        if (v.airs.length > 0 && !v.zipping) {
          const held = time - ptr.startTime;
          if (held > 0.14) v.squishProgress = clamp((held - 0.14) / 0.32, 0, 1);
          if (held >= 0.46) {
            const poppedAir = v.airs.pop();
            v.squishProgress = 0;
            v.overTimer = 0;
            v.scaleX = 0.8;
            v.scaleY = 1.22;
            audio.playSquishRelease();

            const outPuff = spawnPuff([poppedAir], ptr.x, ptr.y - 10, 0, -40);
            outPuff.grabbedBy = pid;
            outPuff.justLeftObjId = v.id;
            outPuff.leaveCooldown = 0.85;
            ptr.mode = 'puff';
            ptr.target = outPuff;
            ptr.squishPopped = true;
          }
        }
      }
    }

    // Update Air Puffs
    objects.forEach((v) => { v.anticipation = Math.max(0, v.anticipation - dt * 5); });

    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.leaveCooldown > 0) p.leaveCooldown -= dt;

      if (p.grabbedBy !== null) {
        const snapV = findSnapObjectForPuff(p);
        if (snapV) snapV.anticipation = Math.min(1, snapV.anticipation + dt * 10);
        continue;
      }

      if (p.isStarter) {
        const b = objects[0];
        const tx = b.homeX + 12 + Math.sin(time * 2.0) * 10;
        const ty = b.homeY - 122 * uiScale + Math.cos(time * 2.4) * 8;
        p.x += (tx - p.x) * Math.min(1, dt * 4);
        p.y += (ty - p.y) * Math.min(1, dt * 4);
        continue;
      }

      const buoyant = p.airs.includes('helium') ? -26 : p.airs.includes('warm') ? -14 : -3;
      p.vy += buoyant * dt;
      p.vx += (room.windStrength * 180 + Math.sin(time * 1.8 + p.phase) * 10) * dt;
      p.vx *= Math.pow(0.95, dt * 60);
      p.vy *= Math.pow(0.95, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const minX = W * 0.18;
      const maxX = W - p.radius - 14;
      const maxY = H * 0.76 - p.radius * 0.5;
      if (p.x < minX) { p.x = minX; p.vx = Math.abs(p.vx) * 0.6 + 20; }
      if (p.x > maxX) { p.x = maxX; p.vx = -Math.abs(p.vx) * 0.6 - 20; }
      if (p.y < p.radius + 14) { p.y = p.radius + 14; p.vy = Math.abs(p.vy) * 0.5 + 15; }
      if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy) * 0.5 - 18; }

      if (p.age > 0.55 && Math.hypot(p.vx, p.vy) > 65) {
        for (const v of objects) {
          if (v.zipping) continue;
          if (p.leaveCooldown > 0 && p.justLeftObjId === v.id) continue;
          if (dist(p.x, p.y, v.x, v.y) <= objectRadius(v) + p.radius * 0.7) {
            inflateObject(v, p);
            break;
          }
        }
      }
    }

    // Update the 6 Real Household Inflatable Objects
    objects.forEach((v) => {
      if (v.bumpCooldown > 0) v.bumpCooldown = Math.max(0, v.bumpCooldown - dt);
      v.scaleX += (1 - v.scaleX) * Math.min(1, dt * 9);
      v.scaleY += (1 - v.scaleY) * Math.min(1, dt * 9);

      let isHeld = false;
      for (const [, ptr] of pointers) {
        if (ptr.mode === 'object' && ptr.target === v) { isHeld = true; break; }
      }

      if (v.zipping) {
        v.zipTime += dt;
        const tNorm = clamp(v.zipTime / v.zipDuration, 0, 1);
        v.inflationVisual = Math.max(0.08, (1 - tNorm) * 3.0);

        const cx = W * 0.56;
        const cy = H * 0.38;
        const ang = v.zipTime * 5.8 + v.zipSeed;
        const prevX = v.x;
        const prevY = v.y;
        const targetX = cx + Math.sin(ang * 1.15) * (W * 0.31) * Math.cos(ang * 0.38);
        const targetY = cy + Math.sin(ang * 1.7 + 0.6) * (H * 0.25);

        v.x += (targetX - v.x) * Math.min(1, dt * 10);
        v.y += (targetY - v.y) * Math.min(1, dt * 10);
        const fdx = v.x - prevX;
        const fdy = v.y - prevY;
        if (Math.hypot(fdx, fdy) > 0.5) v.rotation = Math.atan2(fdy, fdx) + Math.PI * 0.5;

        if (!v.zipEjected && tNorm > 0.45 && v.airs.length > 0) {
          v.zipEjected = true;
          const giftAir = v.airs[Math.floor(Math.random() * v.airs.length)];
          const gp = spawnPuff([giftAir], v.x, v.y, rand(-60, 60), -80);
          gp.justLeftObjId = v.id;
          gp.leaveCooldown = 1.0;
        }

        if (tNorm >= 1) {
          v.zipping = false;
          v.airs = [];
          v.inflationVisual = 0;
          v.scaleX = 1.3;
          v.scaleY = 0.64;
          v.rotation = 0;
          v.vx = (v.homeX - v.x) * 1.1;
          v.vy = -50;
          audio.playPlop();
        }
        return;
      }

      const targetInf = v.airs.length >= 3 ? 3.0 : v.airs.length;
      v.inflationVisual += (targetInf - v.inflationVisual) * Math.min(1, dt * 8);

      if (v.overTimer > 0) {
        v.overTimer += dt;
        if (v.overTimer > 0.85 && v.overSqueakStep === 0) {
          v.overSqueakStep = 1;
          audio.playOverinflateSqueak();
        }
        if (v.overTimer >= 1.65) {
          launchBalloonZip(v);
          return;
        }
      }

      if (v.airs.includes('soap') && !isHeld) {
        v.performTimer -= dt;
        if (v.performTimer <= 0) {
          v.performTimer = rand(2.2, 3.8);
          spawnBubble(v.x + rand(-16, 16), v.y - 20, rand(-25, 45), rand(-70, -30));
        }
      }

      if (isHeld) {
        v.vx *= 0.75;
        v.vy *= 0.75;
        return;
      }

      const phys = OBJ_PHYSICS[v.kind];

      if (v.airs.length === 0) {
        // Still flat object rests cleanly on the rug
        v.vx += (v.homeX - v.x) * 5.5 * dt;
        v.vy += (v.homeY - v.y) * 8.5 * dt;
        v.vx *= Math.pow(0.86, dt * 60);
        v.vy *= Math.pow(0.86, dt * 60);
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.rotation += (0 - v.rotation) * Math.min(1, dt * 8);
      } else {
        const hasHelium = v.airs.includes('helium');
        const hasWarm = v.airs.includes('warm');
        const doubleHelium = v.airs.filter((a) => a === 'helium').length >= 2;

        if (hasHelium) {
          const ceilTarget = doubleHelium ? H * 0.14 : H * 0.25;
          const bob = Math.sin(time * 2.0 + v.phase) * 16;
          v.vy += (ceilTarget + bob - v.y) * 2.2 * dt;
        } else if (hasWarm && (v.kind === 'bag' || v.kind === 'kamifusen' || v.kind === 'balloon')) {
          const thermalY = H * 0.36 + Math.sin(time * 1.9 + v.phase) * 22;
          v.vy += (thermalY - v.y) * 1.6 * dt;
        } else {
          v.vy += phys.gravity * dt;
        }

        // === UNMISTAKABLE BIG STAND FAN AIRFLOW CIRCULATION! ===
        // Lower-middle jet blasts horizontally RIGHT from the fan -> rises up the right wall -> arcs cleanly overhead back left!
        if (room.windStrength > 0.08) {
          const wStr = room.windStrength * phys.windCatch;
          const fanJetY = room.fan.baseY - 228 * room.fan.scale;
          if (v.y > fanJetY - 65) {
            // Direct strong rightward blast from the fan grille!
            v.vx += wStr * 360 * dt;
            v.vy -= wStr * 135 * dt;
            if (v.x > W * 0.72) {
              // Hits the right side of the room and sweeps high up toward the ceiling!
              v.vy -= wStr * 340 * dt;
              v.vx -= wStr * 140 * dt;
            }
          } else {
            // Upper return arc floating smoothly back over the fan!
            v.vx -= wStr * 190 * dt;
            if (v.x < W * 0.3) {
              v.vy += wStr * 170 * dt;
            }
          }
        }

        v.vx *= Math.pow(phys.drag, dt * 60);
        v.vy *= Math.pow(phys.drag, dt * 60);
        v.x += v.vx * dt;
        v.y += v.vy * dt;

        v.vRot *= Math.pow(0.94, dt * 60);
        v.rotation += v.vRot * dt;
        if (v.kind === 'balloon' || v.kind === 'glove' || v.kind === 'bag') {
          v.rotation += (clamp(v.vx * 0.0014, -0.4, 0.4) - v.rotation) * Math.min(1, dt * 4);
        } else {
          v.rotation += v.vx * 0.008 * dt;
        }

        // Keep toys cleanly in the open living room stage to the right of the Big Fan!
        const r = objectRadius(v);
        const minX = Math.max(W * 0.19 + r * 0.5, r + 14);
        const maxX = W - r - 14;
        const minY = r + 16;
        const maxY = H * 0.755 - r * 0.35;

        if (v.x < minX) {
          v.x = minX;
          v.vx = Math.abs(v.vx) * phys.bounce + (room.windStrength > 0.5 ? 120 : 18);
          v.scaleX = 0.88;
          v.scaleY = 1.14;
        } else if (v.x > maxX) {
          v.x = maxX;
          v.vx = -Math.abs(v.vx) * phys.bounce - 18;
          v.scaleX = 0.88;
          v.scaleY = 1.14;
        }
        if (v.y < minY) {
          v.y = minY;
          v.vy = Math.abs(v.vy) * 0.55 + 12;
          v.scaleX = 1.14;
          v.scaleY = 0.88;
        } else if (v.y > maxY) {
          v.y = maxY;
          if (Math.abs(v.vy) > 55) {
            v.vy = -Math.abs(v.vy) * phys.bounce;
            v.scaleX = 1.16;
            v.scaleY = 0.84;
            if (v.bumpCooldown <= 0) {
              v.bumpCooldown = 0.32;
              audio.playBounce(v.kind === 'balloon' || v.kind === 'bag');
            }
          } else {
            v.vy = 0;
          }
        }
      }
    });

    // Soft elastic collisions between inflated objects
    for (let i = 0; i < objects.length; i++) {
      const a = objects[i];
      if (a.zipping || a.airs.length === 0) continue;
      for (let j = i + 1; j < objects.length; j++) {
        const b = objects[j];
        if (b.zipping || b.airs.length === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = (objectRadius(a) + objectRadius(b)) * 0.88;
        if (d < minD && d > 0.1) {
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minD - d) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          a.vx -= nx * 75;
          a.vy -= ny * 75;
          b.vx += nx * 75;
          b.vy += ny * 75;
          if (a.bumpCooldown <= 0 && b.bumpCooldown <= 0) {
            a.bumpCooldown = 0.4;
            b.bumpCooldown = 0.4;
            audio.playBounce(true);
          }
        }
      }
    }

    // Update Soap Bubbles (only those the player created! They cleanly ride the Big Fan wind when ON!)
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      b.vy -= 14 * dt;
      b.vx += (room.windStrength * 220 + Math.sin(time * 2.4 + b.phase) * 14) * dt;
      b.vx *= Math.pow(0.96, dt * 60);
      b.vy *= Math.pow(0.96, dt * 60);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.y < -50 || b.x < -60 || b.x > W + 60) {
        bubbles.splice(i, 1);
      }
    }

    // Update Wind Ribbons
    for (let i = ribbons.length - 1; i >= 0; i--) {
      const rb = ribbons[i];
      rb.points.forEach((pt) => { pt.life -= dt * 2.1; });
      rb.points = rb.points.filter((pt) => pt.life > 0);
      if (rb.points.length === 0) ribbons.splice(i, 1);
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.95, dt * 60);
      pt.vy *= Math.pow(0.95, dt * 60);
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  function render() {
    // 1) Serene, Uncluttered Sunlit Living Room
    art.drawLivingRoom(ctx, W, H, time, clouds, dustMotes, room);

    // 2) Clean Focused Horizontal Airflow Streamlines coming ONLY out of the Big Fan
    art.drawFanAirflow(ctx, W, H, time, room);

    // 3) THE BIG WHITE STAND FAN with Bright Red Ribbon Streamer
    art.drawStandFan(ctx, W, H, time, room);

    // 4) Hand-Swipe Wind Ribbons
    art.drawWindRibbons(ctx, ribbons);

    // 5) Subtle Wordless Onboarding Cue pointing from starter puff to the Red Balloon
    const starterPuff = puffs.find((p) => p.isStarter);
    if (onboardingAlpha > 0.01 && starterPuff && objects[0]) {
      art.drawOnboardingCue(ctx, starterPuff, objects[0], time, onboardingAlpha);
    }

    // 6) Real Household Inflatable Objects (non-zipping)
    objects.forEach((v) => { if (!v.zipping) art.drawObject(ctx, v, time); });

    // 7) 5 Real Everyday Air Tools on foreground wooden tray
    airTools.forEach((m) => art.drawAirTool(ctx, m, time));

    // 8) Player-made Iridescent Soap Bubbles
    bubbles.forEach((b) => art.drawBubble(ctx, b, time));

    // 9) Zipping balloons on top
    objects.forEach((v) => { if (v.zipping) art.drawObject(ctx, v, time); });

    // 10) Translucent Sunlit Air Puffs
    puffs.forEach((p) => { if (p.grabbedBy === null) art.drawAirPuff(ctx, p, time); });
    puffs.forEach((p) => { if (p.grabbedBy !== null) art.drawAirPuff(ctx, p, time); });

    // 11) Subtle feedback rings & droplets
    art.drawParticles(ctx, particles);

    // 12) Clean Minimal Zero-Text Corner Buttons
    art.drawCornerButtons(ctx, cornerButtons, audio.muted, room);
  }

  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.Kuuki.state = {
    get objects() { return objects; },
    get airTools() { return airTools; },
    get puffs() { return puffs; },
    get bubbles() { return bubbles; },
    get room() { return room; },
    get time() { return time; }
  };

  initWorld();
  requestAnimationFrame(loop);
})();

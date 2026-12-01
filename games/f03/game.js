// Main loop, multi-touch interactions, sound-blob physics, and Parade conductor

(function () {
  const { VOICES, VOICE_IDS, SKY_THEMES, createWorldState, updateLayout, recipeKey, isWeirdRecipe } = window.World;
  const audio = new window.SoundEngine();

  const canvas = document.getElementById('gameCanvas');
  const renderer = new window.Renderer(canvas);
  const world = createWorldState();

  let blobIdCounter = 1;
  let bubblePopCount = 0;

  // --- Responsive High-DPI Canvas Resize ---
  function handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateLayout(world, w, h);

    // Keep any existing blobs comfortably inside viewport bounds
    world.blobs.forEach((b) => {
      b.x = Math.max(40, Math.min(w - 40, b.x));
      b.y = Math.max(70, Math.min(h - 50, b.y));
    });
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
  handleResize();

  // --- Helpers ---
  function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.hypot(dx, dy);
  }

  function cloneRecipe(r) {
    return {
      voices: [...r.voices],
      size: r.size || 'normal',
      wobble: !!r.wobble,
    };
  }

  function addShockwave(x, y, color, maxR = 120) {
    world.shockwaves.push({
      x,
      y,
      r: 18,
      maxR,
      color,
      life: 1,
    });
  }

  function spawnParticles(x, y, voiceId, count = 8, sizeMult = 1.0) {
    const v = VOICES[voiceId] || VOICES.harp;
    const kindMap = {
      meow: ['heart', 'note'],
      whistle: ['steam', 'note'],
      rain: ['drop', 'note'],
      boing: ['star', 'note'],
      harp: ['petal', 'star', 'note'],
      bloop: ['star', 'note'],
    };
    const kinds = kindMap[voiceId] || ['star', 'note'];

    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8 + (Math.random() - 0.5) * 0.6;
      const spd = (75 + Math.random() * 145) * sizeMult;
      const kind = kinds[i % kinds.length];
      world.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'steam' ? 50 : 25),
        gravity: kind === 'drop' ? 280 : kind === 'steam' ? -45 : 70,
        size: (9 + Math.random() * 7) * sizeMult,
        rot: (Math.random() - 0.5) * 0.8,
        vrot: (Math.random() - 0.5) * 3.5,
        color: i % 2 === 0 ? v.color : v.accent,
        kind,
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
      });
    }
  }

  function spawnRainbowBurst(x, y, count = 18) {
    const palette = ['#FF7EB6', '#FFB833', '#FFE05C', '#7CE6A2', '#5EC8F2', '#A26BFF'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 90 + Math.random() * 170;
      world.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        gravity: 110,
        size: 10 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 5,
        color: palette[i % palette.length],
        kind: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'note' : 'dot',
        life: 1.0 + Math.random() * 0.65,
        maxLife: 1.65,
      });
    }
  }

  function spawnInteractiveBubbles(x, y, count = 4, sizeMult = 1.0) {
    for (let i = 0; i < count; i++) {
      if (world.bubbles.length >= 22) world.bubbles.shift();
      world.bubbles.push({
        x: x + (Math.random() - 0.5) * 55,
        y: y - 20 + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 45,
        vy: -(45 + Math.random() * 55),
        r: (20 + Math.random() * 14) * sizeMult,
        phase: Math.random() * Math.PI * 2,
        life: 6.5 + Math.random() * 2.5,
      });
    }
  }

  function spawnSoundBlob(x, y, recipe, sourceResidentId = null, vx = 0, vy = 0) {
    // Keep at most 7 non-dragged blobs on screen so the world stays clean & inviting
    const idleBlobs = world.blobs.filter((b) => !b.dragging);
    if (idleBlobs.length >= 7) {
      const oldest = idleBlobs[0];
      spawnParticles(oldest.x, oldest.y, oldest.recipe.voices[0], 5, 0.7);
      const idx = world.blobs.indexOf(oldest);
      if (idx >= 0) world.blobs.splice(idx, 1);
    }

    const blob = {
      id: blobIdCounter++,
      x,
      y,
      vx,
      vy,
      radius: Math.max(26, world.unit * 0.042),
      recipe: cloneRecipe(recipe),
      sourceResidentId,
      phase: Math.random() * Math.PI * 2,
      spawnScale: 0.25,
      dragging: false,
      pointerId: null,
      snapTarget: null,
      trail: [],
      lastModifierId: null,
      modifierCooldown: 0,
    };
    world.blobs.push(blob);
    return blob;
  }

  // Trigger a Resident to perform its sound, animations, and themed visual effects!
  function triggerResident(res, options = {}) {
    const { emitBlob = false, volume = 1.0, isParade = false } = options;
    const sizeMult = res.recipe.size === 'big' ? 1.35 : res.recipe.size === 'tiny' ? 0.72 : 1.0;

    audio.playRecipe(res.recipe, res.noteIndex, volume);

    // Expressive squash, stretch, jump, and joyful tilt!
    res.singDuration = res.recipe.size === 'big' ? 0.85 : res.recipe.size === 'tiny' ? 0.45 : 0.62;
    res.singTimer = res.singDuration;
    res.squashVel += res.recipe.voices.includes('boing') ? 13 : 8.5;
    res.jumpVel = (res.recipe.voices.includes('boing') ? 270 : 175) * (res.recipe.size === 'big' ? 0.75 : 1.05);
    res.tiltVel += (Math.random() > 0.5 ? 1 : -1) * (res.recipe.wobble ? 5.2 : 2.6);
    if (isParade) res.paradeGlow = 1.0;

    // Emit themed particles for each voice in this resident's recipe!
    const primaryVoice = res.recipe.voices[0];
    const vColor = (VOICES[primaryVoice] || VOICES.harp).light;
    addShockwave(res.x, res.y, vColor, res.radius * 2.1 * sizeMult);

    res.recipe.voices.forEach((vid) => {
      spawnParticles(res.x, res.y - res.radius * 0.25, vid, isParade ? 5 : 9, sizeMult);
      if (vid === 'bloop') {
        spawnInteractiveBubbles(res.x, res.y - res.radius * 0.35, isParade ? 2 : 4, sizeMult);
      }
    });

    // Pop out a cute floating Sound-Blob if tapped directly!
    if (emitBlob && world.time - res.lastBlobTime > 0.28) {
      res.lastBlobTime = world.time;
      // Pick a friendly hover spot slightly above/beside the resident
      const angle = res.y < world.height * 0.38 ? Math.PI * 0.42 + (Math.random() - 0.5) * 0.5 : -Math.PI * 0.5 + (Math.random() - 0.5) * 0.85;
      const distOut = res.radius * 1.15;
      const bx = Math.max(55, Math.min(world.width - 55, res.x + Math.cos(angle) * distOut));
      const by = Math.max(95, Math.min(world.height * 0.74, res.y + Math.sin(angle) * distOut));
      spawnSoundBlob(res.x, res.y, res.recipe, res.id, (bx - res.x) * 3.8, (by - res.y) * 3.8);
    }
  }

  // Apply a Modifier Contraption ('big' | 'tiny' | 'wobble') to a Sound-Blob!
  function applyModifierToBlob(mod, blob, launchUp = false) {
    if (mod.id === 'big') {
      blob.recipe.size = blob.recipe.size === 'big' ? 'normal' : 'big';
    } else if (mod.id === 'tiny') {
      blob.recipe.size = blob.recipe.size === 'tiny' ? 'normal' : 'tiny';
    } else if (mod.id === 'wobble') {
      blob.recipe.wobble = !blob.recipe.wobble;
    }

    mod.bounceVel = 8.5;
    mod.activeFlash = 1.0;
    blob.spawnScale = 0.62;
    blob.lastModifierId = mod.id;
    blob.modifierCooldown = 0.7;

    audio.playModifier(mod.id);
    setTimeout(() => {
      audio.playRecipe(blob.recipe, 3, 0.78);
    }, 150);

    addShockwave(mod.x, mod.y, mod.id === 'big' ? '#FFE066' : mod.id === 'tiny' ? '#9BF6FF' : '#FFB5E8', mod.radius * 2.2);
    spawnRainbowBurst(mod.x, mod.y - mod.radius * 0.3, 12);
    chargeHill(1.2, mod.x, mod.y);

    if (launchUp) {
      blob.x = mod.x;
      blob.y = mod.y - mod.radius * 0.45;
      blob.vx = (Math.random() - 0.5) * 90;
      blob.vy = -270;
    }
  }

  // --- Giant Sleeping Hill -> Cosmic Sound-Titan Awakening Logic (< 60s!) ---
  const TITAN_CYCLE_VOICES = ['harp', 'meow', 'bloop', 'boing', 'whistle', 'rain'];

  function spawnEnergySpark(fromX, fromY) {
    const hill = world.hill;
    if (!hill || hill.stage >= 3) return;
    world.energySparks.push({
      sx: fromX,
      sy: fromY,
      x: fromX,
      y: fromY,
      tx: hill.sleepX + (Math.random() - 0.5) * 44,
      ty: hill.sleepY - world.unit * 0.06,
      t: 0,
      dur: 0.55,
    });
  }

  function launchAutoSwap(fromId, toId) {
    const src = world.residents.find((r) => r.id === fromId);
    const dst = world.residents.find((r) => r.id === toId);
    if (!src || !dst) return;
    const recipe = cloneRecipe(src.recipe);
    const mx = (src.x + dst.x) * 0.5;
    const my = Math.min(src.y, dst.y) - world.unit * 0.16;
    triggerResident(src, { emitBlob: false, volume: 0.72 });
    world.autoSwaps.push({
      sx: src.x,
      sy: src.y,
      mx,
      my,
      tx: dst.x,
      ty: dst.y,
      x: src.x,
      y: src.y,
      t: 0,
      dur: 0.95,
      recipe,
      target: dst,
    });
  }

  function chargeHill(amount, fromX = null, fromY = null) {
    const hill = world.hill;
    if (!hill || !world.started || hill.stage >= 3) return;

    if (fromX !== null && fromY !== null) {
      spawnEnergySpark(fromX, fromY);
    }

    hill.energy = Math.min(10, hill.energy + amount);

    // Stage 1 (~32%): Hill peeks one eye open, giggles, and demonstrates Sound-Swap live!
    if (hill.stage < 1 && hill.energy >= 3.2) {
      hill.stage = 1;
      hill.budAnims[0] = 1.5;
      hill.shake = 0.55;
      audio.playHillGiggle(1);
      addShockwave(hill.sleepX, hill.sleepY, '#FF85C0', world.unit * 0.25);
      spawnRainbowBurst(hill.sleepX, hill.sleepY - 30, 14);

      const cloud = world.residents.find((r) => r.id === 'cloud');
      if (cloud && !cloud.recipe.voices.includes('meow')) {
        launchAutoSwap('cat', 'cloud');
      } else {
        launchAutoSwap('kettle', 'mushroom');
      }
    }

    // Stage 2 (~65%): Both giant eyes pop wide open! Rumble + 2nd live Sound-Swap!
    if (hill.stage < 2 && hill.energy >= 6.5) {
      hill.stage = 2;
      hill.budAnims[1] = 1.5;
      hill.shake = 0.9;
      audio.playHillGiggle(2);
      addShockwave(hill.sleepX, hill.sleepY, '#FFE05C', world.unit * 0.34);
      spawnRainbowBurst(hill.sleepX, hill.sleepY - 30, 20);

      const kettle = world.residents.find((r) => r.id === 'kettle');
      if (kettle && !kettle.recipe.voices.includes('bloop')) {
        launchAutoSwap('whale', 'kettle');
      } else {
        launchAutoSwap('flower', 'cat');
      }
    }

    // Stage 3 (100% — guaranteed well within 60s!): THE ENTIRE HILL LIFTS OFF INTO THE SOUND COSMOS!
    if (hill.stage < 3 && hill.energy >= 10) {
      awakenCosmicHill();
    }
  }

  function awakenCosmicHill() {
    const hill = world.hill;
    if (!hill || hill.stage >= 3) return;
    hill.stage = 3;
    hill.energy = 10;
    hill.budAnims[2] = 1.8;
    hill.shake = 1.25;
    hill.awakenedAtSec = hill.elapsedPlayTime;

    audio.playHillLiftoff();
    addShockwave(hill.sleepX, hill.sleepY, '#FFF4A3', world.unit * 0.65);
    addShockwave(hill.sleepX, hill.sleepY, '#FF9AD5', world.unit * 0.45);
    spawnRainbowBurst(world.width * 0.5, world.height * 0.45, 36);
    spawnInteractiveBubbles(world.width * 0.32, world.height * 0.55, 4, 1.15);
    spawnInteractiveBubbles(world.width * 0.68, world.height * 0.55, 4, 1.15);

    // Pick a vibrant initial voice for the Giant Titan (or inherit a cool voice the player just used!)
    hill.recipe = { voices: ['harp'], size: 'normal', wobble: false };

    // All 6 Residents leap joyfully as the world takes flight!
    world.residents.forEach((res, i) => {
      setTimeout(() => {
        res.jumpVel = 240;
        res.squashVel = 10;
        spawnParticles(res.x, res.y, res.recipe.voices[0], 6, 1.0);
      }, 150 + i * 90);
    });

    // Once lifted into the Cosmos, the Giant Titan belts out its first grand Universe Weather!
    setTimeout(() => {
      if (world.hill.stage === 3) {
        triggerCosmicTitan(false);
      }
    }, 950);
  }

  function spawnUniverseWeather(voices) {
    const primary = voices[0] || 'harp';
    const w = world.width;
    const h = world.height;

    voices.forEach((vid) => {
      if (vid === 'meow') {
        // Giant glowing pink Cat Constellations drifting across the cosmos!
        for (let i = 0; i < 6; i++) {
          world.cosmicEffects.push({
            kind: 'catConstellation',
            x: w * (0.12 + Math.random() * 0.76),
            y: h * (0.16 + Math.random() * 0.48),
            vx: (Math.random() - 0.5) * 26,
            vy: -(16 + Math.random() * 20),
            size: 28 + Math.random() * 22,
            rot: (Math.random() - 0.5) * 0.35,
            vrot: (Math.random() - 0.5) * 0.4,
            color: '#FF85C0',
            life: 3.4,
            maxLife: 3.4,
          });
        }
        spawnParticles(world.hill.x, world.hill.y, 'meow', 14, 1.4);
      } else if (vid === 'bloop') {
        // Giant Bubble Disco Storm — 10 big interactive poppable soap bubbles!
        spawnInteractiveBubbles(w * 0.25, h * 0.58, 3, 1.35);
        spawnInteractiveBubbles(w * 0.50, h * 0.48, 4, 1.45);
        spawnInteractiveBubbles(w * 0.75, h * 0.58, 3, 1.35);
      } else if (vid === 'whistle') {
        // Huge expanding concentric Rainbow Steam-Rings zooming across the whole sky!
        const colors = ['#FF785A', '#FFE066', '#7EF5B5', '#5EC8F2', '#FF85C0'];
        for (let i = 0; i < 5; i++) {
          world.cosmicEffects.push({
            kind: 'steamRing',
            x: world.hill.x,
            y: world.hill.y,
            vx: 0,
            vy: 0,
            size: 40 + i * 28,
            growSpeed: 210 + i * 35,
            rot: 0,
            vrot: 0,
            color: colors[i % colors.length],
            life: 2.0,
            maxLife: 2.0,
          });
        }
        spawnParticles(world.hill.x, world.hill.y, 'whistle', 12, 1.3);
      } else if (vid === 'rain') {
        // Cascading luminous Aurora Musical Raindrops across the whole sky!
        const colors = ['#7CE8FF', '#7EF5B5', '#C5EEFF', '#FFF4A3'];
        for (let i = 0; i < 14; i++) {
          world.cosmicEffects.push({
            kind: 'auroraDrop',
            x: w * (0.06 + (i / 13) * 0.88) + (Math.random() - 0.5) * 30,
            y: -20 - Math.random() * 140,
            vx: (Math.random() - 0.5) * 18,
            vy: 155 + Math.random() * 95,
            size: 13 + Math.random() * 8,
            rot: 0,
            vrot: 0,
            color: colors[i % colors.length],
            life: 4.0,
            maxLife: 4.0,
          });
        }
      } else if (vid === 'boing') {
        // UNIVERSAL TRAMPOLINE BOUNCE WAVE — EVERY resident & modifier jumps together!
        world.residents.forEach((res, i) => {
          setTimeout(() => {
            res.jumpVel = 310;
            res.squashVel = 14;
            addShockwave(res.x, res.y, '#A26BFF', res.radius * 2.0);
          }, i * 55);
        });
        world.modifiers.forEach((mod) => {
          mod.bounceVel = 11;
          mod.activeFlash = 1.0;
        });
        spawnParticles(world.hill.x, world.hill.y, 'boing', 14, 1.35);
      } else if (vid === 'harp') {
        // Giant blooming Golden Star-Flowers swirling across the entire cosmos!
        for (let i = 0; i < 8; i++) {
          world.cosmicEffects.push({
            kind: 'starFlower',
            x: w * (0.10 + Math.random() * 0.80),
            y: h * (0.14 + Math.random() * 0.54),
            vx: (Math.random() - 0.5) * 28,
            vy: -(12 + Math.random() * 18),
            size: 24 + Math.random() * 20,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() > 0.5 ? 1 : -1) * (0.8 + Math.random() * 0.9),
            color: '#FFE066',
            life: 3.4,
            maxLife: 3.4,
          });
        }
        spawnParticles(world.hill.x, world.hill.y, 'harp', 14, 1.35);
      }
    });

    addShockwave(world.hill.x, world.hill.y, (VOICES[primary] || VOICES.harp).light, world.unit * 0.55);
  }

  function triggerCosmicTitan(cycleIfTapped = false) {
    const hill = world.hill;
    if (!hill || hill.stage < 3) return;

    if (cycleIfTapped) {
      hill.tapCount++;
      // Every 2nd direct tap cycles to a fresh Cosmic Sound Universe so tap-only 5yo kids see ALL 6 universes!
      if (hill.tapCount % 2 === 0) {
        const curIdx = TITAN_CYCLE_VOICES.indexOf(hill.recipe.voices[0]);
        const nextVoice = TITAN_CYCLE_VOICES[(curIdx + 1) % TITAN_CYCLE_VOICES.length];
        hill.recipe = { voices: [nextVoice], size: 'normal', wobble: false };
      }
    }

    hill.singDuration = 1.05;
    hill.singTimer = hill.singDuration;
    hill.squashVel += 9.5;
    hill.wingFlap += 1.4;
    hill.shake = Math.max(hill.shake, 0.35);

    audio.playTitanVoice(hill.recipe);
    spawnUniverseWeather(hill.recipe.voices);
  }

  function feedBlobToTitan(blob) {
    const hill = world.hill;
    const idx = world.blobs.indexOf(blob);
    if (idx >= 0) world.blobs.splice(idx, 1);

    hill.recipe = cloneRecipe(blob.recipe);
    hill.squashVel = -12;
    hill.mouthOpen = 1.0;
    hill.tapCount = 0;

    audio.playFeed();
    spawnRainbowBurst(hill.x, hill.y, 26);
    addShockwave(hill.x, hill.y, '#FFFFFF', hill.radius * 2.5);

    setTimeout(() => {
      triggerCosmicTitan(false);
    }, 150);
  }

  // Feed a Sound-Blob to a Resident!
  function feedBlobToResident(blob, res) {
    const idx = world.blobs.indexOf(blob);
    if (idx >= 0) world.blobs.splice(idx, 1);

    res.recipe = cloneRecipe(blob.recipe);
    res.squashVel = -10;
    res.jumpVel = 240;
    res.mouthOpen = 1.0;

    audio.playFeed();
    spawnRainbowBurst(res.x, res.y, 16);
    addShockwave(res.x, res.y, '#FFFFFF', res.radius * 2.3);
    chargeHill(1.8, res.x, res.y);

    // Check for new weird discovery!
    if (isWeirdRecipe(res)) {
      const key = recipeKey(res.id, res.recipe);
      if (!world.discoveredKeys.has(key)) {
        world.discoveredKeys.add(key);
        advanceLanternDiscovery();
      }
    }

    // Slight comedic beat before Resident belts out its brand-new transformed voice!
    setTimeout(() => {
      triggerResident(res, { emitBlob: false, volume: 1.0 });
    }, 150);
  }

  // Fuse two Sound-Blobs together into a weird Chimera Sound-Blob!
  function fuseBlobs(dragBlob, targetBlob) {
    const combinedVoices = [];
    [...targetBlob.recipe.voices, ...dragBlob.recipe.voices].forEach((v) => {
      if (!combinedVoices.includes(v) && combinedVoices.length < 2) {
        combinedVoices.push(v);
      }
    });

    const newSize = dragBlob.recipe.size !== 'normal' ? dragBlob.recipe.size : targetBlob.recipe.size;
    const newWobble = dragBlob.recipe.wobble || targetBlob.recipe.wobble;

    const fx = (dragBlob.x + targetBlob.x) * 0.5;
    const fy = (dragBlob.y + targetBlob.y) * 0.5;

    // Remove dragged blob and upgrade target blob!
    const idx = world.blobs.indexOf(dragBlob);
    if (idx >= 0) world.blobs.splice(idx, 1);

    targetBlob.x = fx;
    targetBlob.y = fy;
    targetBlob.vx = 0;
    targetBlob.vy = -40;
    targetBlob.spawnScale = 0.45;
    targetBlob.recipe = {
      voices: combinedVoices,
      size: newSize,
      wobble: newWobble,
    };

    audio.playFuse();
    setTimeout(() => {
      audio.playRecipe(targetBlob.recipe, 4, 0.9);
    }, 160);

    addShockwave(fx, fy, '#FFE066', 140);
    spawnRainbowBurst(fx, fy, 22);
    chargeHill(2.0, fx, fy);
    if (combinedVoices.includes('bloop')) {
      spawnInteractiveBubbles(fx, fy, 4, 1.0);
    }
  }

  function advanceLanternDiscovery() {
    const idx = world.lanternCount;
    world.lanternCount = Math.min(6, world.lanternCount + 1);
    if (idx < 6) {
      world.lanternAnimations[idx] = 1.6;
    }

    // Every 6 new weird discoveries -> GIANT RAINBOW PARADE CELEBRATION + New Sky Time of Day!
    if (world.lanternCount >= 6) {
      triggerRainbowCelebration();
    }
  }

  function triggerRainbowCelebration() {
    world.celebrationTimer = 3.2;
    world.cometX = -0.15;
    world.prevThemeIndex = world.themeIndex;
    world.themeIndex = (world.themeIndex + 1) % SKY_THEMES.length;
    world.themeBlend = 0;

    audio.playParadeFanfare();
    spawnRainbowBurst(world.sun.x, world.sun.y, 28);
    spawnInteractiveBubbles(world.width * 0.35, world.height * 0.55, 5, 1.1);
    spawnInteractiveBubbles(world.width * 0.65, world.height * 0.55, 5, 1.1);

    // Every resident joyfully sings in a quick celebratory cascade!
    const ordered = [...world.residents].sort((a, b) => a.paradeOrder - b.paradeOrder);
    ordered.forEach((res, i) => {
      setTimeout(() => {
        triggerResident(res, { emitBlob: false, volume: 0.72, isParade: true });
      }, 280 + i * 180);
    });

    // Reset lantern garland for the next discovery cycle after a brief celebration glow
    setTimeout(() => {
      world.lanternCount = 0;
      world.lanternAnimations = [0, 0, 0, 0, 0, 0];
    }, 2900);
  }

  // Magic Hat: Randomize every resident into hilarious weird sound mutations!
  function shuffleAllResidents() {
    world.magicHat.bounce = 1.0;
    world.magicHat.tilt = 0.45;
    audio.playShufflePoof();
    spawnRainbowBurst(world.magicHat.x, world.magicHat.y, 18);

    const sizes = ['normal', 'normal', 'big', 'tiny'];
    world.residents.forEach((res, i) => {
      const otherVoices = VOICE_IDS.filter((v) => v !== res.nativeVoice);
      const v1 = otherVoices[Math.floor(Math.random() * otherVoices.length)];
      const voices = [v1];
      if (Math.random() < 0.38) {
        const rest = VOICE_IDS.filter((v) => v !== v1);
        voices.push(rest[Math.floor(Math.random() * rest.length)]);
      }
      res.recipe = {
        voices,
        size: sizes[Math.floor(Math.random() * sizes.length)],
        wobble: Math.random() < 0.35,
      };

      setTimeout(() => {
        triggerResident(res, { emitBlob: false, volume: 0.75, isParade: true });
      }, 120 + i * 130);
    });
  }

  // Gentle Reset Bell: Restore all residents to native calm sounds, clear excess blobs, & gently land the Hill
  function resetWorldCalm() {
    world.resetBell.bounce = 1.0;
    world.resetBell.swing = 0.55;
    world.paradePlaying = false;
    world.paradeWaveX = -1;
    audio.playResetChime();

    world.blobs.forEach((b) => spawnParticles(b.x, b.y, b.recipe.voices[0], 4, 0.7));
    world.blobs = [];
    world.cosmicEffects = [];
    world.autoSwaps = [];

    if (world.hill) {
      world.hill.stage = 0;
      world.hill.energy = 0;
      world.hill.elapsedPlayTime = 0;
      world.hill.awakenedAtSec = null;
      world.hill.recipe = { voices: ['harp'], size: 'normal', wobble: false };
    }

    world.residents.forEach((res) => {
      res.recipe = {
        voices: [res.nativeVoice],
        size: 'normal',
        wobble: false,
      };
      res.jumpVel = 120;
      res.squashVel = 5;
      addShockwave(res.x, res.y, '#C5EEFF', res.radius * 1.6);
    });
  }

  function toggleParade() {
    world.paradePlaying = !world.paradePlaying;
    world.sun.bounce = 1.0;
    world.sun.spinVel = world.paradePlaying ? 4.8 : 0.45;

    if (world.paradePlaying) {
      world.paradeStep = 0;
      world.paradeTimer = 0.05;
      world.paradeWaveX = 0;
      audio.playWakeChime();
      spawnRainbowBurst(world.sun.x, world.sun.y, 16);
    } else {
      world.paradeWaveX = -1;
      audio.playPluck(0.5, true);
    }
  }

  // --- Hit Testing (Generous for 5-year-old fingers!) ---
  function getCanvasPos(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  }

  function findBubbleAt(x, y) {
    for (let i = world.bubbles.length - 1; i >= 0; i--) {
      const b = world.bubbles[i];
      if (dist(x, y, b.x, b.y) <= b.r * 1.45) return b;
    }
    return null;
  }

  function findBlobAt(x, y) {
    for (let i = world.blobs.length - 1; i >= 0; i--) {
      const b = world.blobs[i];
      if (b.dragging) continue;
      const sizeMult = b.recipe.size === 'big' ? 1.38 : b.recipe.size === 'tiny' ? 0.85 : 1.0;
      if (dist(x, y, b.x, b.y) <= b.radius * sizeMult * 1.65) return b;
    }
    return null;
  }

  function findResidentAt(x, y) {
    let best = null;
    let bestD = Infinity;
    world.residents.forEach((res) => {
      const hitR = res.radius * Math.max(1.0, res.sizeVisual) * 1.25;
      const d = dist(x, y, res.x, res.y - res.jumpY);
      if (d <= hitR && d < bestD) {
        best = res;
        bestD = d;
      }
    });
    return best;
  }

  function findModifierAt(x, y) {
    for (const mod of world.modifiers) {
      if (dist(x, y, mod.x, mod.y) <= mod.radius * 1.35) return mod;
    }
    return null;
  }

  function findSnapTargetForBlob(blob) {
    // 0. Check Giant Cosmic Sound-Titan when awake in the Cosmos!
    if (world.hill && world.hill.stage === 3 && world.hill.liftProgress > 0.5) {
      if (dist(blob.x, blob.y, world.hill.x, world.hill.y) <= world.hill.radius * 1.32) {
        return { kind: 'titan', target: world.hill, x: world.hill.x, y: world.hill.y };
      }
    }
    // 1. Check Modifier Contraptions
    for (const mod of world.modifiers) {
      if (dist(blob.x, blob.y, mod.x, mod.y) <= mod.radius * 1.48) {
        return { kind: 'modifier', target: mod, x: mod.x, y: mod.y };
      }
    }
    // 2. Check Other Floating Sound-Blobs (for Fusion!)
    for (const other of world.blobs) {
      if (other === blob || other.dragging) continue;
      const combined = new Set([...blob.recipe.voices, ...other.recipe.voices]);
      if (combined.size > 1 && dist(blob.x, blob.y, other.x, other.y) <= (blob.radius + other.radius) * 1.45) {
        return { kind: 'blob', target: other, x: other.x, y: other.y };
      }
    }
    // 3. Check Residents (generous magnetic drop zone!)
    let bestRes = null;
    let bestD = Infinity;
    for (const res of world.residents) {
      const d = dist(blob.x, blob.y, res.x, res.y);
      if (d <= res.radius * 1.55 && d < bestD) {
        bestRes = res;
        bestD = d;
      }
    }
    if (bestRes) {
      return { kind: 'resident', target: bestRes, x: bestRes.x, y: bestRes.y };
    }
    return null;
  }

  // --- Pointer Events (Multi-Touch Ready for iPad!) ---
  canvas.addEventListener('pointerdown', (evt) => {
    evt.preventDefault();
    audio.init();
    const { x, y } = getCanvasPos(evt);

    // First tap wakes the world!
    if (!world.started) {
      world.started = true;
      audio.playWakeChime();
      spawnRainbowBurst(world.wakeBell.x, world.wakeBell.y, 26);
      world.residents.forEach((res, i) => {
        setTimeout(() => {
          res.jumpVel = 150;
          res.squashVel = 6;
        }, 180 + i * 70);
      });
      return;
    }

    try {
      canvas.setPointerCapture(evt.pointerId);
    } catch (_) {}

    // 1. Top-bar toys (generous tap radii)
    if (dist(x, y, world.sun.x, world.sun.y) <= world.sun.radius * 1.38) {
      toggleParade();
      chargeHill(0.8, world.sun.x, world.sun.y);
      return;
    }
    if (dist(x, y, world.magicHat.x, world.magicHat.y) <= world.magicHat.radius * 1.45) {
      shuffleAllResidents();
      chargeHill(1.2, world.magicHat.x, world.magicHat.y);
      return;
    }
    if (dist(x, y, world.resetBell.x, world.resetBell.y) <= world.resetBell.radius * 1.45) {
      resetWorldCalm();
      return;
    }

    // 2. Grab an existing floating Sound-Blob (priority over floating bubbles so dragging never gets blocked!)
    const blob = findBlobAt(x, y);
    if (blob) {
      blob.dragging = true;
      blob.pointerId = evt.pointerId;
      blob.vx = 0;
      blob.vy = 0;
      blob.trail = [{ x, y }];
      audio.playGrab();
      world.pointers.set(evt.pointerId, {
        kind: 'blob',
        blob,
        startX: x,
        startY: y,
        moved: false,
      });
      return;
    }

    // 3. Poppable soap bubbles!
    const bubble = findBubbleAt(x, y);
    if (bubble) {
      popBubble(bubble);
      return;
    }

    // 4. Touch a Resident (tap to sing & pop blob, OR drag straight off to pluck blob!)
    const res = findResidentAt(x, y);
    if (res) {
      triggerResident(res, { emitBlob: false, volume: 1.0 });
      chargeHill(1.0, res.x, res.y);
      world.pointers.set(evt.pointerId, {
        kind: 'resident',
        resident: res,
        startX: x,
        startY: y,
        moved: false,
        pluckedBlob: null,
      });
      return;
    }

    // 4b. Tap Giant Cosmic Titan (when awake!) OR tickle Sleeping Hill Face (before awakening!)
    if (world.hill) {
      if (world.hill.stage === 3 && world.hill.liftProgress > 0.45) {
        if (dist(x, y, world.hill.x, world.hill.y) <= world.hill.radius * 1.25) {
          triggerCosmicTitan(true);
          return;
        }
      } else if (dist(x, y, world.hill.sleepX, world.hill.sleepY) <= world.unit * 0.13) {
        audio.playHillGiggle(1);
        world.hill.shake = 0.35;
        spawnRainbowBurst(world.hill.sleepX, world.hill.sleepY - 15, 10);
        chargeHill(1.2, x, y);
        return;
      }
    }

    // 5. Poke a Modifier Contraption directly -> playful preview!
    const mod = findModifierAt(x, y);
    if (mod) {
      mod.bounceVel = 8;
      mod.activeFlash = 0.85;
      audio.playModifier(mod.id);
      spawnRainbowBurst(mod.x, mod.y - mod.radius * 0.25, 10);
      chargeHill(0.7, mod.x, mod.y);
      return;
    }

    // 5b. Touching cascading Aurora Raindrops in Cosmos chimes them!
    for (let i = world.cosmicEffects.length - 1; i >= 0; i--) {
      const ef = world.cosmicEffects[i];
      if (ef.kind === 'auroraDrop' && dist(x, y, ef.x, ef.y) <= ef.size * 2.6) {
        audio.playPluck(ef.x / world.width, true);
        spawnParticles(ef.x, ef.y, 'rain', 5, 0.8);
        world.cosmicEffects.splice(i, 1);
        return;
      }
    }

    // 6. Tap empty hills or sky -> delightful ambient magic!
    chargeHill(0.55, x, y);
    if (y > world.height * 0.45) {
      audio.playPluck(x / world.width, false);
      spawnParticles(x, y, 'harp', 5, 0.7);
      world.grassTufts.forEach((tuft) => {
        if (dist(x, y, tuft.nx * world.width, tuft.ny * world.height) < 120) {
          tuft.wiggle = 1.0;
        }
      });
    } else {
      audio.playPluck(x / world.width, true);
      spawnRainbowBurst(x, y, 7);
    }
  });

  canvas.addEventListener('pointermove', (evt) => {
    const info = world.pointers.get(evt.pointerId);
    const { x, y } = getCanvasPos(evt);

    if (!info) {
      // Allow swiping a finger across bubbles to pop them effortlessly!
      if (evt.buttons > 0 || evt.pointerType === 'touch') {
        const bubble = findBubbleAt(x, y);
        if (bubble) popBubble(bubble);
      }
      return;
    }

    evt.preventDefault();
    const moveDist = dist(x, y, info.startX, info.startY);
    if (moveDist > 12) info.moved = true;

    // If dragging off a Resident -> instantly pluck out its living Sound-Blob!
    if (info.kind === 'resident' && info.moved && !info.pluckedBlob) {
      const res = info.resident;
      const newBlob = spawnSoundBlob(x, y, res.recipe, res.id);
      newBlob.dragging = true;
      newBlob.pointerId = evt.pointerId;
      newBlob.spawnScale = 0.9;
      newBlob.trail = [{ x, y }];
      info.pluckedBlob = newBlob;
      info.kind = 'blob';
      info.blob = newBlob;
      world.hasDraggedOnce = true;
      audio.playGrab();
    }

    if (info.kind === 'blob' && info.blob) {
      const blob = info.blob;
      blob.x = x;
      blob.y = y;
      world.hasDraggedOnce = true;

      blob.trail.push({ x, y });
      if (blob.trail.length > 14) blob.trail.shift();

      blob.snapTarget = findSnapTargetForBlob(blob);

      // LIVE dunking through a Modifier Contraption while dragging!
      if (blob.snapTarget && blob.snapTarget.kind === 'modifier') {
        const mod = blob.snapTarget.target;
        const onCooldown = blob.lastModifierId === mod.id && blob.modifierCooldown > 0;
        if (!onCooldown && dist(blob.x, blob.y, mod.x, mod.y) <= mod.radius * 0.96) {
          applyModifierToBlob(mod, blob, false);
        }
      }
    }
  });

  function handlePointerEnd(evt) {
    const info = world.pointers.get(evt.pointerId);
    if (!info) return;
    world.pointers.delete(evt.pointerId);

    if (info.kind === 'resident' && !info.moved) {
      // Clean tap on a resident -> pop out a cute bobbing Sound-Blob beside it!
      const res = info.resident;
      const angle = res.y < world.height * 0.38 ? Math.PI * 0.42 + (Math.random() - 0.5) * 0.5 : -Math.PI * 0.5 + (Math.random() - 0.5) * 0.85;
      const distOut = res.radius * 1.18;
      const bx = Math.max(55, Math.min(world.width - 55, res.x + Math.cos(angle) * distOut));
      const by = Math.max(95, Math.min(world.height * 0.74, res.y + Math.sin(angle) * distOut));
      spawnSoundBlob(res.x, res.y, res.recipe, res.id, (bx - res.x) * 3.8, (by - res.y) * 3.8);
      return;
    }

    if (info.kind === 'blob' && info.blob) {
      const blob = info.blob;
      blob.dragging = false;
      blob.pointerId = null;

      if (!info.moved) {
        // Quick tap on a floating Sound-Blob -> it jumps and sings its sound!
        blob.vy = -120;
        blob.spawnScale = 0.78;
        audio.playRecipe(blob.recipe, 4, 0.9);
        spawnParticles(blob.x, blob.y, blob.recipe.voices[0], 6, 0.8);
        blob.snapTarget = null;
        return;
      }

      const snap = findSnapTargetForBlob(blob);
      blob.snapTarget = null;

      if (snap && snap.kind === 'titan') {
        feedBlobToTitan(blob);
      } else if (snap && snap.kind === 'resident') {
        feedBlobToResident(blob, snap.target);
      } else if (snap && snap.kind === 'blob') {
        fuseBlobs(blob, snap.target);
      } else if (snap && snap.kind === 'modifier') {
        const onCooldown = blob.lastModifierId === snap.target.id && blob.modifierCooldown > 0;
        if (!onCooldown) {
          applyModifierToBlob(snap.target, blob, true);
        } else {
          // Already dunked moments ago -> gently hop up from the contraption!
          blob.vy = -240;
          blob.vx = (Math.random() - 0.5) * 80;
        }
      } else {
        // Dropped in open air -> floats happily with a tiny sound chime!
        blob.vx = (Math.random() - 0.5) * 28;
        blob.vy = -35;
        audio.playRecipe(blob.recipe, 3, 0.55);
      }
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  function popBubble(bubble) {
    const idx = world.bubbles.indexOf(bubble);
    if (idx < 0) return;
    world.bubbles.splice(idx, 1);
    bubblePopCount++;
    audio.playBubblePop(bubblePopCount);
    addShockwave(bubble.x, bubble.y, '#FFFFFF', bubble.r * 2.1);
    spawnParticles(bubble.x, bubble.y, 'bloop', 6, 0.75);
    chargeHill(0.55, bubble.x, bubble.y);
  }

  // --- Simulation Update Loop ---
  let lastTime = performance.now();

  function update(dt) {
    world.time += dt;

    if (world.started && world.curtainProgress < 1) {
      world.curtainProgress = Math.min(1, world.curtainProgress + dt * 2.4);
    }

    if (world.themeBlend < 1) {
      world.themeBlend = Math.min(1, world.themeBlend + dt * 0.55);
    }

    // Track gentle idle hint timer if the child has a floating blob but hasn't dragged yet
    if (world.started && !world.hasDraggedOnce && world.blobs.length > 0) {
      world.idleHintTimer += dt;
    } else {
      world.idleHintTimer = 0;
    }

    // Top-bar toy spring updates
    world.sun.angle += world.sun.spinVel * dt;
    world.sun.spinVel += ((world.paradePlaying ? 2.6 : 0.35) - world.sun.spinVel) * dt * 3;
    world.sun.bounce = Math.max(0, world.sun.bounce - dt * 3.5);

    world.magicHat.bounce = Math.max(0, world.magicHat.bounce - dt * 3.5);
    world.magicHat.tilt *= Math.pow(0.05, dt);

    world.resetBell.bounce = Math.max(0, world.resetBell.bounce - dt * 3.5);
    world.resetBell.swing = Math.sin(world.time * 16) * Math.max(0, world.resetBell.bounce) * 0.42;

    for (let i = 0; i < 6; i++) {
      if (world.lanternAnimations[i] > 0) {
        world.lanternAnimations[i] = Math.max(0, world.lanternAnimations[i] - dt * 2.4);
      }
    }

    // Rainbow Parade Celebration Comet
    if (world.celebrationTimer > 0) {
      world.celebrationTimer = Math.max(0, world.celebrationTimer - dt);
      world.cometX += dt * 0.45;
      if (Math.random() < 0.45) {
        spawnRainbowBurst(world.cometX * world.width, world.height * 0.22, 2);
      }
    }

    // Parade Conductor Groove Sequencer!
    if (world.paradePlaying) {
      world.paradeTimer -= dt;
      world.paradeWaveX = (world.paradeWaveX + dt * 0.38) % 1.18;
      if (world.paradeTimer <= 0) {
        const beatSec = 0.52;
        world.paradeTimer += beatSec;
        audio.playBeatPulse(world.paradeStep);

        const ordered = [...world.residents].sort((a, b) => a.paradeOrder - b.paradeOrder);
        const res = ordered[world.paradeStep % ordered.length];
        if (res) {
          triggerResident(res, { emitBlob: false, volume: 0.85, isParade: true });
        }
        world.paradeStep++;
      }
    }

    // Find any currently dragged blob so Residents can look eagerly at it!
    const draggedBlobs = world.blobs.filter((b) => b.dragging);
    const primaryDragged = draggedBlobs[0] || null;

    // Update Residents (spring physics, blinking, eye-tracking, hover glow)
    world.residents.forEach((res) => {
      // Squash-and-stretch spring
      const k = 150;
      const damp = 9.5;
      res.squashVel += (-k * res.squash - damp * res.squashVel) * dt;
      res.squash += res.squashVel * dt;

      // Jump gravity
      if (res.jumpY > 0 || res.jumpVel !== 0) {
        res.jumpY += res.jumpVel * dt;
        res.jumpVel -= 980 * dt;
        if (res.jumpY < 0) {
          res.jumpY = 0;
          if (Math.abs(res.jumpVel) > 60) {
            res.squashVel -= 4.5;
          }
          res.jumpVel = 0;
        }
      }

      // Tilt spring
      res.tiltVel += (-90 * res.tilt - 8 * res.tiltVel) * dt;
      res.tilt += res.tiltVel * dt;

      // Singing timer
      if (res.singTimer > 0) {
        res.singTimer = Math.max(0, res.singTimer - dt);
      }
      res.paradeGlow = Math.max(0, res.paradeGlow - dt * 1.8);

      // Smooth visual morph toward target size & wobble
      const targetSize = res.recipe.size === 'big' ? 1.28 : res.recipe.size === 'tiny' ? 0.74 : 1.0;
      res.sizeVisual += (targetSize - res.sizeVisual) * Math.min(1, dt * 8);
      const targetWobble = res.recipe.wobble ? 1.0 : 0.0;
      res.wobbleVisual += (targetWobble - res.wobbleVisual) * Math.min(1, dt * 8);

      // Blinking
      res.blinkTimer -= dt;
      if (res.blinkTimer <= 0) {
        res.blinking = 0.14;
        res.blinkTimer = 2.4 + Math.random() * 3.8;
      }
      if (res.blinking > 0) res.blinking -= dt;

      // Eye tracking & hungry mouth anticipation when a Sound-Blob is dragged nearby!
      let hovered = false;
      draggedBlobs.forEach((b) => {
        if (b.snapTarget && b.snapTarget.kind === 'resident' && b.snapTarget.target === res) {
          hovered = true;
        }
      });

      const targetHover = hovered ? 1 : 0;
      res.hoverGlow += (targetHover - res.hoverGlow) * Math.min(1, dt * 12);
      const targetMouth = hovered ? 0.85 : 0;
      res.mouthOpen += (targetMouth - res.mouthOpen) * Math.min(1, dt * 12);

      if (primaryDragged) {
        const dx = primaryDragged.x - res.x;
        const dy = primaryDragged.y - res.y;
        const len = Math.hypot(dx, dy) || 1;
        res.lookX += (dx / len - res.lookX) * Math.min(1, dt * 10);
        res.lookY += (dy / len - res.lookY) * Math.min(1, dt * 10);
      } else {
        res.lookX += (0 - res.lookX) * Math.min(1, dt * 4);
        res.lookY += (0 - res.lookY) * Math.min(1, dt * 4);
      }
    });

    // Update Modifiers
    world.modifiers.forEach((mod) => {
      mod.bounceVel += (-140 * mod.bounce - 9 * mod.bounceVel) * dt;
      mod.bounce += mod.bounceVel * dt;
      mod.activeFlash = Math.max(0, mod.activeFlash - dt * 2.2);

      let hovered = false;
      draggedBlobs.forEach((b) => {
        if (b.snapTarget && b.snapTarget.kind === 'modifier' && b.snapTarget.target === mod) {
          hovered = true;
        }
      });
      mod.hoverGlow += ((hovered ? 1 : 0) - mod.hoverGlow) * Math.min(1, dt * 12);
    });

    // Update Floating Sound-Blobs
    world.blobs.forEach((blob) => {
      blob.spawnScale += (1 - blob.spawnScale) * Math.min(1, dt * 10);
      if (blob.modifierCooldown > 0) blob.modifierCooldown -= dt;

      if (!blob.dragging) {
        blob.x += blob.vx * dt;
        blob.y += blob.vy * dt;
        blob.vx *= Math.pow(0.06, dt);
        blob.vy *= Math.pow(0.06, dt);

        // Gentle soft repulsion between idle blobs so they never stack invisibly
        world.blobs.forEach((other) => {
          if (other === blob || other.dragging) return;
          const dx = blob.x - other.x;
          const dy = blob.y - other.y;
          const d = Math.hypot(dx, dy);
          const minD = (blob.radius + other.radius) * 1.15;
          if (d > 0.1 && d < minD) {
            const push = (minD - d) * 3.5 * dt;
            blob.x += (dx / d) * push;
            blob.y += (dy / d) * push;
          }
        });

        // Soft screen padding
        const padX = blob.radius * 1.3;
        const topPad = world.sun.y + world.sun.radius * 1.4;
        const botPad = world.height * 0.76;
        if (blob.x < padX) { blob.x = padX; blob.vx = Math.abs(blob.vx) * 0.4; }
        if (blob.x > world.width - padX) { blob.x = world.width - padX; blob.vx = -Math.abs(blob.vx) * 0.4; }
        if (blob.y < topPad) { blob.y = topPad; blob.vy = Math.abs(blob.vy) * 0.4; }
        if (blob.y > botPad) { blob.y = botPad; blob.vy = -Math.abs(blob.vy) * 0.4; }

        if (blob.trail.length > 0) blob.trail.shift();
      }
    });

    // Update Interactive Soap Bubbles
    for (let i = world.bubbles.length - 1; i >= 0; i--) {
      const b = world.bubbles[i];
      b.life -= dt;
      b.x += (b.vx + Math.sin(world.time * 2.2 + b.phase) * 26) * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.y < -b.r * 2) {
        world.bubbles.splice(i, 1);
      }
    }

    // Update Particles
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.life <= 0) {
        world.particles.splice(i, 1);
      }
    }

    // Update Shockwaves
    for (let i = world.shockwaves.length - 1; i >= 0; i--) {
      const sw = world.shockwaves[i];
      sw.life -= dt * 2.4;
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8);
      if (sw.life <= 0) {
        world.shockwaves.splice(i, 1);
      }
    }

    // Grass wiggle decay
    world.grassTufts.forEach((tuft) => {
      if (tuft.wiggle > 0) tuft.wiggle = Math.max(0, tuft.wiggle - dt * 2.2);
    });

    // --- Update Giant Sleeping Hill & Cosmic Sound-Titan ---
    const hill = world.hill;
    if (hill) {
      if (world.started && hill.stage < 3) {
        hill.elapsedPlayTime += dt;
        // Gentle music-breeze guarantees awakening well within 60s (~37.7s even with 0 taps; ~15-28s with play!)
        chargeHill(dt * 0.265);
      }

      const targetLift = hill.stage >= 3 ? 1 : 0;
      hill.liftProgress += (targetLift - hill.liftProgress) * Math.min(1, dt * (targetLift > 0 ? 1.85 : 3.2));
      if (Math.abs(targetLift - hill.liftProgress) < 0.002) hill.liftProgress = targetLift;

      // Smoothly glide Titan and Residents between ground and Cosmic positions!
      hill.x = hill.sleepX + (hill.cosmosX - hill.sleepX) * hill.liftProgress;
      hill.y = hill.sleepY + (hill.cosmosY - hill.sleepY) * hill.liftProgress;
      world.residents.forEach((res) => {
        if (res.groundX !== undefined) {
          res.x = res.groundX + (res.cosmicX - res.groundX) * hill.liftProgress;
          res.y = res.groundY + (res.cosmicY - res.groundY) * hill.liftProgress;
        }
      });

      hill.shake = Math.max(0, hill.shake - dt * 1.4);
      for (let i = 0; i < 3; i++) {
        if (hill.budAnims[i] > 0) hill.budAnims[i] = Math.max(0, hill.budAnims[i] - dt * 2.2);
      }

      // Titan spring physics, eye-tracking, blinking, and magnetic mouth anticipation
      hill.squashVel += (-130 * hill.squash - 8.5 * hill.squashVel) * dt;
      hill.squash += hill.squashVel * dt;
      if (hill.singTimer > 0) hill.singTimer = Math.max(0, hill.singTimer - dt);

      hill.blinkTimer -= dt;
      if (hill.blinkTimer <= 0) {
        hill.blinking = 0.14;
        hill.blinkTimer = 2.6 + Math.random() * 3.4;
      }
      if (hill.blinking > 0) hill.blinking -= dt;

      let titanHovered = false;
      draggedBlobs.forEach((b) => {
        if (b.snapTarget && b.snapTarget.kind === 'titan') titanHovered = true;
      });
      hill.hoverGlow += ((titanHovered ? 1 : 0) - hill.hoverGlow) * Math.min(1, dt * 10);
      hill.mouthOpen += ((titanHovered ? 0.95 : 0) - hill.mouthOpen) * Math.min(1, dt * 10);

      if (primaryDragged) {
        const dx = primaryDragged.x - hill.x;
        const dy = primaryDragged.y - hill.y;
        const len = Math.hypot(dx, dy) || 1;
        hill.lookX += (dx / len - hill.lookX) * Math.min(1, dt * 10);
        hill.lookY += (dy / len - hill.lookY) * Math.min(1, dt * 10);
      } else {
        hill.lookX += (0 - hill.lookX) * Math.min(1, dt * 4);
        hill.lookY += (0 - hill.lookY) * Math.min(1, dt * 4);
      }
    }

    // Update flying Energy Sparks toward the Sleeping Hill
    for (let i = world.energySparks.length - 1; i >= 0; i--) {
      const sp = world.energySparks[i];
      sp.t += dt / sp.dur;
      const p = Math.min(1, sp.t);
      const inv = 1 - p;
      const mx = (sp.sx + sp.tx) * 0.5;
      const my = Math.min(sp.sy, sp.ty) - 90;
      sp.x = inv * inv * sp.sx + 2 * inv * p * mx + p * p * sp.tx;
      sp.y = inv * inv * sp.sy + 2 * inv * p * my + p * p * sp.ty;
      if (sp.t >= 1) {
        world.energySparks.splice(i, 1);
      }
    }

    // Update playful Auto-Swap Demo Sound-Blobs (Stages 1 & 2)
    for (let i = world.autoSwaps.length - 1; i >= 0; i--) {
      const sw = world.autoSwaps[i];
      sw.t += dt / sw.dur;
      const p = Math.min(1, sw.t);
      const inv = 1 - p;
      sw.x = inv * inv * sw.sx + 2 * inv * p * sw.mx + p * p * sw.tx;
      sw.y = inv * inv * sw.sy + 2 * inv * p * sw.my + p * p * sw.ty;
      if (sw.t >= 1) {
        const dst = sw.target;
        dst.recipe = cloneRecipe(sw.recipe);
        dst.squashVel = -9;
        dst.jumpVel = 220;
        audio.playFeed();
        spawnRainbowBurst(dst.x, dst.y, 14);
        setTimeout(() => triggerResident(dst, { emitBlob: false, volume: 0.9 }), 140);
        world.autoSwaps.splice(i, 1);
      }
    }

    // Update Cosmic Universe Weather effects
    for (let i = world.cosmicEffects.length - 1; i >= 0; i--) {
      const ef = world.cosmicEffects[i];
      ef.life -= dt;
      ef.x += ef.vx * dt;
      ef.y += ef.vy * dt;
      ef.rot += ef.vrot * dt;
      if (ef.growSpeed) ef.size += ef.growSpeed * dt;
      if (ef.life <= 0) {
        world.cosmicEffects.splice(i, 1);
      }
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    renderer.render(world);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  // Expose light debug hook for verification
  window.__SoundSwapWorld = world;
})();

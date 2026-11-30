(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});
  const U = ED.Utils;
  const WORLD_W = ED.WORLD_W;
  const WORLD_H = ED.WORLD_H;

  // Exact hero egg slots matching assets/m05.jpg composition!
  const EGG_SLOTS = [
    { x: 404, y: 472, rx: 110, ry: 144, tilt: -0.11, initialPalette: 'lavender', z: 0 },
    { x: 766, y: 482, rx: 108, ry: 142, tilt: 0.11, initialPalette: 'peach', z: 0 },
    { x: 586, y: 534, rx: 114, ry: 150, tilt: 0.01, initialPalette: 'mint', z: 1 },
  ];

  // Cozy perches right along the nest rim & sunny clearing so the growing dragon family is front-and-center!
  const BABY_SPOTS = [
    { x: 645, y: 725 }, { x: 485, y: 735 }, { x: 825, y: 735 },
    { x: 325, y: 745 }, { x: 955, y: 765 }, { x: 565, y: 785 },
    { x: 745, y: 785 }, { x: 405, y: 795 }, { x: 235, y: 720 },
    { x: 1030, y: 715 }, { x: 875, y: 805 }, { x: 655, y: 815 },
  ];

  class GameWorld {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Viewport transform (world -> screen)
      this.viewScale = 1;
      this.viewOffsetX = 0;
      this.viewOffsetY = 0;
      this.screenW = 1440;
      this.screenH = 960;

      // Core subsystems
      this.env = new ED.Environment();
      this.eggs = [];
      this.pendingRefills = []; // { slotIndex, timer, mode }
      this.babies = [];
      this.particles = []; // sparkles, bubbles, petals, motes, dandelion
      this.fingerTrail = [];

      // Guardian Dragon (right side of nest, exact match to assets/m05.jpg!)
      const guardianDna = {
        seed: 555,
        paletteId: 'butter',
        palette: ED.Genetics.DRAGON_PALETTES.butter,
        pattern: 'speckles',
        hornStyle: 'ridge',
        wingStyle: 'scalloped',
        tailStyle: 'spade',
        breathType: 'sparkles',
        personality: 'cuddly',
        chubby: 1.0,
        wingScale: 1.08,
        voicePitch: 0.85,
      };
      this.guardian = new ED.Dragon({
        isGuardian: true,
        dna: guardianDna,
        x: 1092,
        y: 642,
        scale: 1.56,
        facing: -1,
      });

      // Spawn the initial 3 iconic eggs!
      for (let i = 0; i < EGG_SLOTS.length; i++) {
        const slot = EGG_SLOTS[i];
        const spec = ED.Genetics.createEggSpec(slot.initialPalette, 1001 + i * 733);
        const egg = new ED.DragonEgg(i, slot.x, slot.y, slot.rx, slot.ry, slot.tilt, spec, 'instant');
        this.eggs.push(egg);
      }

      // Gaze & interaction state
      this.lookFocusX = 590;
      this.lookFocusY = 490;
      this.pointer = {
        active: false,
        id: null,
        downX: 0,
        downY: 0,
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        movedDist: 0,
        downTime: 0,
        dragFeather: null,
        dragBaby: null,
        carryingBaby: false,
        targetKind: null, // 'egg' | 'guardian' | 'baby' | 'feather' | 'bg'
        targetRef: null,
      };

      // Timing & counters
      this.time = 0;
      this.frameCount = 0;
      this.totalHatched = 0;
      this.harmonyCooldown = 26;
      this.lastTimestamp = performance.now();

      this._resize();
      this._bindEvents();
      this._exposeDebug();
    }

    get butterflies() {
      return this.env.butterflies;
    }

    _resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.screenW = Math.max(320, rect.width);
      this.screenH = Math.max(240, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.screenW * this.dpr);
      this.canvas.height = Math.round(this.screenH * this.dpr);

      // Cover viewport while guaranteeing safe core region (1260 x 840) stays visible!
      const scaleCover = Math.max(this.screenW / WORLD_W, this.screenH / WORLD_H);
      const scaleSafe = Math.min(this.screenW / 1280, this.screenH / 840);
      this.viewScale = Math.min(scaleCover, scaleSafe * 1.06);
      this.viewOffsetX = (this.screenW - WORLD_W * this.viewScale) * 0.5;
      this.viewOffsetY = (this.screenH - WORLD_H * this.viewScale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.viewOffsetX) / this.viewScale,
        y: (sy - this.viewOffsetY) / this.viewScale,
      };
    }

    worldToScreen(wx, wy) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: rect.left + wx * this.viewScale + this.viewOffsetX,
        y: rect.top + wy * this.viewScale + this.viewOffsetY,
      };
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this._resize(), 120));

      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      c.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', (e) => this._onPointerUp(e));

      const audioBtn = document.getElementById('audio-btn');
      if (audioBtn) {
        audioBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const muted = ED.Audio.toggleMute();
          audioBtn.classList.toggle('muted', muted);
        });
      }
    }

    _findEggAt(wx, wy, margin) {
      // Check front-most egg (slot z=1) first!
      const sorted = this.eggs.slice().sort((a, b) => EGG_SLOTS[b.slotIndex].z - EGG_SLOTS[a.slotIndex].z);
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].hitTest(wx, wy, margin)) return sorted[i];
      }
      return null;
    }

    _findBabyAt(wx, wy, margin) {
      for (let i = this.babies.length - 1; i >= 0; i--) {
        if (this.babies[i].hitTest(wx, wy, margin)) return this.babies[i];
      }
      return null;
    }

    _onPointerDown(e) {
      e.preventDefault();
      ED.Audio.unlock();
      if (this.pointer.active && this.pointer.id !== e.pointerId) return;

      const pt = this.screenToWorld(e.clientX, e.clientY);
      const p = this.pointer;
      p.active = true;
      p.id = e.pointerId;
      p.downX = pt.x;
      p.downY = pt.y;
      p.x = pt.x;
      p.y = pt.y;
      p.prevX = pt.x;
      p.prevY = pt.y;
      p.movedDist = 0;
      p.downTime = performance.now();
      p.dragFeather = null;
      p.dragBaby = null;
      p.carryingBaby = false;
      p.targetKind = 'bg';
      p.targetRef = null;

      this.lookFocusX = pt.x;
      this.lookFocusY = pt.y;

      // Priority hit testing (generous touch areas for a 5-year-old)
      const looseFeather = this.env.hitTestLooseFeather(pt.x, pt.y);
      if (looseFeather) {
        p.targetKind = 'feather';
        p.targetRef = looseFeather;
        p.dragFeather = looseFeather;
        looseFeather.dragging = true;
        ED.Audio.playFeatherTuck();
        return;
      }

      const baby = this._findBabyAt(pt.x, pt.y, 16);
      if (baby) {
        p.targetKind = 'baby';
        p.targetRef = baby;
        p.dragBaby = baby;
        return;
      }

      const egg = this._findEggAt(pt.x, pt.y, 24);
      if (egg) {
        p.targetKind = 'egg';
        p.targetRef = egg;
        // Immediate tactile warm touch feedback even before drag/release!
        if (egg.state === 'incubating' && egg.arrivalT >= 0.85) {
          egg.wobbleVel += (pt.x >= egg.x ? -1 : 1) * 1.4;
          egg.addWarmth(0.025, this);
        }
        return;
      }

      if (this.guardian.hitTest(pt.x, pt.y, 18)) {
        p.targetKind = 'guardian';
        p.targetRef = this.guardian;
        return;
      }

      // Check butterflies or shell pots
      if (this.env.pokeButterfly(pt.x, pt.y, this)) return;

      for (let i = 0; i < this.env.shellPots.length; i++) {
        const pot = this.env.shellPots[i];
        if (U.dist(pt.x, pt.y, pot.x, pot.y) < 55) {
          pot.moisture = Math.min(1, pot.moisture + 0.55);
          pot.bloom = Math.min(1, pot.bloom + 0.14);
          ED.Audio.playBloom();
          for (let k = 0; k < 6; k++) {
            this.spawnSparkle(pot.x + U.randRange(-26, 26), pot.y - 18 + U.randRange(-22, 10), pot.palette.flowerColor, U.randRange(4, 8));
          }
          return;
        }
      }

      // Gentle joyful sparkle burst even on background touch
      for (let i = 0; i < 5; i++) {
        this.spawnSparkle(pt.x + U.randRange(-20, 20), pt.y + U.randRange(-20, 20), '#fff2cc', U.randRange(3.5, 7.5));
      }
      ED.Audio.playButterflyChime();
    }

    _onPointerMove(e) {
      const pt = this.screenToWorld(e.clientX, e.clientY);
      this.lookFocusX = pt.x;
      this.lookFocusY = pt.y;

      const p = this.pointer;
      if (!p.active || p.id !== e.pointerId) return;
      e.preventDefault();

      const dx = pt.x - p.x;
      const dy = pt.y - p.y;
      const stepDist = Math.sqrt(dx * dx + dy * dy);
      p.prevX = p.x;
      p.prevY = p.y;
      p.x = pt.x;
      p.y = pt.y;
      p.movedDist += stepDist;

      // Soft warm ribbon trail behind dragging finger
      if (stepDist > 2) {
        this.fingerTrail.push({
          x: pt.x,
          y: pt.y,
          life: 0.45,
          maxLife: 0.45,
          r: U.clamp(6 + stepDist * 0.2, 6, 15),
        });
        if (this.fingerTrail.length > 26) this.fingerTrail.shift();
      }

      // 1. Dragging a loose feather onto an egg!
      if (p.dragFeather) {
        p.dragFeather.x = pt.x - Math.cos(p.dragFeather.angle) * p.dragFeather.length * 0.45;
        p.dragFeather.y = pt.y - Math.sin(p.dragFeather.angle) * p.dragFeather.length * 0.45;
        if (Math.random() < 0.35) {
          this.spawnSparkle(pt.x + U.randRange(-16, 16), pt.y + U.randRange(-16, 16), '#fff4d8', U.randRange(3, 6.5));
        }
        return;
      }

      // 2. Petting or lifting & carrying a baby dragon!
      if (p.dragBaby) {
        const b = p.dragBaby;
        const distFromStart = U.dist(pt.x, pt.y, p.downX, p.downY);
        if (!p.carryingBaby && distFromStart > 48) {
          p.carryingBaby = true;
          b.isCarried = true;
          b.setEmotion('curious', 2.0);
          ED.Audio.playDragonVoice('curious', b.dna.voicePitch);
        }
        if (p.carryingBaby) {
          b.x = U.lerp(b.x, pt.x, 0.38);
          b.y = U.lerp(b.y, pt.y + 28, 0.38);
          b.hopY = 24;
        } else if (stepDist > 3) {
          b.onPet(this, stepDist);
        }
        return;
      }

      // 3. Rubbing across ANY egg (even gentle slow rubs or drags starting outside the egg!)
      const eggUnder = this._findEggAt(pt.x, pt.y, 24);
      if (eggUnder && stepDist > 0.8) {
        eggUnder.applyRub(pt.x, pt.y, stepDist, this);
        // Guardian watches joyfully when you warm an egg!
        if (this.guardian.emotion === 'happy' || this.guardian.emotion === 'worried') {
          this.guardian.setEmotion('proud', 2.6);
        }
        if (Math.random() < 0.5) {
          this.spawnSparkle(
            pt.x + U.randRange(-22, 22),
            pt.y + U.randRange(-22, 22),
            '#ffebb8',
            U.randRange(4.0, 9.0)
          );
        }
        return;
      }

      // 4. Petting the Guardian Dragon!
      if (this.guardian.hitTest(pt.x, pt.y, 14) && stepDist > 1.5) {
        this.guardian.onPet(this, stepDist);
        return;
      }

      // 5. Brushing past a butterfly!
      if (stepDist > 4) {
        this.env.pokeButterfly(pt.x, pt.y, this);
      }
    }

    _onPointerUp(e) {
      const p = this.pointer;
      if (!p.active || p.id !== e.pointerId) return;
      p.active = false;
      p.id = null;

      const elapsed = performance.now() - p.downTime;
      const isTap = p.movedDist < 38 && elapsed < 900;

      // 1. Released dragged feather
      if (p.dragFeather) {
        const f = p.dragFeather;
        f.dragging = false;
        const dropEgg = this._findEggAt(p.x, p.y, 34);
        if (dropEgg && dropEgg.state === 'incubating') {
          dropEgg.tuckFeather(f.palette, this);
          // Respawn feather softly at its home spot
          f.x = f.homeX;
          f.y = f.homeY;
          f.respawnAlpha = 0.05;
          for (let i = 0; i < 10; i++) {
            this.spawnSparkle(dropEgg.x + U.randRange(-50, 50), dropEgg.y + U.randRange(-30, 50), '#fff3d4', U.randRange(4, 9));
          }
        }
        p.dragFeather = null;
        return;
      }

      // 2. Released baby dragon
      if (p.dragBaby) {
        const b = p.dragBaby;
        if (p.carryingBaby) {
          b.isCarried = false;
          b.hopY = 0;
          b.y = U.clamp(b.y, 560, 865);
          b.x = U.clamp(b.x, 120, 1320);

          // Check if dropped near an egg -> cuddle & warm it!
          const nearEgg = this._findEggAt(p.x, p.y, 70);
          if (nearEgg && nearEgg.state === 'incubating') {
            b.aiState = 'cuddle_egg';
            b.cuddleEgg = nearEgg;
            b.targetX = U.clamp(nearEgg.homeX + (b.x < nearEgg.homeX ? -45 : 45), 220, 960);
            b.targetY = 748;
            b.aiTimer = 8.0;
            b.setEmotion('purr', 4.5);
            nearEgg.addWarmth(0.06, this);
            ED.Audio.playDragonVoice('purr', b.dna.voicePitch);
          } else {
            // Check if dropped near another baby -> instant nose-boop!
            const buddy = this.babies.find((o) => o !== b && U.dist(o.x, o.y, b.x, b.y) < 120);
            if (buddy) {
              b.aiState = 'nuzzle';
              b.partnerDragon = buddy;
              b.targetX = buddy.x + (b.x < buddy.x ? -62 : 62);
              b.targetY = buddy.y;
              b.aiTimer = 3.0;
            } else {
              b.targetX = b.x;
              b.targetY = b.y;
              b.setEmotion('joy', 2.4);
              b.hopVy = -160;
              ED.Audio.playDragonVoice('joy', b.dna.voicePitch);
            }
          }
        } else if (isTap) {
          b.onTap(this);
        }
        p.dragBaby = null;
        p.carryingBaby = false;
        return;
      }

      // 3. Tap on Egg or Guardian Dragon
      if (isTap) {
        if (p.targetKind === 'egg' && p.targetRef) {
          p.targetRef.applyTap(p.x, p.y, this);
          if (this.guardian.emotion !== 'surprised' && this.guardian.emotion !== 'joy') {
            this.guardian.setEmotion('curious', 2.4);
          }
        } else if (p.targetKind === 'guardian') {
          this.guardian.onTap(this);
        }
      }
    }

    // Callbacks from Egg / Dragon / Environment
    spawnShellShard(wx, wy, palette) {
      this.env.spawnShellShard(wx, wy, palette);
    }

    onEggDropletFall(wx, wy, kind, flowerColor) {
      this.env.addLiquidSplash(wx, wy, kind, flowerColor);
      ED.Audio.playDroplet(kind === 'warmth' ? 1.2 : 0.95);
    }

    // Guardian reacts with unmistakable Surprise when any egg cracks!
    onEggCrack(egg, stage) {
      this.lookFocusX = egg.x;
      this.lookFocusY = egg.y;
      this.guardian.setEmotion('surprised', 2.8);
      this.guardian.hopVy = -195 - stage * 18;
      ED.Audio.playDragonVoice('curious', 0.92);
      for (let i = 0; i < 8; i++) {
        this.spawnSparkle(
          this.guardian.x + U.randRange(-85, 85),
          this.guardian.y - 135 + U.randRange(-55, 35),
          '#fff3b8',
          U.randRange(5, 11)
        );
      }
      // Existing babies perk up excitedly too!
      this.babies.forEach((b) => {
        b.facing = egg.x >= b.x ? 1 : -1;
        b.setEmotion('surprised', 2.2);
        b.hopVy = -145;
      });
    }

    onEggStartHatching(egg) {
      this.guardian.setEmotion('surprised', 3.4);
      this.guardian.hopVy = -230;
      ED.Audio.playDragonVoice('proud', 0.95);
      this.lookFocusX = egg.x;
      this.lookFocusY = egg.y;
      // Nearby babies turn excitedly toward the hatching egg!
      this.babies.forEach((b) => {
        b.facing = egg.x >= b.x ? 1 : -1;
        b.setEmotion('surprised', 3.2);
        b.hopVy = -180;
      });
    }

    onEggHatched(egg) {
      this.totalHatched += 1;
      const dna = ED.Genetics.computeDragonDNA(egg);
      const spot = this.pickBabySpot();
      const baby = new ED.Dragon({
        isGuardian: false,
        dna,
        x: egg.x,
        y: egg.y + 46,
        scale: 0.78 + (dna.chubby - 1) * 0.25,
        facing: egg.x < 600 ? 1 : -1,
      });
      baby.targetX = spot.x;
      baby.targetY = spot.y;
      baby.hopVy = -300;
      baby.setEmotion('joy', 5.0);
      baby.aiTimer = 3.6;
      this.babies.push(baby);

      // Add permanent cracked eggshell planter pot!
      this.env.addShellPot(egg.spec.palette, this.totalHatched);

      // Guardian leaps in overflowing JOY & spreads wings wide!
      this.guardian.setEmotion('joy', 5.8);
      this.guardian.hopVy = -260;
      this.guardian.tailWag = 1.6;
      this.guardian.emitBreath(this);

      // All older siblings jump happily to welcome the newborn!
      this.babies.forEach((b) => {
        if (b !== baby) {
          b.setEmotion('joy', 3.8);
          b.hopVy = -205;
        }
      });

      // Celebratory non-fire sparkle + petal burst!
      for (let i = 0; i < 28; i++) {
        this.spawnSparkle(
          egg.x + U.randRange(-85, 85),
          egg.y + U.randRange(-85, 45),
          i % 2 === 0 ? dna.palette.sparkle : '#fff5cf',
          U.randRange(5.5, 14)
        );
      }
      this.spawnDragonBreath(egg.x, egg.y - 20, baby.facing, dna.breathType, dna.palette);

      // Schedule fresh replacement egg for this nest slot!
      this.pendingRefills.push({
        slotIndex: egg.slotIndex,
        timer: 4.0,
        mode: this.totalHatched % 2 === 1 ? 'parachute' : 'nudge',
      });

      // Trigger family harmony chorus on milestone hatches (3rd, 6th, 9th...)
      if (this.totalHatched >= 3 && this.totalHatched % 3 === 0) {
        this.triggerHarmonyMoment();
      }
    }

    pickBabySpot() {
      // Spread babies aesthetically around the clearing without piling directly on top of each other
      const idx = this.babies.length % BABY_SPOTS.length;
      const base = BABY_SPOTS[idx];
      return {
        x: U.clamp(base.x + U.randRange(-38, 38), 120, 1320),
        y: U.clamp(base.y + U.randRange(-22, 24), 665, 865),
      };
    }

    warmAllEggsSlightly(amount) {
      for (let i = 0; i < this.eggs.length; i++) {
        if (this.eggs[i].state === 'incubating') {
          this.eggs[i].addWarmth(amount, this);
        }
      }
    }

    triggerHarmonyMoment() {
      this.guardian.setEmotion('proud', 5.0);
      this.guardian.emitBreath(this);
      ED.Audio.playDragonVoice('proud', 0.95);
      this.babies.forEach((b, idx) => {
        b.setEmotion('joy', 4.5);
        b.hopVy = -200 - (idx % 3) * 35;
        b.emitBreath(this);
      });
      // Rare Luna butterfly visits during harmony moments!
      this.env.spawnButterfly(true);
    }

    spawnSparkle(x, y, color, radius) {
      if (this.particles.length > 300) this.particles.shift();
      this.particles.push({
        kind: 'sparkle',
        x,
        y,
        vx: U.randRange(-26, 26),
        vy: U.randRange(-52, -14),
        r: radius || U.randRange(4, 9),
        color: color || '#ffd9e8',
        life: 0.9 + Math.random() * 0.9,
        maxLife: 1.5,
        rot: Math.random() * Math.PI,
        vrot: U.randRange(-2.5, 2.5),
      });
    }

    // Strictly NON-FIRE magical dragon breath!
    spawnDragonBreath(x, y, dirX, breathType, palette) {
      const count = breathType === 'bubbles' ? 9 : 14;
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 300) this.particles.shift();
        const spreadAngle = U.randRange(-0.48, 0.35);
        const speed = U.randRange(85, 195);
        const vx = Math.cos(spreadAngle) * speed * dirX;
        const vy = Math.sin(spreadAngle) * speed - 35;

        this.particles.push({
          kind: breathType === 'sparkles' ? 'sparkle' : breathType,
          x: x + U.randRange(-8, 8),
          y: y + U.randRange(-8, 8),
          vx,
          vy,
          r: breathType === 'bubbles' ? U.randRange(7, 15) : U.randRange(5, 10),
          color: i % 2 === 0 ? palette.sparkle : palette.bodyLight,
          accent: palette.cheek,
          life: 1.4 + Math.random() * 1.1,
          maxLife: 2.3,
          rot: Math.random() * Math.PI * 2,
          vrot: U.randRange(-3.5, 3.5),
          phase: Math.random() * Math.PI * 2,
          fromBreath: true,
        });
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'bubbles') {
          p.vx *= 0.97;
          p.vy = U.lerp(p.vy, -48, dt * 1.6);
          p.x += (p.vx + Math.sin(this.time * 4 + p.phase) * 18) * dt;
          p.y += p.vy * dt;
        } else if (p.kind === 'petals' || p.kind === 'dandelion') {
          p.vx *= 0.98;
          p.vy = U.lerp(p.vy, p.kind === 'petals' ? 24 : -18, dt * 1.4);
          p.x += (p.vx + Math.sin(this.time * 3.2 + p.phase) * 28) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
        } else {
          p.vx *= 0.96;
          p.vy *= 0.97;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
        }

        // Magical breath drifting onto an egg gently warms it!
        if (p.fromBreath && Math.random() < 0.08) {
          for (let e = 0; e < this.eggs.length; e++) {
            const egg = this.eggs[e];
            if (egg.state === 'incubating' && egg.hitTest(p.x, p.y, 4)) {
              egg.addWarmth(0.004, this);
              egg.pollenGlow = Math.min(1, egg.pollenGlow + 0.1);
              p.fromBreath = false;
              break;
            }
          }
        }
      }

      // Fade finger ribbon
      for (let i = this.fingerTrail.length - 1; i >= 0; i--) {
        this.fingerTrail[i].life -= dt;
        if (this.fingerTrail[i].life <= 0) this.fingerTrail.splice(i, 1);
      }
    }

    _updateRefills(dt) {
      for (let i = this.pendingRefills.length - 1; i >= 0; i--) {
        const ref = this.pendingRefills[i];
        ref.timer -= dt;
        if (ref.timer <= 0) {
          // Remove old hatched egg in that slot
          this.eggs = this.eggs.filter((e) => e.slotIndex !== ref.slotIndex);
          const slot = EGG_SLOTS[ref.slotIndex];
          // Pick a fresh palette not currently in the nest!
          const used = new Set(this.eggs.map((e) => e.spec.paletteId));
          const avail = ED.Genetics.PALETTE_KEYS.filter((k) => !used.has(k));
          const palId = U.pick(avail.length > 0 ? avail : ED.Genetics.PALETTE_KEYS);
          const spec = ED.Genetics.createEggSpec(palId, Math.floor(Math.random() * 900000) + 100);
          const newEgg = new ED.DragonEgg(
            ref.slotIndex,
            slot.x,
            slot.y,
            slot.rx,
            slot.ry,
            slot.tilt,
            spec,
            ref.mode
          );
          this.eggs.push(newEgg);
          this.guardian.setEmotion('curious', 3.0);
          ED.Audio.playFeatherTuck();
          this.pendingRefills.splice(i, 1);
        }
      }
    }

    update(dt) {
      this.time += dt;
      this.frameCount += 1;

      this.env.update(dt, this.time, this);

      // Press-and-hold warming when finger/mouse rests warmly on an egg!
      if (this.pointer.active && !this.pointer.dragFeather && !this.pointer.dragBaby) {
        const heldEgg = this._findEggAt(this.pointer.x, this.pointer.y, 20);
        if (heldEgg && heldEgg.state === 'incubating') {
          heldEgg.applyHoldWarm(this.pointer.x, this.pointer.y, dt, this);
        }
      }

      for (let i = 0; i < this.eggs.length; i++) {
        this.eggs[i].update(dt, this.time, this);
      }
      this._updateRefills(dt);

      this.guardian.update(dt, this.time, this);
      for (let i = 0; i < this.babies.length; i++) {
        this.babies[i].update(dt, this.time, this);
      }

      // Spontaneous Harmony Moment when family has 3+ babies
      if (this.babies.length >= 3) {
        this.harmonyCooldown -= dt;
        if (this.harmonyCooldown <= 0) {
          this.harmonyCooldown = 28 + Math.random() * 14;
          this.triggerHarmonyMoment();
        }
      }

      this._updateParticles(dt);
    }

    draw() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Soft moss fill behind world canvas
      ctx.fillStyle = '#3d4834';
      ctx.fillRect(0, 0, this.screenW, this.screenH);

      // World transform
      ctx.translate(this.viewOffsetX, this.viewOffsetY);
      ctx.scale(this.viewScale, this.viewScale);

      // 1. Background woodland, sunlit rays, glowing bokeh, ground soak rings
      this.env.drawBackgroundAndAtmosphere(ctx, this.time);

      // 2. Back of nest (upright feathers, seed stalks, deep bowl)
      this.env.drawNestBack(ctx);

      // 3. Back-row eggs (slots z=0)
      for (let i = 0; i < this.eggs.length; i++) {
        if (EGG_SLOTS[this.eggs[i].slotIndex].z === 0) {
          this.eggs[i].draw(ctx, this.time);
        }
      }

      // 4. Front-center hero egg (slot z=1)
      for (let i = 0; i < this.eggs.length; i++) {
        if (EGG_SLOTS[this.eggs[i].slotIndex].z === 1) {
          this.eggs[i].draw(ctx, this.time);
        }
      }

      // 5. Front of nest (woven twigs, moss tufts, foreground feathers, scattered shards)
      this.env.drawNestFront(ctx);

      // 6. Guardian Dragon (perched affectionately on the right rim of nest!)
      this.guardian.draw(ctx, this.time);

      // 7. Cracked Eggshell Planter Pots & blooming flowers
      this.env.drawShellPots(ctx, this.time);

      // 8. Hatched Baby Dragons (sorted by Y for natural storybook depth!)
      const sortedBabies = this.babies.slice().sort((a, b) => a.y - b.y);
      for (let i = 0; i < sortedBabies.length; i++) {
        if (!sortedBabies[i].isCarried) {
          sortedBabies[i].draw(ctx, this.time);
        }
      }

      // 9. Loose interactive feathers around rim & ground
      this.env.drawLooseFeathers(ctx, this.time);

      // 10. Foreground framing botanicals (forget-me-nots, mushrooms, pink spirea, sprouted flowers)
      this.env.drawForegroundBotanicals(ctx, this.time);

      // 11. Carried baby dragon (on top of foreground!)
      for (let i = 0; i < sortedBabies.length; i++) {
        if (sortedBabies[i].isCarried) {
          sortedBabies[i].draw(ctx, this.time);
        }
      }

      // 12. Weather ribbons, leaves, raindrops, butterflies
      this.env.drawWeatherAndButterflies(ctx, this.time);

      // 13. Non-fire magic particles (sparkles, bubbles, petals, motes, dandelion)
      this._drawParticles(ctx);

      // 14. Soft warm golden touch ribbon
      this._drawFingerTrail(ctx);

      ctx.restore();
    }

    _drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = U.clamp(p.life / Math.min(0.6, p.maxLife), 0, 1);

        if (p.kind === 'sparkle') {
          U.drawSparkleStar(ctx, p.x, p.y, p.r, p.color, alpha, p.rot);
        } else if (p.kind === 'bubbles') {
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, 1, p.x, p.y, p.r);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
          g.addColorStop(0.55, U.hexAlpha(p.color, 0.25));
          g.addColorStop(0.88, U.hexAlpha(p.accent || '#d0e8ff', 0.45));
          g.addColorStop(1, 'rgba(255, 255, 255, 0.65)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          // Glossy specular dot
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.32, p.y - p.r * 0.32, p.r * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'petals') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.r);
          ctx.bezierCurveTo(p.r * 0.85, -p.r * 0.4, p.r * 0.65, p.r * 0.8, 0, p.r);
          ctx.bezierCurveTo(-p.r * 0.65, p.r * 0.8, -p.r * 0.85, -p.r * 0.4, 0, -p.r);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'dandelion') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot * 0.3);
          ctx.globalAlpha = alpha * 0.88;
          ctx.strokeStyle = '#fff9e6';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, p.r);
          ctx.lineTo(0, -p.r * 0.4);
          for (let a = -2; a <= 2; a++) {
            ctx.moveTo(0, -p.r * 0.4);
            ctx.lineTo(a * 3.2, -p.r);
          }
          ctx.stroke();
          ctx.fillStyle = '#fff3c8';
          ctx.beginPath();
          ctx.arc(0, p.r, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Glowing musical light-motes
          ctx.save();
          ctx.globalAlpha = alpha;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.0);
          g.addColorStop(0, '#fffdf5');
          g.addColorStop(0.4, U.hexAlpha(p.color, 0.8));
          g.addColorStop(1, U.hexAlpha(p.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    _drawFingerTrail(ctx) {
      for (let i = 0; i < this.fingerTrail.length; i++) {
        const t = this.fingerTrail[i];
        const a = (t.life / t.maxLife) * 0.42;
        const g = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r * 1.8);
        g.addColorStop(0, `rgba(255, 246, 200, ${a})`);
        g.addColorStop(1, 'rgba(255, 232, 168, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    start() {
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
        this.lastTimestamp = now;
        this.update(dt);
        this.draw();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    _exposeDebug() {
      global.__EGG_DRAGON_STATE__ = () => ({
        time: this.time,
        frameCount: this.frameCount,
        totalHatched: this.totalHatched,
        babiesCount: this.babies.length,
        babies: this.babies.map((b) => ({
          id: b.id,
          x: Math.round(b.x),
          y: Math.round(b.y),
          emotion: b.emotion,
          palette: b.dna.paletteId,
          pattern: b.dna.pattern,
          horn: b.dna.hornStyle,
          wing: b.dna.wingStyle,
          breath: b.dna.breathType,
        })),
        eggs: this.eggs.map((e) => ({
          slot: e.slotIndex,
          palette: e.spec.paletteId,
          warmth: Number(e.warmth.toFixed(3)),
          frost: Number(e.frost.toFixed(3)),
          crackStage: e.crackStage,
          tapCount: e.tapCount,
          rubTotal: Number(e.rubTotal.toFixed(3)),
          heatSum: Number(Array.from(e.heatGrid).reduce((a, b) => a + b, 0).toFixed(3)),
          tuckedFeather: e.tuckedFeather ? e.tuckedFeather.palette : null,
          state: e.state,
          x: Math.round(e.x),
          y: Math.round(e.y),
        })),
        shellPots: this.env.shellPots.length,
        shellShards: this.env.shellShards.length,
        sproutedFlowers: this.env.sproutedFlowers.length,
        butterflies: this.env.butterflies.length,
        activeEvent: this.env.activeEvent ? this.env.activeEvent.type : null,
        guardianEmotion: this.guardian.emotion,
        worldToScreen: (wx, wy) => this.worldToScreen(wx, wy),
      });
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const game = new GameWorld(canvas);
    game.start();
  });
})(window);

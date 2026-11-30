(function () {
  'use strict';

  const Onsen = (window.Onsen = window.Onsen || {});
  const INK = '#3b2b25';

  // Logical core scene size matching assets/m03.jpg 3:2 composition
  const CORE_W = 1200;
  const CORE_H = 800;

  class ColorfulOnsenGame {
    constructor() {
      this.canvas = document.getElementById('stage');
      this.ctx = this.canvas.getContext('2d', { alpha: false });

      this.sound = new Onsen.SoundEngine();
      this.fluid = new Onsen.FluidSim();
      this.scenery = new Onsen.Scenery();
      this.characters = new Onsen.CharacterManager(this.sound);

      // Connect special bath mood discovery -> music + character celebration + magical particles!
      this.fluid.onMoodDiscover = (mood) => {
        this.sound.playMagicChord(mood);
        this.characters.celebrateMood(mood);
        this._spawnDiscoverySparkles(mood);
      };

      // Connect character water shake & towel shelf accumulation
      this.characters.onSplashDroplets = (x, y, count, rgb) => {
        this._spawnDroplets(x, y, count, rgb);
      };
      this.characters.onTowelDeposit = (rgb) => {
        this.scenery.addRackTowel(rgb);
        this.sound.playLanternChime(2);
      };

      // Continuous world particles & interactive floating objects
      this.floaters = [];      // floating maple leaves & sakura petals (absorb bath color!)
      this.duckies = [];       // floating rubber duckies!
      this.steam = [];         // billowing tinted watercolor steam plumes
      this.bubbles = [];       // floating iridescent soap bubbles (tappable!)
      this.droplets = [];      // pouring salt granules & water splash droplets
      this.sparkles = [];      // magical glints, fireflies, butterflies
      this.tossedItems = [];   // arcing scooped salt dollops / tossed towels / hopping duckies

      // Scene time & smooth sky day/dusk/twilight/dawn cycle (~150s full loop, starting at golden dusk!)
      this.time = 0;
      this.skyPhase = 0.04;
      this.leafFallTimer = 2.6;
      this.fireflyTimer = 0.6;
      this.steamTimer = 0;

      // Active pointer drag/tap state
      this.pointer = {
        active: false,
        id: null,
        kind: null,       // 'mug' | 'water' | 'petals' | 'ducky' | 'bubbles' | 'towel' | 'animal'
        pigmentIdx: 0,
        duckyRef: null,
        animalRef: null,
        startX: 0,
        startY: 0,
        x: 0,
        y: 0,
        prevX: 0,
        prevY: 0,
        moved: 0,
        pourAccum: 0,
      };

      // Viewport transform (uniform cover-safe fit so 1200x800 core is 100% visible with painted bleed)
      this.viewW = 1200;
      this.viewH = 800;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this._seedInitialWorld();
      this._bindEvents();
      this._resize();

      // Expose read-only state for automated verification (zero visual impact)
      window.__onsenState = () => ({
        time: +this.time.toFixed(2),
        pourCount: this.fluid.pourCount,
        uniqueColors: this.fluid.uniquePoured.size,
        totalPigment: +this.fluid.totalPigment.toFixed(4),
        foamLevel: +this.fluid.foamLevel.toFixed(4),
        specialMood: this.fluid.specialMood,
        discoveredMoods: Array.from(this.fluid.discoveredMoods),
        animalCount: this.characters.animals.length,
        animals: this.characters.animals.map((a) => ({
          species: a.species,
          state: a.state,
          emotion: a.emotion,
          hasTowel: a.hasTowel,
          tintAmount: +a.tintAmount.toFixed(3),
        })),
        floaterCount: this.floaters.length,
        duckyCount: this.duckies.length,
        bubbleCount: this.bubbles.length,
        rackTowels: this.scenery.rackTowels.length,
        spilledGrains: this.scenery.spilledGrains.length,
      });

      this._lastFrame = performance.now();
      requestAnimationFrame((now) => this._loop(now));
    }

    _seedInitialWorld() {
      // A few drifting autumn leaves already floating on the bath like assets/m03.jpg
      const initLeaves = [
        { x: 458, y: 344, kind: 'leaf' },
        { x: 378, y: 462, kind: 'leaf' },
        { x: 656, y: 552, kind: 'leaf' },
        { x: 778, y: 492, kind: 'leaf' },
        { x: 256, y: 518, kind: 'leaf' },
        { x: 528, y: 632, kind: 'leaf' },
      ];
      for (const l of initLeaves) {
        this._spawnFloater(l.x, l.y, l.kind, false);
      }

      // Initial soft steam puffs rising
      for (let i = 0; i < 16; i++) {
        this._spawnSteam(true);
      }
    }

    _resize() {
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.viewW = Math.max(320, window.innerWidth);
      this.viewH = Math.max(240, window.innerHeight);
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);

      // Fit 1200x800 core safely inside viewport while bleeding painted art to all edges
      this.scale = Math.min(this.viewW / CORE_W, this.viewH / CORE_H);
      this.offsetX = (this.viewW - CORE_W * this.scale) * 0.5;
      this.offsetY = (this.viewH - CORE_H * this.scale) * 0.5;
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale,
      };
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this._resize(), 80));

      this.canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sound.unlock();
        if (this.pointer.active) return;
        const p = this.screenToWorld(e.clientX, e.clientY);
        this._onDown(e.pointerId, p.x, p.y);
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_e) {}
      }, { passive: false });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.pointer.active || e.pointerId !== this.pointer.id) return;
        e.preventDefault();
        const p = this.screenToWorld(e.clientX, e.clientY);
        this._onMove(p.x, p.y);
      }, { passive: false });

      const finishPointer = (e) => {
        if (!this.pointer.active || e.pointerId !== this.pointer.id) return;
        const p = this.screenToWorld(e.clientX, e.clientY);
        this._onUp(p.x, p.y);
      };
      this.canvas.addEventListener('pointerup', finishPointer);
      this.canvas.addEventListener('pointercancel', finishPointer);
    }

    _onDown(id, wx, wy) {
      const pt = this.pointer;
      pt.active = true;
      pt.id = id;
      pt.startX = pt.x = pt.prevX = wx;
      pt.startY = pt.y = pt.prevY = wy;
      pt.moved = 0;
      pt.pourAccum = 0;
      pt.kind = null;
      pt.duckyRef = null;
      pt.animalRef = null;

      // 1. Check floating soap bubbles (instant musical pop!)
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (Math.hypot(wx - b.x, wy - b.y) <= b.r + 16) {
          this._popBubble(i);
          pt.active = false;
          return;
        }
      }

      // 2. Check wooden bath-salt mugs (bottom-right)
      for (const m of this.scenery.mugs) {
        if (Math.hypot(wx - m.x, wy - (m.y - 6)) <= 48 * m.scale) {
          pt.kind = 'mug';
          pt.pigmentIdx = m.pigmentIdx;
          m.bounce = 0.8;
          this.sound.playPourGrain(m.pigmentIdx);
          return;
        }
      }

      // 3. Check floating rubber duckies OR ducky resting on foreground stone
      for (let i = this.duckies.length - 1; i >= 0; i--) {
        const d = this.duckies[i];
        if (Math.hypot(wx - d.x, wy - d.y) <= 34) {
          pt.kind = 'ducky';
          pt.duckyRef = d;
          d.held = true;
          this.sound.playDuckySqueak();
          return;
        }
      }
      if (Math.hypot(wx - this.scenery.duckyHome.x, wy - this.scenery.duckyHome.y) <= 38) {
        pt.kind = 'ducky';
        const d = this._createDucky(this.scenery.duckyHome.x, this.scenery.duckyHome.y - 4);
        d.held = true;
        pt.duckyRef = d;
        this.sound.playDuckySqueak();
        return;
      }

      // 4. Check Petal Basket
      if (Math.hypot(wx - this.scenery.petalBasket.x, wy - this.scenery.petalBasket.y) <= 46) {
        pt.kind = 'petals';
        this.scenery.petalBasket.bounce = 0.9;
        this.sound.playLeafRustle();
        return;
      }

      // 5. Check Bubble Gourd
      if (Math.hypot(wx - this.scenery.bubbleGourd.x, wy - this.scenery.bubbleGourd.y) <= 42) {
        pt.kind = 'bubbles';
        this.scenery.bubbleGourd.bounce = 0.9;
        this.sound.playBubblePop(0.4);
        return;
      }

      // 6. Check Towel Tray
      if (Math.hypot(wx - this.scenery.towelTray.x, wy - this.scenery.towelTray.y) <= 44) {
        pt.kind = 'towel';
        this.scenery.towelTray.bounce = 0.9;
        this.sound.playLeafRustle();
        return;
      }

      // 7. Check Hanging Paper Lanterns (x3)
      for (let i = 0; i < this.scenery.lanterns.length; i++) {
        const l = this.scenery.lanterns[i];
        if (Math.hypot(wx - l.x, wy - (l.y + 18)) <= 42) {
          this.scenery.tapLantern(i);
          this.sound.playLanternChime(i);
          this._spawnSparkleBurst(l.x, l.y + 18, '#ffe794', 9);
          pt.active = false;
          return;
        }
      }

      // 8. Check Bamboo Water Spout (shishi-odoshi)
      if (Math.hypot(wx - this.scenery.spout.x, wy - this.scenery.spout.y) <= 52) {
        this._triggerShishiOdoshi();
        pt.active = false;
        return;
      }

      // 9. Check Animals
      const hitAnimal = this.characters.hitTest(wx, wy);
      if (hitAnimal) {
        pt.kind = 'animal';
        pt.animalRef = hitAnimal;
        hitAnimal.onTap(this.fluid, this.characters);
        return;
      }

      // 10. Check Overhanging Autumn Trees / Bamboo (upper canopy)
      if ((wy < 155 && (wx < 380 || wx > 650)) || (wx > 140 && wx < 320 && wy < 260)) {
        this.scenery.shakeTree();
        this.sound.playLeafRustle();
        this._rainCanopyLeaves(wx, Math.max(40, wy), 5);
        pt.active = false;
        return;
      }

      // 11. Inside Bath Water -> Tap ripples & Drag stirring!
      if (Onsen.isInsidePool(wx, wy, -8)) {
        pt.kind = 'water';
        this.fluid.addRipple(wx, wy, 92, 'rgba(255,255,255,0.82)');
        this.fluid.stir(wx, wy, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 28, 52);
        this.sound.playWaterDrop(0.7, 1.0);
        this._nudgeFloatersNear(wx, wy, 95);
        return;
      }

      pt.active = false;
    }

    _onMove(wx, wy) {
      const pt = this.pointer;
      const dx = wx - pt.prevX;
      const dy = wy - pt.prevY;
      const step = Math.hypot(dx, dy);
      pt.moved += step;
      pt.x = wx;
      pt.y = wy;

      if (pt.kind === 'mug') {
        pt.pourAccum += step;
        // Continuous sparkling pour ribbon while dragging scoop over bath or rocks!
        if (pt.pourAccum >= 10) {
          pt.pourAccum = 0;
          const pourY = wy + 26;
          if (Onsen.isInsidePool(wx, pourY, -4)) {
            this.fluid.injectPigment(wx, pourY, pt.pigmentIdx, 0.44, 52, dx >= 0 ? 1 : -1);
            this.fluid.stir(wx, pourY, dx * 1.4, dy * 1.4, 54);
            this.fluid.addRipple(wx, pourY, 55, Onsen.PIGMENTS[pt.pigmentIdx].light);
            this.sound.playPourGrain(pt.pigmentIdx);
            this._spawnPourStream(wx, wy + 4, wx, pourY, pt.pigmentIdx, 4);
            this.characters.reactToPourNear(wx, pourY, pt.pigmentIdx, this.fluid);
          } else if (wy > 560 && wx > 540) {
            // Spilling sparkling granules onto the foreground stones persists!
            this.scenery.addSpillGrain(wx, wy + 24, pt.pigmentIdx);
          }
        }
      } else if (pt.kind === 'water' || pt.kind === 'animal') {
        if (Onsen.isInsidePool(wx, wy, -4) && step > 1.5) {
          this.fluid.stir(wx, wy, dx * 2.5, dy * 2.5, 68);
          this.sound.updateStir(step);
          if (pt.moved % 34 < step) {
            this.fluid.addRipple(wx, wy, 56, 'rgba(255,255,255,0.55)');
          }
          this._nudgeFloatersNear(wx, wy, 75, dx * 2.2, dy * 2.2);
        }
      } else if (pt.kind === 'ducky' && pt.duckyRef) {
        pt.duckyRef.x = wx;
        pt.duckyRef.y = wy;
        if (Onsen.isInsidePool(wx, wy, 6) && step > 4) {
          this.fluid.stir(wx, wy, dx * 1.5, dy * 1.5, 48);
        }
      } else if (pt.kind === 'petals') {
        pt.pourAccum += step;
        if (pt.pourAccum >= 28) {
          pt.pourAccum = 0;
          const kind = Math.random() < 0.65 ? 'petal' : 'leaf';
          this._spawnFloater(wx + (Math.random() - 0.5) * 26, wy + (Math.random() - 0.5) * 18, kind, true);
          this.sound.playLeafRustle();
        }
      } else if (pt.kind === 'bubbles') {
        pt.pourAccum += step;
        if (pt.pourAccum >= 18) {
          pt.pourAccum = 0;
          if (Onsen.isInsidePool(wx, wy + 18, -2)) {
            this.fluid.injectFoam(wx, wy + 18, 0.55, 58);
          }
          this._spawnBubble(wx + (Math.random() - 0.5) * 24, wy + (Math.random() - 0.5) * 14);
          this.sound.playBubblePop(0.7);
        }
      }

      pt.prevX = wx;
      pt.prevY = wy;
    }

    _onUp(wx, wy) {
      const pt = this.pointer;
      const isTap = pt.moved < 18;

      if (pt.kind === 'mug') {
        const mug = this.scenery.mugs.find((m) => m.pigmentIdx === pt.pigmentIdx);
        if (isTap && mug) {
          // Tap a mug -> playful scoop arc tosses a vibrant burst of bath salts into the bath!
          const tx = 360 + Math.random() * 420;
          const ty = 435 + Math.random() * 145;
          this.tossedItems.push({
            kind: 'salt',
            pigmentIdx: pt.pigmentIdx,
            x0: mug.x, y0: mug.y - 26,
            x1: tx, y1: ty,
            t: 0, dur: 0.52,
          });
          mug.bounce = 1.0;
        } else if (Onsen.isInsidePool(wx, wy + 22, -4)) {
          // Extra satisfying final dollop where user released!
          this.fluid.injectPigment(wx, wy + 22, pt.pigmentIdx, 0.65, 58, 1);
          this.fluid.addRipple(wx, wy + 22, 82, Onsen.PIGMENTS[pt.pigmentIdx].light);
          this.sound.playWaterDrop(0.75, 1.1);
          this.characters.reactToPourNear(wx, wy + 22, pt.pigmentIdx, this.fluid);
        }
      } else if (pt.kind === 'ducky' && pt.duckyRef) {
        const d = pt.duckyRef;
        d.held = false;
        if (isTap && !Onsen.isInsidePool(d.x, d.y, 12)) {
          // Tap ducky on stone -> hops joyfully into the center of the bath!
          const tx = 440 + Math.random() * 240;
          const ty = 460 + Math.random() * 110;
          d.x = tx;
          d.y = ty;
          d.vy = -12;
          this.fluid.addRipple(tx, ty, 84, 'rgba(255, 245, 180, 0.85)');
          this.sound.playWaterDrop(0.85, 1.15);
          this._spawnDroplets(tx, ty, 8, this.fluid.dominantRGB);
        } else if (Onsen.isInsidePool(wx, wy, 4)) {
          const cl = Onsen.clampToPool(wx, wy, 28);
          d.x = cl.x;
          d.y = cl.y;
          this.fluid.addRipple(d.x, d.y, 78, 'rgba(255, 245, 180, 0.8)');
          this.sound.playWaterDrop(0.8, 1.15);
        } else {
          // Dropped outside pool -> bounces safely into closest edge of the bath!
          const cl = Onsen.clampToPool(wx, wy, 36);
          d.x = cl.x;
          d.y = cl.y;
          this.fluid.addRipple(d.x, d.y, 72, 'rgba(255, 255, 255, 0.75)');
          this.sound.playWaterDrop(0.7, 1.1);
        }
      } else if (pt.kind === 'petals' && isTap) {
        // Tap petal basket -> toss a fluttering shower of petals & autumn leaves!
        for (let i = 0; i < 6; i++) {
          const tx = 310 + Math.random() * 520;
          const ty = 370 + Math.random() * 220;
          this._spawnFloater(tx, ty, i % 3 === 0 ? 'leaf' : 'petal', true);
        }
      } else if (pt.kind === 'bubbles' && isTap) {
        // Tap bubble gourd -> burst of foam in pool + floating iridescent bubbles!
        const cx = 420 + Math.random() * 280;
        const cy = 445 + Math.random() * 120;
        this.fluid.injectFoam(cx, cy, 0.95, 76);
        this.fluid.addRipple(cx, cy, 88, 'rgba(240, 252, 255, 0.85)');
        for (let i = 0; i < 7; i++) {
          this._spawnBubble(cx + (Math.random() - 0.5) * 120, cy + (Math.random() - 0.5) * 60);
        }
        this.sound.playBubblePop(0.3);
      } else if (pt.kind === 'towel') {
        if (isTap) {
          const target = this.characters.giveTowelTo(null, this.fluid);
          if (target) {
            const hp = target.getHeadPos();
            this._spawnSparkleBurst(hp.x, hp.y, '#fff2c2', 7);
          }
        } else {
          const target = this.characters.hitTest(wx, wy) || this.characters.giveTowelTo(null, this.fluid);
          if (target) {
            target.onGiveTowel(this.fluid, this.characters);
            const hp = target.getHeadPos();
            this._spawnSparkleBurst(hp.x, hp.y, '#fff2c2', 7);
          }
        }
      }

      pt.active = false;
      pt.kind = null;
      pt.duckyRef = null;
      pt.animalRef = null;
    }

    _triggerShishiOdoshi() {
      this.scenery.triggerSpout();
      this.sound.playBambooClack();
      this.fluid.pourFreshWater(272, 332, 0.72);
      this._spawnDroplets(274, 332, 10, { r: 215, g: 244, b: 255 });
    }

    _createDucky(x, y) {
      if (this.duckies.length >= 3) {
        return this.duckies[0];
      }
      const d = {
        x, y,
        vx: 0, vy: 0,
        rot: 0,
        scale: this.duckies.length === 0 ? 1.0 : 0.78, // First big ducky, then cute mini ducklings!
        held: false,
        boopCooldown: 0,
        tintRGB: { r: 255, g: 220, b: 80, intensity: 0 },
      };
      this.duckies.push(d);
      return d;
    }

    _spawnFloater(x, y, kind = 'petal', falling = true) {
      if (this.floaters.length > 42) this.floaters.shift();
      const cl = Onsen.clampToPool(x, y, 26);
      const isLeaf = kind === 'leaf';
      this.floaters.push({
        kind,
        x: cl.x,
        y: cl.y,
        z: falling ? (70 + Math.random() * 65) : 0, // falls gently from air onto water!
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.4,
        size: isLeaf ? (13 + Math.random() * 5) : (8 + Math.random() * 4),
        // Starting base color (cream/soft pink for petal, warm autumn orange for maple leaf)
        r: isLeaf ? (218 + Math.random() * 24) : 255,
        g: isLeaf ? (116 + Math.random() * 34) : (214 + Math.random() * 26),
        b: isLeaf ? (48 + Math.random() * 14)  : (228 + Math.random() * 20),
        age: 0,
        maxAge: 52 + Math.random() * 28,
      });
    }

    _rainCanopyLeaves(originX, originY, count) {
      for (let i = 0; i < count; i++) {
        const tx = Math.max(180, Math.min(960, originX + (Math.random() - 0.5) * 280));
        const ty = 340 + Math.random() * 240;
        const fKind = (this.fluid.specialMood === 'sakura' || Math.random() < 0.4) ? 'petal' : 'leaf';
        this._spawnFloater(tx, ty, fKind, true);
      }
    }

    _spawnBubble(x, y) {
      if (this.bubbles.length > 26) this.bubbles.shift();
      const c = this.fluid.dominantRGB;
      this.bubbles.push({
        x, y,
        r: 10 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 18,
        vy: -(22 + Math.random() * 24),
        wobble: Math.random() * Math.PI * 2,
        tint: `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, 0.28)`,
        age: 0,
        maxAge: 7 + Math.random() * 5,
      });
    }

    _popBubble(idx) {
      const b = this.bubbles[idx];
      if (!b) return;
      this.bubbles.splice(idx, 1);
      this.sound.playBubblePop(b.r / 24);
      this._spawnSparkleBurst(b.x, b.y, '#e8f9ff', 7);
      if (Onsen.isInsidePool(b.x, b.y, 0)) {
        this.fluid.addRipple(b.x, b.y, 48, 'rgba(240,252,255,0.75)');
      }
    }

    _spawnSteam(prewarm = false) {
      if (this.steam.length > 38) return;
      const sx = 200 + Math.random() * 760;
      const sy = 335 + Math.random() * 265;
      if (!Onsen.isInsidePool(sx, sy, 20)) return;
      const age = prewarm ? Math.random() * 5 : 0;
      this.steam.push({
        x: sx,
        y: sy - age * 26,
        vx: (Math.random() - 0.5) * 10,
        vy: -(22 + Math.random() * 18),
        r: 22 + Math.random() * 26,
        grow: 9 + Math.random() * 9,
        age,
        maxAge: 5.5 + Math.random() * 3.5,
        wobble: Math.random() * Math.PI * 2,
        hueShift: Math.random() * Math.PI * 2,
      });
    }

    _spawnPourStream(x0, y0, x1, y1, pigmentIdx, count) {
      const pig = Onsen.PIGMENTS[pigmentIdx];
      for (let i = 0; i < count; i++) {
        if (this.droplets.length > 140) this.droplets.shift();
        this.droplets.push({
          x: x0 + (Math.random() - 0.5) * 14,
          y: y0 + (Math.random() - 0.5) * 6,
          vx: (x1 - x0) * 1.5 + (Math.random() - 0.5) * 35,
          vy: 30 + Math.random() * 55,
          g: 260,
          r: 2.5 + Math.random() * 2.5,
          color: Math.random() < 0.4 ? pig.sparkle : `rgb(${pig.r},${pig.g},${pig.b})`,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.25,
        });
      }
    }

    _spawnDroplets(x, y, count, rgb) {
      const col = `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
      for (let i = 0; i < count; i++) {
        if (this.droplets.length > 140) this.droplets.shift();
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 65 + Math.random() * 115;
        this.droplets.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          g: 360,
          r: 2.8 + Math.random() * 2.4,
          color: i % 3 === 0 ? 'rgba(255,255,255,0.9)' : col,
          age: 0,
          maxAge: 0.55 + Math.random() * 0.35,
        });
      }
    }

    _spawnSparkleBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        if (this.sparkles.length > 90) this.sparkles.shift();
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 28 + Math.random() * 56;
        this.sparkles.push({
          kind: 'star',
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 12,
          r: 4 + Math.random() * 4,
          color,
          age: 0,
          maxAge: 0.7 + Math.random() * 0.45,
          phase: Math.random() * 6,
        });
      }
    }

    _spawnDiscoverySparkles(mood) {
      const palette = {
        sunset: ['#ffd98e', '#ffa482', '#fff0c2'],
        emerald: ['#98ffd9', '#d2ff9e', '#ffffff'],
        sakura: ['#ffc2df', '#e5c4ff', '#fff2f8'],
        soda: ['#b2ecff', '#a8ffea', '#ffffff'],
        bubble: ['#e6f8ff', '#ffe2f5', '#ffffff'],
        rainbow: ['#ff9ecb', '#ffe278', '#8cf2d4', '#8fd6ff', '#d4a6ff'],
      };
      const cols = palette[mood] || palette.rainbow;
      for (let i = 0; i < 20; i++) {
        const sx = 240 + Math.random() * 680;
        const sy = 360 + Math.random() * 230;
        this.sparkles.push({
          kind: mood === 'rainbow' && i < 4 ? 'butterfly' : 'firefly',
          x: sx, y: sy,
          vx: (Math.random() - 0.5) * 35,
          vy: -(16 + Math.random() * 24),
          r: 4.5 + Math.random() * 3.5,
          color: cols[i % cols.length],
          age: 0,
          maxAge: 3.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    _nudgeFloatersNear(wx, wy, radius, pushVx = 0, pushVy = 0) {
      for (const f of this.floaters) {
        const dx = f.x - wx, dy = f.y - wy;
        const d = Math.hypot(dx, dy);
        if (d < radius && d > 1) {
          const k = (1 - d / radius);
          f.vx += (dx / d) * 32 * k + pushVx * 0.25 * k;
          f.vy += (dy / d) * 24 * k + pushVy * 0.25 * k;
          f.vrot += (Math.random() - 0.5) * 3 * k;
        }
      }
      for (const d of this.duckies) {
        if (d.held) continue;
        const dx = d.x - wx, dy = d.y - wy;
        const dist = Math.hypot(dx, dy);
        if (dist < radius + 20 && dist > 1) {
          const k = (1 - dist / (radius + 20));
          d.vx += (dx / dist) * 42 * k + pushVx * 0.3 * k;
          d.vy += (dy / dist) * 30 * k + pushVy * 0.3 * k;
        }
      }
    }

    _update(dt) {
      this.time += dt;
      // Gentle continuous sky/lighting cycle (150s full loop)
      this.skyPhase = (this.skyPhase + dt / 150) % 1;

      this.sound.decayStir();
      this.fluid.update(dt);
      this.scenery.update(dt, () => this._triggerShishiOdoshi());
      this.characters.update(dt, this.time, this.fluid);

      // Autonomous natural leaf/petal breeze every ~5-8s so the world keeps evolving even idle!
      this.leafFallTimer -= dt;
      if (this.leafFallTimer <= 0) {
        this.leafFallTimer = 4.8 + Math.random() * 3.8;
        const kind = (this.fluid.specialMood === 'sakura' || Math.random() < 0.35) ? 'petal' : 'leaf';
        this._spawnFloater(230 + Math.random() * 680, 345 + Math.random() * 255, kind, true);
      }

      // Autonomous ambient fireflies / magical glints in twilight, emerald, or rainbow mood
      this.fireflyTimer -= dt;
      if (this.fireflyTimer <= 0) {
        this.fireflyTimer = this.fluid.specialMood === 'rainbow' ? 0.55 : 1.4;
        const showGlow = this.skyPhase > 0.18 || this.fluid.specialMood !== 'clear';
        if (showGlow && this.sparkles.length < 48) {
          const c = this.fluid.specialMood === 'rainbow'
            ? ['#ffd2ef', '#fff3a8', '#b8f7ff', '#d6ffcb'][Math.floor(Math.random() * 4)]
            : this.fluid.specialMood === 'emerald' ? '#b8ffd6' : '#ffeaa0';
          this.sparkles.push({
            kind: (this.fluid.specialMood === 'rainbow' && Math.random() < 0.25) ? 'butterfly' : 'firefly',
            x: 160 + Math.random() * 880,
            y: 230 + Math.random() * 350,
            vx: (Math.random() - 0.5) * 20,
            vy: -(6 + Math.random() * 12),
            r: 3.5 + Math.random() * 2.5,
            color: c,
            age: 0,
            maxAge: 4.5 + Math.random() * 3.5,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Continuous rising steam plumes
      this.steamTimer -= dt;
      if (this.steamTimer <= 0) {
        this.steamTimer = 0.22;
        this._spawnSteam(false);
      }

      // Update tossed items (tapped bath-salt scoop arcs)
      for (let i = this.tossedItems.length - 1; i >= 0; i--) {
        const it = this.tossedItems[i];
        it.t += dt / it.dur;
        if (it.t >= 1) {
          this.tossedItems.splice(i, 1);
          if (it.kind === 'salt') {
            this.fluid.injectPigment(it.x1, it.y1, it.pigmentIdx, 0.92, 64, Math.random() < 0.5 ? 1 : -1);
            this.fluid.addRipple(it.x1, it.y1, 96, Onsen.PIGMENTS[it.pigmentIdx].light);
            this.sound.playWaterDrop(0.85, 1.05);
            this._spawnDroplets(it.x1, it.y1, 10, Onsen.PIGMENTS[it.pigmentIdx]);
            this.characters.reactToPourNear(it.x1, it.y1, it.pigmentIdx, this.fluid);
          }
        }
      }

      // Update floating petals & autumn leaves (follow fluid currents + absorb water hue!)
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.age += dt;
        if (f.age > f.maxAge) {
          this.floaters.splice(i, 1);
          continue;
        }
        if (f.z > 0) {
          f.z = Math.max(0, f.z - 46 * dt);
          f.x += Math.sin(this.time * 3.2 + f.rot) * 26 * dt;
          f.rot += f.vrot * dt;
          if (f.z === 0) {
            this.fluid.addRipple(f.x, f.y, 44, 'rgba(255,255,255,0.62)');
          }
        } else {
          const vel = this.fluid.sampleVelocityAt(f.x, f.y);
          f.vx += (vel.vx * 0.55 - f.vx * 2.2) * dt;
          f.vy += (vel.vy * 0.55 - f.vy * 2.2) * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.rot += (f.vrot * 0.35 + (vel.vx - vel.vy) * 0.008) * dt;
          f.vrot *= Math.pow(0.4, dt);

          const cl = Onsen.clampToPool(f.x, f.y, 26);
          if (cl.x !== f.x || cl.y !== f.y) {
            f.x = cl.x;
            f.y = cl.y;
            f.vx *= -0.4;
            f.vy *= -0.4;
          }

          // Dye absorption: petals & leaves gradually soak up the local water's pigment color!
          const wc = this.fluid.sampleColorAt(f.x, f.y);
          if (wc.intensity > 0.05) {
            const absorb = dt * (f.kind === 'petal' ? 0.32 : 0.12) * wc.intensity;
            f.r = f.r * (1 - absorb) + wc.r * absorb;
            f.g = f.g * (1 - absorb) + wc.g * absorb;
            f.b = f.b * (1 - absorb) + wc.b * absorb;
          }
        }
      }

      // Update floating rubber duckies (follow fluid currents, spin, boop animals!)
      for (const d of this.duckies) {
        d.boopCooldown = Math.max(0, d.boopCooldown - dt);
        if (d.held) continue;
        const vel = this.fluid.sampleVelocityAt(d.x, d.y);
        d.vx += (vel.vx * 0.65 - d.vx * 1.9) * dt;
        d.vy += (vel.vy * 0.65 - d.vy * 1.9) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot = Math.sin(this.time * 3.0 + d.x * 0.02) * 0.14 + Math.max(-0.3, Math.min(0.3, d.vx * 0.005));

        const cl = Onsen.clampToPool(d.x, d.y, 34);
        if (cl.x !== d.x || cl.y !== d.y) {
          d.x = cl.x;
          d.y = cl.y;
          d.vx *= -0.55;
          d.vy *= -0.55;
        }

        // Ducky waterline dye tint
        const wc = this.fluid.sampleColorAt(d.x, d.y);
        if (wc.intensity > 0.06) {
          d.tintRGB.r = d.tintRGB.r * 0.96 + wc.r * 0.04;
          d.tintRGB.g = d.tintRGB.g * 0.96 + wc.g * 0.04;
          d.tintRGB.b = d.tintRGB.b * 0.96 + wc.b * 0.04;
          d.tintRGB.intensity = Math.min(0.85, d.tintRGB.intensity + dt * 0.12);
        }

        // Playful interaction when ducky bumps near a soaking animal!
        if (d.boopCooldown <= 0) {
          for (const a of this.characters.animals) {
            if (a.state !== 'soaking' || a.species === 'bird') continue;
            const dist = Math.hypot(a.x - d.x, a.y + 12 - d.y);
            if (dist < 76) {
              d.boopCooldown = 2.8;
              const nx = (d.x - a.x) / (dist || 1);
              const ny = (d.y - (a.y + 12)) / (dist || 1);
              d.vx += nx * 72;
              d.vy += ny * 54;
              this.sound.playDuckySqueak();
              this.fluid.addRipple(d.x, d.y, 68, 'rgba(255, 244, 178, 0.8)');
              a.setEmotion(a.species === 'monkey' ? 'happy' : 'sparkle', 2.4, this.sound);
              break;
            }
          }
        }
      }

      // Update steam plumes
      for (let i = this.steam.length - 1; i >= 0; i--) {
        const s = this.steam[i];
        s.age += dt;
        if (s.age > s.maxAge) {
          this.steam.splice(i, 1);
          continue;
        }
        s.x += (s.vx + Math.sin(this.time * 0.8 + s.wobble) * 14) * dt;
        s.y += s.vy * dt;
        s.r += s.grow * dt;
      }

      // Update floating soap bubbles
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.age += dt;
        b.x += (b.vx + Math.sin(this.time * 2.4 + b.wobble) * 16) * dt;
        b.y += b.vy * dt;
        if (b.age > b.maxAge || b.y < 30) {
          this.bubbles.splice(i, 1);
        }
      }

      // Update splash & pour droplets
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const p = this.droplets[i];
        p.age += dt;
        if (p.age > p.maxAge) {
          this.droplets.splice(i, 1);
          continue;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Update fireflies, stars, rainbow butterflies
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.age += dt;
        if (sp.age > sp.maxAge) {
          this.sparkles.splice(i, 1);
          continue;
        }
        if (sp.kind === 'firefly' || sp.kind === 'butterfly') {
          sp.x += (sp.vx + Math.sin(this.time * 2.5 + sp.phase) * 28) * dt;
          sp.y += (sp.vy + Math.cos(this.time * 1.9 + sp.phase) * 16) * dt;
        } else {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= Math.pow(0.18, dt);
          sp.vy *= Math.pow(0.18, dt);
        }
      }
    }

    _draw() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = '#383d58';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Apply uniform core-safe transform
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      // 1. Scenic watercolor background (sky, misty mountains, bathhouse + towel rack, bamboo, trees, lanterns, back rocks, bamboo spout)
      this.scenery.drawBackground(ctx, this.time, this.skyPhase, this.fluid.specialMood);

      // 2. Guests walking along the stepping-stone path behind the bath rim
      this.characters.drawWalkingBehind(ctx, this.time, this.fluid);

      // 3. Living Continuous Fluid Hot Spring (swirling pigment mixing + sediment + foam + ripples!)
      this.fluid.draw(ctx, this.skyPhase);

      // 4. Floating petals & autumn leaves on water (dyed by local bath color!)
      this._drawFloaters(ctx);

      // 5. Floating rubber duckies in pool
      for (const d of this.duckies) {
        if (!d.held) {
          const bob = Math.sin(this.time * 3.4 + d.x * 0.03) * 2.2;
          // Crisp water ring under ducky
          ctx.strokeStyle = 'rgba(255,255,255,0.72)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(d.x, d.y + 11, 22 * d.scale, 8 * d.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          Onsen.drawRubberDucky(ctx, d.x, d.y + bob, d.scale, d.rot, this.time, d.tintRGB);
        }
      }

      // 6. Animals soaking in the bath + Rabbit's flat stone ledge (depth sorted!)
      this.characters.drawInPool(ctx, this.time, this.fluid, this.scenery);

      // 7. Billowing translucent tinted watercolor steam rising gracefully from the hot spring
      this._drawSteam(ctx);

      // 8. Foreground stone rim, lush ferns, mushrooms, wildflowers, 5 wooden bath-salt mugs, left toys
      this.scenery.drawForeground(ctx, this.time, this.duckies.length > 0, this.pointer.active ? this.pointer : null);

      // 9. Tossed salt arcs, splash droplets, iridescent bubbles, fireflies & rainbow butterflies
      this._drawTossedItems(ctx);
      this._drawDroplets(ctx);
      this._drawBubbles(ctx);
      this._drawSparkles(ctx);

      // 10. Active dragged object under finger (floating wooden scoop pouring salts, held ducky, floating towel!)
      this._drawDraggedObject(ctx);

      ctx.restore();

      // 11. Subtle storybook watercolor paper grain overlay across entire viewport
      this.scenery.drawPaperOverlay(ctx, this.canvas.width, this.canvas.height);
    }

    _drawFloaters(ctx) {
      for (const f of this.floaters) {
        const fadeOut = f.age > f.maxAge - 4 ? Math.max(0, (f.maxAge - f.age) / 4) : 1;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        const drawY = f.y - f.z;
        const col = `rgb(${Math.round(f.r)}, ${Math.round(f.g)}, ${Math.round(f.b)})`;

        if (f.z <= 1) {
          // Subtle reflection shadow in water
          ctx.fillStyle = 'rgba(42, 62, 102, 0.22)';
          ctx.beginPath();
          ctx.ellipse(f.x + 2, f.y + 3, f.size * 0.9, f.size * 0.42, f.rot * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }

        if (f.kind === 'leaf') {
          Onsen.drawAutumnLeaf(ctx, f.x, drawY, f.size, f.rot, col);
        } else {
          // Soft sakura flower petal
          ctx.save();
          ctx.translate(f.x, drawY);
          ctx.rotate(f.rot);
          ctx.fillStyle = col;
          ctx.strokeStyle = 'rgba(72, 48, 44, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-f.size, 0);
          ctx.quadraticCurveTo(-f.size * 0.2, -f.size * 0.72, f.size * 0.85, -f.size * 0.25);
          ctx.lineTo(f.size * 0.55, 0);
          ctx.lineTo(f.size * 0.85, f.size * 0.25);
          ctx.quadraticCurveTo(-f.size * 0.2, f.size * 0.72, -f.size, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    _drawSteam(ctx) {
      const sr = this.fluid.steamRGB.r;
      const sg = this.fluid.steamRGB.g;
      const sb = this.fluid.steamRGB.b;
      const isRainbow = this.fluid.rainbowStrength > 0.3;

      ctx.save();
      // Graceful curling S-shaped watercolor steam ribbons rising over the bath (echoes assets/m03.jpg!)
      const plumes = [
        { x: 432, y: 375, h: 195, w: 34, ph: 0.4 },
        { x: 615, y: 355, h: 165, w: 28, ph: 1.9 },
        { x: 850, y: 365, h: 155, w: 26, ph: 3.3 },
        { x: 775, y: 655, h: 110, w: 22, ph: 4.7 }, // soft steam rising from foreground mugs/water
      ];
      for (const pl of plumes) {
        let r = sr, g = sg, b = sb;
        if (isRainbow) {
          const hp = this.time * 0.65 + pl.ph;
          r = 232 + 23 * Math.sin(hp);
          g = 232 + 23 * Math.sin(hp + 2.1);
          b = 232 + 23 * Math.sin(hp + 4.2);
        }
        ctx.save();
        ctx.beginPath();
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const sy = pl.y - u * pl.h;
          const curl = Math.sin(u * 4.5 - this.time * 1.15 + pl.ph) * (14 + u * 22);
          const halfW = pl.w * (0.45 + Math.sin(u * Math.PI) * 0.85);
          if (s === 0) ctx.moveTo(pl.x + curl - halfW, sy);
          else ctx.lineTo(pl.x + curl - halfW, sy);
        }
        for (let s = steps; s >= 0; s--) {
          const u = s / steps;
          const sy = pl.y - u * pl.h;
          const curl = Math.sin(u * 4.5 - this.time * 1.15 + pl.ph) * (14 + u * 22);
          const halfW = pl.w * (0.45 + Math.sin(u * Math.PI) * 0.85);
          ctx.lineTo(pl.x + curl + halfW, sy);
        }
        ctx.closePath();
        const pg = ctx.createLinearGradient(pl.x, pl.y, pl.x, pl.y - pl.h);
        pg.addColorStop(0, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.02)`);
        pg.addColorStop(0.32, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.32)`);
        pg.addColorStop(0.75, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.16)`);
        pg.addColorStop(1, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0)`);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.restore();
      }

      // Soft drifting steam puffs rising continuously from the hot spring
      for (const s of this.steam) {
        const life = s.age / s.maxAge;
        const alpha = Math.sin(life * Math.PI) * 0.28;
        if (alpha <= 0.005) continue;

        let r = sr, g = sg, b = sb;
        if (isRainbow) {
          const ph = this.time * 0.7 + s.hueShift;
          r = 228 + 27 * Math.sin(ph);
          g = 228 + 27 * Math.sin(ph + 2.09);
          b = 228 + 27 * Math.sin(ph + 4.18);
        }

        const grad = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
        grad.addColorStop(0, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${(alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawTossedItems(ctx) {
      for (const it of this.tossedItems) {
        const u = it.t;
        const x = it.x0 + (it.x1 - it.x0) * u;
        const y = it.y0 + (it.y1 - it.y0) * u - Math.sin(u * Math.PI) * 145;
        const pig = Onsen.PIGMENTS[it.pigmentIdx];
        ctx.save();
        ctx.translate(x, y);
        // Sparkling cluster of bath salt granules soaring in an arc!
        for (let k = 0; k < 6; k++) {
          const ox = Math.cos(k * 1.1 + u * 8) * (7 + k * 1.2);
          const oy = Math.sin(k * 1.3 + u * 8) * (5 + k);
          ctx.fillStyle = k % 2 === 0 ? pig.sparkle : `rgb(${pig.r},${pig.g},${pig.b})`;
          ctx.beginPath();
          ctx.arc(ox, oy, 5 - k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawDroplets(ctx) {
      for (const p of this.droplets) {
        const a = Math.max(0, 1 - p.age / p.maxAge);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawBubbles(ctx) {
      for (const b of this.bubbles) {
        const fade = b.age > b.maxAge - 1.2 ? Math.max(0, (b.maxAge - b.age) / 1.2) : 1;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(b.x, b.y);

        // Translucent pearlescent sphere
        const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        grad.addColorStop(0.5, b.tint);
        grad.addColorStop(0.85, 'rgba(205, 238, 255, 0.45)');
        grad.addColorStop(1, 'rgba(255, 210, 245, 0.65)');
        ctx.fillStyle = grad;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.ellipse(-b.r * 0.32, -b.r * 0.34, b.r * 0.28, b.r * 0.16, -0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawSparkles(ctx) {
      for (const sp of this.sparkles) {
        const life = sp.age / sp.maxAge;
        const alpha = Math.sin(life * Math.PI);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);

        if (sp.kind === 'butterfly') {
          const flap = Math.abs(Math.sin(this.time * 12 + sp.phase));
          ctx.fillStyle = sp.color;
          ctx.strokeStyle = 'rgba(65, 45, 55, 0.5)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(-5 * flap, -2, 7 * flap + 2, 5, -0.3, 0, Math.PI * 2);
          ctx.ellipse(5 * flap, -2, 7 * flap + 2, 5, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (sp.kind === 'firefly') {
          const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, sp.r * 3.5);
          glow.addColorStop(0, sp.color);
          glow.addColorStop(1, 'rgba(255, 240, 170, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, sp.r * 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, sp.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 4-point star sparkle
          const r = sp.r * (0.6 + 0.4 * Math.sin(this.time * 10 + sp.phase));
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.quadraticCurveTo(0, 0, 0, r);
          ctx.quadraticCurveTo(0, 0, -r, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawDraggedObject(ctx) {
      const pt = this.pointer;
      if (!pt.active) return;

      if (pt.kind === 'mug') {
        // Draw tilted wooden scoop heaped with sparkling colored bath salts pouring out!
        const pig = Onsen.PIGMENTS[pt.pigmentIdx];
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(-0.55);

        // Scoop handle
        ctx.fillStyle = '#c59562';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.roundRect(10, -5, 36, 10, 4);
        ctx.fill();
        ctx.stroke();

        // Scoop bowl
        ctx.fillStyle = '#d8aa76';
        ctx.beginPath();
        ctx.roundRect(-18, -12, 30, 24, 7);
        ctx.fill();
        ctx.stroke();

        // Glowing mound of colored bath salts in the scoop
        ctx.fillStyle = `rgb(${pig.r},${pig.g},${pig.b})`;
        ctx.beginPath();
        ctx.ellipse(-6, -4, 14, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pig.sparkle;
        ctx.beginPath();
        ctx.arc(-9, -6, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      } else if (pt.kind === 'ducky' && pt.duckyRef) {
        Onsen.drawRubberDucky(ctx, pt.x, pt.y - 6, pt.duckyRef.scale * 1.12, -0.1, this.time, pt.duckyRef.tintRGB);
      } else if (pt.kind === 'towel' && pt.moved > 8) {
        ctx.save();
        ctx.translate(pt.x, pt.y - 8);
        ctx.fillStyle = '#fffaf0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-24, -8, 48, 16, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e88aa6';
        ctx.fillRect(-19, -2, 38, 3.5);
        ctx.restore();
      }
    }

    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrame) / 1000));
      this._lastFrame = now;
      this._update(dt);
      this._draw();
      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new ColorfulOnsenGame();
  });
})();

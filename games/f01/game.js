(function (global) {
  'use strict';

  const Obj = global.RoomObjects;
  const Audio = global.RoomAudio;

  const STARTER_IDS = ['cat', 'pinwheel', 'bubbles'];
  const MAX_OBJECTS = 4;

  // 6-step Afternoon -> Evening -> Night Shadow Theater pacing (guaranteed < 60s!)
  const SUNSET_STEPS = 6;
  const STEP_COOLDOWN = 0.25;
  const AUTO_STEP_INTERVAL = 6.5; // 6 * 6.5s = 39s worst-case zero-touch!
  const THEATER_ENTER_DUR = 1.3;
  const THEATER_ACTIVE_DUR = 14.0;
  const THEATER_EXIT_DUR = 1.35;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function parseHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const u = clamp(t, 0, 1);
    const [r1, g1, b1] = parseHex(hexA);
    const [r2, g2, b2] = parseHex(hexB);
    const r = Math.round(lerp(r1, r2, u));
    const g = Math.round(lerp(g1, g2, u));
    const b = Math.round(lerp(b1, b2, u));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  class LivingRoomShadowGame {
    constructor() {
      this.canvas = document.getElementById('stage');
      this.ctx = this.canvas.getContext('2d');
      this.dpr = 1;
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.tableBackY = this.H * 0.61;
      this.tableFrontY = this.H * 0.90;
      this.time = 0;
      this.lastTs = 0;

      // Room lighting mode: 'afternoon' | 'sunset' | 'night' | 'tricolor'
      this.mode = 'afternoon';
      this.targetDarkness = 0.0;
      this.darkness = 0.0; // 0 = bright afternoon, 0.5 = sunset, 1.0 = night lights-off
      this.sunsetWarmth = 0.0; // 0..1 warm amber slant
      this.curtainClose = 0.0; // 0 = open, 1 = drawn closed
      this.tricolorMix = 0.0; // 0 = single white flashlight, 1 = 3 colored flashlights
      this.pullCordPull = 0.0;

      // Main draggable real flashlight on the front of the oak table
      this.flashlight = {
        x: this.W * 0.5,
        y: this.H * 0.87,
        z: -0.32, // closer to 0 = closer to objects = HUGE wall shadows!
        targetZ: -0.32,
        aimX: 0,
        dragPointerId: null,
        clickPulse: 0
      };

      // 6-step Sunset -> Single-Hero Night Spotlight Climax state
      this.theater = {
        state: 'idle', // 'idle' | 'entering' | 'active' | 'exiting'
        steps: 0,
        visualProgress: 0, // smooth 0..1 sunset progress outside the window
        stepCooldown: 0,
        autoTimer: 0,
        timer: 0,
        showCount: 0,
        heroObj: null,
        spotlightMix: 0, // 0 = normal room beam, 1 = intense crisp spotlight circle!
        bubbleEmitTimer: 0,
        sideLampsSlide: 0
      };
      this.lastInteractedObj = null;

      this.objects = [];
      this.bubbles = []; // Real floating soap bubbles!
      this.steams = [];  // Real rising kettle steam wisps!
      this.dustMotes = [];
      this.breezeTimer = 0;
      this.nextId = 1;
      this.activePointers = new Map();

      // Baked subtle procedural textures (plaster wallpaper + oak wood grain)
      this.wallTexture = this._createWallTexture();
      this.woodTexture = this._createWoodTexture();

      this._initDust();
      this._resize();
      this._spawnStarters();
      this._buildHud();
      this._bindEvents();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _createWallTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      for (let i = 0; i < 420; i++) {
        const x = Math.random() * 128;
        const y = Math.random() * 128;
        const a = Math.random() * 0.032;
        g.fillStyle = Math.random() > 0.5 ? `rgba(110, 92, 72, ${a})` : `rgba(255, 255, 255, ${a})`;
        g.fillRect(x, y, 2, 3);
      }
      return this.ctx.createPattern(c, 'repeat');
    }

    _createWoodTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#c49666';
      g.fillRect(0, 0, 256, 128);
      for (let y = 0; y < 128; y += 2) {
        const wave = Math.sin(y * 0.14) * 0.5 + Math.random() * 0.5;
        g.fillStyle = wave > 0.5
          ? `rgba(128, 78, 38, ${0.04 + Math.random() * 0.05})`
          : `rgba(246, 220, 184, ${0.03 + Math.random() * 0.04})`;
        g.fillRect(0, y, 256, 2);
      }
      // Subtle oak plank seam
      g.fillStyle = 'rgba(84, 52, 26, 0.14)';
      g.fillRect(0, 62, 256, 1.5);
      return this.ctx.createPattern(c, 'repeat');
    }

    _initDust() {
      this.dustMotes = [];
      for (let i = 0; i < 38; i++) {
        this.dustMotes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.0 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.25 + Math.random() * 0.55
        });
      }
    }

    _resize() {
      const oldW = this.W || window.innerWidth;
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.W * this.dpr);
      this.canvas.height = Math.floor(this.H * this.dpr);
      this.tableBackY = Math.round(this.H * 0.61);
      this.tableFrontY = Math.round(this.H * 0.90);

      const sx = this.W / Math.max(1, oldW);
      this.flashlight.x = clamp(this.flashlight.x * sx, 110, this.W - 110);
      this.flashlight.y = this.tableFrontY - 12;

      for (const o of this.objects) {
        o.x = clamp(o.x * sx, 95, this.W - 95);
        o.y = this._depthToTableY(o.depth);
      }
    }

    _depthToTableY(depth) {
      // depth 0 = close to front edge / flashlight; depth 1 = close to back wall
      return lerp(this.tableFrontY - 46, this.tableBackY + 24, clamp(depth, 0.06, 0.94));
    }

    _tableYToDepth(y) {
      const frontY = this.tableFrontY - 46;
      const backY = this.tableBackY + 24;
      const span = backY - frontY; // negative because backY < frontY
      if (Math.abs(span) < 1) return 0.5;
      return clamp((y - frontY) / span, 0.08, 0.92);
    }

    _createObject(id, x, depth) {
      const def = Obj.OBJECT_DEFS.find((d) => d.id === id) || Obj.OBJECT_DEFS[0];
      const d = clamp(depth, 0.14, 0.88);
      return {
        uid: this.nextId++,
        id,
        weight: def.weight,
        x,
        depth: d,
        y: this._depthToTableY(d),
        jumpY: 0,
        jumpVy: 0,
        scaleX: 1,
        scaleY: 1,
        dragPointerId: null,
        anim: {
          angle: 0,
          omega: id === 'pinwheel' ? 1.8 : 0,
          sway: 0,
          swayVel: 0,
          rock: 0,
          rockVel: 0,
          slosh: 0.15,
          rattle: 0,
          open: 1,
          openTarget: 1,
          pawLift: 0,
          stretch: 0,
          tailBoost: 0,
          headTilt: 0,
          tilt: 0
        }
      };
    }

    _spawnStarters() {
      this.objects = [];
      const presets = [
        { id: 'cat',      xFrac: 0.30, depth: 0.56 },
        { id: 'pinwheel', xFrac: 0.50, depth: 0.50 },
        { id: 'bubbles',  xFrac: 0.70, depth: 0.56 }
      ];
      presets.forEach((p, idx) => {
        const o = this._createObject(p.id, this.W * p.xFrac, p.depth);
        o.jumpY = -14 - idx * 4;
        this.objects.push(o);
      });
      this.lastInteractedObj = this.objects[0] || null;
    }

    _buildHud() {
      const dock = document.getElementById('toy-dock');
      dock.innerHTML = '';
      this.toyButtons = new Map();

      Obj.OBJECT_DEFS.forEach((def) => {
        const btn = document.createElement('button');
        btn.className = 'toy-btn';
        btn.type = 'button';
        btn.setAttribute('aria-label', def.id);
        const c = document.createElement('canvas');
        Obj.renderToyThumb(c, def.id);
        btn.appendChild(c);
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Audio.unlock();
          this._onToyDockTap(def.id);
        });
        dock.appendChild(btn);
        this.toyButtons.set(def.id, btn);
      });
      this._syncDockButtons();

      this.modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
      this.modeButtons.forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Audio.unlock();
          this.setMode(btn.dataset.mode, true);
        });
      });

      const sndBtn = document.getElementById('btn-sound');
      sndBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const next = !Audio.enabled;
        Audio.setEnabled(next);
        sndBtn.classList.toggle('is-on', next);
        if (next) {
          Audio.unlock();
          Audio.playFlashlightClick(1.1);
        }
      });

      this.fanBtn = document.getElementById('btn-fan');
      this.fanBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        Audio.unlock();
        this.triggerBreeze();
      });

      const resetBtn = document.getElementById('btn-reset');
      resetBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        Audio.unlock();
        this.triggerTidyReset();
      });
    }

    _syncDockButtons() {
      const onStage = new Set(this.objects.map((o) => o.id));
      this.toyButtons.forEach((btn, id) => {
        btn.classList.toggle('is-on-stage', onStage.has(id));
      });
    }

    setMode(mode, userTriggered) {
      this.mode = mode;
      this.modeButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
      if (userTriggered) {
        if (mode === 'night' || mode === 'tricolor') {
          Audio.playSwitchClick();
          this.pullCordPull = 1.0;
        } else {
          Audio.playCurtainSlide();
        }
        this._advanceSunsetStep();
      }
    }

    _onToyDockTap(id) {
      const existing = this.objects.find((o) => o.id === id);
      if (existing) {
        if (this.theater.state === 'active' && this.theater.heroObj !== existing) {
          this._setTheaterHero(existing);
        } else {
          this._interactWithObject(existing, true);
        }
        return;
      }

      if (this.objects.length >= MAX_OBJECTS) {
        const dropIdx = this.objects.findIndex((o) => o.dragPointerId === null && o !== this.theater.heroObj);
        if (dropIdx >= 0) this.objects.splice(dropIdx, 1);
      }

      // Pick open spot on oak table
      let bestX = this.W * 0.5;
      let bestGap = -1;
      for (let t = 0; t < 18; t++) {
        const cx = lerp(140, this.W - 140, Math.random());
        let gap = 9999;
        for (const o of this.objects) gap = Math.min(gap, Math.abs(cx - o.x));
        if (gap > bestGap) {
          bestGap = gap;
          bestX = cx;
        }
      }
      const depth = 0.46 + Math.random() * 0.16;
      const obj = this._createObject(id, bestX, depth);
      obj.jumpY = -36;
      this.objects.push(obj);
      this._syncDockButtons();
      Audio.playWoodPlace(obj.weight);
      if (this.theater.state === 'active') {
        this._setTheaterHero(obj);
      } else {
        this._interactWithObject(obj, false);
      }
    }

    _interactWithObject(obj, advanceStep) {
      this.lastInteractedObj = obj;
      const a = obj.anim;
      const boost = this.theater.state === 'active' ? 1.55 : 1.0;

      switch (obj.id) {
        case 'cat':
          a.pawLift = 1.0;
          a.stretch = 1.0;
          a.tailBoost = 1.0;
          a.headTilt = (Math.random() - 0.5) * 0.25;
          obj.jumpVy = -140 * boost;
          Audio.playCatMeow();
          break;
        case 'pinwheel':
          a.omega = Math.min(24, a.omega + 11.5 * boost);
          Audio.playPinwheelSpin();
          break;
        case 'plant':
          a.swayVel += (Math.random() > 0.5 ? 1 : -1) * 4.5 * boost;
          Audio.playLeafRustle();
          break;
        case 'bubbles':
          a.tilt = -0.18;
          this._spawnSoapBubbles(obj.x + 10, obj.y - 84, obj.depth, this.theater.state === 'active' ? 7 : 4);
          Audio.playBubbleBlow();
          break;
        case 'pitcher':
          a.slosh = Math.min(1.6, a.slosh + 0.95 * boost);
          obj.scaleX = 1.06;
          obj.scaleY = 0.95;
          Audio.playGlassSplash();
          break;
        case 'horse':
          a.rockVel += (a.rock >= 0 ? -1 : 1) * 2.8 * boost;
          Audio.playWoodRock();
          break;
        case 'kettle':
          a.rattle = 1.0;
          this._spawnKettleSteam(obj.x - 42, obj.y - 52, obj.depth, this.theater.state === 'active' ? 8 : 5);
          Audio.playKettleSteam();
          break;
        case 'umbrella':
          a.openTarget = a.openTarget > 0.5 ? 0.0 : 1.0;
          Audio.playUmbrellaClick();
          break;
      }

      if (advanceStep) this._advanceSunsetStep();
    }

    _spawnSoapBubbles(x, y, depth, count) {
      for (let i = 0; i < count; i++) {
        if (this.bubbles.length > 34) this.bubbles.shift();
        this.bubbles.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 16,
          depth: clamp(depth + (Math.random() - 0.5) * 0.14, 0.14, 0.8),
          vx: (Math.random() - 0.5) * 42,
          vy: -48 - Math.random() * 44,
          r: 8 + Math.random() * 10,
          wobblePhase: Math.random() * Math.PI * 2,
          age: 0,
          life: 4.5 + Math.random() * 2.5
        });
      }
    }

    _spawnKettleSteam(x, y, depth, count) {
      for (let i = 0; i < count; i++) {
        if (this.steams.length > 28) this.steams.shift();
        this.steams.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y - i * 4,
          depth,
          vx: -14 - Math.random() * 18,
          vy: -38 - Math.random() * 26,
          r: 8 + Math.random() * 8,
          age: 0,
          life: 2.0 + Math.random() * 1.1
        });
      }
    }

    triggerBreeze() {
      this.breezeTimer = 1.4;
      this.fanBtn.classList.add('is-blowing');
      Audio.playFanBreeze();

      for (const o of this.objects) {
        if (o.id === 'pinwheel') o.anim.omega = Math.min(26, o.anim.omega + 15);
        if (o.id === 'plant') o.anim.swayVel += 5.2;
        if (o.id === 'bubbles') this._spawnSoapBubbles(o.x + 10, o.y - 84, o.depth, 6);
        if (o.id === 'kettle') this._spawnKettleSteam(o.x - 42, o.y - 52, o.depth, 5);
        if (o.id === 'horse') o.anim.rockVel += 2.2;
        if (o.id === 'pitcher') o.anim.slosh = Math.min(1.4, o.anim.slosh + 0.65);
        if (o.id === 'cat') o.anim.tailBoost = 1.0;
      }
      this._advanceSunsetStep();
    }

    triggerTidyReset() {
      if (this.theater.state === 'entering' || this.theater.state === 'active') {
        this._beginTheaterExit();
      }
      Audio.playCurtainSlide();
      this.setMode('afternoon', false);
      this.theater.steps = 0;
      this.theater.autoTimer = 0;
      this.flashlight.x = this.W * 0.5;
      this.flashlight.targetZ = -0.32;

      const n = this.objects.length;
      this.objects.forEach((o, i) => {
        o.x = clamp(this.W * ((i + 1) / (n + 1)), 110, this.W - 110);
        o.depth = i % 2 === 0 ? 0.38 : 0.54;
        o.y = this._depthToTableY(o.depth);
        o.jumpVy = -110;
      });
    }

    // ==========================================================
    // 6-STEP SUNSET -> NIGHT LIVING ROOM GIANT SHADOW THEATER!
    // ==========================================================
    _advanceSunsetStep(bypassCooldown) {
      const th = this.theater;
      if (th.state !== 'idle') return;
      if (!bypassCooldown && th.stepCooldown > 0) return;

      th.steps = Math.min(SUNSET_STEPS, th.steps + 1);
      th.stepCooldown = STEP_COOLDOWN;
      th.autoTimer = 0;
      Audio.playSunsetStep(th.steps);

      if (th.steps >= SUNSET_STEPS) {
        this._startNightTheater();
      }
    }

    _startNightTheater() {
      const th = this.theater;
      th.state = 'entering';
      th.timer = 0;
      th.showCount++;
      th.bubbleEmitTimer = 0;

      // Pick ONE spotlight hero (the last object the child played with, defaulting to the cat!)
      const hero = (this.lastInteractedObj && this.objects.includes(this.lastInteractedObj))
        ? this.lastInteractedObj
        : this.objects[0];
      th.heroObj = hero || null;

      // Save pre-show positions so everyone returns neatly when morning comes
      this.objects.forEach((o) => {
        o.savedX = o.x;
        o.savedDepth = o.depth;
      });
      this._assignTheaterStageTargets();

      // Clear & calm real-world causal sequence:
      // 1) Curtains slide shut  2) Room ceiling light clicks OFF  3) ONE bright spotlight flashlight clicks ON close to the hero!
      Audio.playCurtainSlide();
      setTimeout(() => {
        if (this.theater.state !== 'idle') {
          this.pullCordPull = 1.0;
          Audio.playSwitchClick();
        }
      }, 380);
      setTimeout(() => {
        if (this.theater.state !== 'idle') {
          this.flashlight.clickPulse = 1.0;
          Audio.playFlashlightClick(1.1);
        }
      }, 780);

      // Slide the SINGLE flashlight right up close to the hero -> monumental 4.2x razor-sharp silhouette!
      this.flashlight.targetZ = -0.02;
    }

    _assignTheaterStageTargets() {
      const hero = this.theater.heroObj;
      const sideSlots = [0.14, 0.86, 0.24, 0.76];
      let sideIdx = 0;
      for (const o of this.objects) {
        if (o === hero) {
          o.theaterTargetX = this.W * 0.5;
          o.theaterTargetDepth = 0.14;
        } else {
          o.theaterTargetX = this.W * sideSlots[sideIdx % sideSlots.length];
          o.theaterTargetDepth = 0.74;
          sideIdx++;
        }
      }
    }

    _setTheaterHero(newHero) {
      if (!newHero || !this.objects.includes(newHero)) return;
      this.theater.heroObj = newHero;
      this.lastInteractedObj = newHero;
      if (newHero.savedX == null) {
        newHero.savedX = newHero.x;
        newHero.savedDepth = newHero.depth;
      }
      this._assignTheaterStageTargets();
      this.flashlight.clickPulse = 0.9;
      Audio.playFlashlightClick(1.15);
      this._interactWithObject(newHero, false);
    }

    _beginTheaterExit() {
      const th = this.theater;
      if (th.state === 'idle' || th.state === 'exiting') return;
      th.state = 'exiting';
      th.timer = 0;
      Audio.stopMusicBox();
      Audio.playFlashlightClick(0.9);
      setTimeout(() => Audio.playCurtainSlide(), 260);
      this.flashlight.targetZ = -0.32;
    }

    _finishTheater() {
      const th = this.theater;
      th.state = 'idle';
      th.timer = 0;
      th.steps = 0;
      th.autoTimer = 0;
      th.stepCooldown = 0.8;
      th.heroObj = null;
      th.spotlightMix = 0;
      this.setMode('afternoon', false);
    }

    _getActiveLights() {
      const fl = this.flashlight;
      const tri = this.tricolorMix;
      const lights = [];

      if (tri > 0.08) {
        const spread = lerp(0, Math.min(280, this.W * 0.25), tri);
        const sideZ = lerp(-0.45, fl.z, tri);
        // 3 real flashlights: Left Coral-Amber, Center Warm-White, Right Cool-Cyan!
        // Real subtractive shadow colors on the white wall (each blocked light reveals the other two!):
        lights.push({
          id: 'left',
          x: clamp(fl.x - spread, 64, this.W - 64),
          y: fl.y + 4,
          z: sideZ,
          beamColor: `rgba(255, 132, 96, ${0.32 * tri})`,
          lensColor: '#ff8a66',
          shadowColor: `rgba(42, 182, 224, ${0.52 * tri})` // Blocking warm red leaves cool cyan!
        });
        lights.push({
          id: 'center',
          x: fl.x,
          y: fl.y,
          z: fl.z,
          beamColor: `rgba(255, 240, 192, ${0.34})`,
          lensColor: '#fff2be',
          shadowColor: `rgba(92, 74, 168, ${0.46 * tri + (1 - tri) * 0.52})`
        });
        lights.push({
          id: 'right',
          x: clamp(fl.x + spread, 64, this.W - 64),
          y: fl.y + 4,
          z: sideZ,
          beamColor: `rgba(92, 206, 255, ${0.32 * tri})`,
          lensColor: '#6cd4ff',
          shadowColor: `rgba(236, 108, 82, ${0.50 * tri})` // Blocking cool cyan leaves warm coral!
        });
      } else {
        // Single real warm-white handheld flashlight!
        const spot = this.theater.spotlightMix;
        const alpha = lerp(lerp(0.28, 0.72, this.darkness), 0.94, spot);
        lights.push({
          id: 'center',
          x: fl.x,
          y: fl.y,
          z: fl.z,
          beamColor: `rgba(255, 242, 202, ${lerp(lerp(0.16, 0.36, this.darkness), 0.44, spot)})`,
          lensColor: '#fff4c8',
          shadowColor: `rgba(18, 20, 32, ${alpha})`
        });
      }
      return lights;
    }

    _projectToWall(light, ox, oy, oz) {
      const wallZ = 1.0;
      const distToLight = Math.max(0.16, oz - light.z);
      const totalDist = wallZ - light.z;
      const maxSc = this.theater.spotlightMix > 0.3 ? 4.45 : 3.6;
      const scale = clamp(totalDist / distToLight, 1.08, maxSc);

      const horizSpread = 1 + (scale - 1) * 0.44;
      const wx = light.x + (ox - light.x) * horizSpread;
      // Keep monumental giant hero grounded near the baseboard so the ENTIRE silhouette fits crisp on the wall!
      const liftMult = lerp(30, 12, this.theater.spotlightMix);
      const elevationLift = (1 - oz) * liftMult * Math.min(1.8, scale * 0.55);
      const wy = this.tableBackY - 4 - elevationLift;
      return { wx, wy, scale, softness: clamp((scale - 1.1) * 1.4, 0.3, 3.0) };
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', (e) => this._onPointerUp(e));
      document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
      document.addEventListener('touchmove', (e) => {
        if (e.target === this.canvas) e.preventDefault();
      }, { passive: false });
    }

    _canvasPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    _onPointerDown(e) {
      Audio.unlock();
      const { x, y } = this._canvasPos(e);

      // 1. Hit-test real Ceiling Lamp Pull-Cord (upper right near x = 0.77W)
      const cordX = this.W * 0.77;
      if (Math.abs(x - cordX) < 38 && y < this.H * 0.24) {
        this.pullCordPull = 1.0;
        Audio.playSwitchClick();
        if (this.theater.state === 'idle') {
          this.setMode(this.mode === 'night' ? 'afternoon' : 'night', false);
          this._advanceSunsetStep();
        }
        return;
      }

      // 2. Hit-test Main Flashlight on front edge of oak table
      if (dist(x, y, this.flashlight.x, this.flashlight.y) <= 74 && this.flashlight.dragPointerId === null) {
        this.flashlight.dragPointerId = e.pointerId;
        this.flashlight.clickPulse = 0.7;
        Audio.playFlashlightClick(1.0);
        this.activePointers.set(e.pointerId, {
          kind: 'flashlight',
          startX: x, startY: y, lastX: x, lastY: y, moved: 0,
          offsetX: this.flashlight.x - x,
          startZ: this.flashlight.z
        });
        return;
      }

      // 3. Hit-test floating Soap Bubbles (pop with a real wet plip!)
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (dist(x, y, b.x, b.y) <= b.r + 22) {
          this.bubbles.splice(i, 1);
          Audio.playBubblePop();
          // Make the cat playfully bat when a bubble pops!
          const cat = this.objects.find((o) => o.id === 'cat');
          if (cat) {
            cat.anim.pawLift = 0.9;
            cat.anim.tailBoost = 0.8;
          }
          this._advanceSunsetStep();
          return;
        }
      }

      // 4. Hit-test Real Objects on the oak table (front-to-back)
      const sorted = [...this.objects].sort((a, b) => a.depth - b.depth);
      for (const obj of sorted) {
        if (obj.dragPointerId !== null) continue;
        const sc = lerp(1.18, 0.86, obj.depth);
        const dx = (x - obj.x) / (54 * sc);
        const dy = (y - (obj.y - 44 * sc)) / (58 * sc);
        if (dx * dx + dy * dy <= 1.0) {
          obj.dragPointerId = e.pointerId;
          obj.scaleX = 1.08;
          obj.scaleY = 0.93;
          this.activePointers.set(e.pointerId, {
            kind: 'object',
            target: obj,
            startX: x, startY: y, lastX: x, lastY: y, moved: 0,
            offsetX: obj.x - x,
            offsetY: obj.y - y
          });
          return;
        }
      }

      // 5. Tap on the living-room wall or window!
      if (y < this.tableBackY) {
        // Window tap -> gentle curtain sway + step sunset!
        if (x < this.W * 0.25 && y < this.H * 0.52) {
          Audio.playCurtainSlide();
          this._advanceSunsetStep();
          return;
        }
        // Wall tap -> aim flashlight gently toward tap & animate nearest object / release bubbles!
        this.flashlight.x = clamp(lerp(this.flashlight.x, x, 0.35), 110, this.W - 110);
        const bubObj = this.objects.find((o) => o.id === 'bubbles');
        if (bubObj) {
          this._spawnSoapBubbles(bubObj.x + 10, bubObj.y - 84, bubObj.depth, 4);
          Audio.playBubbleBlow();
        } else {
          Audio.playFlashlightClick(1.05);
        }
        const cat = this.objects.find((o) => o.id === 'cat');
        if (cat) cat.anim.pawLift = 0.85;
        this._advanceSunsetStep();
      } else {
        // Table tap -> slide flashlight smoothly toward touch
        this.flashlight.x = clamp(x, 110, this.W - 110);
        Audio.playWoodSlide();
        this._advanceSunsetStep();
      }
    }

    _onPointerMove(e) {
      const p = this.activePointers.get(e.pointerId);
      if (!p) return;
      const { x, y } = this._canvasPos(e);
      const dx = x - p.lastX;
      const dy = y - p.lastY;
      p.moved += Math.hypot(dx, dy);
      p.lastX = x;
      p.lastY = y;

      if (p.kind === 'flashlight') {
        this.flashlight.x = clamp(x + p.offsetX, 96, this.W - 96);
        // Dragging up/down slides flashlight closer/farther from objects (changes shadow size!)
        const zDelta = (p.startY - y) * 0.0028;
        this.flashlight.targetZ = clamp(p.startZ + zDelta, -0.45, -0.02);
        this.flashlight.z = this.flashlight.targetZ;
        if (p.moved > 50) Audio.playWoodSlide();
      } else if (p.kind === 'object') {
        const obj = p.target;
        obj.x = clamp(x + p.offsetX, 88, this.W - 88);
        const targetY = y + p.offsetY;
        obj.depth = this._tableYToDepth(targetY);
        obj.y = this._depthToTableY(obj.depth);
        if (Math.hypot(dx, dy) > 4) {
          Audio.playWoodSlide();
          // Natural physical inertia while sliding!
          if (obj.id === 'plant') obj.anim.swayVel = clamp(obj.anim.swayVel - dx * 0.06, -5, 5);
          if (obj.id === 'pitcher') obj.anim.slosh = Math.min(1.4, obj.anim.slosh + Math.abs(dx) * 0.025);
          if (obj.id === 'pinwheel') obj.anim.omega = Math.min(18, obj.anim.omega + Math.abs(dx) * 0.14);
          if (obj.id === 'horse') obj.anim.rockVel = clamp(obj.anim.rockVel - dx * 0.04, -3, 3);
        }
      }
    }

    _onPointerUp(e) {
      const p = this.activePointers.get(e.pointerId);
      if (!p) return;
      this.activePointers.delete(e.pointerId);

      if (p.kind === 'flashlight') {
        this.flashlight.dragPointerId = null;
        if (p.moved < 16 && this.theater.state === 'idle') {
          // Short tap on flashlight toggles 3-color cellophane lenses!
          this.setMode(this.mode === 'tricolor' ? 'night' : 'tricolor', false);
          Audio.playFlashlightClick(1.2);
          this._advanceSunsetStep();
        } else if (p.moved >= 25) {
          this._advanceSunsetStep();
        }
      } else if (p.kind === 'object') {
        const obj = p.target;
        obj.dragPointerId = null;
        this.lastInteractedObj = obj;
        if (p.moved < 18) {
          if (this.theater.state === 'active' && this.theater.heroObj !== obj) {
            this._setTheaterHero(obj);
          } else {
            this._interactWithObject(obj, true);
          }
        } else {
          Audio.playWoodPlace(obj.weight);
          this._advanceSunsetStep();
        }
      }
    }

    _update(dt) {
      this.time += dt;
      const th = this.theater;

      th.stepCooldown = Math.max(0, th.stepCooldown - dt);
      this.pullCordPull = Math.max(0, this.pullCordPull - dt * 3.2);
      this.flashlight.clickPulse = Math.max(0, this.flashlight.clickPulse - dt * 3.0);
      this.flashlight.z = lerp(this.flashlight.z, this.flashlight.targetZ, Math.min(1, dt * 5));

      if (this.breezeTimer > 0) {
        this.breezeTimer -= dt;
        if (this.breezeTimer <= 0) this.fanBtn.classList.remove('is-blowing');
      }

      // Smooth sunset progression outside window
      const targetProgress = th.state === 'idle' ? (th.steps / SUNSET_STEPS) : 1.0;
      th.visualProgress = lerp(th.visualProgress, targetProgress, Math.min(1, dt * 3.2));

      // Passive auto-step fallback so even a child watching without touching experiences Night Theater within ~39s (< 60s)!
      if (th.state === 'idle' && th.steps < SUNSET_STEPS) {
        th.autoTimer += dt;
        if (th.autoTimer >= AUTO_STEP_INTERVAL) {
          this._advanceSunsetStep(true);
        }
      }

      // Compute smooth physical lighting targets
      let wantDark = 0;
      let wantWarm = 0;
      let wantCurtain = 0;
      let wantTricolor = 0;
      let wantSpotlight = 0;

      if (th.state === 'entering' || th.state === 'active') {
        // ONE clear focused transformation: dark quiet room + ONE bright white spotlight!
        wantDark = 1.0;
        wantWarm = 0.0;
        wantCurtain = 1.0;
        wantTricolor = 0.0;
        wantSpotlight = 1.0;
      } else if (th.state === 'exiting') {
        wantDark = 0.0;
        wantWarm = 0.0;
        wantCurtain = 0.0;
        wantTricolor = 0.0;
        wantSpotlight = 0.0;
      } else if (this.mode === 'sunset') {
        wantDark = 0.42;
        wantWarm = 1.0;
      } else if (this.mode === 'night') {
        wantDark = 0.94;
        wantCurtain = 0.65;
      } else if (this.mode === 'tricolor') {
        wantDark = 0.94;
        wantCurtain = 0.85;
        wantTricolor = 1.0;
      } else {
        // Afternoon naturally deepens subtly as the sun sets across the 6 steps!
        wantDark = th.visualProgress * 0.42;
        wantWarm = Math.sin(th.visualProgress * Math.PI) * 0.85;
      }

      this.darkness = lerp(this.darkness, wantDark, Math.min(1, dt * 3.6));
      this.sunsetWarmth = lerp(this.sunsetWarmth, wantWarm, Math.min(1, dt * 3.6));
      this.curtainClose = lerp(this.curtainClose, wantCurtain, Math.min(1, dt * 3.4));
      this.tricolorMix = lerp(this.tricolorMix, wantTricolor, Math.min(1, dt * 3.8));
      th.spotlightMix = lerp(th.spotlightMix, wantSpotlight, Math.min(1, dt * 3.8));
      document.body.classList.toggle('room-dark', this.darkness > 0.58);

      // Update Single-Hero Night Spotlight Climax state machine!
      if (th.state === 'entering') {
        th.timer += dt;
        // Center flashlight smoothly onto the single Hero object
        if (this.flashlight.dragPointerId === null && th.heroObj) {
          this.flashlight.x = lerp(this.flashlight.x, th.heroObj.theaterTargetX || this.W * 0.5, Math.min(1, dt * 4.5));
        }
        for (const o of this.objects) {
          if (o.dragPointerId === null) {
            if (o.theaterTargetX != null) o.x = lerp(o.x, o.theaterTargetX, Math.min(1, dt * 4.0));
            if (o.theaterTargetDepth != null) {
              o.depth = lerp(o.depth, o.theaterTargetDepth, Math.min(1, dt * 4.0));
              o.y = this._depthToTableY(o.depth);
            }
          }
        }
        if (th.timer >= THEATER_ENTER_DUR) {
          th.state = 'active';
          th.timer = 0;
          // Start ONLY the single Hero's signature real motion (calm & crystal-clear!)
          if (th.heroObj) this._interactWithObject(th.heroObj, false);

          Audio.startMusicBox((beat) => {
            if (this.theater.state !== 'active' || !this.theater.heroObj) return;
            const h = this.theater.heroObj;
            if (h.id === 'cat' && beat % 4 === 1) {
              h.anim.pawLift = 1.0;
              h.anim.stretch = 0.85;
              h.anim.tailBoost = 0.9;
            } else if (h.id === 'pinwheel' && beat % 2 === 0) {
              if (h.anim.omega < 7) h.anim.omega += 5;
            } else if (h.id === 'plant' && beat % 4 === 0) {
              h.anim.swayVel += (beat % 8 === 0 ? 3.2 : -3.2);
            } else if (h.id === 'bubbles' && beat % 3 === 0) {
              this._spawnSoapBubbles(h.x + 10, h.y - 84, h.depth, 3);
            } else if (h.id === 'pitcher' && beat % 3 === 0) {
              h.anim.slosh = 1.0;
            } else if (h.id === 'horse' && beat % 2 === 0) {
              h.anim.rockVel += (beat % 4 === 0 ? 2.2 : -2.2);
            } else if (h.id === 'kettle' && beat % 3 === 0) {
              h.anim.rattle = 0.9;
              this._spawnKettleSteam(h.x - 42, h.y - 52, h.depth, 3);
            } else if (h.id === 'umbrella' && beat % 6 === 0) {
              h.anim.openTarget = h.anim.openTarget > 0.5 ? 0 : 1;
            }
          });
        }
      } else if (th.state === 'active') {
        th.timer += dt;
        // Keep objects smoothly settling into hero/wing positions unless actively dragged
        for (const o of this.objects) {
          if (o.dragPointerId === null) {
            if (o.theaterTargetX != null) o.x = lerp(o.x, o.theaterTargetX, Math.min(1, dt * 4.5));
            if (o.theaterTargetDepth != null) {
              o.depth = lerp(o.depth, o.theaterTargetDepth, Math.min(1, dt * 4.5));
              o.y = this._depthToTableY(o.depth);
            }
          }
        }
        // Keep flashlight calmly aligned on the hero unless dragged by player
        if (this.flashlight.dragPointerId === null && th.heroObj) {
          this.flashlight.x = lerp(this.flashlight.x, th.heroObj.x, Math.min(1, dt * 3.5));
        }

        if (th.timer >= THEATER_ACTIVE_DUR) {
          this._beginTheaterExit();
        }
      } else if (th.state === 'exiting') {
        th.timer += dt;
        for (const o of this.objects) {
          if (o.dragPointerId === null) {
            if (o.savedX != null) o.x = lerp(o.x, o.savedX, Math.min(1, dt * 3.0));
            if (o.savedDepth != null) {
              o.depth = lerp(o.depth, o.savedDepth, Math.min(1, dt * 3.0));
              o.y = this._depthToTableY(o.depth);
            }
          }
        }
        if (th.timer >= THEATER_EXIT_DUR) {
          this._finishTheater();
        }
      }

      th.sideLampsSlide = lerp(th.sideLampsSlide, this.mode === 'tricolor' && th.state === 'idle' ? 1 : 0, Math.min(1, dt * 4));

      // Update real physical animations on every table object
      for (const obj of this.objects) {
        const a = obj.anim;
        obj.scaleX = lerp(obj.scaleX, 1, Math.min(1, dt * 10));
        obj.scaleY = lerp(obj.scaleY, 1, Math.min(1, dt * 10));

        // Gravity landing bounce
        if (obj.jumpY < 0 || obj.jumpVy !== 0) {
          obj.jumpVy += 920 * dt;
          obj.jumpY += obj.jumpVy * dt;
          if (obj.jumpY >= 0) {
            obj.jumpY = 0;
            obj.jumpVy = 0;
            obj.scaleX = 1.08;
            obj.scaleY = 0.92;
          }
        }

        // Pinwheel angular momentum + air friction
        if (obj.id === 'pinwheel') {
          a.angle += a.omega * dt;
          a.omega *= Math.pow(0.55, dt);
          if (a.omega < 0.35) a.omega = 0.35; // gentle room draft
        }
        // Plant elastic leaf spring
        if (obj.id === 'plant') {
          a.swayVel += (-24 * a.sway - 3.6 * a.swayVel) * dt;
          a.sway += a.swayVel * dt;
        }
        // Wooden rocking horse pendulum physics
        if (obj.id === 'horse') {
          a.rockVel += (-18 * a.rock - 2.2 * a.rockVel) * dt;
          a.rock = clamp(a.rock + a.rockVel * dt, -0.36, 0.36);
        }
        // Glass pitcher water slosh damping
        if (obj.id === 'pitcher') {
          a.slosh = lerp(a.slosh, 0.08, Math.min(1, dt * 1.4));
        }
        // Cat paw & stretch decay
        if (obj.id === 'cat') {
          a.pawLift = Math.max(0, a.pawLift - dt * 1.5);
          a.stretch = Math.max(0, a.stretch - dt * 1.2);
          a.tailBoost = Math.max(0, a.tailBoost - dt * 0.9);
          a.headTilt = lerp(a.headTilt, 0, Math.min(1, dt * 3));
        }
        // Kettle rattle decay
        if (obj.id === 'kettle') {
          a.rattle = Math.max(0, a.rattle - dt * 1.1);
        }
        // Umbrella open/close spring
        if (obj.id === 'umbrella') {
          a.open = lerp(a.open, a.openTarget, Math.min(1, dt * 10));
        }
        // Bubbles bottle tilt recovery
        if (obj.id === 'bubbles') {
          a.tilt = lerp(a.tilt, 0, Math.min(1, dt * 7));
        }
      }

      // Update floating real soap bubbles
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.age += dt;
        const breezePush = this.breezeTimer > 0 ? 85 : 0;
        b.x += (b.vx + breezePush + Math.sin(this.time * 2.6 + b.wobblePhase) * 22) * dt;
        b.y += b.vy * dt;
        if (b.age >= b.life || b.y < -30 || b.x < -30 || b.x > this.W + 30) {
          this.bubbles.splice(i, 1);
        }
      }

      // Update rising kettle steam wisps
      for (let i = this.steams.length - 1; i >= 0; i--) {
        const s = this.steams[i];
        s.age += dt;
        s.x += (s.vx + Math.sin(this.time * 3 + i) * 14) * dt;
        s.y += s.vy * dt;
        s.r += 9 * dt;
        if (s.age >= s.life) this.steams.splice(i, 1);
      }
    }

    // ==========================================================
    // RENDERING — REAL COZY JAPANESE LIVING ROOM & TRUE OPTICS
    // ==========================================================
    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const lights = this._getActiveLights();

      // 1. Living Room Plaster Wall (lit realistically by time of day + sunset warmth)
      this._renderLivingRoomWall(ctx, lights);

      // 2. Real Left Window (Sky with setting Sun / Moon + Swaying Curtains)
      this._renderWindow(ctx);

      // 3. Real Wooden Wall Clock (hands move 3:00 -> 8:00) & Ceiling Lamp Pull-Cord
      this._renderWallFixtures(ctx);

      // 4. REAL OPTICAL WALL SHADOWS (clipped strictly to the living room wall!)
      this._renderWallShadows(ctx, lights);

      // 5. Real Wooden Baseboard (巾木)
      this._renderBaseboard(ctx);

      // 6. Real Oak Wood Low Table (ローテーブル)
      this._renderOakTable(ctx, lights);

      // 7. Real Objects on the Table (sorted back-to-front by depth!)
      const sortedObjs = [...this.objects].sort((a, b) => b.depth - a.depth);
      for (const obj of sortedObjs) {
        this._renderTableObject(ctx, obj, lights);
      }

      // 8. Real Steam Wisps & Iridescent Soap Bubbles floating in the room air
      this._renderAirbornePhysics(ctx);

      // 9. Soft Volumetric Flashlight Beam Cones + Illuminated Dust Motes
      this._renderFlashlightBeams(ctx, lights);

      // 10. Real Handheld Flashlight(s) on the Front Edge of the Table
      this._renderFlashlights(ctx, lights);

      ctx.restore();
    }

    _renderLivingRoomWall(ctx, lights) {
      // Base wall color smoothly transitions: Warm Cream Afternoon -> Golden Sunset -> Cozy Dark Night Room
      const dayWall = lerpColor('#f2eadb', '#e8c4a2', this.sunsetWarmth);
      const wallCol = lerpColor(dayWall, '#21273b', this.darkness);
      const wallBot = lerpColor(lerpColor('#e4d7c1', '#d6a37e', this.sunsetWarmth), '#191e30', this.darkness);

      const wg = ctx.createLinearGradient(0, 0, 0, this.tableBackY);
      wg.addColorStop(0, wallCol);
      wg.addColorStop(1, wallBot);
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, this.W, this.tableBackY);

      if (this.wallTexture) {
        ctx.fillStyle = this.wallTexture;
        ctx.fillRect(0, 0, this.W, this.tableBackY);
      }

      // Real diagonal afternoon/sunset sunlight patch from the left window onto the wall!
      const sunVisibility = (1 - this.darkness * 0.92) * (1 - this.curtainClose);
      if (sunVisibility > 0.04) {
        ctx.save();
        const slant = 90 + this.theater.visualProgress * 220;
        const winR = this.W * 0.23;
        ctx.beginPath();
        ctx.moveTo(winR, this.H * 0.11);
        ctx.lineTo(winR + slant + 220, this.tableBackY);
        ctx.lineTo(winR + slant - 40, this.tableBackY);
        ctx.lineTo(winR, this.H * 0.46);
        ctx.closePath();
        const sg = ctx.createLinearGradient(winR, this.H * 0.14, winR + slant + 180, this.tableBackY);
        const tint = this.sunsetWarmth > 0.35 ? '255, 194, 128' : '255, 246, 214';
        sg.addColorStop(0, `rgba(${tint}, ${0.32 * sunVisibility})`);
        sg.addColorStop(1, `rgba(${tint}, ${0.06 * sunVisibility})`);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.restore();
      }

      // Real circular spotlight illumination pools cast onto the wall by the Flashlight(s)!
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, this.W, this.tableBackY);
      ctx.clip();
      const spotMix = this.theater.spotlightMix;
      for (const l of lights) {
        const spotY = lerp(this.tableBackY * 0.56, this.tableBackY * 0.52, spotMix);
        if (this.tricolorMix > 0.2) {
          const spotR = Math.min(this.W * 0.44, 410) * (1.05 - l.z * 0.35);
          const rad = ctx.createRadialGradient(l.x, spotY, 18, l.x, spotY, spotR);
          rad.addColorStop(0, l.beamColor.replace(/[\d.]+\)$/, `${0.72 * this.tricolorMix})`));
          rad.addColorStop(0.55, l.beamColor.replace(/[\d.]+\)$/, `${0.28 * this.tricolorMix})`));
          rad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(l.x, spotY, spotR, 0, Math.PI * 2);
          ctx.fill();
        } else if (spotMix > 0.15) {
          // ONE crisp, dazzling bright circular flashlight spotlight on the dark wall!
          const spotR = Math.min(this.W * 0.34, this.tableBackY * 0.66);
          const rad = ctx.createRadialGradient(l.x, spotY, spotR * 0.62, l.x, spotY, spotR * 1.08);
          rad.addColorStop(0, `rgba(255, 248, 226, ${0.92 * spotMix})`);
          rad.addColorStop(0.76, `rgba(255, 240, 204, ${0.78 * spotMix})`);
          rad.addColorStop(0.92, `rgba(255, 224, 168, ${0.22 * spotMix})`);
          rad.addColorStop(1, 'rgba(255, 224, 168, 0)');
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(l.x, spotY, spotR * 1.12, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const spotR = Math.min(this.W * 0.44, 400) * (1.05 - l.z * 0.35);
          const boost = lerp(0.22, 0.72, this.darkness);
          const rad = ctx.createRadialGradient(l.x, spotY, 18, l.x, spotY, spotR);
          rad.addColorStop(0, `rgba(255, 246, 218, ${boost})`);
          rad.addColorStop(0.55, `rgba(255, 236, 188, ${boost * 0.38})`);
          rad.addColorStop(1, 'rgba(255, 236, 188, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(l.x, spotY, spotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _renderWindow(ctx) {
      const wx = this.W * 0.04;
      const wy = this.H * 0.10;
      const ww = Math.min(220, this.W * 0.19);
      const wh = this.H * 0.40;
      const p = this.mode === 'night' || this.mode === 'tricolor' ? 1.0
        : this.mode === 'sunset' ? 0.65
          : this.theater.visualProgress;

      ctx.save();

      // Sky outside the living room window
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy, ww, wh);
      ctx.clip();

      const skyTop = p < 0.55
        ? lerpColor('#82c0e8', '#e3835d', p / 0.55)
        : lerpColor('#e3835d', '#141b38', (p - 0.55) / 0.45);
      const skyBot = p < 0.55
        ? lerpColor('#d6eef8', '#f7be7c', p / 0.55)
        : lerpColor('#f7be7c', '#263059', (p - 0.55) / 0.45);

      const sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
      sg.addColorStop(0, skyTop);
      sg.addColorStop(1, skyBot);
      ctx.fillStyle = sg;
      ctx.fillRect(wx, wy, ww, wh);

      // Real setting Sun outside the window (visibly sinks across the 6 steps!)
      const sunY = lerp(wy + wh * 0.22, wy + wh * 1.06, clamp(p * 1.15, 0, 1));
      const sunX = wx + ww * 0.56;
      if (p < 0.88) {
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 44);
        sunGlow.addColorStop(0, p > 0.4 ? 'rgba(255, 190, 110, 0.95)' : 'rgba(255, 250, 210, 0.95)');
        sunGlow.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p > 0.45 ? '#ffba66' : '#fff6c8';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Real evening stars & crescent moon appearing as dusk deepens
      if (p > 0.62) {
        const na = clamp((p - 0.62) / 0.35, 0, 1);
        ctx.fillStyle = `rgba(255, 246, 205, ${na})`;
        [[0.25, 0.25, 1.6], [0.76, 0.20, 1.8], [0.42, 0.44, 1.3], [0.82, 0.48, 1.5], [0.22, 0.62, 1.2]].forEach(([fx, fy, r]) => {
          ctx.beginPath();
          ctx.arc(wx + ww * fx, wy + wh * fy, r, 0, Math.PI * 2);
          ctx.fill();
        });
        // Real subtle crescent moon
        ctx.save();
        ctx.translate(wx + ww * 0.64, wy + wh * 0.30);
        ctx.fillStyle = `rgba(255, 240, 175, ${na})`;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skyTop;
        ctx.beginPath();
        ctx.arc(5.5, -3, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Distant silhouetted neighborhood rooftops & trees outside window
      ctx.fillStyle = lerpColor('#8ca08c', '#14192b', this.darkness);
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh);
      ctx.lineTo(wx, wy + wh * 0.80);
      ctx.lineTo(wx + ww * 0.35, wy + wh * 0.72);
      ctx.lineTo(wx + ww * 0.62, wy + wh * 0.82);
      ctx.lineTo(wx + ww * 0.84, wy + wh * 0.74);
      ctx.lineTo(wx + ww, wy + wh * 0.82);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Wooden window mullions & outer sash frame
      const frameCol = lerpColor('#b89166', '#463b36', this.darkness);
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 7;
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wx + ww * 0.5, wy); ctx.lineTo(wx + ww * 0.5, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.52); ctx.lineTo(wx + ww, wy + wh * 0.52);
      ctx.stroke();

      // Real Linen Curtains (smoothly draw shut when night falls!)
      const cWidth = lerp(ww * 0.16, ww * 0.52, this.curtainClose);
      const curtCol = lerpColor('#efe5d4', '#4d4a5e', this.darkness);
      const curtFold = lerpColor('#d9cbb4', '#38364a', this.darkness);
      const sway = Math.sin(this.time * 1.4) * (this.breezeTimer > 0 ? 7 : 2) * (1 - this.curtainClose);

      // Left curtain panel
      ctx.fillStyle = curtCol;
      ctx.beginPath();
      ctx.moveTo(wx - 8, wy - 8);
      ctx.lineTo(wx + cWidth, wy - 8);
      ctx.quadraticCurveTo(wx + cWidth + sway, wy + wh * 0.5, wx + cWidth + sway * 1.4, wy + wh + 14);
      ctx.lineTo(wx - 8, wy + wh + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = curtFold;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right curtain panel
      ctx.fillStyle = curtCol;
      ctx.beginPath();
      ctx.moveTo(wx + ww + 8, wy - 8);
      ctx.lineTo(wx + ww - cWidth, wy - 8);
      ctx.quadraticCurveTo(wx + ww - cWidth + sway, wy + wh * 0.5, wx + ww - cWidth + sway * 1.4, wy + wh + 14);
      ctx.lineTo(wx + ww + 8, wy + wh + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wooden curtain rod
      ctx.strokeStyle = lerpColor('#825c3c', '#3d3028', this.darkness);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx - 16, wy - 10);
      ctx.lineTo(wx + ww + 16, wy - 10);
      ctx.stroke();

      ctx.restore();
    }

    _renderWallFixtures(ctx) {
      // 1. Minimalist Real Oak Wall Clock (hands move 3:00 -> 8:00 as sunset progresses!)
      const cx = this.W * 0.88;
      const cy = this.H * 0.22;
      const r = 30;
      const faceCol = lerpColor('#faf5eb', '#3a3f54', this.darkness);
      const rimCol = lerpColor('#b38456', '#4a3d36', this.darkness);
      const handCol = lerpColor('#4a382c', '#dfd8c8', this.darkness);

      ctx.save();
      ctx.translate(cx, cy);
      // Soft wall shadow under clock
      ctx.fillStyle = 'rgba(20, 16, 12, 0.16)';
      ctx.beginPath();
      ctx.arc(3, 5, r + 2, 0, Math.PI * 2);
      ctx.fill();

      // Oak bezel & cream dial
      ctx.fillStyle = faceCol;
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 12 minimalist hour dots (zero text/digits!)
      ctx.fillStyle = handCol;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r - 6.5), Math.sin(a) * (r - 6.5), i % 3 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hour & Minute hands advancing from 3:00 to 8:00 with sunset!
      const hours = 3.0 + this.theater.visualProgress * 5.0;
      const hrAng = (hours / 12) * Math.PI * 2 - Math.PI / 2;
      const minAng = ((hours % 1) * Math.PI * 2) - Math.PI / 2;
      ctx.strokeStyle = handCol;
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(hrAng) * (r * 0.52), Math.sin(hrAng) * (r * 0.52));
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(minAng) * (r * 0.72), Math.sin(minAng) * (r * 0.72));
      ctx.stroke();

      // Tiny sunset-step progress ring dots subtly around the 6 bottom-half ticks
      ctx.restore();

      // 2. Real Ceiling Lamp Pull-Cord (電気のひも — tap to click lights off/on!)
      const cordX = this.W * 0.77;
      const cordLen = this.H * 0.14 + this.pullCordPull * 18;
      ctx.save();
      ctx.strokeStyle = lerpColor('#9c8a78', '#70758c', this.darkness);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cordX, 0);
      ctx.lineTo(cordX, cordLen);
      ctx.stroke();
      // Little wooden pull bead
      ctx.fillStyle = lerpColor('#b8824e', '#705a46', this.darkness);
      ctx.strokeStyle = lerpColor('#5c3d22', '#26201c', this.darkness);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cordX, cordLen + 6, 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _renderWallShadows(ctx, lights) {
      ctx.save();
      // Clip shadows strictly to the living room wall!
      ctx.beginPath();
      ctx.rect(0, 0, this.W, this.tableBackY);
      ctx.clip();

      const useMultiply = this.tricolorMix > 0.25;
      if (useMultiply) {
        ctx.globalCompositeOperation = 'multiply';
      }

      const spotMix = this.theater.spotlightMix;
      const hero = this.theater.heroObj;

      // Draw projected wall shadows for EVERY light and EVERY object!
      // During Single-Hero Spotlight Climax, non-hero wing objects sit outside the tight beam cone,
      // leaving ONE monumental, razor-sharp hero silhouette with ZERO overlapping visual clutter!
      for (const light of lights) {
        for (const obj of this.objects) {
          const isNonHeroInSpotlight = spotMix > 0.15 && hero && obj !== hero;
          const beamVisibility = isNonHeroInSpotlight ? Math.max(0, 1 - spotMix * 1.25) : 1.0;
          if (beamVisibility <= 0.02) continue;

          const proj = this._projectToWall(light, obj.x, obj.y, obj.depth);
          const sc = proj.scale;
          const jumpLift = obj.jumpY * sc * 0.75;

          // Glass water pitcher casts translucent glass frame + REAL shimmering optical caustics!
          const isGlass = obj.id === 'pitcher';

          // Subtle crisp micro-penumbra pass
          ctx.save();
          ctx.translate(proj.wx, proj.wy + jumpLift);
          const penScale = lerp(1.028, 1.012, spotMix);
          ctx.scale(sc * penScale, sc * penScale);
          Obj.buildWallShadowPath(ctx, obj.id, this.time, obj.anim);
          ctx.fillStyle = light.shadowColor;
          ctx.globalAlpha = (isGlass ? 0.18 : 0.24) * beamVisibility;
          ctx.fill();
          Obj.strokeWallShadowDetails(ctx, obj.id, this.time, obj.anim, light.shadowColor);
          ctx.restore();

          // Razor-sharp core optical umbra pass!
          ctx.save();
          ctx.translate(proj.wx, proj.wy + jumpLift);
          ctx.scale(sc, sc);
          Obj.buildWallShadowPath(ctx, obj.id, this.time, obj.anim);
          ctx.fillStyle = light.shadowColor;
          ctx.globalAlpha = (isGlass ? 0.42 : lerp(0.86, 0.96, spotMix)) * beamVisibility;
          ctx.fill();
          Obj.strokeWallShadowDetails(ctx, obj.id, this.time, obj.anim, light.shadowColor);
          ctx.restore();

          // Real optical water caustics projected onto the wall through the glass pitcher!
          if (isGlass) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const slosh = obj.anim.slosh || 0.1;
            const cAlpha = lerp(0.14, 0.34, this.darkness) * (0.65 + slosh * 0.45);
            ctx.translate(proj.wx, proj.wy - 34 * sc + jumpLift);
            // Soft bright refracted light pool through the clear water
            const pool = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * sc);
            pool.addColorStop(0, `rgba(215, 246, 255, ${cAlpha * 0.8})`);
            pool.addColorStop(1, 'rgba(215, 246, 255, 0)');
            ctx.fillStyle = pool;
            ctx.beginPath();
            ctx.ellipse(0, 0, 20 * sc, 24 * sc, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `rgba(232, 252, 255, ${cAlpha})`;
            ctx.lineWidth = Math.max(1.4, sc * 0.85);
            ctx.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              const w = Math.sin(this.time * (4.5 + slosh * 5) + k * 2.1) * (8 + slosh * 12) * sc * 0.35;
              ctx.beginPath();
              ctx.moveTo(-12 * sc, k * 9 * sc + w * 0.5);
              ctx.quadraticCurveTo(0, k * 9 * sc - w, 12 * sc, k * 9 * sc + w * 0.4);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Real optical shadow of floating soap bubbles (translucent ring + bright focal lensing dot!)
        for (const b of this.bubbles) {
          const proj = this._projectToWall(light, b.x, b.y, b.depth);
          const br = b.r * proj.scale * 0.92;
          const by = proj.wy - (this.tableBackY - b.y) * proj.scale * 0.75;
          ctx.save();
          ctx.strokeStyle = light.shadowColor;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = Math.max(2, proj.scale * 1.4);
          ctx.beginPath();
          ctx.arc(proj.wx, by, br, 0, Math.PI * 2);
          ctx.stroke();

          // Bright focal dot inside bubble shadow (real optical bubble lensing!)
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(255, 252, 232, ${lerp(0.12, 0.38, this.darkness)})`;
          ctx.beginPath();
          ctx.arc(proj.wx, by, Math.max(2.5, br * 0.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Subtle wispy shadow of rising kettle steam
        for (const st of this.steams) {
          const proj = this._projectToWall(light, st.x, st.y, st.depth);
          const fade = Math.max(0, 1 - st.age / st.life);
          const sy = proj.wy - (this.tableBackY - st.y) * proj.scale * 0.7;
          ctx.save();
          ctx.fillStyle = light.shadowColor;
          ctx.globalAlpha = fade * 0.16;
          ctx.beginPath();
          ctx.arc(proj.wx, sy, st.r * proj.scale * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
    }

    _renderBaseboard(ctx) {
      const col = lerpColor('#b8946e', '#2d2d3d', this.darkness);
      const topHi = lerpColor('#d9be9c', '#45485e', this.darkness);
      ctx.fillStyle = col;
      ctx.fillRect(0, this.tableBackY - 8, this.W, 10);
      ctx.fillStyle = topHi;
      ctx.fillRect(0, this.tableBackY - 8, this.W, 2);
    }

    _renderOakTable(ctx, lights) {
      // Lower floor edge visible behind/below front lip of table
      ctx.fillStyle = lerpColor('#8f6d4c', '#141724', this.darkness);
      ctx.fillRect(0, this.tableFrontY, this.W, this.H - this.tableFrontY);

      // Natural Oak Tabletop surface
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      ctx.clip();

      if (this.woodTexture) {
        ctx.fillStyle = this.woodTexture;
        ctx.fillRect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      } else {
        ctx.fillStyle = '#c49666';
        ctx.fillRect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      }

      // Realistic darkening & sunset tint over oak table
      if (this.sunsetWarmth > 0.05) {
        ctx.fillStyle = `rgba(210, 105, 42, ${this.sunsetWarmth * 0.22})`;
        ctx.fillRect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      }
      if (this.darkness > 0.02) {
        ctx.fillStyle = `rgba(18, 22, 42, ${this.darkness * 0.68})`;
        ctx.fillRect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      }

      // Soft warm specular light pools on the polished wood in front of each flashlight
      for (const l of lights) {
        const g = ctx.createRadialGradient(l.x, this.tableFrontY - 30, 8, l.x, this.tableBackY + 40, 260);
        g.addColorStop(0, l.beamColor);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.fillRect(0, this.tableBackY, this.W, this.tableFrontY - this.tableBackY);
      }
      ctx.restore();

      // Solid beveled front edge of oak table
      ctx.fillStyle = lerpColor('#9c6e42', '#26232f', this.darkness);
      ctx.fillRect(0, this.tableFrontY - 4, this.W, 14);
      ctx.fillStyle = lerpColor('#d4aa7c', '#454354', this.darkness);
      ctx.fillRect(0, this.tableFrontY - 4, this.W, 2.5);
    }

    _renderTableObject(ctx, obj, lights) {
      const sc = lerp(1.18, 0.86, obj.depth);
      const mainL = lights[Math.floor(lights.length / 2)] || lights[0];
      const lightDir = clamp((obj.x - mainL.x) / 360, -1, 1);

      ctx.save();
      ctx.translate(obj.x, obj.y + obj.jumpY);

      // Grounded table contact shadow right beneath base
      ctx.fillStyle = `rgba(28, 20, 14, ${lerp(0.28, 0.52, this.darkness)})`;
      ctx.beginPath();
      ctx.ellipse(lightDir * 5, -obj.jumpY + 2, 28 * sc, 7.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(sc * obj.scaleX, sc * obj.scaleY);
      Obj.drawRealObject(ctx, obj.id, this.time + obj.uid * 0.5, obj.anim, lightDir, 0.4 + this.darkness * 0.6);
      ctx.restore();
    }

    _renderAirbornePhysics(ctx) {
      // Soft translucent kettle steam wisps
      for (const s of this.steams) {
        const a = Math.max(0, 1 - s.age / s.life) * 0.32;
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Real iridescent translucent soap bubbles!
      for (const b of this.bubbles) {
        const sc = lerp(1.1, 0.85, b.depth);
        const r = b.r * sc;
        ctx.save();
        ctx.translate(b.x, b.y);
        const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
        bg.addColorStop(0.65, 'rgba(180, 232, 255, 0.18)');
        bg.addColorStop(0.88, 'rgba(255, 195, 235, 0.34)');
        bg.addColorStop(1, 'rgba(160, 240, 220, 0.48)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Crisp specular window reflection dot on bubble surface
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _renderFlashlightBeams(ctx, lights) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const spotMix = this.theater.spotlightMix;

      for (const l of lights) {
        const zShift = (l.z + 0.32) * 52;
        const lensY = l.y - zShift - 24;
        const spread = spotMix > 0.2
          ? Math.min(this.W * 0.28, 280)
          : 230 * (1.1 - l.z * 0.45);
        // Keep beam glow bright over the table and fade gently into the wall so the hero silhouette stays razor-sharp!
        const endY = spotMix > 0.2 ? this.tableBackY * 0.52 : this.tableBackY * 0.22;
        const cg = ctx.createLinearGradient(l.x, lensY, l.x, endY);
        cg.addColorStop(0, l.beamColor);
        cg.addColorStop(0.55, spotMix > 0.2 ? 'rgba(255, 244, 212, 0.12)' : 'rgba(255, 244, 212, 0.08)');
        cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(l.x - 18, lensY);
        ctx.lineTo(l.x - spread, endY);
        ctx.lineTo(l.x + spread, endY);
        ctx.lineTo(l.x + 18, lensY);
        ctx.closePath();
        ctx.fill();
      }

      // Real floating sunlit/flashlight-lit dust motes!
      for (const d of this.dustMotes) {
        const px = ((d.x + Math.sin(this.time * 0.16 * d.speed + d.phase) * 0.03) * this.W + this.W) % this.W;
        const py = d.y * this.tableFrontY;
        const a = (0.14 + 0.26 * Math.abs(Math.sin(this.time * d.speed + d.phase))) * (0.4 + this.darkness * 0.6);
        ctx.fillStyle = `rgba(255, 248, 224, ${a})`;
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _renderFlashlights(ctx, lights) {
      for (const l of lights) {
        const isMain = l.id === 'center';
        const slideOffset = isMain ? 0 : (1 - this.theater.sideLampsSlide) * 70;
        const fx = l.x;
        const fy = l.y + slideOffset;
        const zShift = (l.z + 0.32) * 52; // physically shifts closer/farther on the table!

        ctx.save();
        ctx.translate(fx, fy - zShift);
        const s = isMain ? (1 + this.flashlight.clickPulse * 0.08) : 0.86;
        ctx.scale(s, s);

        // Contact shadow under flashlight body
        ctx.fillStyle = 'rgba(15, 12, 10, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 14, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brushed aluminum/slate flashlight cylinder pointing UP toward the wall
        const bodyG = ctx.createLinearGradient(-16, 0, 16, 0);
        bodyG.addColorStop(0, '#495261');
        bodyG.addColorStop(0.35, '#8691a1');
        bodyG.addColorStop(0.75, '#4c5666');
        bodyG.addColorStop(1, '#2f3642');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = '#222730';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-14, -10, 28, 30, 6) : ctx.rect(-14, -10, 28, 30);
        ctx.fill();
        ctx.stroke();

        // Rubber grip ribs
        ctx.strokeStyle = 'rgba(28, 32, 40, 0.55)';
        ctx.lineWidth = 2;
        for (let gy = 0; gy <= 12; gy += 4) {
          ctx.beginPath();
          ctx.moveTo(-11, gy); ctx.lineTo(11, gy);
          ctx.stroke();
        }

        // Flared lamp head / bezel
        ctx.beginPath();
        ctx.moveTo(-15, -8);
        ctx.lineTo(-21, -24);
        ctx.lineTo(21, -24);
        ctx.lineTo(15, -8);
        ctx.closePath();
        ctx.fillStyle = bodyG;
        ctx.fill();
        ctx.stroke();

        // Glowing glass lens (colored cellophane tint on side lamps!)
        ctx.beginPath();
        ctx.ellipse(0, -24, 19, 6.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = l.lensColor;
        ctx.fill();
        ctx.strokeStyle = '#2d333d';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Tactile orange/red power button on main flashlight
        if (isMain) {
          ctx.fillStyle = '#e0664a';
          ctx.beginPath();
          ctx.arc(0, -1, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#5c261a';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    _loop(ts) {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      this._update(dt);
      this._render();

      requestAnimationFrame((next) => this._loop(next));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.roomGame = new LivingRoomShadowGame();
  });
})(window);

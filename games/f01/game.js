(function (global) {
  'use strict';

  const Shapes = global.KageShapes;
  const Audio = global.KageAudio;

  const MODES = ['morning', 'sunset', 'prism', 'night'];
  const MODE_THEMES = {
    morning: {
      wallTop: '#fff3cf',
      wallBottom: '#fde5b4',
      floorTop: '#f8e6c2',
      floorBottom: '#ebd0a2',
      molding: '#d7b17c',
      beamColor: 'rgba(255, 244, 196, 0.28)',
      shadowFill: 'rgba(54, 41, 88, 0.72)',
      shadowStroke: 'rgba(42, 30, 72, 0.22)',
      sunCore: '#ffd644',
      sunRim: '#ff9d2e',
      auraColor: 'rgba(255, 214, 112, 0.48)'
    },
    sunset: {
      wallTop: '#ff9a8b',
      wallBottom: '#ffd1a3',
      floorTop: '#f6c8a8',
      floorBottom: '#d99891',
      molding: '#b86c70',
      beamColor: 'rgba(255, 210, 150, 0.25)',
      shadowFill: 'rgba(84, 34, 86, 0.72)',
      shadowStroke: 'rgba(64, 22, 68, 0.24)',
      sunCore: '#ff7d6b',
      sunRim: '#ff4f79',
      auraColor: 'rgba(255, 165, 196, 0.55)'
    },
    prism: {
      wallTop: '#f5edff',
      wallBottom: '#e3f7ff',
      floorTop: '#fdf7ff',
      floorBottom: '#efe8fa',
      molding: '#cbb8e6',
      beamColor: 'rgba(215, 196, 255, 0.24)',
      shadowFill: 'rgba(92, 62, 138, 0.55)',
      shadowStroke: 'rgba(130, 88, 190, 0.18)',
      sunCore: '#ffffff',
      sunRim: '#b388ff',
      auraColor: 'rgba(150, 232, 255, 0.58)'
    },
    night: {
      wallTop: '#17193a',
      wallBottom: '#292b5e',
      floorTop: '#242754',
      floorBottom: '#1a1b3d',
      molding: '#3e407a',
      beamColor: 'rgba(255, 240, 175, 0.14)',
      shadowFill: 'rgba(11, 11, 32, 0.88)',
      shadowStroke: 'rgba(160, 180, 255, 0.34)',
      sunCore: '#fff099',
      sunRim: '#ffd452',
      auraColor: 'rgba(182, 212, 255, 0.5)'
    }
  };

  const STARTER_IDS = ['teapot', 'cactus', 'croissant', 'parasol'];
  const MAX_STAGE_OBJECTS = 6;
  const MAX_FREED_SHADOWS = 6;
  const PEEL_DISTANCE = 112;
  const STAGE_SCALE = 1.18;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  class KageGame {
    constructor() {
      this.canvas = document.getElementById('stage');
      this.ctx = this.canvas.getContext('2d');
      this.dpr = 1;
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.horizonY = this.H * 0.29;
      this.time = 0;
      this.lastTs = 0;

      this.mode = 'morning';
      this.sun = {
        x: this.W * 0.28,
        y: this.H * 0.14,
        vx: 0,
        vy: 0,
        radius: 44,
        pulse: 0,
        spin: 0,
        whipEnergy: 0,
        dragPointerId: null
      };

      this.objects = [];
      this.freedShadows = [];
      this.particles = [];
      this.ripples = [];
      this.breezeLines = [];
      this.ambientDots = [];
      this.nightStars = [];

      this.mysteryBag = [];
      this.nextId = 1;

      this.activePointers = new Map();
      this.lastTapPos = { x: this.W * 0.5, y: this.H * 0.55, age: 99 };

      // Fusion tracking
      this.fusionGroups = [];
      this.prevFusionKeys = new Set();

      // Dance party state
      this.partyActive = false;
      this.partyBeatPulse = 0;

      // Subtle paper grain pattern
      this.grainPattern = this._createGrainPattern();

      this._initAmbient();
      this._resize();
      this._spawnStarters();
      this._buildHud();
      this._bindEvents();

      // Gentle welcome peek on first shadow
      setTimeout(() => {
        if (this.objects.length > 0 && !this.objects[0].shadowAwake) {
          const obj = this.objects[0];
          obj.shadowAwake = true;
          obj.shadowMood = 'happy';
          obj.shadowBounce = 0.7;
          this._spawnEmoteParticles(obj.shadowCenter.x, obj.shadowCenter.y, obj.shadowShape, 3);
        }
      }, 750);

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _createGrainPattern() {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const g = c.getContext('2d');
      for (let i = 0; i < 360; i++) {
        const x = Math.random() * 96;
        const y = Math.random() * 96;
        const a = Math.random() * 0.045;
        g.fillStyle = Math.random() > 0.5 ? `rgba(120, 82, 46, ${a})` : `rgba(255, 255, 255, ${a})`;
        g.fillRect(x, y, 2, 2);
      }
      return this.ctx.createPattern(c, 'repeat');
    }

    _initAmbient() {
      this.ambientDots = [];
      for (let i = 0; i < 28; i++) {
        this.ambientDots.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.5 + Math.random() * 2.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.7
        });
      }
      this.nightStars = [];
      for (let i = 0; i < 36; i++) {
        this.nightStars.push({
          x: (Math.random() - 0.5) * 180,
          y: Math.random() * 140,
          r: 1.2 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          isCross: Math.random() > 0.6
        });
      }
    }

    _resize() {
      const oldW = this.W || window.innerWidth;
      const oldH = this.H || window.innerHeight;
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.W * this.dpr);
      this.canvas.height = Math.floor(this.H * this.dpr);
      this.horizonY = Math.max(135, Math.min(250, this.H * 0.29));

      // Keep sun and objects nicely inside new viewport
      const sx = this.W / Math.max(1, oldW);
      const sy = this.H / Math.max(1, oldH);
      this.sun.x = clamp(this.sun.x * sx, 76, this.W - 76);
      this.sun.y = clamp(this.sun.y * sy, 56, this.horizonY + 10);

      for (const obj of this.objects) {
        obj.x = clamp(obj.x * sx, 74, this.W - 74);
        obj.y = clamp(obj.y * sy, this.horizonY + 56, this.H - 125);
      }
      for (const fs of this.freedShadows) {
        fs.x = clamp(fs.x * sx, 68, this.W - 68);
        fs.y = clamp(fs.y * sy, this.horizonY + 48, this.H - 120);
      }
    }

    _nextMysteryShape() {
      if (this.mysteryBag.length === 0) {
        this.mysteryBag = Shapes.MYSTERY_DEFS.map((d) => d.id);
        for (let i = this.mysteryBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = this.mysteryBag[i];
          this.mysteryBag[i] = this.mysteryBag[j];
          this.mysteryBag[j] = tmp;
        }
      }
      return this.mysteryBag.pop();
    }

    _createObject(typeId, x, y) {
      const defIdx = Shapes.OBJECT_DEFS.findIndex((d) => d.id === typeId);
      return {
        uid: this.nextId++,
        typeId,
        seed: defIdx >= 0 ? defIdx : 0,
        x,
        y,
        vx: 0,
        vy: 0,
        scaleX: 1,
        scaleY: 1,
        jumpY: 0,
        jumpVy: 0,
        wiggle: 0,
        happyTimer: 0,
        // Shadow state
        shadowless: false,
        shadowShape: typeId,
        shadowIsMystery: false,
        shadowIsSwapped: false,
        shadowAwake: false,
        shadowMood: 'happy',
        shadowMoodTimer: 0,
        shadowBounce: 0,
        shadowDizzy: 0,
        blinkPhase: Math.random() * 10,
        // Elastic pull offset while tugging shadow
        pullX: 0,
        pullY: 0,
        pullVx: 0,
        pullVy: 0,
        // Sneeze animation when bare object is tapped
        sneezeTimer: 0,
        // Cached shadow geometry updated every frame
        shadowSkew: 0,
        shadowStretch: 1,
        shadowCenter: { x, y: y + 52 },
        shadowTip: { x, y: y + 96 },
        shadowRadius: 46,
        fusionGroupId: -1,
        // Dragging
        dragPointerId: null,
        shadowDragPointerId: null
      };
    }

    _spawnStarters() {
      this.objects = [];
      const floorTop = this.horizonY + 70;
      const floorBot = this.H - 165;
      const midY = lerp(floorTop, floorBot, 0.44);
      const positions = [
        [0.21, midY - 12],
        [0.41, midY + 26],
        [0.61, midY - 18],
        [0.80, midY + 18]
      ];
      STARTER_IDS.forEach((id, i) => {
        const x = clamp(this.W * positions[i][0], 90, this.W - 90);
        const y = clamp(positions[i][1], floorTop, floorBot);
        const obj = this._createObject(id, x, y);
        obj.jumpY = -36 - i * 10;
        this.objects.push(obj);
      });
    }

    _buildHud() {
      // Toy dock buttons
      const dock = document.getElementById('toy-dock');
      dock.innerHTML = '';
      this.toyButtons = new Map();

      Shapes.OBJECT_DEFS.forEach((def, idx) => {
        const btn = document.createElement('button');
        btn.className = 'toy-btn';
        btn.type = 'button';
        btn.setAttribute('aria-label', def.id);
        const c = document.createElement('canvas');
        Shapes.renderToyIcon(c, def.id);
        btn.appendChild(c);
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Audio.unlock();
          this._onToyDockTap(def.id, idx);
        });
        dock.appendChild(btn);
        this.toyButtons.set(def.id, btn);
      });
      this._syncDockButtons();

      // Light mode buttons
      this.modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
      this.modeButtons.forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Audio.unlock();
          this.setMode(btn.dataset.mode);
        });
      });

      // Sound toggle
      const sndBtn = document.getElementById('btn-sound');
      sndBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const next = !Audio.enabled;
        Audio.setEnabled(next);
        sndBtn.classList.toggle('is-on', next);
        if (next) {
          Audio.unlock();
          Audio.playObjectBoing(4);
        }
      });

      // Dance party button
      this.partyBtn = document.getElementById('btn-party');
      this.partyBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        Audio.unlock();
        this.triggerDanceParty();
      });

      // Breeze tidy-up button
      const breezeBtn = document.getElementById('btn-breeze');
      breezeBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        Audio.unlock();
        this.triggerBreeze();
      });
    }

    _syncDockButtons() {
      const onStage = new Set(this.objects.map((o) => o.typeId));
      this.toyButtons.forEach((btn, id) => {
        btn.classList.toggle('is-on-stage', onStage.has(id));
      });
    }

    setMode(mode) {
      if (!MODE_THEMES[mode]) return;
      this.mode = mode;
      document.body.classList.toggle('mode-night', mode === 'night');
      this.sun.pulse = 1;
      Audio.playModeSwitch(mode);

      this.modeButtons.forEach((b) => {
        b.classList.toggle('is-active', b.dataset.mode === mode);
      });

      // Celebratory sparkles around the light source
      const colors = mode === 'prism'
        ? ['#46dcff', '#ff66b5', '#ffe14d', '#b388ff']
        : mode === 'night'
          ? ['#fff3a8', '#b8e2ff', '#ffd6f5']
          : mode === 'sunset'
            ? ['#ffb36b', '#ff6f91', '#ffe28a']
            : ['#ffd644', '#ff9f43', '#fff5b8'];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
        const sp = 90 + Math.random() * 140;
        this._addParticle({
          x: this.sun.x,
          y: this.sun.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 6 + Math.random() * 7,
          color: colors[i % colors.length],
          kind: 'star',
          life: 0.75 + Math.random() * 0.35
        });
      }

      // Shadows perk up in delight!
      for (const obj of this.objects) {
        if (!obj.shadowless) {
          obj.shadowBounce = Math.max(obj.shadowBounce, 0.75);
          if (obj.shadowAwake) {
            obj.shadowMood = mode === 'prism' || mode === 'night' ? 'starry' : 'happy';
            obj.shadowMoodTimer = 1.6;
          }
        }
      }
    }

    _onToyDockTap(typeId, idx) {
      const existing = this.objects.find((o) => o.typeId === typeId);
      if (existing) {
        // Make it jump & giggle!
        existing.jumpVy = -290;
        existing.wiggle = 1;
        existing.scaleX = 1.24;
        existing.scaleY = 0.78;
        if (existing.shadowless) {
          this._startSneeze(existing);
        } else {
          existing.shadowAwake = true;
          existing.shadowMood = 'giggle';
          existing.shadowMoodTimer = 1.2;
          existing.shadowBounce = 1;
          Audio.playShadowGiggle(existing.shadowStretch, existing.seed);
          this._spawnEmoteParticles(existing.shadowCenter.x, existing.shadowCenter.y, existing.shadowShape, 6);
        }
        return;
      }

      // If at max objects, gently poof out the oldest non-dragged object
      if (this.objects.length >= MAX_STAGE_OBJECTS) {
        const dropIdx = this.objects.findIndex((o) => !o.dragPointerId && !o.shadowDragPointerId);
        if (dropIdx >= 0) {
          const old = this.objects.splice(dropIdx, 1)[0];
          this._spawnSparkleBurst(old.x, old.y - 30, '#ffe394', 10);
        }
      }

      // Find an open spot on the sunlit floor
      const spot = this._findOpenSpot();
      const obj = this._createObject(typeId, spot.x, spot.y);
      obj.jumpY = -95;
      obj.jumpVy = -40;
      obj.shadowAwake = true;
      obj.shadowBounce = 0.9;
      this.objects.push(obj);
      this._syncDockButtons();
      Audio.playToyDrop(idx);
      this._spawnSparkleBurst(spot.x, spot.y - 25, '#ffd966', 10);
    }

    _findOpenSpot() {
      const minX = 100;
      const maxX = Math.max(minX + 40, this.W - 100);
      const minY = this.horizonY + 72;
      const maxY = Math.max(minY + 40, this.H - 185);
      let best = { x: this.W * 0.5, y: lerp(minY, maxY, 0.45) };
      let bestMinDist = -1;
      for (let tries = 0; tries < 24; tries++) {
        const cx = lerp(minX, maxX, Math.random());
        const cy = lerp(minY, maxY, Math.random());
        let nearest = 9999;
        for (const o of this.objects) {
          nearest = Math.min(nearest, dist(cx, cy, o.x, o.y));
        }
        if (nearest > bestMinDist) {
          bestMinDist = nearest;
          best = { x: cx, y: cy };
        }
      }
      return best;
    }

    triggerDanceParty() {
      this.partyActive = true;
      this.partyBtn.classList.add('is-dancing');
      for (const obj of this.objects) {
        if (!obj.shadowless) {
          obj.shadowAwake = true;
          obj.shadowMood = 'giggle';
          obj.shadowMoodTimer = 5.2;
        }
      }
      for (const fs of this.freedShadows) {
        fs.mood = 'giggle';
        fs.moodTimer = 5.2;
      }

      Audio.startParty(
        (beatIdx) => {
          this.partyBeatPulse = 1;
          for (let i = 0; i < this.objects.length; i++) {
            const o = this.objects[i];
            if ((i + beatIdx) % 2 === 0) {
              o.jumpVy = -210;
              o.shadowBounce = 0.9;
              if (!o.shadowless) {
                this._spawnEmoteParticles(o.shadowCenter.x, o.shadowCenter.y, o.shadowShape, 2);
              }
            } else {
              o.wiggle = 0.85;
            }
          }
          for (const fs of this.freedShadows) {
            fs.hopVy = -190;
            this._spawnEmoteParticles(fs.x, fs.y - 24, fs.shapeId, 2);
          }
        },
        () => {
          this.partyActive = false;
          this.partyBtn.classList.remove('is-dancing');
        }
      );
    }

    triggerBreeze() {
      Audio.playBreeze();
      // Create pretty swirling breeze ribbons across the screen
      for (let i = 0; i < 6; i++) {
        this.breezeLines.push({
          x: -120 - i * 80,
          y: this.horizonY + 40 + (i / 5) * (this.H - this.horizonY - 170),
          vx: 760 + Math.random() * 240,
          amp: 14 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          life: 1.15
        });
      }

      // Gently reunite shadows and tidy up spacing
      const n = this.objects.length;
      const floorMid = lerp(this.horizonY + 75, this.H - 180, 0.42);
      this.objects.forEach((obj, i) => {
        const targetX = this.W * ((i + 1) / (n + 1));
        const targetY = floorMid + (i % 2 === 0 ? -18 : 22);
        obj.x = clamp(targetX, 90, this.W - 90);
        obj.y = clamp(targetY, this.horizonY + 70, this.H - 175);
        obj.shadowless = false;
        obj.shadowShape = obj.typeId;
        obj.shadowIsMystery = false;
        obj.shadowIsSwapped = false;
        obj.pullX = 0;
        obj.pullY = 0;
        obj.jumpVy = -220;
        obj.shadowBounce = 0.8;
        this._spawnSparkleBurst(obj.x, obj.y - 24, '#a6f0e8', 6);
      });

      // Freed shadows wave goodbye in sparkles
      for (const fs of this.freedShadows) {
        this._spawnSparkleBurst(fs.x, fs.y - 20, '#ffd4f0', 8);
      }
      this.freedShadows = [];
    }

    _startSneeze(obj) {
      if (obj.sneezeTimer > 0) return;
      obj.sneezeTimer = 0.38;
      obj.wiggle = 1.2;
      Audio.playSneeze();
    }

    _completeSneeze(obj) {
      const mysteryId = this._nextMysteryShape();
      obj.shadowless = false;
      obj.shadowShape = mysteryId;
      obj.shadowIsMystery = true;
      obj.shadowIsSwapped = true;
      obj.shadowAwake = true;
      obj.shadowMood = 'starry';
      obj.shadowMoodTimer = 3.0;
      obj.shadowBounce = 1.3;
      obj.happyTimer = 1.8;
      obj.jumpVy = -270;
      obj.scaleX = 1.28;
      obj.scaleY = 0.74;

      this._updateShadowGeometry(obj);
      const cx = obj.shadowCenter.x;
      const cy = obj.shadowCenter.y;
      this._spawnSparkleBurst(cx, cy, '#ffe066', 18);
      this._spawnEmoteParticles(cx, cy, mysteryId, 8);
    }

    _peelShadowOff(obj, px, py, pointerId) {
      Audio.playPeelPop();
      const shapeId = obj.shadowShape;
      const isMystery = obj.shadowIsMystery;

      // Object jumps in comical surprise!
      obj.shadowless = true;
      obj.shadowDragPointerId = null;
      obj.pullX = 0;
      obj.pullY = 0;
      obj.jumpVy = -300;
      obj.wiggle = 1.4;
      obj.scaleX = 0.78;
      obj.scaleY = 1.28;

      this._spawnSparkleBurst(obj.x, obj.y + 8, '#ffd4e5', 14);

      // Keep freed shadows count tidy
      if (this.freedShadows.length >= MAX_FREED_SHADOWS) {
        const oldest = this.freedShadows.shift();
        this._spawnSparkleBurst(oldest.x, oldest.y - 20, '#d8c2ff', 8);
      }

      const fs = {
        uid: this.nextId++,
        shapeId,
        isMystery,
        originTypeId: obj.typeId,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        targetX: px,
        targetY: py,
        wanderTimer: 0.6 + Math.random() * 1.4,
        hopY: -22,
        hopVy: -120,
        scaleX: 1.25,
        scaleY: 0.8,
        mood: 'giggle',
        moodTimer: 1.8,
        walkPhase: Math.random() * Math.PI * 2,
        facing: 1,
        dragPointerId: pointerId
      };
      this.freedShadows.push(fs);

      // Hand off active pointer directly to the freed shadow!
      const pState = this.activePointers.get(pointerId);
      if (pState) {
        pState.kind = 'freed';
        pState.target = fs;
        pState.offsetX = 0;
        pState.offsetY = 0;
      }
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());

      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', (e) => this._onPointerUp(e));

      // Prevent Safari double-tap / pinch zoom gestures
      document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
      document.addEventListener('touchmove', (e) => {
        if (e.target === this.canvas) e.preventDefault();
      }, { passive: false });
    }

    _canvasPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    _onPointerDown(e) {
      Audio.unlock();
      const { x, y } = this._canvasPos(e);
      this.lastTapPos = { x, y, age: 0 };

      // 1. Hit-test Sun / Light Source
      if (dist(x, y, this.sun.x, this.sun.y) <= 74 && this.sun.dragPointerId === null) {
        this.sun.dragPointerId = e.pointerId;
        this.sun.pulse = 0.8;
        this.activePointers.set(e.pointerId, {
          kind: 'sun',
          startX: x,
          startY: y,
          lastX: x,
          lastY: y,
          moved: 0,
          offsetX: this.sun.x - x,
          offsetY: this.sun.y - y
        });
        return;
      }

      // 2. Hit-test Freed Shadows (topmost first)
      for (let i = this.freedShadows.length - 1; i >= 0; i--) {
        const fs = this.freedShadows[i];
        if (fs.dragPointerId !== null) continue;
        if (dist(x, y, fs.x, fs.y - 24) <= 62) {
          fs.dragPointerId = e.pointerId;
          fs.mood = 'giggle';
          fs.moodTimer = 1.4;
          fs.scaleX = 1.2;
          fs.scaleY = 0.85;
          Audio.playShadowGiggle(1.0, i + 2);
          this._spawnEmoteParticles(fs.x, fs.y - 26, fs.shapeId, 5);
          this.activePointers.set(e.pointerId, {
            kind: 'freed',
            target: fs,
            startX: x,
            startY: y,
            lastX: x,
            lastY: y,
            moved: 0,
            offsetX: fs.x - x,
            offsetY: fs.y - y
          });
          return;
        }
      }

      // 3. Hit-test Objects (sorted front-to-back by y)
      const sortedObjs = [...this.objects].sort((a, b) => b.y - a.y);
      for (const obj of sortedObjs) {
        if (obj.dragPointerId !== null) continue;
        const hitCy = obj.shadowless ? (obj.y - 34) : (obj.y - 44);
        const hitRy = obj.shadowless ? 74 : 62;
        const dx = (x - obj.x) / 58;
        const dy = (y - hitCy) / hitRy;
        if (dx * dx + dy * dy <= 1.0) {
          obj.dragPointerId = e.pointerId;
          obj.scaleX = 1.16;
          obj.scaleY = 0.86;
          Audio.playObjectBoing(obj.seed);
          this.activePointers.set(e.pointerId, {
            kind: 'object',
            target: obj,
            startX: x,
            startY: y,
            lastX: x,
            lastY: y,
            moved: 0,
            offsetX: obj.x - x,
            offsetY: obj.y - y
          });
          return;
        }
      }

      // 4. Hit-test Attached Shadows (generous capsule along entire stretched shadow!)
      for (const obj of sortedObjs) {
        if (obj.shadowless || obj.shadowDragPointerId !== null) continue;
        const dSeg = pointToSegmentDist(
          x, y,
          obj.x, obj.y + 8,
          obj.shadowTip.x, obj.shadowTip.y
        );
        const dCenter = dist(x, y, obj.shadowCenter.x, obj.shadowCenter.y);
        if (dSeg <= 52 || dCenter <= obj.shadowRadius + 16) {
          obj.shadowDragPointerId = e.pointerId;
          obj.shadowAwake = true;
          obj.shadowMood = 'giggle';
          obj.shadowMoodTimer = 1.3;
          obj.shadowBounce = 0.85;
          Audio.playShadowGiggle(obj.shadowStretch, obj.seed);
          this._spawnEmoteParticles(x, y, obj.shadowShape, 6);
          this.activePointers.set(e.pointerId, {
            kind: 'shadow',
            target: obj,
            startX: x,
            startY: y,
            lastX: x,
            lastY: y,
            moved: 0
          });
          return;
        }
      }

      // 5. Open stage tap -> playful sunbeam ripple + curious shadows peek!
      this.ripples.push({ x, y, r: 8, maxR: 72, life: 0.55 });
      Audio.playSunShimmer(x / Math.max(1, this.W), y / Math.max(1, this.H));
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 80;
        this._addParticle({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 20,
          size: 5 + Math.random() * 5,
          color: this.mode === 'night' ? '#ffe875' : '#ffb8d0',
          kind: 'star',
          life: 0.55 + Math.random() * 0.25
        });
      }
      // Freed shadows playfully trot toward the tap!
      if (y > this.horizonY + 20) {
        for (const fs of this.freedShadows) {
          if (fs.dragPointerId === null) {
            fs.targetX = clamp(x + (Math.random() - 0.5) * 90, 72, this.W - 72);
            fs.targetY = clamp(y + (Math.random() - 0.5) * 50, this.horizonY + 55, this.H - 120);
            fs.hopVy = -140;
          }
        }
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
      this.lastTapPos = { x, y, age: 0 };

      if (p.kind === 'sun') {
        const nx = clamp(x + p.offsetX, 64, this.W - 64);
        const ny = clamp(y + p.offsetY, 48, this.horizonY + 14);
        const speed = Math.hypot(nx - this.sun.x, ny - this.sun.y);
        this.sun.x = nx;
        this.sun.y = ny;
        this.sun.spin += dx * 0.012;
        Audio.playSunShimmer(nx / Math.max(1, this.W), ny / Math.max(1, this.horizonY));

        // Whipping sun quickly makes awake shadows playfully dizzy!
        if (speed > 24) {
          this.sun.whipEnergy = Math.min(2.2, this.sun.whipEnergy + speed * 0.012);
          if (this.sun.whipEnergy > 1.35) {
            this.sun.whipEnergy = 0.4;
            Audio.playDizzySpin();
            for (const obj of this.objects) {
              if (!obj.shadowless && obj.shadowAwake) {
                obj.shadowDizzy = 2.0;
                obj.shadowMood = 'dizzy';
                obj.shadowMoodTimer = 2.0;
              }
            }
          }
        }
      } else if (p.kind === 'object') {
        const obj = p.target;
        obj.x = clamp(x + p.offsetX, 66, this.W - 66);
        obj.y = clamp(y + p.offsetY, this.horizonY + 54, this.H - 122);
        obj.vx = dx * 0.5;
        obj.vy = dy * 0.5;
      } else if (p.kind === 'shadow') {
        const obj = p.target;
        if (obj.shadowless) return;
        const pullDx = x - p.startX;
        const pullDy = y - p.startY;
        const pullDist = Math.hypot(pullDx, pullDy);
        obj.pullX = pullDx * 0.72;
        obj.pullY = pullDy * 0.72;

        const tension = clamp(pullDist / PEEL_DISTANCE, 0, 1);
        if (pullDist > 22) {
          Audio.playStretchTick(tension);
          if (Math.random() < tension * 0.45) {
            this._addParticle({
              x: lerp(obj.x, obj.shadowCenter.x, 0.5) + (Math.random() - 0.5) * 18,
              y: lerp(obj.y, obj.shadowCenter.y, 0.5) + (Math.random() - 0.5) * 18,
              vx: (Math.random() - 0.5) * 60,
              vy: -30 - Math.random() * 50,
              size: 4 + tension * 4,
              color: '#ffe082',
              kind: 'star',
              life: 0.4
            });
          }
        }

        // PEEL OFF when stretched past threshold!
        if (pullDist >= PEEL_DISTANCE) {
          this._peelShadowOff(obj, x, y, e.pointerId);
        }
      } else if (p.kind === 'freed') {
        const fs = p.target;
        fs.x = clamp(x + p.offsetX, 54, this.W - 54);
        fs.y = clamp(y + p.offsetY, this.horizonY + 26, this.H - 96);
        if (Math.abs(dx) > 1.5) fs.facing = dx > 0 ? 1 : -1;
      }
    }

    _onPointerUp(e) {
      const p = this.activePointers.get(e.pointerId);
      if (!p) return;
      this.activePointers.delete(e.pointerId);

      if (p.kind === 'sun') {
        this.sun.dragPointerId = null;
        // Short tap on Sun -> cycle Light Mode!
        if (p.moved < 16) {
          const nextIdx = (MODES.indexOf(this.mode) + 1) % MODES.length;
          this.setMode(MODES[nextIdx]);
        }
      } else if (p.kind === 'object') {
        const obj = p.target;
        obj.dragPointerId = null;
        if (p.moved < 18) {
          if (obj.shadowless) {
            // Tap a bare shadowless object -> SNEEZE OUT A MYSTERY SHADOW!
            this._startSneeze(obj);
          } else {
            obj.jumpVy = -260;
            obj.wiggle = 0.9;
            obj.shadowAwake = true;
            obj.shadowMood = 'giggle';
            obj.shadowMoodTimer = 1.2;
            obj.shadowBounce = 0.85;
            this._spawnEmoteParticles(obj.shadowCenter.x, obj.shadowCenter.y, obj.shadowShape, 5);
          }
        }
      } else if (p.kind === 'shadow') {
        const obj = p.target;
        obj.shadowDragPointerId = null;
        if (Math.hypot(obj.pullX, obj.pullY) > 22) {
          Audio.playElasticSnap();
          obj.shadowBounce = 0.9;
        }
      } else if (p.kind === 'freed') {
        const fs = p.target;
        fs.dragPointerId = null;
        // Check if dropped onto an object -> SHADOW SWAP!
        let recipient = null;
        let bestD = 96;
        for (const obj of this.objects) {
          const d = Math.min(
            dist(fs.x, fs.y, obj.x, obj.y),
            dist(fs.x, fs.y, obj.x, obj.y - 32)
          );
          if (d < bestD) {
            bestD = d;
            recipient = obj;
          }
        }

        if (recipient) {
          this._attachShadowToObject(fs, recipient);
        } else {
          // Released on open floor -> happy hop and wander!
          fs.hopVy = -170;
          fs.targetX = clamp(fs.x + (Math.random() - 0.5) * 180, 74, this.W - 74);
          fs.targetY = clamp(fs.y + (Math.random() - 0.5) * 90, this.horizonY + 60, this.H - 125);
        }
      }
    }

    _attachShadowToObject(fs, obj) {
      // Remove fs from freedShadows
      const idx = this.freedShadows.indexOf(fs);
      if (idx >= 0) this.freedShadows.splice(idx, 1);

      // If object already has a shadow, pop the previous shadow playfully free beside it!
      if (!obj.shadowless) {
        const prevShape = obj.shadowShape;
        const prevMystery = obj.shadowIsMystery;
        if (this.freedShadows.length < MAX_FREED_SHADOWS) {
          const offsetDir = obj.x > this.W * 0.5 ? -1 : 1;
          this.freedShadows.push({
            uid: this.nextId++,
            shapeId: prevShape,
            isMystery: prevMystery,
            originTypeId: obj.typeId,
            x: clamp(obj.x + offsetDir * 95, 72, this.W - 72),
            y: clamp(obj.y + 38, this.horizonY + 65, this.H - 120),
            vx: offsetDir * 90,
            vy: 0,
            targetX: clamp(obj.x + offsetDir * 145, 72, this.W - 72),
            targetY: clamp(obj.y + 45, this.horizonY + 65, this.H - 120),
            wanderTimer: 1.4,
            hopY: -18,
            hopVy: -210,
            scaleX: 1.2,
            scaleY: 0.85,
            mood: 'surprised',
            moodTimer: 1.2,
            walkPhase: 0,
            facing: offsetDir,
            dragPointerId: null
          });
        }
      }

      obj.shadowless = false;
      obj.shadowShape = fs.shapeId;
      obj.shadowIsMystery = fs.isMystery;
      obj.shadowIsSwapped = fs.shapeId !== obj.typeId;
      obj.shadowAwake = true;
      obj.shadowMood = 'starry';
      obj.shadowMoodTimer = 2.6;
      obj.shadowBounce = 1.25;
      obj.happyTimer = 1.6;
      obj.jumpVy = -250;
      obj.scaleX = 1.25;
      obj.scaleY = 0.78;
      obj.pullX = 0;
      obj.pullY = 0;

      Audio.playShadowSwap();
      this._updateShadowGeometry(obj);
      this._spawnSparkleBurst(obj.x, obj.y - 16, '#ffe066', 16);
      this._spawnEmoteParticles(obj.shadowCenter.x, obj.shadowCenter.y, obj.shadowShape, 8);
    }

    _updateShadowGeometry(obj) {
      const dx = obj.x - this.sun.x;
      const elev = Math.max(55, obj.y - this.sun.y);
      const sunNormY = clamp((this.sun.y - 48) / Math.max(1, this.horizonY - 38), 0, 1);

      // High sun (sunNormY ~ 0) -> short chubby shadow; low sun (sunNormY ~ 1) -> long noodle shadow!
      const modeStretchBoost = this.mode === 'sunset' ? 1.28 : 1.0;
      const horizFactor = Math.min(0.65, Math.abs(dx) / Math.max(320, this.W * 0.72));
      const baseStretch = (0.56 + sunNormY * 1.42 + horizFactor * 0.52) * modeStretchBoost;
      const skew = clamp((dx / Math.max(210, elev * 0.92)) * (0.65 + sunNormY * 0.85), -1.6, 1.6);

      obj.shadowSkew = skew;
      obj.shadowStretch = baseStretch;

      // Center & tip of shadow in screen coords
      const localCenterY = 50 * STAGE_SCALE;
      const localTipY = 94 * STAGE_SCALE;
      obj.shadowCenter.x = obj.x + skew * localCenterY + obj.pullX;
      obj.shadowCenter.y = obj.y + baseStretch * localCenterY + obj.pullY;
      obj.shadowTip.x = obj.x + skew * localTipY + obj.pullX;
      obj.shadowTip.y = obj.y + baseStretch * localTipY + obj.pullY;
      obj.shadowRadius = (40 + Math.min(28, baseStretch * 14)) * STAGE_SCALE;
    }

    _updateFusions() {
      // Collect active shadow nodes (attached shadows)
      const nodes = [];
      for (const obj of this.objects) {
        obj.fusionGroupId = -1;
        if (!obj.shadowless) {
          nodes.push({
            uid: obj.uid,
            obj,
            x: obj.shadowCenter.x,
            y: obj.shadowCenter.y,
            r: obj.shadowRadius
          });
        }
      }

      const n = nodes.length;
      const parent = Array.from({ length: n }, (_, i) => i);
      const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
      const unite = (a, b) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) parent[ra] = rb;
      };

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const d = dist(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y);
          const threshold = (nodes[i].r + nodes[j].r) * 0.96;
          if (d < threshold) {
            unite(i, j);
          }
        }
      }

      const map = new Map();
      for (let i = 0; i < n; i++) {
        const root = find(i);
        if (!map.has(root)) map.set(root, []);
        map.get(root).push(nodes[i]);
      }

      this.fusionGroups = [];
      const newKeys = new Set();

      map.forEach((members) => {
        if (members.length < 2) return;
        const gid = this.fusionGroups.length;
        const key = members.map((m) => m.uid).sort((a, b) => a - b).join('-');
        newKeys.add(key);

        let cx = 0;
        let cy = 0;
        for (const m of members) {
          m.obj.fusionGroupId = gid;
          m.obj.shadowAwake = true;
          cx += m.x;
          cy += m.y;
        }
        cx /= members.length;
        cy /= members.length;

        this.fusionGroups.push({ id: gid, key, members, cx, cy });

        // Newly fused! Celebrate!
        if (!this.prevFusionKeys.has(key)) {
          Audio.playFusionChord(members.length);
          this._spawnSparkleBurst(cx, cy, members.length >= 3 ? '#ff9de2' : '#ffe066', 14 + members.length * 4);
          for (const m of members) {
            m.obj.shadowMood = 'starry';
            m.obj.shadowMoodTimer = 2.4;
            m.obj.shadowBounce = 1.05;
          }
        }
      });

      this.prevFusionKeys = newKeys;
    }

    _addParticle(p) {
      if (this.particles.length > 180) this.particles.shift();
      this.particles.push(Object.assign({
        age: 0,
        life: 0.8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4,
        gravity: 0
      }, p));
    }

    _spawnSparkleBurst(x, y, color, count) {
      const palette = [color, '#fff5b8', '#ffa8d5', '#8be8ff', '#c9a6ff'];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 55 + Math.random() * 145;
        this._addParticle({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 25,
          size: 5 + Math.random() * 7,
          color: palette[i % palette.length],
          kind: i % 3 === 0 ? 'dot' : 'star',
          life: 0.55 + Math.random() * 0.45,
          gravity: 110
        });
      }
    }

    _spawnEmoteParticles(x, y, shapeId, count) {
      const objDef = Shapes.OBJECT_DEFS.find((d) => d.id === shapeId);
      const mysDef = Shapes.MYSTERY_DEFS.find((d) => d.id === shapeId);
      const def = objDef || mysDef || { particleColor: '#ffe066', emote: 'stars' };
      const kindMap = {
        hearts: 'heart',
        petals: 'petal',
        bubbles: 'bubble',
        notes: 'note',
        rings: 'ring',
        stardrops: 'star',
        purr: 'heart',
        stars: 'star'
      };
      const kind = kindMap[def.emote] || 'star';
      for (let i = 0; i < count; i++) {
        this._addParticle({
          x: x + (Math.random() - 0.5) * 40,
          y: y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 85,
          vy: -55 - Math.random() * 90,
          size: 7 + Math.random() * 7,
          color: def.particleColor,
          kind,
          life: 0.75 + Math.random() * 0.5,
          gravity: kind === 'bubble' ? -30 : 30
        });
      }
    }

    _update(dt) {
      this.time += dt;
      this.lastTapPos.age += dt;
      this.sun.pulse = Math.max(0, this.sun.pulse - dt * 2.2);
      this.sun.whipEnergy = Math.max(0, this.sun.whipEnergy - dt * 1.4);
      this.sun.spin += dt * (this.mode === 'prism' ? 0.9 : 0.25);
      this.partyBeatPulse = Math.max(0, this.partyBeatPulse - dt * 3.5);

      // Update objects & attached shadows
      for (const obj of this.objects) {
        // Spring scale back to 1
        obj.scaleX = lerp(obj.scaleX, 1, Math.min(1, dt * 12));
        obj.scaleY = lerp(obj.scaleY, 1, Math.min(1, dt * 12));
        obj.wiggle = Math.max(0, obj.wiggle - dt * 2.4);
        obj.happyTimer = Math.max(0, obj.happyTimer - dt);

        // Hop physics
        if (obj.jumpY < 0 || obj.jumpVy !== 0) {
          obj.jumpVy += 980 * dt;
          obj.jumpY += obj.jumpVy * dt;
          if (obj.jumpY >= 0) {
            obj.jumpY = 0;
            obj.jumpVy = 0;
            obj.scaleX = 1.16;
            obj.scaleY = 0.85;
          }
        }

        // Elastic pull spring back if not actively pulled
        if (obj.shadowDragPointerId === null) {
          const k = 150;
          const damp = 11;
          obj.pullVx += (-k * obj.pullX - damp * obj.pullVx) * dt;
          obj.pullVy += (-k * obj.pullY - damp * obj.pullVy) * dt;
          obj.pullX += obj.pullVx * dt;
          obj.pullY += obj.pullVy * dt;
        }

        // Sneeze countdown
        if (obj.sneezeTimer > 0) {
          obj.sneezeTimer -= dt;
          if (obj.sneezeTimer <= 0) {
            obj.sneezeTimer = 0;
            this._completeSneeze(obj);
          }
        }

        // Shadow mood timers
        obj.shadowBounce = Math.max(0, obj.shadowBounce - dt * 2.2);
        if (obj.shadowMoodTimer > 0) {
          obj.shadowMoodTimer -= dt;
          if (obj.shadowMoodTimer <= 0) {
            obj.shadowMood = obj.shadowIsMystery || obj.fusionGroupId >= 0 ? 'starry' : 'happy';
          }
        }
        if (obj.shadowDizzy > 0) {
          obj.shadowDizzy = Math.max(0, obj.shadowDizzy - dt);
        }

        this._updateShadowGeometry(obj);
      }

      // Compute living shadow fusions
      this._updateFusions();

      // Mega-parade ongoing sparkles when 3+ shadows fuse!
      for (const g of this.fusionGroups) {
        if (g.members.length >= 3 && Math.random() < dt * 7) {
          this._addParticle({
            x: g.cx + (Math.random() - 0.5) * 90,
            y: g.cy + (Math.random() - 0.5) * 50,
            vx: (Math.random() - 0.5) * 40,
            vy: -45 - Math.random() * 55,
            size: 6 + Math.random() * 5,
            color: ['#ffe066', '#ff85c0', '#70e4ff', '#c299ff'][Math.floor(Math.random() * 4)],
            kind: 'star',
            life: 0.75
          });
        }
      }

      // Update Freed Shadow Pets!
      for (const fs of this.freedShadows) {
        fs.scaleX = lerp(fs.scaleX, 1, Math.min(1, dt * 10));
        fs.scaleY = lerp(fs.scaleY, 1, Math.min(1, dt * 10));
        if (fs.moodTimer > 0) {
          fs.moodTimer -= dt;
          if (fs.moodTimer <= 0) fs.mood = fs.isMystery ? 'starry' : 'happy';
        }

        if (fs.hopY < 0 || fs.hopVy !== 0) {
          fs.hopVy += 880 * dt;
          fs.hopY += fs.hopVy * dt;
          if (fs.hopY >= 0) {
            fs.hopY = 0;
            fs.hopVy = 0;
            fs.scaleX = 1.15;
            fs.scaleY = 0.86;
          }
        }

        if (fs.dragPointerId === null) {
          fs.wanderTimer -= dt;
          const dx = fs.targetX - fs.x;
          const dy = fs.targetY - fs.y;
          const d = Math.hypot(dx, dy);
          if (d > 10) {
            const speed = 78;
            fs.x += (dx / d) * speed * dt;
            fs.y += (dy / d) * speed * dt;
            fs.walkPhase += dt * 13;
            if (Math.abs(dx) > 4) fs.facing = dx > 0 ? 1 : -1;
          } else if (fs.wanderTimer <= 0) {
            fs.wanderTimer = 1.4 + Math.random() * 2.2;
            fs.targetX = clamp(fs.x + (Math.random() - 0.5) * 240, 72, this.W - 72);
            fs.targetY = clamp(fs.y + (Math.random() - 0.5) * 120, this.horizonY + 62, this.H - 125);
            if (Math.random() < 0.45) fs.hopVy = -140;
          }
          fs.x = clamp(fs.x, 60, this.W - 60);
          fs.y = clamp(fs.y, this.horizonY + 55, this.H - 115);
        }
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;
      }

      // Update ripples
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life -= dt;
        rp.r += 120 * dt;
        if (rp.life <= 0) this.ripples.splice(i, 1);
      }

      // Update breeze ribbons
      for (let i = this.breezeLines.length - 1; i >= 0; i--) {
        const bl = this.breezeLines[i];
        bl.x += bl.vx * dt;
        bl.life -= dt;
        if (bl.life <= 0) this.breezeLines.splice(i, 1);
      }
    }

    // ==========================================================
    // RENDERING
    // ==========================================================
    _render() {
      const ctx = this.ctx;
      const theme = MODE_THEMES[this.mode];

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Sky / Wall Background
      const wallGrad = ctx.createLinearGradient(0, 0, 0, this.horizonY);
      wallGrad.addColorStop(0, theme.wallTop);
      wallGrad.addColorStop(1, theme.wallBottom);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, this.W, this.horizonY);

      // Night sky twinkling stars on upper wall
      if (this.mode === 'night') {
        for (const d of this.ambientDots) {
          const sx = d.x * this.W;
          const sy = d.y * (this.horizonY - 14);
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(this.time * d.speed * 2 + d.phase));
          ctx.fillStyle = `rgba(255, 245, 196, ${tw})`;
          ctx.beginPath();
          ctx.arc(sx, sy, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Sunlit Floor / Tabletop
      const floorGrad = ctx.createLinearGradient(0, this.horizonY, 0, this.H);
      floorGrad.addColorStop(0, theme.floorTop);
      floorGrad.addColorStop(1, theme.floorBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, this.horizonY, this.W, this.H - this.horizonY);

      // Soft perspective floorboards / craft-table lines
      ctx.save();
      ctx.strokeStyle = this.mode === 'night'
        ? 'rgba(130, 145, 220, 0.1)'
        : 'rgba(145, 100, 60, 0.085)';
      ctx.lineWidth = 2;
      const plankCount = 7;
      for (let i = 1; i < plankCount; i++) {
        const frac = i / plankCount;
        const topX = this.W * frac;
        const botX = this.W * (0.5 + (frac - 0.5) * 1.45);
        ctx.beginPath();
        ctx.moveTo(topX, this.horizonY);
        ctx.lineTo(botX, this.H);
        ctx.stroke();
      }
      ctx.restore();

      // Horizon wooden molding bar
      ctx.fillStyle = theme.molding;
      ctx.fillRect(0, this.horizonY - 6, this.W, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(0, this.horizonY - 6, this.W, 2.5);

      // Subtle paper grain texture
      if (this.grainPattern) {
        ctx.fillStyle = this.grainPattern;
        ctx.fillRect(0, 0, this.W, this.H);
      }

      // 3. Soft Volumetric Sunbeam Cones radiating from Light Source
      this._renderLightBeams(ctx, theme);

      // 4. Tap ripples on the floor
      for (const rp of this.ripples) {
        const a = Math.max(0, rp.life / 0.55);
        ctx.save();
        ctx.strokeStyle = this.mode === 'night'
          ? `rgba(255, 236, 150, ${a * 0.65})`
          : `rgba(255, 165, 110, ${a * 0.6})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Fusion Aura & Gooey Metaball Bridges + Attached Shadows
      this._renderAllShadows(ctx, theme);

      // 6. Freed Shadow Pets (scampering around on the floor!)
      this._renderFreedShadows(ctx, theme);

      // 7. Objects (sorted back-to-front by Y)
      const sortedObjs = [...this.objects].sort((a, b) => a.y - b.y);
      for (const obj of sortedObjs) {
        this._renderObject(ctx, obj);
      }

      // 8. Draggable Sun / Sunset / Prism / Moon-Lantern in the Sky
      this._renderLightOrb(ctx, theme);

      // 9. Breeze Ribbons
      for (const bl of this.breezeLines) {
        ctx.save();
        const a = Math.min(1, bl.life * 1.4);
        ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.72})`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const px = bl.x - s * 10;
          const py = bl.y + Math.sin(this.time * 9 + bl.phase + s * 0.45) * bl.amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 10. Floating ambient dust motes / fireflies
      this._renderAmbientMotes(ctx);

      // 11. Particles & Emotes
      this._renderParticles(ctx);

      ctx.restore();
    }

    _renderLightBeams(ctx, theme) {
      ctx.save();
      const sx = this.sun.x;
      const sy = this.sun.y;
      const beamRadius = Math.max(this.W, this.H) * 0.92;
      const glow = ctx.createRadialGradient(sx, sy, 18, sx, sy, beamRadius);
      glow.addColorStop(0, theme.beamColor);
      glow.addColorStop(0.45, this.mode === 'prism' ? 'rgba(255, 200, 245, 0.10)' : 'rgba(255, 235, 180, 0.08)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.W, this.H);

      // Gentle diagonal light shafts
      ctx.globalAlpha = this.mode === 'night' ? 0.08 : 0.14;
      for (let i = -2; i <= 2; i++) {
        const ang = Math.PI * 0.5 + i * 0.24 + Math.sin(this.time * 0.5 + i) * 0.03;
        const spread = 0.075;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang - spread) * beamRadius, sy + Math.sin(ang - spread) * beamRadius);
        ctx.lineTo(sx + Math.cos(ang + spread) * beamRadius, sy + Math.sin(ang + spread) * beamRadius);
        ctx.closePath();
        ctx.fillStyle = this.mode === 'prism'
          ? ['#46dcff', '#ff66b5', '#ffe14d', '#b388ff', '#6ef0c8'][i + 2]
          : '#fff6d6';
        ctx.fill();
      }
      ctx.restore();
    }

    _renderAllShadows(ctx, theme) {
      // Soft glowing aura behind any fused shadow chimera!
      for (const group of this.fusionGroups) {
        ctx.save();
        const pulse = 1 + Math.sin(this.time * 5.2) * 0.08;
        const r = (62 + group.members.length * 22) * pulse;
        const g = ctx.createRadialGradient(group.cx, group.cy, 12, group.cx, group.cy, r);
        g.addColorStop(0, theme.auraColor);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(group.cx, group.cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw attached shadows (with Prism 3-color split OR Night starry clip OR Cozy velvet fill!)
      if (this.mode === 'prism') {
        const layers = [
          { color: 'rgba(38, 206, 245, 0.54)', ox: -15, oy: -4, dSkew: -0.09 },
          { color: 'rgba(255, 76, 166, 0.50)', ox: 0,   oy: 0,  dSkew: 0 },
          { color: 'rgba(255, 208, 42, 0.56)', ox: 15,  oy: 4,  dSkew: 0.09 }
        ];
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        for (const layer of layers) {
          this._renderShadowLayer(ctx, layer.color, layer.ox, layer.oy, layer.dSkew, false);
        }
        ctx.restore();
      } else {
        this._renderShadowLayer(ctx, theme.shadowFill, 0, 0, 0, this.mode === 'night');
      }

      // Draw expressive faces, fusion crowns, and borrowed-shadow halo sparkles ON TOP of silhouettes!
      for (const obj of this.objects) {
        if (obj.shadowless) continue;

        const lookTarget = this._computeEyeLook(obj.shadowCenter.x, obj.shadowCenter.y);
        const blink = Math.sin(this.time * 2.1 + obj.blinkPhase) > 0.965;
        const stretchFaceScale = clamp(0.84 + Math.min(0.32, obj.shadowStretch * 0.14), 0.82, 1.18);

        if (obj.shadowAwake) {
          const faceX = obj.shadowCenter.x;
          const faceY = obj.shadowCenter.y - 4 + Math.sin(this.time * 4.5 + obj.uid) * 2.5;
          Shapes.drawShadowFace(ctx, faceX, faceY, {
            scale: stretchFaceScale * (1 + obj.shadowBounce * 0.16),
            mood: obj.shadowDizzy > 0 ? 'dizzy' : obj.shadowMood,
            lookX: lookTarget.x,
            lookY: lookTarget.y,
            time: this.time,
            blink,
            isNight: this.mode === 'night'
          });

          // Tiny orbiting dizzy stars
          if (obj.shadowDizzy > 0) {
            for (let k = 0; k < 3; k++) {
              const a = this.time * 6 + (k * Math.PI * 2) / 3;
              const sx = faceX + Math.cos(a) * 28;
              const sy = faceY - 22 + Math.sin(a) * 9;
              Shapes.drawStar(ctx, sx, sy, 5.5, 2.4, 5);
              ctx.fillStyle = '#ffe066';
              ctx.fill();
            }
          }

          // Subtle twinkling sparkle badge on swapped/mystery shadows
          if (obj.shadowIsSwapped || obj.shadowIsMystery) {
            const spX = obj.shadowCenter.x + 26;
            const spY = obj.shadowCenter.y - 24 + Math.sin(this.time * 4 + obj.uid) * 4;
            Shapes.drawStar(ctx, spX, spY, 6, 2.5, 4);
            ctx.fillStyle = this.mode === 'night' ? '#fff3a8' : '#ffd447';
            ctx.fill();
          }
        } else {
          // Sleeping shadow occasionally shows tiny peaceful sleepy lashes
          if (Math.sin(this.time * 0.8 + obj.blinkPhase) > 0.15) {
            Shapes.drawShadowFace(ctx, obj.shadowCenter.x, obj.shadowCenter.y, {
              scale: 0.78,
              mood: 'sleep',
              time: this.time,
              isNight: this.mode === 'night'
            });
          }
        }
      }

      // Draw joyful floating star-crown on Fusion Groups!
      for (const group of this.fusionGroups) {
        const crownY = group.cy - 44 + Math.sin(this.time * 5.5) * 5;
        ctx.save();
        ctx.translate(group.cx, crownY);
        const sc = 0.95 + Math.min(0.45, (group.members.length - 2) * 0.18);
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.moveTo(-16, 6);
        ctx.lineTo(-20, -10);
        ctx.lineTo(-8, -2);
        ctx.lineTo(0, -16);
        ctx.lineTo(8, -2);
        ctx.lineTo(20, -10);
        ctx.lineTo(16, 6);
        ctx.closePath();
        ctx.fillStyle = '#ffd94a';
        ctx.fill();
        ctx.strokeStyle = '#734b28';
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Sparkle gem on crown
        ctx.fillStyle = group.members.length >= 3 ? '#ff66b5' : '#66e0ff';
        ctx.beginPath();
        ctx.arc(0, -2, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _renderShadowLayer(ctx, fillStyle, ox, oy, dSkew, starryInterior) {
      // 1. Draw gooey metaball fusion bridges between fused shadow centroids!
      for (const group of this.fusionGroups) {
        const ms = group.members;
        for (let i = 0; i < ms.length; i++) {
          for (let j = i + 1; j < ms.length; j++) {
            const a = ms[i];
            const b = ms[j];
            const d = dist(a.x, a.y, b.x, b.y);
            if (d < (a.r + b.r) * 1.15) {
              const ax = a.x + ox;
              const ay = a.y + oy;
              const bx = b.x + ox;
              const by = b.y + oy;
              const mx = (ax + bx) * 0.5;
              const my = (ay + by) * 0.5;
              const angle = Math.atan2(by - ay, bx - ax);
              const nx = -Math.sin(angle);
              const ny = Math.cos(angle);
              const thick = Math.max(16, 36 - d * 0.14);
              const waist = thick * (0.58 + Math.sin(this.time * 6) * 0.08);

              ctx.save();
              ctx.beginPath();
              ctx.moveTo(ax + nx * thick, ay + ny * thick);
              ctx.quadraticCurveTo(mx + nx * waist, my + ny * waist, bx + nx * thick, by + ny * thick);
              ctx.lineTo(bx - nx * thick, by - ny * thick);
              ctx.quadraticCurveTo(mx - nx * waist, my - ny * waist, ax - nx * thick, ay - ny * thick);
              ctx.closePath();
              ctx.fillStyle = fillStyle;
              ctx.fill();
              ctx.restore();
            }
          }
        }
      }

      // 2. Draw each object's projected shadow (plus elastic taffy neck when pulling!)
      for (const obj of this.objects) {
        if (obj.shadowless) continue;

        const pullDist = Math.hypot(obj.pullX, obj.pullY);
        const bounceSquish = 1 + Math.sin(this.time * 18) * obj.shadowBounce * 0.14;
        const danceSquish = this.partyActive ? (1 + this.partyBeatPulse * 0.16) : 1;

        ctx.save();

        // Draw stretchy taffy neck between object base and pulled shadow!
        if (pullDist > 8) {
          const tension = clamp(pullDist / PEEL_DISTANCE, 0, 1);
          const neckW = lerp(18, 5.5, tension);
          const ax = obj.x + ox;
          const ay = obj.y + oy;
          const bx = obj.x + obj.pullX + ox;
          const by = obj.y + obj.pullY + oy;
          const mx = (ax + bx) * 0.5;
          const my = (ay + by) * 0.5;
          const ang = Math.atan2(by - ay, bx - ax);
          const nx = -Math.sin(ang);
          const ny = Math.cos(ang);

          ctx.beginPath();
          ctx.moveTo(ax + nx * 18, ay + ny * 18);
          ctx.quadraticCurveTo(mx + nx * neckW, my + ny * neckW, bx + nx * 16, by + ny * 16);
          ctx.lineTo(bx - nx * 16, by - ny * 16);
          ctx.quadraticCurveTo(mx - nx * neckW, my - ny * neckW, ax - nx * 18, ay - ny * 18);
          ctx.closePath();
          ctx.fillStyle = fillStyle;
          ctx.fill();
        }

        // Affine projection transform for the silhouette
        const skew = obj.shadowSkew + dSkew;
        const stretch = obj.shadowStretch * (1 / bounceSquish) * (1 / danceSquish);
        const widthScale = bounceSquish * danceSquish;

        ctx.translate(obj.x + obj.pullX + ox, obj.y + obj.pullY + oy);
        ctx.transform(widthScale * STAGE_SCALE, 0, skew * STAGE_SCALE, stretch * STAGE_SCALE, 0, 0);

        Shapes.buildShadowPath(ctx, obj.shadowShape, this.time + obj.uid * 0.7, obj.shadowAwake);
        ctx.fillStyle = fillStyle;
        ctx.fill();

        if (starryInterior) {
          // Night Mode Magic: Shadows are windows into a twinkling starry galaxy!
          ctx.save();
          ctx.clip();
          for (const st of this.nightStars) {
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 2.4 + st.phase + obj.uid));
            ctx.fillStyle = `rgba(255, 244, 180, ${tw})`;
            if (st.isCross) {
              Shapes.drawStar(ctx, st.x * 0.55, st.y * 0.85, st.r * 1.9, st.r * 0.65, 4);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(st.x * 0.55, st.y * 0.85, st.r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(175, 200, 255, 0.38)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    _renderFreedShadows(ctx, theme) {
      for (const fs of this.freedShadows) {
        const yPos = fs.y + fs.hopY;
        const bob = Math.sin(fs.walkPhase) * 3.5;

        ctx.save();
        ctx.translate(fs.x, yPos);

        // Soft floor contact ring under freed shadow when hopping
        if (fs.hopY < -2 || fs.dragPointerId !== null) {
          ctx.fillStyle = 'rgba(70, 50, 100, 0.16)';
          ctx.beginPath();
          ctx.ellipse(0, -fs.hopY + 6, 26, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        const drawFreedBody = (fill, ox, oy) => {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(fs.scaleX * fs.facing * 0.78, -fs.scaleY * 0.78);
          Shapes.buildShadowPath(ctx, fs.shapeId, this.time + fs.uid, true);
          ctx.fillStyle = fill;
          ctx.fill();

          if (this.mode === 'night') {
            ctx.save();
            ctx.clip();
            for (const st of this.nightStars) {
              const tw = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 2.5 + st.phase));
              ctx.fillStyle = `rgba(255, 244, 185, ${tw})`;
              ctx.beginPath();
              ctx.arc(st.x * 0.5, st.y * 0.8, st.r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();

          // Cute little scampering shadow feet!
          const stepA = Math.sin(fs.walkPhase) * 6;
          const stepB = Math.sin(fs.walkPhase + Math.PI) * 6;
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(-11 + ox, 2 + Math.min(0, stepA) + oy, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.ellipse(11 + ox, 2 + Math.min(0, stepB) + oy, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        };

        if (this.mode === 'prism') {
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          drawFreedBody('rgba(38, 206, 245, 0.58)', -9, -2);
          drawFreedBody('rgba(255, 76, 166, 0.54)', 0, 0);
          drawFreedBody('rgba(255, 208, 42, 0.58)', 9, 2);
          ctx.restore();
        } else {
          drawFreedBody(theme.shadowFill, 0, 0);
        }

        // Expressive face on the freed shadow!
        const look = this._computeEyeLook(fs.x, yPos - 34);
        Shapes.drawShadowFace(ctx, 0, -34 + bob * 0.4, {
          scale: 0.88,
          mood: fs.mood,
          lookX: look.x,
          lookY: look.y,
          time: this.time,
          blink: Math.sin(this.time * 2.3 + fs.uid) > 0.96,
          isNight: this.mode === 'night'
        });

        ctx.restore();
      }
    }

    _renderObject(ctx, obj) {
      const wiggleAngle = Math.sin(this.time * 28) * obj.wiggle * 0.14;
      const sneezeShake = obj.sneezeTimer > 0 ? Math.sin(this.time * 65) * 4.5 : 0;
      const sneezeSquash = obj.sneezeTimer > 0 ? (1 - obj.sneezeTimer / 0.38) : 0;
      const idleBreath = Math.sin(this.time * 2.2 + obj.uid * 1.4) * 0.02;

      ctx.save();
      ctx.translate(obj.x + sneezeShake, obj.y + obj.jumpY);

      // Soft warm contact shadow directly underneath the object base (disappears if shadowless!)
      if (!obj.shadowless) {
        ctx.fillStyle = this.mode === 'night'
          ? 'rgba(8, 8, 28, 0.42)'
          : 'rgba(82, 54, 34, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, -obj.jumpY + 2, 29, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dotted sunlit empty circle showing its shadow ran away!
        ctx.save();
        ctx.strokeStyle = this.mode === 'night'
          ? 'rgba(255, 236, 160, 0.45)'
          : 'rgba(255, 130, 150, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, -obj.jumpY + 3, 28, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.rotate(wiggleAngle);
      const sx = obj.scaleX * STAGE_SCALE * (1 + idleBreath + sneezeSquash * 0.18);
      const sy = obj.scaleY * STAGE_SCALE * (1 - idleBreath - sneezeSquash * 0.22);
      ctx.scale(sx, sy);

      Shapes.drawObject(ctx, obj.typeId, this.time + obj.uid, {
        shadowless: obj.shadowless,
        sneezeProgress: sneezeSquash,
        happyTimer: obj.happyTimer
      });

      ctx.restore();
    }

    _renderLightOrb(ctx, theme) {
      const { x, y, radius, spin, pulse } = this.sun;
      const bob = Math.sin(this.time * 2.1) * 3.5;
      const scale = 1 + pulse * 0.22;

      ctx.save();
      ctx.translate(x, y + bob);
      ctx.scale(scale, scale);

      // Soft outer halo
      const halo = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 2.2);
      halo.addColorStop(0, this.mode === 'prism' ? 'rgba(215, 185, 255, 0.58)' : 'rgba(255, 230, 130, 0.55)');
      halo.addColorStop(1, 'rgba(255, 230, 130, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (this.mode === 'prism') {
        // Rotating Rainbow Crystal Diamond!
        ctx.save();
        ctx.rotate(Math.sin(this.time * 1.6) * 0.14);
        const r = radius * 0.98;
        const pts = [
          [0, -r], [r * 0.88, 0], [0, r], [-r * 0.88, 0]
        ];
        const facets = [
          ['#46dcff', pts[0], pts[1]],
          ['#ff66b5', pts[0], pts[3]],
          ['#ffe14d', pts[3], pts[2]],
          ['#b388ff', pts[1], pts[2]]
        ];
        facets.forEach(([col, a, b]) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.82;
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.lineTo(pts[3][0], pts[3][1]);
        ctx.closePath();
        ctx.strokeStyle = '#5f3b8c';
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Sparkle center + cute smiling eyes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4c2c73';
        ctx.beginPath();
        ctx.arc(-6, -2, 2.6, 0, Math.PI * 2);
        ctx.arc(6, -2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4c2c73';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 2, 5, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.restore();
      } else if (this.mode === 'night') {
        // Cozy glowing Crescent Moon Lantern!
        ctx.save();
        ctx.rotate(Math.sin(this.time * 1.2) * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = '#fff099';
        ctx.fill();
        ctx.strokeStyle = '#d4a62a';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Gentle cozy moon face
        ctx.fillStyle = '#6b4e16';
        ctx.beginPath();
        ctx.arc(-11, -3, 3.2, 0, Math.PI * 2);
        ctx.arc(11, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 148, 168, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-18, 4, 5, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(18, 4, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6b4e16';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 4, 6, 0.15, Math.PI - 0.15);
        ctx.stroke();

        // Orbiting little gold stars
        for (let i = 0; i < 3; i++) {
          const a = spin * 1.4 + (i * Math.PI * 2) / 3;
          Shapes.drawStar(ctx, Math.cos(a) * (radius + 14), Math.sin(a) * (radius + 14), 6, 2.5, 4);
          ctx.fillStyle = '#fff6b8';
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Friendly Rotating Sun (Morning / Sunset)!
        ctx.save();
        ctx.rotate(spin);
        const rayCount = 12;
        for (let i = 0; i < rayCount; i++) {
          const a = (i / rayCount) * Math.PI * 2;
          const rIn = radius * 0.96;
          const rOut = radius * (i % 2 === 0 ? 1.38 : 1.24);
          ctx.strokeStyle = theme.sunRim;
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
          ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
          ctx.stroke();
        }
        ctx.restore();

        // Sun body
        const sg = ctx.createRadialGradient(-10, -10, 6, 0, 0, radius);
        sg.addColorStop(0, '#fff4a3');
        sg.addColorStop(0.65, theme.sunCore);
        sg.addColorStop(1, theme.sunRim);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.strokeStyle = '#c4641e';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Expressive Sun Face looking toward last tap!
        const look = this._computeEyeLook(x, y);
        ctx.fillStyle = '#5c3114';
        ctx.beginPath();
        ctx.arc(-11 + look.x * 3, -3 + look.y * 2.5, 3.6, 0, Math.PI * 2);
        ctx.arc(11 + look.x * 3, -3 + look.y * 2.5, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 118, 128, 0.5)';
        ctx.beginPath();
        ctx.ellipse(-18, 5, 5.5, 3.4, 0, 0, Math.PI * 2);
        ctx.ellipse(18, 5, 5.5, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#5c3114';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 4, 7.5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderAmbientMotes(ctx) {
      ctx.save();
      for (const d of this.ambientDots) {
        const px = ((d.x + Math.sin(this.time * 0.18 * d.speed + d.phase) * 0.04) * this.W + this.W) % this.W;
        const py = this.horizonY + ((d.y + Math.cos(this.time * 0.15 * d.speed + d.phase) * 0.04) * (this.H - this.horizonY));
        const a = 0.2 + 0.35 * Math.abs(Math.sin(this.time * d.speed + d.phase));
        ctx.fillStyle = this.mode === 'night'
          ? `rgba(255, 240, 150, ${a * 1.4})`
          : this.mode === 'prism'
            ? `rgba(255, 180, 245, ${a * 1.2})`
            : `rgba(255, 250, 220, ${a})`;
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _renderParticles(ctx) {
      for (const pt of this.particles) {
        const t = pt.age / pt.life;
        const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
        const s = pt.size * (1 - t * 0.35);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);

        if (pt.kind === 'star') {
          Shapes.drawStar(ctx, 0, 0, s, s * 0.44, 5);
          ctx.fillStyle = pt.color;
          ctx.fill();
        } else if (pt.kind === 'heart') {
          Shapes.drawHeart(ctx, 0, 0, s * 1.25);
          ctx.fillStyle = pt.color;
          ctx.fill();
        } else if (pt.kind === 'bubble') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2.2;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pt.kind === 'petal') {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s * 1.15, s * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'note') {
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = '#5c3c6e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(-2, 3, s * 0.6, s * 0.45, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(s * 0.3, 2);
          ctx.lineTo(s * 0.3, -s * 1.4);
          ctx.lineTo(s * 1.1, -s * 1.0);
          ctx.stroke();
        } else if (pt.kind === 'ring') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, s * (1 + t * 1.8), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    _computeEyeLook(fromX, fromY) {
      if (this.lastTapPos.age < 3.5) {
        const dx = this.lastTapPos.x - fromX;
        const dy = this.lastTapPos.y - fromY;
        const len = Math.max(80, Math.hypot(dx, dy));
        return { x: dx / len, y: dy / len };
      }
      const dx = this.sun.x - fromX;
      const dy = this.sun.y - fromY;
      const len = Math.max(120, Math.hypot(dx, dy));
      return { x: (dx / len) * 0.6, y: (dy / len) * 0.6 };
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
    global.kageGame = new KageGame();
  });
})(window);

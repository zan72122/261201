// Main game engine: 180-degree world flip, pull-tassel pendulum, touch drag/tap & celebrations
(function (global) {
  'use strict';

  const U = global.DrawUtils;
  const PI = Math.PI;
  const LOGICAL_W = 1200;
  const LOGICAL_H = 760;
  const RAINBOW = ['#FF6B8B', '#FFA94D', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC'];

  // Elastic spring ease with gentle storybook overshoot
  function easeFlip(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  class SakasamaGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.audio = new global.ToyAudio();
      this.paperPattern = U.createPaperPattern(this.ctx);

      this.worlds = global.Worlds.createAll();
      this.worldIndex = 0;
      this.currentWorld = this.worlds[0];
      this.celebratedWorlds = [false, false, false];

      // Orientation & flip state
      this.side = 0; // 0 = Side A (0 rad), 1 = Side B (PI rad)
      this.worldAngle = 0;
      this.flipBlend = 0;
      this.morph = 0;
      this.isFlipping = false;
      this.flipFrom = 0;
      this.flipTo = 0;
      this.flipProgress = 0;
      this.flipDuration = 0.88;
      this.flipMidTriggered = false;
      this.hasEverFlipped = false;

      // Dangling Pull-Tassel (screen space, top-right)
      this.tassel = {
        baseX: 0,
        baseY: 0,
        restLen: 112,
        pull: 0,
        pullVel: 0,
        swing: 0.14,
        swingVel: 0,
        dragging: false,
        dragStartY: 0,
        lastTickStep: 0
      };

      // Viewport metrics
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cx = this.width / 2;
      this.cy = this.height / 2;
      this.viewScale = 1;

      // Input state
      this.activePointerId = null;
      this.dragActor = null;
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.pointerDownX = 0;
      this.pointerDownY = 0;
      this.pointerMoved = false;
      this.lastInteractTime = 0;

      // FX
      this.time = 0;
      this.particles = [];
      this.screenParticles = [];
      this.flyingStars = [];
      this.starPopTimers = [0, 0, 0, 0, 0];
      this.celebrationTimer = 0;
      this.celebrationTimeout = null;
      this.worldFade = 0;
      this.emptyTapIdx = 0;

      // Under-60s Plot Twist: Zero-G Rainbow Wonderland!
      this.startRealTime = performance.now();
      this.magicCharge = 0; // 0..100
      this.chargeReadySince = null;
      this.chargeReadyRealAt = null;
      this.wonderUnlocked = false;
      this.wonderMode = false;
      this.wonderBlend = 0;
      this.wonderLaunching = false;
      this.wonderLaunchT = 0;
      this.wonderLaunchFrom = 0;
      this.wonderLaunchTo = 0;
      this.wonderBurstDone = false;
      this.chargeSparks = [];
      this.ribbon = [];
      this.ribbonNoteAccum = 0;
      this.ribbonNoteIdx = 0;
      this.paintingRibbon = false;
      this.sunMoon = { angle: 0, spinVel: 0, pop: 0, giggleTimer: 0 };

      this.bindUI();
      this.bindPointer();
      this.resize();
      this.updateWorldButtons();
      this.updateChargeRing();

      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120));

      // Expose gentle test hook on window for automated verification
      global.__sakasamaGame = this;

      this.lastFrame = performance.now();
      requestAnimationFrame(ts => this.loop(ts));
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.cx = this.width / 2;
      this.cy = this.height / 2;

      // Fit logical playfield generously inside landscape or portrait screens
      const scaleX = this.width / LOGICAL_W;
      const scaleY = this.height / LOGICAL_H;
      this.viewScale = Math.min(scaleX, scaleY) * 1.02;

      this.tassel.baseX = Math.max(this.width - 78, this.width * 0.88);
      this.tassel.baseY = 0;
      this.tassel.restLen = U.clamp(this.height * 0.16, 86, 126);
    }

    screenToWorld(sx, sy) {
      const dx = (sx - this.cx) / this.viewScale;
      const dy = (sy - this.cy) / this.viewScale;
      const a = -(this.worldAngle + this.getTasselTilt());
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      return {
        x: dx * cos - dy * sin,
        y: dx * sin + dy * cos
      };
    }

    worldToScreen(wx, wy) {
      const a = this.worldAngle + this.getTasselTilt();
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const rx = wx * cos - wy * sin;
      const ry = wx * sin + wy * cos;
      return {
        x: this.cx + rx * this.viewScale,
        y: this.cy + ry * this.viewScale
      };
    }

    getTasselTilt() {
      return (this.tassel.pull / 95) * 0.18;
    }

    getTasselTip() {
      const len = this.tassel.restLen + this.tassel.pull;
      return {
        x: this.tassel.baseX + Math.sin(this.tassel.swing) * len,
        y: this.tassel.baseY + Math.cos(this.tassel.swing) * len
      };
    }

    bindUI() {
      // World switcher buttons
      document.querySelectorAll('.world-btn').forEach(btn => {
        btn.addEventListener('pointerdown', e => {
          e.stopPropagation();
          this.audio.ensure();
          const idx = parseInt(btn.dataset.world, 10);
          this.switchWorld(idx);
        });
      });

      // Flip medallion button
      const flipBtn = document.getElementById('btn-flip');
      flipBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        if (this.wonderMode) {
          this.triggerWonderPinwheel();
        } else if (this.magicCharge >= 100) {
          this.enterWonderMode();
        } else {
          this.triggerFlip();
        }
      });

      // Unlockable Zero-G Rainbow Wonderland toggle button
      const wonderBtn = document.getElementById('btn-wonder');
      wonderBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        if (this.wonderLaunching) return;
        if (this.wonderMode) {
          this.exitWonderMode();
        } else {
          this.enterWonderMode();
        }
      });

      // Sound toggle button
      const soundBtn = document.getElementById('btn-sound');
      soundBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        const nextMuted = !this.audio.muted;
        this.audio.setMuted(nextMuted);
        soundBtn.querySelector('.sound-on').style.display = nextMuted ? 'none' : '';
        soundBtn.querySelector('.sound-off').style.display = nextMuted ? '' : 'none';
        if (!nextMuted) this.audio.tap(3);
      });

      // Gentle Reset button (replays current world cleanly)
      const resetBtn = document.getElementById('btn-reset');
      resetBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        this.resetCurrentWorld();
      });
    }

    bindPointer() {
      const c = this.canvas;
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        this.audio.ensure();
        if (this.activePointerId !== null) return;
        this.activePointerId = e.pointerId;
        try { c.setPointerCapture(e.pointerId); } catch (_) {}

        const sx = e.clientX;
        const sy = e.clientY;
        this.pointerDownX = sx;
        this.pointerDownY = sy;
        this.pointerMoved = false;
        this.lastInteractTime = this.time;

        // 1. Check Pull-Tassel first (generous 58px radius around star-bell!)
        const tip = this.getTasselTip();
        if (Math.hypot(sx - tip.x, sy - tip.y) < 58 || (Math.abs(sx - this.tassel.baseX) < 34 && sy < tip.y + 30)) {
          this.tassel.dragging = true;
          this.tassel.dragStartY = sy;
          this.tassel.lastTickStep = 0;
          this.audio.tasselTick(0.2);
          return;
        }

        // 2. Check world actors (front to back)
        const wpt = this.screenToWorld(sx, sy);
        const hit = this.hitTestActor(wpt.x, wpt.y);
        if (hit) {
          this.dragActor = hit;
          this.dragOffsetX = hit.x - wpt.x;
          this.dragOffsetY = hit.y - wpt.y;
          hit.squashVel += 3.2;
          return;
        }

        // 2.5 In Zero-G Wonder Mode, check Giant Center Sun-Moon & start Rainbow Ribbon painting!
        if (this.wonderMode && this.wonderBlend > 0.5) {
          if (Math.hypot(wpt.x, wpt.y + 8) < 96) {
            this.tapSunMoon();
            return;
          }
          this.paintingRibbon = true;
          this.addRibbonPoint(wpt.x, wpt.y);
          return;
        }

        // 3. Check world interactive extras (like Star-Clovers in Meadow Side B!)
        if (this.currentWorld.onWorldTap && this.currentWorld.onWorldTap(wpt.x, wpt.y, this)) {
          this.addMagicCharge(18, wpt.x, wpt.y);
          return;
        }

        // 4. Empty tap -> joyful gentle musical sparkle so no tap ever feels dead!
        this.audio.tap(this.emptyTapIdx++);
        this.spawnBurst(wpt.x, wpt.y, ['#FFF3B0', '#FF9EBB', '#72EFDD', '#FFFFFF'], 7, 'sparkle');
        this.addMagicCharge(10, wpt.x, wpt.y);
      }, { passive: false });

      c.addEventListener('pointermove', e => {
        if (e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        const sx = e.clientX;
        const sy = e.clientY;
        const dist = Math.hypot(sx - this.pointerDownX, sy - this.pointerDownY);
        if (dist > 14) {
          this.pointerMoved = true;
        }

        if (this.tassel.dragging) {
          const pull = U.clamp(sy - this.tassel.dragStartY, 0, 115);
          this.tassel.pull = pull;
          this.tassel.swing = U.clamp((sx - this.tassel.baseX) * 0.004, -0.35, 0.35);
          const step = Math.floor(pull / 24);
          if (step > this.tassel.lastTickStep) {
            this.tassel.lastTickStep = step;
            this.audio.tasselTick(pull / 95);
          }
          if (pull >= 78 && !this.isFlipping && !this.wonderLaunching) {
            this.tassel.dragging = false;
            this.tassel.pullVel = -480;
            this.tassel.swingVel = 4.2;
            this.audio.tasselBell();
            if (this.wonderMode) {
              this.triggerWonderPinwheel();
            } else if (this.magicCharge >= 100) {
              this.enterWonderMode();
            } else {
              this.triggerFlip();
            }
          }
          return;
        }

        if (this.paintingRibbon && this.wonderMode) {
          const wpt = this.screenToWorld(sx, sy);
          this.addRibbonPoint(wpt.x, wpt.y);
          return;
        }

        if (this.dragActor && (this.dragActor.draggable || this.wonderMode) && this.pointerMoved) {
          // If dragging a rider out of a vehicle, unmount smoothly!
          if (this.dragActor.ridingId) {
            const v = this.currentWorld.getActor(this.dragActor.ridingId);
            if (v && v.riderId === this.dragActor.id) v.riderId = null;
            this.dragActor.ridingId = null;
          }
          const wpt = this.screenToWorld(sx, sy);
          const targetX = U.clamp(wpt.x + this.dragOffsetX, -510, 510);
          const targetY = U.clamp(wpt.y + this.dragOffsetY, -275, 275);
          this.dragActor.x = U.lerp(this.dragActor.x, targetX, 0.45);
          this.dragActor.y = U.lerp(this.dragActor.y, targetY, 0.45);
          this.dragActor.vx = 0;
          this.dragActor.vy = 0;
          if (this.wonderMode && Math.random() < 0.45) {
            this.spawnParticle({
              x: this.dragActor.x + (Math.random() - 0.5) * 34,
              y: this.dragActor.y + (Math.random() - 0.5) * 34,
              vx: (Math.random() - 0.5) * 40,
              vy: (Math.random() - 0.5) * 40,
              size: 7 + Math.random() * 5,
              color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)],
              kind: 'star',
              life: 0.7
            });
          }
          if (this.dragActor.onDrag) {
            this.dragActor.onDrag(this.dragActor, this.currentWorld, this);
          }
        }
      }, { passive: false });

      const endPointer = e => {
        if (e.pointerId !== this.activePointerId) return;
        this.activePointerId = null;
        this.lastInteractTime = this.time;

        if (this.tassel.dragging) {
          const pulledEnough = this.tassel.pull >= 30 || !this.pointerMoved;
          this.tassel.dragging = false;
          if (pulledEnough) {
            this.tassel.pull = Math.max(this.tassel.pull, 42);
            this.tassel.pullVel = -420;
            this.tassel.swingVel = 4.5;
            this.audio.tasselBell();
            if (this.wonderMode) {
              this.triggerWonderPinwheel();
            } else if (this.magicCharge >= 100) {
              this.enterWonderMode();
            } else {
              this.triggerFlip();
            }
          }
          return;
        }

        if (this.paintingRibbon) {
          this.paintingRibbon = false;
          return;
        }

        if (this.dragActor) {
          const actor = this.dragActor;
          this.dragActor = null;
          if (!this.pointerMoved) {
            if (this.wonderMode) {
              // In Zero-G Wonderland, tapping any floating friend does a joyful 360° somersault!
              actor.somersaultVel = (actor.somersaultVel || 0) + 12.5;
              actor.squashVel += 4.2;
              actor.mood = 'giggle';
              actor.moodTimer = 2.0;
              actor.vx += (Math.random() - 0.5) * 140;
              actor.vy += (Math.random() - 0.5) * 140;
              this.audio.somersault();
              this.spawnBurst(actor.x, actor.y, RAINBOW, 16, 'star');
            }
            if (actor.onTap) actor.onTap(actor, this.currentWorld, this);
            this.addMagicCharge(16, actor.x, actor.y);
          } else {
            // Check generous drop targets!
            let combined = false;
            for (const other of this.currentWorld.actors) {
              if (other === actor) continue;
              const d = Math.hypot(actor.x - other.x, actor.y - other.y);
              if (d < actor.radius + other.radius + 26) {
                if (actor.onDropOn && actor.onDropOn(actor, other, this.currentWorld, this)) {
                  combined = true;
                  break;
                }
              }
            }
            this.addMagicCharge(combined ? 22 : 12, actor.x, actor.y);
          }
        }
      };

      c.addEventListener('pointerup', endPointer);
      c.addEventListener('pointercancel', endPointer);
    }

    hitTestActor(wx, wy) {
      // Check in reverse draw order so riders on top get priority if tapped directly
      const list = this.currentWorld.actors;
      let best = null;
      let bestDist = Infinity;
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        const d = Math.hypot(wx - a.x, wy - a.y);
        if (d <= a.radius + 14 && d < bestDist) {
          best = a;
          bestDist = d;
        }
      }
      return best;
    }

    triggerFlip() {
      if (this.isFlipping || this.wonderLaunching) return;
      this.hasEverFlipped = true;
      this.isFlipping = true;
      this.flipMidTriggered = false;
      this.flipProgress = 0;
      this.flipFrom = this.side === 0 ? 0 : PI;
      this.flipTo = this.side === 0 ? PI : PI * 2;
      this.side = this.side === 0 ? 1 : 0;
      this.lastInteractTime = this.time;

      // Update bottom-right Flip button spin
      const flipBtn = document.getElementById('btn-flip');
      flipBtn.classList.remove('hint-pulse');
      flipBtn.classList.toggle('flipped', this.side === 1);

      this.audio.flip(this.side === 1);
      this.addMagicCharge(34, 0, 0);
      // Celebration sparkles along edges during flip
      for (let i = 0; i < 16; i++) {
        this.screenParticles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 110,
          vy: (Math.random() - 0.5) * 110,
          size: 7 + Math.random() * 8,
          color: RAINBOW[i % RAINBOW.length],
          kind: 'sparkle',
          life: 0.9,
          maxLife: 0.9
        });
      }
    }

    // =========================================================================
    // ZERO-G RAINBOW WONDERLAND (Guaranteed Under-60s Big Plot Twist!)
    // =========================================================================
    addMagicCharge(amount, wx = 0, wy = 0, silent = false) {
      if (this.wonderMode || this.wonderLaunching) return;
      const prev = this.magicCharge;
      this.magicCharge = U.clamp(this.magicCharge + amount, 0, 100);
      this.updateChargeRing();

      if (!silent) {
        const from = this.worldToScreen(wx, wy);
        const flipBtn = document.getElementById('btn-flip');
        const rect = flipBtn.getBoundingClientRect();
        const tx = rect.left + rect.width / 2;
        const ty = rect.top + rect.height / 2;
        const sparkCount = amount >= 20 ? 3 : 2;
        for (let i = 0; i < sparkCount; i++) {
          this.chargeSparks.push({
            sx: from.x + (Math.random() - 0.5) * 28,
            sy: from.y + (Math.random() - 0.5) * 28,
            tx,
            ty,
            t: -i * 0.08,
            color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)]
          });
        }
        if (this.magicCharge < 100) {
          this.audio.chargeSpark(this.magicCharge / 100);
        }
      }

      if (prev < 100 && this.magicCharge >= 100) {
        this.chargeReadySince = this.time;
        this.chargeReadyRealAt = performance.now();
        this.audio.chargeReady();
        const flipBtn = document.getElementById('btn-flip');
        flipBtn.classList.add('super-ready');
        this.tassel.swingVel += 3.5;
      }
    }

    updateChargeRing() {
      const arc = document.getElementById('charge-arc');
      if (!arc) return;
      const circumference = 320.44;
      const ratio = this.wonderMode ? 1 : U.clamp(this.magicCharge / 100, 0, 1);
      arc.setAttribute('stroke-dashoffset', (circumference * (1 - ratio)).toFixed(2));
    }

    enterWonderMode() {
      if (this.wonderLaunching) return;
      this.hasEverFlipped = true;
      this.isFlipping = false;
      this.wonderMode = true;
      this.wonderUnlocked = true;
      this.wonderLaunching = true;
      this.wonderLaunchT = 0;
      this.wonderLaunchFrom = this.worldAngle;
      this.wonderLaunchTo = this.worldAngle + PI * 4; // 2 joyful full pinwheel turns!
      this.wonderBurstDone = false;
      this.magicCharge = 100;
      this.chargeReadySince = null;
      this.lastInteractTime = this.time;
      this.ribbon = [];
      this.sunMoon.spinVel = 8;
      this.sunMoon.pop = 1;
      this.sunMoon.giggleTimer = 2.6;

      // Update UI buttons
      const flipBtn = document.getElementById('btn-flip');
      flipBtn.classList.remove('hint-pulse', 'super-ready');
      const wonderBtn = document.getElementById('btn-wonder');
      wonderBtn.classList.add('unlocked', 'active-wonder');
      this.updateChargeRing();

      // Unmount riders so EVERY friend floats freely!
      for (const a of this.currentWorld.actors) {
        a.riderId = null;
        a.ridingId = null;
        a.mood = 'giggle';
        a.moodTimer = 3.2;
        a.somersaultAngle = 0;
        a.somersaultVel = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 4);
      }

      this.audio.wonderLaunch();
    }

    exitWonderMode() {
      if (!this.wonderMode || this.wonderLaunching) return;
      this.wonderMode = false;
      this.magicCharge = 0;
      this.chargeReadySince = null;
      this.ribbon = [];
      this.paintingRibbon = false;
      this.worldAngle = this.side === 0 ? 0 : PI;
      this.lastInteractTime = this.time;

      for (const a of this.currentWorld.actors) {
        a.somersaultAngle = 0;
        a.somersaultVel = 0;
      }

      document.getElementById('btn-wonder').classList.remove('active-wonder');
      document.getElementById('btn-flip').classList.remove('super-ready');
      this.updateChargeRing();
      this.audio.wonderExit();
    }

    triggerWonderPinwheel() {
      if (this.wonderLaunching) return;
      this.wonderLaunching = true;
      this.wonderLaunchT = 0;
      this.wonderLaunchFrom = this.worldAngle;
      this.side = this.side === 0 ? 1 : 0;
      this.wonderLaunchTo = this.worldAngle + PI * 3; // 1.5 joyful turns -> flips everyone mid-air!
      this.wonderBurstDone = false;
      document.getElementById('btn-flip').classList.toggle('flipped', this.side === 1);
      this.sunMoon.spinVel += 10;
      this.sunMoon.pop = 1;
      this.sunMoon.giggleTimer = 2.2;
      for (const a of this.currentWorld.actors) {
        a.somersaultVel = (a.somersaultVel || 0) + 11;
        a.squashVel += 4;
        a.mood = 'giggle';
        a.moodTimer = 2.0;
      }
      this.audio.sunMoonBoom();
    }

    tapSunMoon() {
      this.sunMoon.spinVel += 11;
      this.sunMoon.pop = 1;
      this.sunMoon.giggleTimer = 2.2;
      this.audio.sunMoonBoom();
      this.spawnBurst(0, -8, RAINBOW, 28, 'star');
      this.spawnBurst(0, -8, ['#FF9EBB', '#FFD166', '#72EFDD', '#D5B8FF'], 14, 'heart');
      for (const a of this.currentWorld.actors) {
        a.somersaultVel = (a.somersaultVel || 0) + 10;
        a.squashVel += 3.8;
        a.mood = 'giggle';
        a.moodTimer = 2.0;
        const ang = Math.atan2(a.y, a.x);
        a.vx += Math.cos(ang) * 120;
        a.vy += Math.sin(ang) * 120;
      }
    }

    addRibbonPoint(wx, wy) {
      const last = this.ribbon[this.ribbon.length - 1];
      if (last) {
        const d = Math.hypot(wx - last.x, wy - last.y);
        if (d < 8) return;
        this.ribbonNoteAccum += d;
        if (this.ribbonNoteAccum > 58) {
          this.ribbonNoteAccum = 0;
          this.audio.ribbonNote(this.ribbonNoteIdx++);
        }
      } else {
        this.audio.ribbonNote(this.ribbonNoteIdx++);
      }
      this.ribbon.push({ x: wx, y: wy, life: 1.25, maxLife: 1.25 });
      if (this.ribbon.length > 52) this.ribbon.shift();

      if (Math.random() < 0.6) {
        this.spawnParticle({
          x: wx + (Math.random() - 0.5) * 18,
          y: wy + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 55,
          vy: (Math.random() - 0.5) * 55,
          size: 6 + Math.random() * 6,
          color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)],
          kind: Math.random() < 0.5 ? 'sparkle' : 'star',
          life: 0.75
        });
      }
    }

    switchWorld(idx) {
      if (idx === this.worldIndex || idx < 0 || idx >= this.worlds.length) return;
      this.worldIndex = idx;
      this.currentWorld = this.worlds[idx];
      this.dragActor = null;
      this.particles = [];
      this.screenParticles = [];
      this.flyingStars = [];
      if (this.celebrationTimeout) {
        clearTimeout(this.celebrationTimeout);
        this.celebrationTimeout = null;
      }
      this.worldFade = 1;
      this.lastInteractTime = this.time;
      this.audio.worldSwitch();

      // Gently reset orientation to Side A on new world entry for a fresh surprise!
      this.side = 0;
      this.worldAngle = 0;
      this.flipBlend = 0;
      this.morph = 0;
      this.isFlipping = false;
      this.ribbon = [];
      this.paintingRibbon = false;
      if (this.wonderMode) {
        // Place actors nicely around the Giant Sun-Moon in Zero-G!
        const list = this.currentWorld.actors;
        list.forEach((a, i) => {
          const ang = (i / list.length) * PI * 2 - PI / 2;
          a.x = Math.cos(ang) * 310;
          a.y = Math.sin(ang) * 175;
          a.somersaultAngle = 0;
          a.somersaultVel = 6;
        });
      }
      document.getElementById('btn-flip').classList.remove('flipped');
      this.updateWorldButtons();
    }

    resetCurrentWorld() {
      this.worlds[this.worldIndex] = global.Worlds.createByIndex(this.worldIndex);
      this.currentWorld = this.worlds[this.worldIndex];
      this.celebratedWorlds[this.worldIndex] = false;
      this.dragActor = null;
      this.particles = [];
      this.screenParticles = [];
      this.flyingStars = [];
      if (this.celebrationTimeout) {
        clearTimeout(this.celebrationTimeout);
        this.celebrationTimeout = null;
      }
      this.side = 0;
      this.worldAngle = 0;
      this.flipBlend = 0;
      this.morph = 0;
      this.isFlipping = false;
      this.wonderMode = false;
      this.wonderBlend = 0;
      this.wonderLaunching = false;
      this.ribbon = [];
      this.paintingRibbon = false;
      this.magicCharge = 0;
      this.chargeReadySince = null;
      this.worldFade = 0.85;
      document.getElementById('btn-flip').classList.remove('flipped', 'super-ready');
      document.getElementById('btn-wonder').classList.remove('active-wonder');
      this.updateChargeRing();
      this.audio.worldSwitch();
      this.updateWorldButtons();
    }

    unlockMiracle(idx, wx, wy) {
      if (this.currentWorld.miracles[idx]) return;
      this.currentWorld.miracles[idx] = true;
      this.audio.miracle();
      this.spawnBurst(wx, wy, RAINBOW, 22, 'star');
      this.addMagicCharge(25, wx, wy, true);

      const from = this.worldToScreen(wx, wy);
      const target = this.getStarSlotPos(idx);
      this.flyingStars.push({
        idx,
        sx: from.x,
        sy: from.y,
        tx: target.x,
        ty: target.y,
        t: 0
      });

      this.updateWorldButtons();

      // Check if all 5 miracles in this world are now complete!
      if (this.currentWorld.miracles.every(Boolean) && !this.celebratedWorlds[this.worldIndex]) {
        this.celebratedWorlds[this.worldIndex] = true;
        const targetWorld = this.worldIndex;
        this.celebrationTimeout = setTimeout(() => {
          this.celebrationTimeout = null;
          if (this.worldIndex === targetWorld) this.startCelebration();
        }, 550);
      }
    }

    startCelebration() {
      this.celebrationTimer = 4.2;
      this.audio.celebration();
      this.currentWorld.actors.forEach(a => {
        a.squashVel += 5;
        a.mood = 'giggle';
        a.moodTimer = 3.6;
      });
      for (let i = 0; i < 65; i++) {
        this.screenParticles.push({
          x: this.width * (0.1 + Math.random() * 0.8),
          y: -20 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 180,
          vy: 140 + Math.random() * 210,
          size: 9 + Math.random() * 10,
          color: RAINBOW[i % RAINBOW.length],
          kind: i % 3 === 0 ? 'heart' : (i % 3 === 1 ? 'note' : 'star'),
          life: 3.4 + Math.random() * 1.2,
          maxLife: 4.2
        });
      }
      this.updateWorldButtons();
    }

    getStarSlotPos(idx) {
      const gap = 42;
      const startX = this.width / 2 - gap * 2;
      return { x: startX + idx * gap, y: 38 };
    }

    updateWorldButtons() {
      const allDoneInCurrent = this.currentWorld.miracles.every(Boolean);
      const nextUnfinished = this.worlds.findIndex((w, i) => i !== this.worldIndex && !w.miracles.every(Boolean));

      document.querySelectorAll('.world-btn').forEach(btn => {
        const idx = parseInt(btn.dataset.world, 10);
        btn.classList.toggle('active', idx === this.worldIndex);
        btn.classList.toggle('celebrate-nudge', allDoneInCurrent && idx === nextUnfinished);
        const dotsEl = btn.querySelector('.world-dots');
        if (dotsEl) {
          const w = this.worlds[idx];
          if (dotsEl.children.length !== 5) {
            dotsEl.innerHTML = '';
            for (let k = 0; k < 5; k++) {
              const sp = document.createElement('span');
              sp.className = 'world-dot';
              dotsEl.appendChild(sp);
            }
          }
          for (let k = 0; k < 5; k++) {
            dotsEl.children[k].classList.toggle('lit', !!w.miracles[k]);
          }
        }
      });
    }

    spawnParticle(p) {
      this.particles.push(Object.assign({
        vx: 0,
        vy: 0,
        size: 8,
        color: '#FFD166',
        kind: 'sparkle',
        life: 1.0,
        maxLife: p.life || 1.0
      }, p));
    }

    spawnBurst(x, y, colors, count = 12, kind = 'sparkle') {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * PI * 2 + Math.random() * 0.4;
        const sp = 60 + Math.random() * 140;
        this.spawnParticle({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 7 + Math.random() * 7,
          color: colors[i % colors.length],
          kind,
          life: 0.75 + Math.random() * 0.45
        });
      }
    }

    loop(now) {
      const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
      this.lastFrame = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(ts => this.loop(ts));
    }

    update(dt) {
      this.time += dt;
      this.worldFade = Math.max(0, this.worldFade - dt * 2.8);
      if (this.celebrationTimer > 0) this.celebrationTimer -= dt;

      // Gentle pulse on Flip button if player hasn't flipped yet after 3.5s
      if (!this.hasEverFlipped && this.time > 3.5) {
        document.getElementById('btn-flip').classList.add('hint-pulse');
      }

      // Real wall-clock passive charge & auto-trigger BEFORE first Wonder unlock -> 100% guaranteed < 60s!
      if (!this.wonderUnlocked && !this.wonderMode && !this.wonderLaunching) {
        const nowMs = performance.now();
        const realElapsed = (nowMs - this.startRealTime) / 1000;
        const passiveFloor = U.clamp((realElapsed / 34) * 100, 0, 100);
        if (this.magicCharge < passiveFloor) {
          this.addMagicCharge(passiveFloor - this.magicCharge, 0, 0, true);
        }
        const readyWaitSec = this.chargeReadyRealAt ? (nowMs - this.chargeReadyRealAt) / 1000 : 0;
        if ((this.magicCharge >= 100 && readyWaitSec >= 4.0 && !this.isFlipping) || (realElapsed >= 40 && !this.isFlipping)) {
          // Playful auto-tug on the Star-Bell Tassel so even a shy observer experiences the big twist!
          this.tassel.pull = 54;
          this.tassel.pullVel = -420;
          this.tassel.swingVel = 5;
          this.audio.tasselBell();
          this.enterWonderMode();
        }
      }

      // Smooth Wonder Mode visual blend
      const targetWonder = this.wonderMode ? 1 : 0;
      this.wonderBlend = U.lerp(this.wonderBlend, targetWonder, Math.min(1, dt * 3.4));

      // Update Wonder Launch Pinwheel Spin
      if (this.wonderLaunching) {
        const dur = (this.wonderLaunchTo - this.wonderLaunchFrom) > PI * 2.5 ? 1.35 : 0.88;
        this.wonderLaunchT += dt / dur;
        if (this.wonderLaunchT >= 0.44 && !this.wonderBurstDone) {
          this.wonderBurstDone = true;
          // Giant joyful rainbow eruption!
          for (let i = 0; i < 48; i++) {
            const ang = (i / 48) * PI * 2;
            const sp = 160 + Math.random() * 280;
            this.screenParticles.push({
              x: this.cx,
              y: this.cy,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              size: 10 + Math.random() * 11,
              color: RAINBOW[i % RAINBOW.length],
              kind: i % 4 === 0 ? 'heart' : (i % 4 === 1 ? 'note' : (i % 4 === 2 ? 'bubble' : 'star')),
              life: 1.8 + Math.random() * 0.9,
              maxLife: 2.7
            });
          }
          // Arrange floating characters nicely around the Giant Sun-Moon!
          const list = this.currentWorld.actors;
          list.forEach((a, i) => {
            const ang = (i / list.length) * PI * 2 - PI / 2;
            a.vx = Math.cos(ang) * 190;
            a.vy = Math.sin(ang) * 140;
          });
        }
        if (this.wonderLaunchT >= 1) {
          this.wonderLaunchT = 1;
          this.wonderLaunching = false;
          this.worldAngle = this.side === 0 ? 0 : PI;
        } else {
          const e = easeFlip(this.wonderLaunchT);
          this.worldAngle = U.lerp(this.wonderLaunchFrom, this.wonderLaunchTo, e);
        }
      }

      // Giant Center Sun-Moon animation
      this.sunMoon.angle += dt * (0.35 + this.sunMoon.spinVel);
      this.sunMoon.spinVel *= Math.pow(0.18, dt);
      this.sunMoon.pop = Math.max(0, this.sunMoon.pop - dt * 2.6);
      this.sunMoon.giggleTimer = Math.max(0, this.sunMoon.giggleTimer - dt);

      // Update Charge Sparks flying to the Flip Medallion
      for (let i = this.chargeSparks.length - 1; i >= 0; i--) {
        const sp = this.chargeSparks[i];
        sp.t += dt * 1.9;
        if (sp.t >= 1) this.chargeSparks.splice(i, 1);
      }

      // Update Rainbow Gravity Ribbon points
      for (let i = this.ribbon.length - 1; i >= 0; i--) {
        this.ribbon[i].life -= dt;
        if (this.ribbon[i].life <= 0) this.ribbon.splice(i, 1);
      }

      // 1. Update 180-degree world flip animation
      if (this.isFlipping) {
        this.flipProgress += dt / this.flipDuration;
        if (this.flipProgress >= 0.45 && !this.flipMidTriggered) {
          this.flipMidTriggered = true;
          // Give actors a gentle playful tumble nudge toward their new home!
          this.currentWorld.actors.forEach(a => {
            a.squashVel += 3.8;
            a.wobbleVel += (Math.random() > 0.5 ? 1 : -1) * 5;
          });
        }
        if (this.flipProgress >= 1) {
          this.flipProgress = 1;
          this.isFlipping = false;
          this.worldAngle = this.side === 0 ? 0 : PI;
          this.currentWorld.onFlipComplete(this.side, this);
        } else {
          const e = easeFlip(this.flipProgress);
          this.worldAngle = U.lerp(this.flipFrom, this.flipTo, e);
        }
      }

      this.flipBlend = (1 - Math.cos(this.worldAngle)) * 0.5;
      this.morph = U.smoothstep(0.16, 0.84, this.flipBlend);

      // 2. Update dangling Pull-Tassel pendulum + elastic spring
      if (!this.tassel.dragging) {
        const springF = -160 * this.tassel.pull - 14 * this.tassel.pullVel;
        this.tassel.pullVel += springF * dt;
        this.tassel.pull += this.tassel.pullVel * dt;
        if (this.tassel.pull < -14) {
          this.tassel.pull = -14;
          this.tassel.pullVel *= -0.3;
        }
        const idleTarget = Math.sin(this.time * 1.9) * (this.hasEverFlipped ? 0.05 : 0.14);
        const swingF = -24 * (this.tassel.swing - idleTarget) - 3.6 * this.tassel.swingVel;
        this.tassel.swingVel += swingF * dt;
        this.tassel.swing += this.tassel.swingVel * dt;
      }

      // 3. Update world custom logic & actor spring physics
      this.currentWorld.update(dt, this);

      const actors = this.currentWorld.actors;
      const latestRibbon = this.ribbon.length ? this.ribbon[this.ribbon.length - 1] : null;

      for (let idx = 0; idx < actors.length; idx++) {
        const a = actors[idx];
        if (a.moodTimer > 0) a.moodTimer -= dt;

        // Somersault rotation decay in Wonder Mode
        if (a.somersaultVel) {
          a.somersaultAngle = (a.somersaultAngle || 0) + a.somersaultVel * dt;
          a.somersaultVel *= Math.pow(0.14, dt);
          if (Math.abs(a.somersaultVel) < 0.12) {
            a.somersaultVel = 0;
          }
        }
        if (!a.somersaultVel && a.somersaultAngle) {
          // Smoothly unwind to nearest upright 2*PI multiple!
          const nearest = Math.round(a.somersaultAngle / (PI * 2)) * (PI * 2);
          a.somersaultAngle = U.lerp(a.somersaultAngle, nearest, Math.min(1, dt * 6));
          if (Math.abs(a.somersaultAngle - nearest) < 0.01) a.somersaultAngle = 0;
        }

        // Harmonic squash-and-stretch spring
        const sqDiff = 1 - a.scaleY;
        a.squashVel += (sqDiff * 170 - a.squashVel * 11) * dt;
        a.scaleY = U.clamp(a.scaleY + a.squashVel * dt, 0.72, 1.32);
        a.scaleX = 2 - a.scaleY;

        // Gentle wobble spring
        a.wobbleVel += (-a.wobble * 90 - a.wobbleVel * 8) * dt;
        a.wobble = U.clamp(a.wobble + a.wobbleVel * dt, -0.35, 0.35);

        // ZERO-GRAVITY FLOATING PHYSICS IN WONDER MODE!
        if (this.wonderMode && this.dragActor !== a) {
          // Gentle orbital breeze around the Giant Center Sun-Moon
          const orbitAng = (idx / actors.length) * PI * 2 + this.time * 0.38;
          const targetX = latestRibbon ? latestRibbon.x + Math.cos(orbitAng) * 145 : Math.cos(orbitAng) * 335;
          const targetY = latestRibbon ? latestRibbon.y + Math.sin(orbitAng) * 125 : Math.sin(orbitAng) * 185;
          a.vx += (targetX - a.x) * (latestRibbon ? 3.2 : 1.45) * dt;
          a.vy += (targetY - a.y) * (latestRibbon ? 3.2 : 1.45) * dt;

          // Keep a clean bubble cushion around the Giant Center Sun-Moon so its smiling face is always clear!
          const dCenter = Math.hypot(a.x, a.y + 8);
          if (dCenter < 215 && dCenter > 0.1) {
            const push = (215 - dCenter) * 7.5;
            a.vx += (a.x / dCenter) * push * dt;
            a.vy += ((a.y + 8) / dCenter) * push * dt;
          }

          // Plush balloon soft bounce between floating friends
          for (let j = idx + 1; j < actors.length; j++) {
            const b = actors[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 142 && dist > 0.1) {
              const rep = (142 - dist) * 3.8 * dt;
              const nx = dx / dist;
              const ny = dy / dist;
              a.vx += nx * rep;
              a.vy += ny * rep;
              b.vx -= nx * rep;
              b.vy -= ny * rep;
            }
          }

          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.vx *= Math.pow(0.22, dt);
          a.vy *= Math.pow(0.22, dt);
          a.x = U.clamp(a.x, -485, 485);
          a.y = U.clamp(a.y, -245, 245);
          continue;
        }

        // Position settling toward Side A or Side B resting homes (unless dragged or riding!)
        if (this.dragActor !== a && !a.ridingId) {
          const home = this.side === 0 ? a.homeA : a.homeB;
          const isFloat = this.side === 0 ? a.floatingA : a.floatingB;
          const bob = isFloat ? Math.sin(this.time * 2.3 + a.bobPhase) * 11 : 0;

          if (this.isFlipping) {
            // Smooth dreamy transition to new home during flip
            a.x = U.lerp(a.x, home.x, Math.min(1, dt * 4.5));
            a.y = U.lerp(a.y, home.y + bob, Math.min(1, dt * 4.5));
            a.vx *= 0.85;
            a.vy *= 0.85;
          } else {
            // Apply light velocity impulses (like sheep hopping or boat sliding!)
            const gravDir = this.side === 0 ? 1 : -1;
            if (!isFloat) {
              a.vy += gravDir * 680 * dt;
            }
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            a.vx *= Math.pow(0.08, dt);

            if (isFloat) {
              a.vy *= Math.pow(0.1, dt);
              // Floating actors stay where placed horizontally, bob gently around target height
              a.y = U.lerp(a.y, home.y + bob, Math.min(1, dt * 3.5));
            } else {
              // Grounded actors rest smoothly on current ground plane!
              const floorY = home.y;
              if (this.side === 0 && a.y > floorY) {
                if (a.vy > 80) a.squashVel -= 3.2;
                a.y = floorY;
                a.vy = 0;
              } else if (this.side === 1 && a.y < floorY) {
                if (a.vy < -80) a.squashVel -= 3.2;
                a.y = floorY;
                a.vy = 0;
              }
            }
            a.x = U.clamp(a.x, -490, 490);
            a.y = U.clamp(a.y, -260, 260);
          }
        }
      }

      // 4. Update world particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'bubble') {
          p.x += Math.sin(this.time * 5 + i) * 18 * dt;
        } else if (p.kind !== 'drop') {
          p.vx *= Math.pow(0.25, dt);
          p.vy *= Math.pow(0.25, dt);
        }
      }

      // 5. Update screen particles & flying golden stars
      for (let i = this.screenParticles.length - 1; i >= 0; i--) {
        const p = this.screenParticles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.screenParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.flyingStars.length - 1; i >= 0; i--) {
        const s = this.flyingStars[i];
        s.t += dt * 1.45;
        if (s.t >= 1) {
          this.starPopTimers[s.idx] = 1.0;
          this.audio.tasselBell();
          this.flyingStars.splice(i, 1);
        }
      }
      for (let i = 0; i < 5; i++) {
        this.starPopTimers[i] = Math.max(0, this.starPopTimers[i] - dt * 2.2);
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Background sky/atmosphere (fills 100% of screen edge-to-edge!)
      ctx.save();
      ctx.translate(this.cx, this.cy);
      this.currentWorld.drawBackground(ctx, this.width, this.height, this);
      if (this.wonderBlend > 0.01) {
        this.drawWonderAurora(ctx, this.width, this.height);
      }
      ctx.restore();

      // 2. Rotated World Layer (hills, ground, actors, particles)
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.scale(this.viewScale, this.viewScale);
      ctx.rotate(this.worldAngle + this.getTasselTilt());

      // In Zero-G Wonderland, soften normal ground so the entire screen becomes weightless dream-space!
      ctx.save();
      ctx.globalAlpha = 1 - this.wonderBlend * 0.68;
      this.currentWorld.drawWorldDecor(ctx, this);
      ctx.restore();

      // Giant Smiling Sun-Moon right in the center during Zero-G Wonderland!
      if (this.wonderBlend > 0.02) {
        this.drawGiantSunMoon(ctx);
      }

      // Finger-paint glowing Rainbow Gravity Ribbon!
      if (this.ribbon.length > 1) {
        this.drawRainbowRibbon(ctx);
      }

      // Magnetic drop-target glow rings while dragging!
      if (this.dragActor && !this.wonderMode) {
        this.drawCompatibleTargets(ctx, this.dragActor);
      }

      // Draw actors (draw vehicles first so riders render cleanly on top!)
      const sorted = [...this.currentWorld.actors].sort((a, b) => {
        if (a === this.dragActor) return 1;
        if (b === this.dragActor) return -1;
        if (a.ridingId && !b.ridingId) return 1;
        if (!a.ridingId && b.ridingId) return -1;
        return 0;
      });

      for (const a of sorted) {
        if (this.wonderBlend < 0.4) {
          this.drawActorShadow(ctx, a);
        }
        ctx.save();
        ctx.translate(a.x, a.y);
        const wFloatTilt = this.wonderBlend * Math.sin(this.time * 2.2 + a.bobPhase) * 0.16;
        ctx.rotate(a.wobble + (a.somersaultAngle || 0) + wFloatTilt);
        const wScale = 1 + this.wonderBlend * 0.1;
        ctx.scale(a.scaleX * wScale, a.scaleY * wScale);

        // Luminous pastel Zero-G bubble halo around every floating character!
        if (this.wonderBlend > 0.08) {
          ctx.save();
          ctx.globalAlpha = this.wonderBlend * 0.46;
          const haloG = ctx.createRadialGradient(0, 0, 26, 0, 0, 92);
          haloG.addColorStop(0, 'rgba(255, 250, 220, 0.85)');
          haloG.addColorStop(0.65, 'rgba(255, 175, 215, 0.35)');
          haloG.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = haloG;
          ctx.beginPath();
          ctx.arc(0, 0, 92, 0, PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 76, 0, PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        a.draw(ctx, a, this.currentWorld, this);
        ctx.restore();
      }

      // World particles
      this.drawParticles(ctx, this.particles);

      // Gentle wordless thought-bubble hint (drawn upright in screen orientation!)
      if (!this.wonderMode) {
        this.drawActiveHint(ctx);
      }

      ctx.restore();

      // 3. Subtle storybook paper texture overlay
      if (this.paperPattern) {
        ctx.save();
        ctx.fillStyle = this.paperPattern;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }

      // 4. Screen-space UI elements (Top-center 5 Stars + Dangling Pull-Tassel + Celebration)
      this.drawStarMedallions(ctx);
      this.drawPullTassel(ctx);
      this.drawChargeSparks(ctx);
      this.drawParticles(ctx, this.screenParticles);
      this.drawFlyingStars(ctx);

      // Soft warm veil on world switch
      if (this.worldFade > 0.01) {
        ctx.fillStyle = `rgba(255, 250, 240, ${this.worldFade * 0.65})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      ctx.restore();
    }

    drawActorShadow(ctx, a) {
      const isFloat = this.side === 0 ? a.floatingA : a.floatingB;
      if (isFloat || a.ridingId || this.isFlipping) return;
      const floorY = this.side === 0 ? a.homeA.y + 44 : a.homeB.y - 44;
      const hDist = Math.abs(a.y - (this.side === 0 ? a.homeA.y : a.homeB.y));
      const factor = U.clamp(1 - hDist / 260, 0.2, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(45, 32, 68, 0.14)';
      ctx.beginPath();
      ctx.ellipse(a.x, floorY, 52 * factor, 12 * factor, 0, 0, PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCompatibleTargets(ctx, actor) {
      const world = this.currentWorld;
      const targets = [];
      if (world.id === 'meadow') {
        if (this.side === 0 && actor.id === 'cloudSheep') {
          targets.push(world.getActor('tulipDancer'));
        }
        if (this.side === 1 && (actor.id === 'cloudSheep' || actor.id === 'iceCreamGnome')) {
          targets.push(world.getActor('moonCradle'));
        }
      } else if (world.id === 'teatime') {
        if (this.side === 0 && actor.id === 'teapotElephant') {
          targets.push(world.getActor('teacupTurtle'));
        }
        if (this.side === 1 && (actor.id === 'teacupTurtle' || actor.id === 'teapotElephant')) {
          targets.push(world.getActor('parasolBoat'));
        }
      } else if (world.id === 'circus') {
        if (this.side === 1 && (actor.id === 'popcornPuppy' || (actor.id === 'drumHat' && actor.state.bunnyOut))) {
          targets.push(world.getActor('rainbowSlide'));
        }
      }
      for (const t of targets) {
        if (t) U.drawGlowRing(ctx, t.x, t.y, t.radius + 14, this.time, '#FFD166');
      }
    }

    drawActiveHint(ctx) {
      if (this.isFlipping || this.dragActor) return;
      const idle = this.time - this.lastInteractTime;
      if (idle < 3.4) return;

      // Pick one actor that currently has a relevant picture hint
      const candidates = [];
      for (const a of this.currentWorld.actors) {
        if (a.getHint) {
          const h = a.getHint(a, this.currentWorld, this);
          if (h) candidates.push({ actor: a, hint: h });
        }
      }
      if (!candidates.length) return;
      const pick = candidates[Math.floor((idle - 3.4) / 6.5) % candidates.length];
      const alpha = U.clamp((idle - 3.4) * 1.4, 0, 0.95);

      ctx.save();
      ctx.translate(pick.actor.x, pick.actor.y + pick.hint.offsetY);
      // Counter-rotate so thought-bubble is ALWAYS upright on screen!
      ctx.rotate(-(this.worldAngle + this.getTasselTilt()));
      U.drawThoughtBubble(ctx, 0, 0, alpha, pick.hint.icon, this.time);
      ctx.restore();
    }

    drawStarMedallions(ctx) {
      const pillW = 236;
      const pillH = 48;
      const px = this.width / 2 - pillW / 2;
      const py = 14;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 252, 245, 0.78)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const pos = this.getStarSlotPos(i);
        const lit = this.currentWorld.miracles[i];
        const pop = 1 + Math.sin(this.starPopTimers[i] * PI) * 0.42;

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.scale(pop, pop);
        if (lit) {
          ctx.fillStyle = '#FFD166';
          ctx.strokeStyle = '#E09F3E';
          ctx.lineWidth = 2.4;
          U.drawStar(ctx, 0, 0, 15, 7, 5);
          ctx.fill();
          ctx.stroke();
          U.drawSparkle(ctx, -4, -4, 4, '#FFFFFF');
        } else {
          ctx.fillStyle = 'rgba(175, 160, 200, 0.25)';
          ctx.strokeStyle = 'rgba(130, 115, 165, 0.45)';
          ctx.lineWidth = 2;
          U.drawStar(ctx, 0, 0, 13, 6, 5);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    drawPullTassel(ctx) {
      const bx = this.tassel.baseX;
      const by = this.tassel.baseY;
      const tip = this.getTasselTip();

      ctx.save();
      // Top brass ring mount
      ctx.fillStyle = '#FFE082';
      ctx.strokeStyle = '#C98A26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by + 4, 12, 0, PI);
      ctx.fill();
      ctx.stroke();

      // Braided golden cord
      ctx.strokeStyle = '#F4C97A';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by + 6);
      ctx.quadraticCurveTo((bx + tip.x) * 0.5, (by + tip.y) * 0.55, tip.x, tip.y - 24);
      ctx.stroke();

      ctx.strokeStyle = '#FFF3B0';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Chunky Glowing Star-Bell Tassel Handle!
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(-this.tassel.swing * 0.7);

      // Gentle welcoming sparkle ring before first flip, OR vibrant rainbow halo when Super-Ready!
      const isSuper = this.magicCharge >= 100 || this.wonderMode;
      if (!this.hasEverFlipped || isSuper) {
        const p = 1 + Math.sin(this.time * (isSuper ? 6.5 : 4.2)) * 0.18;
        ctx.strokeStyle = isSuper ? RAINBOW[Math.floor(this.time * 6) % RAINBOW.length] : 'rgba(255, 209, 102, 0.72)';
        ctx.lineWidth = isSuper ? 5 : 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, (isSuper ? 37 : 34) * p, 0, PI * 2);
        ctx.stroke();
        if (isSuper) {
          for (let i = 0; i < 4; i++) {
            const ang = this.time * 2.8 + (i * PI) / 2;
            U.drawSparkle(ctx, Math.cos(ang) * 40, Math.sin(ang) * 40, 7, RAINBOW[i], 0.95);
          }
        }
      }

      // Soft tassel fringes below bell
      ctx.strokeStyle = this.side === 0 ? '#FF8FAB' : '#72EFDD';
      ctx.lineWidth = 4;
      [-9, -3, 3, 9].forEach(fx => {
        ctx.beginPath();
        ctx.moveTo(fx * 0.6, 18);
        ctx.lineTo(fx, 34);
        ctx.stroke();
      });

      // Star-Bell medallion body
      ctx.fillStyle = this.side === 0 ? '#FFD166' : '#B197FC';
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 3.5;
      U.drawStar(ctx, 0, 0, 28, 17, 5);
      ctx.fill();
      ctx.stroke();

      // Cute smiling face on the star-bell!
      U.drawCuteFace(ctx, {
        x: 0,
        y: 1,
        scale: 0.45,
        mood: this.tassel.dragging ? 'giggle' : 'happy',
        eyeColor: '#5B3D2E'
      });

      ctx.restore();
      ctx.restore();
    }

    drawParticles(ctx, list) {
      for (const p of list) {
        const a = U.clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha *= a;
        if (p.kind === 'drop') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.size * 1.4);
          ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size);
          ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.4);
          ctx.fill();
        } else if (p.kind === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.25, 0, PI * 2);
          ctx.fill();
        } else if (p.kind === 'star') {
          ctx.fillStyle = p.color;
          U.drawStar(ctx, p.x, p.y, p.size, p.size * 0.48, 5);
          ctx.fill();
        } else if (p.kind === 'heart') {
          U.drawHeart(ctx, p.x, p.y, p.size, p.color);
        } else if (p.kind === 'note') {
          U.drawMusicalNote(ctx, p.x, p.y, p.size * 1.3, p.color);
        } else {
          U.drawSparkle(ctx, p.x, p.y, p.size, p.color, 1);
        }
        ctx.restore();
      }
    }

    drawWonderAurora(ctx, w, h) {
      const wb = this.wonderBlend;
      ctx.save();
      ctx.globalAlpha = wb * 0.94;
      // Luminous pastel aurora twilight base (Day + Night fused!)
      const bg = ctx.createRadialGradient(0, 0, 40, 0, 0, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#FFF0C9');
      bg.addColorStop(0.35, '#FFB8D9');
      bg.addColorStop(0.7, '#7B66C2');
      bg.addColorStop(1, '#362E75');
      ctx.fillStyle = bg;
      ctx.fillRect(-w / 2, -h / 2, w, h);

      // Slow-turning pastel rainbow kaleidoscope pinwheel rays!
      ctx.save();
      ctx.rotate(this.time * 0.22);
      const rayCount = 12;
      const rad = Math.hypot(w, h) * 0.65;
      for (let i = 0; i < rayCount; i++) {
        ctx.fillStyle = RAINBOW[i % RAINBOW.length];
        ctx.globalAlpha = wb * 0.16;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a0 = (i / rayCount) * PI * 2;
        const a1 = ((i + 0.52) / rayCount) * PI * 2;
        ctx.arc(0, 0, rad, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Floating dreamy rainbow bokeh orbs & twinkling stars
      ctx.globalAlpha = wb * 0.5;
      for (let i = 0; i < 24; i++) {
        const bx = Math.sin(i * 5.7 + this.time * 0.28) * (w * 0.46);
        const by = Math.cos(i * 4.3 + this.time * 0.22) * (h * 0.44);
        const br = 12 + (i % 4) * 9;
        ctx.fillStyle = RAINBOW[i % RAINBOW.length];
        ctx.globalAlpha = wb * 0.22;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, PI * 2);
        ctx.fill();
        U.drawSparkle(ctx, bx * 0.9, by * 0.9, 5 + (i % 3) * 2.5, '#FFFDF5', wb * 0.85);
      }
      ctx.restore();
    }

    drawGiantSunMoon(ctx) {
      const wb = this.wonderBlend;
      const popScale = wb * (1 + Math.sin(this.sunMoon.pop * PI) * 0.24);
      ctx.save();
      ctx.translate(0, -8);
      // Counter-rotate gently so face stays friendly & legible while rays spin!
      ctx.rotate(-(this.worldAngle + this.getTasselTilt()));
      ctx.scale(popScale, popScale);

      // Rotating outer rainbow sun-rays ring
      ctx.save();
      ctx.rotate(this.sunMoon.angle);
      for (let i = 0; i < 16; i++) {
        ctx.save();
        ctx.rotate((i * PI * 2) / 16);
        ctx.fillStyle = i % 2 === 0 ? '#FFD166' : RAINBOW[i % RAINBOW.length];
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(-11, -74);
        ctx.lineTo(0, -108 - Math.sin(this.time * 5 + i) * 5);
        ctx.lineTo(11, -74);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Soft warm outer glow
      const glow = ctx.createRadialGradient(0, 0, 50, 0, 0, 128);
      glow.addColorStop(0, 'rgba(255, 240, 165, 0.72)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 128, 0, PI * 2);
      ctx.fill();

      // Left half: Golden Sun; Right half: Dreamy Starry Moon
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, PI * 2);
      ctx.clip();
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(-80, -80, 80, 160);
      ctx.fillStyle = '#5F529E';
      ctx.fillRect(0, -80, 80, 160);
      // Little crescent & stars on moon half
      ctx.fillStyle = '#FFF3B0';
      U.drawSparkle(ctx, 42, -26, 9, '#FFF3B0');
      U.drawSparkle(ctx, 48, 22, 7, '#FF9EBB');
      U.drawSparkle(ctx, 26, -44, 6, '#72EFDD');
      ctx.restore();

      // Crisp cream storybook rim
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, PI * 2);
      ctx.stroke();

      // Cute golden 3-point Party Crown on top!
      ctx.save();
      ctx.translate(0, -76);
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#E09F3E';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-28, 8);
      ctx.lineTo(-34, -20);
      ctx.lineTo(-12, -4);
      ctx.lineTo(0, -28);
      ctx.lineTo(12, -4);
      ctx.lineTo(34, -20);
      ctx.lineTo(28, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      [-28, 0, 28].forEach((gx, i) => {
        ctx.fillStyle = RAINBOW[i * 2];
        ctx.beginPath();
        ctx.arc(gx === 0 ? 0 : (gx < 0 ? -34 : 34), gx === 0 ? -28 : -20, 5.5, 0, PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // Big joyful smiling face right in the center!
      U.drawCuteFace(ctx, {
        x: 0,
        y: 6,
        scale: 1.5,
        mood: this.sunMoon.giggleTimer > 0 ? 'giggle' : 'happy',
        eyeColor: '#3D2C56',
        cheekColor: 'rgba(255, 130, 170, 0.72)'
      });

      ctx.restore();
    }

    drawRainbowRibbon(ctx) {
      const pts = this.ribbon;
      if (pts.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let b = 0; b < RAINBOW.length; b++) {
        const offset = (b - 2.5) * 6;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1];
          const p1 = pts[i];
          const a = U.clamp(p1.life / p1.maxLife, 0, 1);
          ctx.strokeStyle = RAINBOW[b];
          ctx.globalAlpha = a * 0.85;
          ctx.lineWidth = 7.5 * a + 2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y + offset);
          ctx.lineTo(p1.x, p1.y + offset);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawChargeSparks(ctx) {
      for (const sp of this.chargeSparks) {
        if (sp.t < 0) continue;
        const t = U.smoothstep(0, 1, sp.t);
        const arc = Math.sin(t * PI) * -70;
        const x = U.lerp(sp.sx, sp.tx, t);
        const y = U.lerp(sp.sy, sp.ty, t) + arc;
        U.drawSparkle(ctx, x, y, 10 - t * 3, sp.color, 1 - t * 0.2);
      }
    }

    drawFlyingStars(ctx) {
      for (const s of this.flyingStars) {
        const t = U.smoothstep(0, 1, s.t);
        const arc = Math.sin(t * PI) * -90;
        const x = U.lerp(s.sx, s.tx, t);
        const y = U.lerp(s.sy, s.ty, t) + arc;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * PI * 3);
        const sc = 1.5 - t * 0.5;
        ctx.scale(sc, sc);
        ctx.fillStyle = '#FFD166';
        ctx.strokeStyle = '#FFFDF7';
        ctx.lineWidth = 2.5;
        U.drawStar(ctx, 0, 0, 18, 8.5, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new SakasamaGame();
  });
})(window);

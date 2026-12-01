// Grounded real-physics engine: 180-degree gravity flip, rigid/buoyant/wind physics & <60s real-causality climaxes
(function (global) {
  'use strict';

  const M = global.Materials;
  const PI = Math.PI;
  const LOGICAL_W = 1200;
  const LOGICAL_H = 760;

  function easeFlip(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Smooth mechanical ease-in-out with gentle physical settle
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  class RealSakasamaGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.audio = new global.FoleyAudio();

      this.patterns = {
        oakWood: M.createWoodPattern(this.ctx, '#C89B6E', '#9C6E42'),
        subwayTile: M.createSubwayTilePattern(this.ctx),
        bathTile: M.createBathTilePattern(this.ctx),
        grain: M.createFilmGrain(this.ctx)
      };

      this.stages = global.Stages.createAll(this.patterns);
      this.stageIndex = 0;
      this.currentStage = this.stages[0];

      // Orientation & 180-degree flip state
      this.side = 0; // 0 = normal upright, 1 = 180° upside down
      this.worldAngle = 0;
      this.isFlipping = false;
      this.flipFrom = 0;
      this.flipTo = 0;
      this.flipProgress = 0;
      this.flipDuration = 0.82;
      this.flipMidTriggered = false;
      this.hasEverFlipped = false;

      // Real-world buildup -> guaranteed <60s Big Physical Climax!
      this.startRealTime = performance.now();
      this.buildup = 0; // 0..100
      this.readyRealAt = null;
      this.climaxTriggered = [false, false, false];
      this.everTriggeredClimax = false;
      this.activeClimaxFlash = 0;

      // Realistic Pull-Cord (metal lamp chain / braided park rope)
      this.cord = {
        baseX: 0,
        baseY: 0,
        restLen: 112,
        pull: 0,
        pullVel: 0,
        swing: 0.08,
        swingVel: 0,
        dragging: false,
        dragStartY: 0
      };

      // Viewport metrics
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cx = this.width / 2;
      this.cy = this.height / 2;
      this.viewScale = 1;

      // Pointer & swipe-wind/plow physics
      this.activePointerId = null;
      this.dragActor = null;
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.pointerDownX = 0;
      this.pointerDownY = 0;
      this.lastWorldX = 0;
      this.lastWorldY = 0;
      this.pointerMoved = false;
      this.swipingAir = false;
      this.swipeFx = [];

      // Time & transitions
      this.time = 0;
      this.stageFade = 0;
      this.popDroplets = [];

      this.bindUI();
      this.bindPointer();
      this.resize();
      this.updateButtons();
      this.updateChargeRing();

      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120));

      // Verification hook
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

      const scaleX = this.width / LOGICAL_W;
      const scaleY = this.height / LOGICAL_H;
      this.viewScale = Math.min(scaleX, scaleY) * 1.02;

      this.cord.baseX = Math.max(this.width - 78, this.width * 0.88);
      this.cord.baseY = 0;
      this.cord.restLen = M.clamp(this.height * 0.16, 86, 126);
    }

    getCordTilt() {
      return (this.cord.pull / 95) * 0.14;
    }

    getCordTip() {
      const len = this.cord.restLen + this.cord.pull;
      return {
        x: this.cord.baseX + Math.sin(this.cord.swing) * len,
        y: this.cord.baseY + Math.cos(this.cord.swing) * len
      };
    }

    screenToWorld(sx, sy) {
      const dx = (sx - this.cx) / this.viewScale;
      const dy = (sy - this.cy) / this.viewScale;
      const a = -(this.worldAngle + this.getCordTilt());
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      return {
        x: dx * cos - dy * sin,
        y: dx * sin + dy * cos
      };
    }

    worldToScreen(wx, wy) {
      const a = this.worldAngle + this.getCordTilt();
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      return {
        x: this.cx + (wx * cos - wy * sin) * this.viewScale,
        y: this.cy + (wx * sin + wy * cos) * this.viewScale
      };
    }

    bindUI() {
      document.querySelectorAll('.world-btn').forEach(btn => {
        btn.addEventListener('pointerdown', e => {
          e.stopPropagation();
          this.audio.ensure();
          this.switchStage(parseInt(btn.dataset.world, 10));
        });
      });

      const flipBtn = document.getElementById('btn-flip');
      flipBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        if (this.buildup >= 100 && !this.climaxTriggered[this.stageIndex]) {
          this.launchClimax();
        } else {
          this.triggerFlip();
        }
      });

      const climaxBtn = document.getElementById('btn-climax');
      climaxBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        this.launchClimax();
      });

      const soundBtn = document.getElementById('btn-sound');
      soundBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        const nextMuted = !this.audio.muted;
        this.audio.setMuted(nextMuted);
        soundBtn.querySelector('.sound-on').style.display = nextMuted ? 'none' : '';
        soundBtn.querySelector('.sound-off').style.display = nextMuted ? '' : 'none';
        if (!nextMuted) this.audio.woodClack(0.5);
      });

      const resetBtn = document.getElementById('btn-reset');
      resetBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.audio.ensure();
        this.resetCurrentStage();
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

        // 1. Real Pull-Cord check (top-right lamp chain / park rope)
        const tip = this.getCordTip();
        if (Math.hypot(sx - tip.x, sy - tip.y) < 56 || (Math.abs(sx - this.cord.baseX) < 32 && sy < tip.y + 28)) {
          this.cord.dragging = true;
          this.cord.dragStartY = sy;
          this.audio.pullChain();
          return;
        }

        const wpt = this.screenToWorld(sx, sy);
        this.lastWorldX = wpt.x;
        this.lastWorldY = wpt.y;

        // 2. Check Stage Giant Hero interaction first (Giant Cake / Giant Bubble / Giant Sunflower!)
        if (this.currentStage.onHeroTap && this.currentStage.onHeroTap(wpt.x, wpt.y, this)) {
          return;
        }

        // 2.5 Check popping small soap bubbles directly
        if (this.tryPopBubbleAt(wpt.x, wpt.y)) {
          this.swipingAir = true;
          return;
        }

        // 3. Check real objects (actors)
        const hit = this.hitTestActor(wpt.x, wpt.y);
        if (hit) {
          this.dragActor = hit;
          this.dragOffsetX = hit.x - wpt.x;
          this.dragOffsetY = hit.y - wpt.y;
          hit.squashVel += 2.2;
          return;
        }

        // 4. Gentle swipe/tap on empty space
        this.swipingAir = true;
        this.disturbItemsAt(wpt.x, wpt.y, 0, -120, 100);
        this.addBuildup(10);
      }, { passive: false });

      c.addEventListener('pointermove', e => {
        if (e.pointerId !== this.activePointerId) return;
        e.preventDefault();
        const sx = e.clientX;
        const sy = e.clientY;
        if (Math.hypot(sx - this.pointerDownX, sy - this.pointerDownY) > 12) {
          this.pointerMoved = true;
        }

        if (this.cord.dragging) {
          const pull = M.clamp(sy - this.cord.dragStartY, 0, 110);
          this.cord.pull = pull;
          this.cord.swing = M.clamp((sx - this.cord.baseX) * 0.004, -0.32, 0.32);
          if (pull >= 74 && !this.isFlipping) {
            this.cord.dragging = false;
            this.cord.pullVel = -450;
            this.cord.swingVel = 3.8;
            this.audio.pullChain();
            if (this.buildup >= 100 && !this.climaxTriggered[this.stageIndex]) {
              this.launchClimax();
            } else {
              this.triggerFlip();
            }
          }
          return;
        }

        const wpt = this.screenToWorld(sx, sy);
        const vx = M.clamp((wpt.x - this.lastWorldX) * 26, -720, 720);
        const vy = M.clamp((wpt.y - this.lastWorldY) * 26, -720, 720);
        this.lastWorldX = wpt.x;
        this.lastWorldY = wpt.y;

        if (this.dragActor && this.dragActor.draggable && this.pointerMoved) {
          const a = this.dragActor;
          const tx = M.clamp(wpt.x + this.dragOffsetX, -510, 510);
          const ty = M.clamp(wpt.y + this.dragOffsetY, this.currentStage.ceilY + a.floorOffset, this.currentStage.floorY - a.floorOffset);
          a.vx = (tx - a.x) * 14;
          a.vy = (ty - a.y) * 14;
          a.x = M.lerp(a.x, tx, 0.5);
          a.y = M.lerp(a.y, ty, 0.5);
          if (a.onDrag) a.onDrag(a, this.currentStage, this);
          // Dragged object physically pushes nearby loose items (marbles, popcorn, leaves, bubbles!)
          this.disturbItemsAt(a.x, a.y, a.vx * 0.45, a.vy * 0.45, a.radius + 36);
          return;
        }

        if (this.swipingAir) {
          this.tryPopBubbleAt(wpt.x, wpt.y);
          const speed = Math.hypot(vx, vy);
          if (speed > 40) {
            if (this.currentStage.onHeroSwipe) {
              this.currentStage.onHeroSwipe(wpt.x, wpt.y, vx, vy);
            }
            this.disturbItemsAt(wpt.x, wpt.y, vx * 0.65, vy * 0.65, 120);
          }
        }
      }, { passive: false });

      const endPointer = e => {
        if (e.pointerId !== this.activePointerId) return;
        this.activePointerId = null;

        if (this.cord.dragging) {
          const trigger = this.cord.pull >= 28 || !this.pointerMoved;
          this.cord.dragging = false;
          if (trigger) {
            this.cord.pull = Math.max(this.cord.pull, 40);
            this.cord.pullVel = -420;
            this.cord.swingVel = 4.0;
            this.audio.pullChain();
            if (this.buildup >= 100 && !this.climaxTriggered[this.stageIndex]) {
              this.launchClimax();
            } else {
              this.triggerFlip();
            }
          }
          return;
        }

        this.swipingAir = false;

        if (this.dragActor) {
          const actor = this.dragActor;
          this.dragActor = null;
          if (!this.pointerMoved) {
            if (actor.onTap) actor.onTap(actor, this.currentStage, this);
          } else {
            this.addBuildup(12);
          }
        }
      };

      c.addEventListener('pointerup', endPointer);
      c.addEventListener('pointercancel', endPointer);
    }

    tryPopBubbleAt(wx, wy) {
      const items = this.currentStage.items;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.kind === 'bubble' && Math.hypot(wx - it.x, wy - it.y) <= it.size + 18) {
          items.splice(i, 1);
          this.audio.bubblePop(it.size);
          // Tiny real water-mist ring when a soap bubble bursts!
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * PI * 2;
            this.popDroplets.push({
              x: it.x + Math.cos(a) * it.size * 0.6,
              y: it.y + Math.sin(a) * it.size * 0.6,
              vx: Math.cos(a) * 95,
              vy: Math.sin(a) * 95,
              size: 2.8,
              life: 0.35,
              maxLife: 0.35
            });
          }
          this.addBuildup(6);
          return true;
        }
      }
      return false;
    }

    disturbItemsAt(wx, wy, impX, impY, radius) {
      let touched = 0;
      for (const it of this.currentStage.items) {
        const dx = it.x - wx;
        const dy = it.y - wy;
        const d = Math.hypot(dx, dy);
        if (d < radius) {
          const f = 1 - d / radius;
          const push = it.kind === 'bubble' || it.kind === 'leaf' || it.kind === 'dandelion' ? 0.95 : 0.72;
          it.vx += (impX * 0.8 + (dx / (d + 1)) * 120) * f * push;
          it.vy += (impY * 0.8 + (dy / (d + 1)) * 120) * f * push;
          if (it.vrot !== undefined) it.vrot += (Math.random() - 0.5) * 8 * f;
          touched++;
        }
      }
      if (touched > 0 && this.currentStage.id === 'kitchen') {
        this.audio.woodClack(0.35);
      }
    }

    hitTestActor(wx, wy) {
      const list = this.currentStage.actors;
      let best = null;
      let bestDist = Infinity;
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        const d = Math.hypot(wx - a.x, wy - a.y);
        if (d <= a.radius + 10 && d < bestDist) {
          best = a;
          bestDist = d;
        }
      }
      return best;
    }

    addBuildup(amount, silent = false) {
      const prev = this.buildup;
      this.buildup = M.clamp(this.buildup + amount, 0, 100);
      this.updateChargeRing();
      if (prev < 100 && this.buildup >= 100) {
        this.readyRealAt = performance.now();
        if (!silent) this.audio.readyAlert();
        document.getElementById('btn-flip').classList.add('super-ready');
        this.cord.swingVel += 3.2;
      }
    }

    updateChargeRing() {
      const arc = document.getElementById('charge-arc');
      if (!arc) return;
      const circ = 320.44;
      const ratio = M.clamp(this.buildup / 100, 0, 1);
      arc.setAttribute('stroke-dashoffset', (circ * (1 - ratio)).toFixed(2));
    }

    launchClimax() {
      this.climaxTriggered[this.stageIndex] = true;
      this.everTriggeredClimax = true;
      this.buildup = 0;
      this.readyRealAt = null;
      this.activeClimaxFlash = 2.8;
      document.getElementById('btn-flip').classList.remove('super-ready', 'hint-pulse');
      this.updateChargeRing();

      this.currentStage.triggerClimax(this);
      this.updateButtons();
    }

    triggerFlip() {
      if (this.isFlipping) return;
      this.hasEverFlipped = true;
      this.isFlipping = true;
      this.flipMidTriggered = false;
      this.flipProgress = 0;
      this.flipFrom = this.side === 0 ? 0 : PI;
      this.flipTo = this.side === 0 ? PI : PI * 2;
      this.side = this.side === 0 ? 1 : 0;

      const flipBtn = document.getElementById('btn-flip');
      flipBtn.classList.remove('hint-pulse');
      flipBtn.classList.toggle('flipped', this.side === 1);

      this.audio.flipWhoosh();
      this.addBuildup(30, true);
    }

    switchStage(idx) {
      if (idx === this.stageIndex || idx < 0 || idx >= this.stages.length) return;
      this.stageIndex = idx;
      this.currentStage = this.stages[idx];
      this.dragActor = null;
      this.swipingAir = false;
      this.swipeFx = [];
      this.popDroplets = [];
      this.side = 0;
      this.worldAngle = 0;
      this.isFlipping = false;
      this.stageFade = 0.85;
      this.buildup = this.climaxTriggered[idx] ? 0 : 25;
      this.readyRealAt = null;
      document.getElementById('btn-flip').classList.remove('flipped', 'super-ready');
      this.audio.stageSwitch();
      this.updateChargeRing();
      this.updateButtons();
    }

    resetCurrentStage() {
      this.stages[this.stageIndex] = global.Stages.createByIndex(this.stageIndex, this.patterns);
      this.currentStage = this.stages[this.stageIndex];
      this.climaxTriggered[this.stageIndex] = false;
      this.dragActor = null;
      this.swipingAir = false;
      this.swipeFx = [];
      this.popDroplets = [];
      this.side = 0;
      this.worldAngle = 0;
      this.isFlipping = false;
      this.buildup = 0;
      this.readyRealAt = null;
      this.startRealTime = performance.now();
      this.stageFade = 0.85;
      document.getElementById('btn-flip').classList.remove('flipped', 'super-ready');
      this.audio.stageSwitch();
      this.updateChargeRing();
      this.updateButtons();
    }

    updateButtons() {
      const stageDone = this.climaxTriggered[this.stageIndex];
      const nextUnseen = this.stages.findIndex((_, i) => i !== this.stageIndex && !this.climaxTriggered[i]);

      document.querySelectorAll('.world-btn').forEach(btn => {
        const idx = parseInt(btn.dataset.world, 10);
        btn.classList.toggle('active', idx === this.stageIndex);
        btn.classList.toggle('celebrate-nudge', stageDone && idx === nextUnseen);
        const dotsEl = btn.querySelector('.world-dots');
        if (dotsEl) {
          const st = this.stages[idx];
          if (dotsEl.children.length !== 3) {
            dotsEl.innerHTML = '';
            for (let k = 0; k < 3; k++) {
              const sp = document.createElement('span');
              sp.className = 'world-dot';
              dotsEl.appendChild(sp);
            }
          }
          for (let k = 0; k < 3; k++) {
            dotsEl.children[k].classList.toggle('lit', !!st.discoveries[k]);
          }
        }
      });

      // Update unlockable Encore Burst button icon for current stage!
      const climaxBtn = document.getElementById('btn-climax');
      climaxBtn.classList.toggle('unlocked', this.everTriggeredClimax);
      climaxBtn.classList.toggle('active-burst', this.activeClimaxFlash > 0);
      climaxBtn.querySelectorAll('.climax-icon').forEach(g => {
        g.style.display = parseInt(g.dataset.stage, 10) === this.stageIndex ? '' : 'none';
      });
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
      this.stageFade = Math.max(0, this.stageFade - dt * 2.8);
      if (this.activeClimaxFlash > 0) {
        this.activeClimaxFlash = Math.max(0, this.activeClimaxFlash - dt);
        if (this.activeClimaxFlash === 0) this.updateButtons();
      }

      if (!this.hasEverFlipped && this.time > 4.0) {
        document.getElementById('btn-flip').classList.add('hint-pulse');
      }

      // Real wall-clock passive buildup -> 100% guaranteed <60s real-causality Big Climax!
      if (!this.everTriggeredClimax && !this.climaxTriggered[this.stageIndex]) {
        const nowMs = performance.now();
        const realElapsed = (nowMs - this.startRealTime) / 1000;
        const passiveFloor = M.clamp((realElapsed / 34) * 100, 0, 100);
        if (this.buildup < passiveFloor) {
          this.addBuildup(passiveFloor - this.buildup, true);
        }
        const readyWait = this.readyRealAt ? (nowMs - this.readyRealAt) / 1000 : 0;
        if ((this.buildup >= 100 && readyWait >= 4.0 && !this.isFlipping) || (realElapsed >= 40 && !this.isFlipping)) {
          this.launchClimax();
        }
      }

      // 1. Update 180-degree world flip animation
      if (this.isFlipping) {
        this.flipProgress += dt / this.flipDuration;
        if (this.flipProgress >= 0.45 && !this.flipMidTriggered) {
          this.flipMidTriggered = true;
          this.currentStage.onFlip(this.side, this);
          // Give loose items and non-fixed actors a real tumbling release!
          for (const a of this.currentStage.actors) {
            if (!a.fixed) {
              a.vx += (Math.random() - 0.5) * 90;
              a.vrot += (Math.random() - 0.5) * 5;
            }
          }
          for (const it of this.currentStage.items) {
            it.vx += (Math.random() - 0.5) * 80;
          }
        }
        if (this.flipProgress >= 1) {
          this.flipProgress = 1;
          this.isFlipping = false;
          this.worldAngle = this.side === 0 ? 0 : PI;
        } else {
          this.worldAngle = M.lerp(this.flipFrom, this.flipTo, easeFlip(this.flipProgress));
        }
      }

      // 2. Update realistic Pull-Cord spring pendulum
      if (!this.cord.dragging) {
        const springF = -165 * this.cord.pull - 15 * this.cord.pullVel;
        this.cord.pullVel += springF * dt;
        this.cord.pull += this.cord.pullVel * dt;
        if (this.cord.pull < -10) {
          this.cord.pull = -10;
          this.cord.pullVel *= -0.3;
        }
        const idle = Math.sin(this.time * 1.7) * 0.04;
        const swingF = -26 * (this.cord.swing - idle) - 4.0 * this.cord.swingVel;
        this.cord.swingVel += swingF * dt;
        this.cord.swing += this.cord.swingVel * dt;
      }

      // 3. Stage-specific real-world behaviors
      const st = this.currentStage;
      st.update(dt, this);

      // Gravity direction in world space (+y down in Side 0, -y down in Side 1!)
      const gravDir = this.side === 0 ? 1 : -1;
      const GRAV = 780 * gravDir;

      // 4. Honest rigid-body & buoyancy physics for actors
      for (const a of st.actors) {
        const sqDiff = 1 - a.squash;
        a.squashVel += (sqDiff * 165 - a.squashVel * 12) * dt;
        a.squash = M.clamp(a.squash + a.squashVel * dt, 0.78, 1.24);

        if (a.fixed || this.dragActor === a) continue;
        if (a.state && a.state.perchedOnFlower && this.side === 0) continue;

        // Bathroom real buoyancy when upright
        if (st.id === 'bathroom' && a.buoyant && this.side === 0 && a.y > st.waterLineY - 22) {
          const depth = a.y - (st.waterLineY - 8);
          a.vy += (-depth * 26 - a.vy * 4.5) * dt;
          a.vx *= Math.pow(0.25, dt);
          a.rot = M.lerp(a.rot, Math.sin(this.time * 2.4 + a.x * 0.02) * 0.08, Math.min(1, dt * 6));
        } else {
          a.vy += GRAV * dt;
          // Park wind gently rolls the red playground ball
          if (st.id === 'park' && a.id === 'redBall' && st.windForce > 50) {
            a.vx += st.windForce * 0.65 * dt;
          }
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.rot += a.vrot * dt;
        a.vrot *= Math.pow(0.25, dt);

        // Floor & ceiling collisions
        const maxY = st.floorY - a.floorOffset;
        const minY = st.ceilY + a.floorOffset;
        if (a.y > maxY) {
          if (Math.abs(a.vy) > 95) {
            this.playActorImpact(a, Math.abs(a.vy) / 550);
            a.squashVel -= 2.2;
          }
          a.y = maxY;
          a.vy = -a.vy * a.restitution;
          if (Math.abs(a.vy) < 28) a.vy = 0;
          a.vx *= Math.pow(0.18, dt);
        } else if (a.y < minY) {
          if (Math.abs(a.vy) > 95) {
            this.playActorImpact(a, Math.abs(a.vy) / 550);
            a.squashVel -= 2.2;
          }
          a.y = minY;
          a.vy = -a.vy * a.restitution;
          if (Math.abs(a.vy) < 28) a.vy = 0;
          a.vx *= Math.pow(0.18, dt);
        }

        // Walls
        if (a.x < -515) { a.x = -515; a.vx = Math.abs(a.vx) * 0.65; }
        if (a.x > 515) { a.x = 515; a.vx = -Math.abs(a.vx) * 0.65; }

        // Upright settle for non-rolling things (cups, pitcher, cat, duck, soap, bucket, sparrow)
        if (a.id !== 'redBall' && a.id !== 'redApple') {
          const targetRot = this.side === 1 && (a.id === 'pitcher' || a.id === 'waterCup' || a.id === 'soapPump' || a.id === 'acornBucket') ? 0 : 0;
          a.rot = M.lerp(a.rot, targetRot, Math.min(1, dt * 5));
        } else {
          a.rot += a.vx * dt * 0.02;
        }
      }

      // 5. Honest physics for loose real items (popcorn, glass marbles, bubbles, water, leaves, dandelion seeds, acorns!)
      const items = st.items;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.age = (it.age || 0) + dt;
        if (it.life !== undefined) {
          it.life -= dt;
          if (it.life <= 0) {
            items.splice(i, 1);
            continue;
          }
        }

        if (it.kind === 'bubble') {
          // Real buoyant soap bubble rises gently AGAINST gravity & drifts in warm air!
          it.vy += -gravDir * 52 * dt;
          it.vx += Math.sin(this.time * 1.9 + it.seed) * 28 * dt;
          it.vx *= Math.pow(0.45, dt);
          it.vy *= Math.pow(0.5, dt);
        } else if (it.kind === 'dandelion') {
          // Delicate tanpopo seed floats lightly on park wind!
          it.flutterPhase = (it.flutterPhase || 0) + dt * 3.2;
          it.vy += gravDir * 22 * dt + Math.sin(it.flutterPhase) * 18 * dt;
          it.vx += ((st.windForce || 20) * 0.7 - it.vx) * dt * 1.6;
          it.vx *= Math.pow(0.6, dt);
          it.vy *= Math.pow(0.42, dt);
        } else if (it.kind === 'leaf') {
          // Realistic aerodynamic leaf flutter!
          it.flutterPhase = (it.flutterPhase || 0) + dt * 4.8;
          it.vy += gravDir * 95 * dt;
          it.vx += ((st.windForce || 18) * 0.85 + Math.cos(it.flutterPhase) * 110 - it.vx) * dt * 1.5;
          it.vy *= Math.pow(0.32, dt);
          it.rot += (it.vrot || 1) * dt;
        } else if (it.kind === 'water') {
          it.vy += GRAV * 1.05 * dt;
        } else {
          // Solid items: popcorn, glass marbles, acorns!
          it.vy += GRAV * dt;
          it.rot = (it.rot || 0) + (it.vrot || 0) * dt;
          it.vrot = (it.vrot || 0) * Math.pow(0.35, dt);
        }

        it.x += it.vx * dt;
        it.y += it.vy * dt;

        // Boundaries
        const topLim = st.ceilY + it.size;
        const botLim = st.floorY - it.size;

        if (it.kind === 'bubble') {
          if (it.y < topLim) { it.y = topLim; it.vy = Math.abs(it.vy) * 0.4; }
          if (it.y > botLim) { it.y = botLim; it.vy = -Math.abs(it.vy) * 0.4; }
          if (it.x < -550) { it.x = -550; it.vx = Math.abs(it.vx) * 0.6; }
          if (it.x > 550) { it.x = 550; it.vx = -Math.abs(it.vx) * 0.6; }
        } else if (it.kind === 'leaf' || it.kind === 'dandelion') {
          if (it.y > botLim) { it.y = botLim; it.vy = 0; it.vx *= 0.8; }
          if (it.y < topLim) { it.y = topLim; it.vy = 0; it.vx *= 0.8; }
          // Wrap around softly horizontally during big park gusts so the breeze feels continuous!
          if (it.x > 590) { it.x = -580; it.y = -210 + Math.random() * 340; }
          if (it.x < -590) { it.x = 580; it.y = -210 + Math.random() * 340; }
        } else if (it.kind === 'water') {
          if (it.y > botLim || it.y < topLim) {
            items.splice(i, 1);
            continue;
          }
        } else {
          // Solid popcorn / marble / acorn floor & wall bounce!
          const rest = it.restitution || 0.5;
          if (it.y > botLim) {
            if (it.kind === 'marble' && Math.abs(it.vy) > 130) this.audio.glassClink(0.45);
            it.y = botLim;
            it.vy = -it.vy * rest;
            if (Math.abs(it.vy) < 24) it.vy = 0;
            it.vx *= Math.pow(0.15, dt);
          } else if (it.y < topLim) {
            if (it.kind === 'marble' && Math.abs(it.vy) > 130) this.audio.glassClink(0.45);
            it.y = topLim;
            it.vy = -it.vy * rest;
            if (Math.abs(it.vy) < 24) it.vy = 0;
            it.vx *= Math.pow(0.15, dt);
          }
          if (it.x < -545) { it.x = -545; it.vx = Math.abs(it.vx) * 0.6; }
          if (it.x > 545) { it.x = 545; it.vx = -Math.abs(it.vx) * 0.6; }
        }
      }

      // Soft physical piling between solid items (so popcorn & marbles form real mounds!)
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        if (a.kind !== 'popcorn' && a.kind !== 'marble' && a.kind !== 'acorn') continue;
        for (let j = i + 1; j < Math.min(items.length, i + 28); j++) {
          const b = items[j];
          if (b.kind !== 'popcorn' && b.kind !== 'marble' && b.kind !== 'acorn') continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = (a.size + b.size) * 0.78;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const overlap = (minD - d) * 0.42;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
          }
        }
      }

      // Update tiny pop mist droplets & subtle air-swipe streaks
      for (let i = this.popDroplets.length - 1; i >= 0; i--) {
        const p = this.popDroplets[i];
        p.life -= dt;
        if (p.life <= 0) { this.popDroplets.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = this.swipeFx.length - 1; i >= 0; i--) {
        const s = this.swipeFx[i];
        s.life -= dt;
        if (s.life <= 0) { this.swipeFx.splice(i, 1); continue; }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      this.updateButtons();
    }

    playActorImpact(a, strength) {
      if (a.id === 'redBall') this.audio.rubberBounce(strength);
      else if (a.id === 'waterCup' || a.id === 'pitcher') this.audio.glassClink(strength);
      else if (a.id === 'rubberDuck' || a.id === 'bathBasin') this.audio.waterSplash(strength * 0.8);
      else this.audio.woodClack(strength);
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Background real environment (fills 100% edge-to-edge)
      ctx.save();
      ctx.translate(this.cx, this.cy);
      this.currentStage.drawEnvironment(ctx, this.width, this.height, this);
      ctx.restore();

      // 2. Rotated Real Stage Layer
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.scale(this.viewScale, this.viewScale);
      ctx.rotate(this.worldAngle + this.getCordTilt());

      this.currentStage.drawRoomFixtures(ctx, this);

      // Cast shadows underneath grounded actors (consistent upper-left sunlight -> lower-right shadow!)
      const st = this.currentStage;
      for (const a of st.actors) {
        if (this.side === 0 && !this.isFlipping) {
          const hAbove = Math.max(0, (st.floorY - a.floorOffset) - a.y);
          if (a.id !== 'faucet') {
            M.drawCastShadow(ctx, a.x, st.floorY + 2, a.radius * 0.92, 13, hAbove, 0.24);
          }
        }
      }

      // Draw real actors
      const sorted = [...st.actors].sort((a, b) => (a === this.dragActor ? 1 : (b === this.dragActor ? -1 : 0)));
      for (const a of sorted) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);
        ctx.scale(2 - a.squash, a.squash);
        a.draw(ctx, a, st, this);
        ctx.restore();
      }

      // Draw loose physical items (water drops, small soap bubbles, sunflower seeds)
      for (const it of st.items) {
        if (it.kind === 'bubble') M.drawRealBubble(ctx, it);
        else if (it.kind === 'water') M.drawWaterDrop(ctx, it);
        else if (it.kind === 'seed') {
          ctx.save();
          ctx.translate(it.x, it.y);
          ctx.rotate(it.rot || 0);
          ctx.fillStyle = '#3B342E';
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 8.5, 0, 0, PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E5DFD3';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(0, 6.5);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Stage Giant Hero Overlay (detached Giant Castella Cake / ONE Colossal Soap Bubble)
      if (st.drawHeroOverlay) {
        st.drawHeroOverlay(ctx, this);
      }

      // Tiny real water-mist burst when popping a soap bubble
      for (const p of this.popDroplets) {
        ctx.save();
        ctx.globalAlpha = M.clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = 'rgba(220, 248, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle airy wind-wisp feedback when swiping through leaves/bubbles/popcorn
      if (this.swipeFx.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 252, 245, 0.35)';
        ctx.lineCap = 'round';
        for (let i = 1; i < this.swipeFx.length; i++) {
          const p0 = this.swipeFx[i - 1];
          const p1 = this.swipeFx[i];
          if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 90) continue;
          const a = M.clamp(p1.life / p1.maxLife, 0, 1);
          ctx.globalAlpha = a * 0.45;
          ctx.lineWidth = 4 * a;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();

      // 3. Subtle natural film warmth
      if (this.patterns.grain) {
        ctx.save();
        ctx.fillStyle = this.patterns.grain;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }

      // 4. Real Ceiling Pull-Chain / Park Rope (screen-space top-right)
      this.drawPullCord(ctx);

      if (this.stageFade > 0.01) {
        ctx.fillStyle = `rgba(248, 244, 236, ${this.stageFade * 0.6})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      ctx.restore();
    }

    drawPullCord(ctx) {
      const bx = this.cord.baseX;
      const by = this.cord.baseY;
      const tip = this.getCordTip();
      const isRope = this.currentStage.pullCordStyle === 'rope';
      const isReady = this.buildup >= 100 && !this.climaxTriggered[this.stageIndex];

      ctx.save();
      // Ceiling fixture mount
      ctx.fillStyle = isRope ? '#7A5430' : '#B8A682';
      ctx.strokeStyle = isRope ? '#4D3219' : '#78694E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by + 4, 11, 0, PI);
      ctx.fill();
      ctx.stroke();

      if (isRope) {
        // Real braided hemp park rope
        ctx.strokeStyle = '#B89768';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by + 6);
        ctx.quadraticCurveTo((bx + tip.x) * 0.5, (by + tip.y) * 0.55, tip.x, tip.y - 14);
        ctx.stroke();
        ctx.strokeStyle = '#8F6E42';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Real metallic beaded ceiling-lamp pull-chain!
        const steps = 11;
        for (let i = 1; i <= steps; i++) {
          const t = i / (steps + 1);
          const px = M.lerp(bx, tip.x, t);
          const py = M.lerp(by + 8, tip.y - 16, t);
          ctx.fillStyle = '#D9C8A0';
          ctx.strokeStyle = '#857452';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Smooth turned wooden / brass pull weight handle at the tip
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(-this.cord.swing * 0.7);

      if (isReady || !this.hasEverFlipped) {
        const p = 1 + Math.sin(this.time * (isReady ? 6 : 3.5)) * 0.14;
        ctx.strokeStyle = isReady ? 'rgba(224, 142, 54, 0.85)' : 'rgba(210, 175, 115, 0.55)';
        ctx.lineWidth = isReady ? 4 : 2.8;
        ctx.beginPath();
        ctx.arc(0, 4, 24 * p, 0, PI * 2);
        ctx.stroke();
      }

      const hGrad = ctx.createLinearGradient(-14, -14, 14, 18);
      hGrad.addColorStop(0, '#E3B983');
      hGrad.addColorStop(0.55, '#BA834B');
      hGrad.addColorStop(1, '#7D5128');
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = '#5C3A1B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(14, -8, 16, 12, 0, 22);
      ctx.bezierCurveTo(-16, 12, -14, -8, 0, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle glossy wood highlight on upper-left of handle
      ctx.fillStyle = 'rgba(255, 244, 224, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-5, 0, 3.5, 8, 0.15, 0, PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new RealSakasamaGame();
  });
})(window);

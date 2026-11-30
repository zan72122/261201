(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});
  const L = M02.LAYOUT;

  class World {
    constructor(art, audio) {
      this.art = art;
      this.audio = audio;
      this.time = 0;
      this.idleTime = 0;
      this.totalPlacedCount = 0;

      // Sunlight, cloud shadows & weather cycle (continuous evolution!)
      this.weather = {
        sunAngle: -0.78,
        sunWarmth: 0.35,
        sunStrength: 1.0,
        cloudShadowX: -400,
        breeze: 0.2,
        rainTarget: 0,
        rainStrength: 0,
        rainbowAlpha: 0,
        nextEventTimer: 14,
        eventPhase: 0,
      };

      // Persistent stain / crumb / dried mud layer on tabletop & ground
      this.stainCanvas = document.createElement('canvas');
      this.stainCanvas.width = L.fullW;
      this.stainCanvas.height = L.fullH;
      this.stainCtx = this.stainCanvas.getContext('2d');
      this.stainCtx.translate(L.ox, L.oy);
      this._seedInitialWorkshopMess();

      // Dynamic wet puddles (spread when fresh, then evaporate leaving subtle dry ring on stainCanvas!)
      this.puddles = [];

      // Water bowl ripples
      this.ripples = [];
      this.bowlWaterLevel = 0.88;

      // Active dorodango on workbench (starts clearly lumpy & rough so every stroke visibly transforms it!)
      this.activeBall = new M02.Dorodango({
        color: { ...M02.PIGMENTS.cocoa.color },
        radius: 44,
        roundness: 0.14,
        polish: 0.04,
        moisture: 0.48,
        seed: 42.7,
      });
      this.activeBallPos = { x: L.workSpot.x, y: L.workSpot.y };
      this.ballBounceY = 0;
      this.autoNewBallTimer = 0;
      this.autoShelfTimer = 0;
      this.toolSweepAnim = null; // animated cloth/brush sweep across ball on tap!

      // 18 Shelf slots (starts partially populated with 6 starter balls so player grows it toward m02.jpg's full glory!)
      this.shelf = new Array(L.shelfSlots.length).fill(null);
      this._seedStarterShelf();

      // Flying balls / arcs (when placing on shelf, tossing clump from bucket, or tossing dirt)
      this.flyingItems = [];

      // Interactive prop animation states + persistent depleting soil mound levels!
      this.moundBounce = { cocoa: 0, terracotta: 0, ochre: 0, cream: 0 };
      this.moundAmount = { cocoa: 1.0, terracotta: 1.0, ochre: 1.0, cream: 1.0 };
      this.moundVis = { cocoa: 1.0, terracotta: 1.0, ochre: 1.0, cream: 1.0 };
      this.wateringCanAnim = { active: false, t: 0 };
      this.bucketBounce = 0;
      this.dandelionState = L.dandelions.map(() => ({ fullness: 1.0, sway: 0 }));
      this.gardenBloomLevel = 0; // grows with placed dorodango & watering!
      this.extraBlooms = [];

      // Particles (dust, crumbs, water droplets, sparkles, petals, rain, dandelion seeds)
      this.particles = [];
      this.rainDrops = [];

      // Resident Master Mole Artisan (full emotional range!)
      this.mole = {
        x: L.moleHome.x,
        y: L.moleHome.y,
        targetX: L.moleHome.x,
        mood: 'curious', // curious, happy, amazed, overjoyed, worried, grumpy, sad, sleepy, umbrella
        moodTimer: 0,
        blinkTimer: 2.4,
        blinkDur: 0,
        hopY: 0,
        hopVy: 0,
        shakePhase: 0,
        shakeAmp: 0,
        lookX: L.workSpot.x,
        lookY: L.workSpot.y,
        pointTarget: null, // {x, y} subtle helpful glance/paw gesture (water for crack, dirt for soggy)
        patBlush: 0,
        dreamPhase: 0,
        breathPhase: 0,
        umbrellaOpen: 0,
      };

      // Living creatures (butterflies matching m02.jpg, visiting sparrow, crawling ladybug)
      this.butterflies = [];
      this._initButterflies();

      this.sparrow = {
        state: 'away', // away, flyingIn, perched, hopping, flyingOut
        x: 1540,
        y: 120,
        targetX: 1120,
        targetY: 245,
        perchTimer: 0,
        hopPhase: 0,
        facing: -1,
        nextVisit: 11,
        gifted: false,
      };

      this.ladybug = {
        t: 0.25,
        dir: 1,
        pauseTimer: 0,
        wiggle: 0,
      };

      // Active pointer drag visual state (managed by main.js)
      this.dragVisual = null;
    }

    _seedStarterShelf() {
      // 6 gorgeous varied starter dorodango on the left so the opening view already echoes m02.jpg's
      // colorful jewel-like craft shelf while 12 inviting empty spots wait to be filled!
      const starters = [
        {
          slot: 0,
          opts: { color: M02.PIGMENTS.terracotta.color, radius: 48, roundness: 0.98, polish: 0.9, moisture: 0.18, seed: 101 },
        },
        {
          slot: 9,
          opts: { color: M02.mixColor(M02.PIGMENTS.terracotta.color, M02.PIGMENTS.ochre.color, 0.22), radius: 51, roundness: 0.99, polish: 0.95, moisture: 0.16, seed: 102 },
        },
        {
          slot: 1,
          opts: { color: M02.mixColor(M02.PIGMENTS.cocoa.color, M02.PIGMENTS.terracotta.color, 0.45), radius: 47, roundness: 0.96, polish: 0.84, moisture: 0.2, seed: 103 },
        },
        {
          slot: 10,
          opts: { color: M02.PIGMENTS.cream.color, radius: 49, roundness: 0.94, polish: 0.72, moisture: 0.24, seed: 104, speckleColor: M02.PIGMENTS.ochre.color },
        },
        {
          slot: 2,
          opts: { color: M02.PIGMENTS.sage.color, radius: 47, roundness: 0.96, polish: 0.88, moisture: 0.2, seed: 105 },
        },
        {
          slot: 11,
          opts: { color: M02.PIGMENTS.cocoa.color, radius: 50, roundness: 0.9, polish: 0.56, moisture: 0.26, seed: 106 },
        },
      ];
      for (const st of starters) {
        this.shelf[st.slot] = new M02.Dorodango(st.opts);
      }
    }

    _seedInitialWorkshopMess() {
      const rng = M02.makeRng(777);
      // Natural scattered soil crumbs around the mounds & front of workbench (just like m02.jpg!)
      const moundColors = [M02.PIGMENTS.cocoa.color, M02.PIGMENTS.terracotta.color, M02.PIGMENTS.ochre.color, M02.PIGMENTS.cream.color];
      for (let i = 0; i < 65; i++) {
        const m = L.mounds[i % L.mounds.length];
        const a = rng() * Math.PI * 2;
        const d = 42 + rng() * 88;
        const x = m.x + Math.cos(a) * d;
        const y = m.y + Math.sin(a) * d * 0.56;
        if (M02.pointInPoly(x, y, L.tablePoly)) {
          this.stampCrumb(x, y, moundColors[i % moundColors.length], 1.8 + rng() * 3.8);
        }
      }
      // Subtle scattered crumbs on sunlit sandy ground below workbench
      for (let i = 0; i < 42; i++) {
        const x = 680 + rng() * 520;
        const y = 780 + rng() * 145;
        if (!M02.pointInPoly(x, y, L.tablePoly)) {
          this.stampCrumb(x, y, M02.PIGMENTS.cocoa.color, 2.0 + rng() * 4.2);
        }
      }
    }

    _initButterflies() {
      const palettes = [
        { primary: '#f08b36', edge: '#362116', dot: '#fff8e2' }, // monarch orange (m02.jpg!)
        { primary: '#7ebae6', edge: '#3b5775', dot: '#eef8ff' }, // sky-blue morpho (m02.jpg!)
        { primary: '#f5dc6e', edge: '#695424', dot: '#fffdf0' }, // lemon-yellow (m02.jpg!)
        { primary: '#f29542', edge: '#382216', dot: '#fff8e2' },
        { primary: '#8cc4eb', edge: '#3f5d7d', dot: '#f0f9ff' },
      ];
      for (let i = 0; i < 5; i++) {
        this._spawnButterfly(palettes[i % palettes.length], 200 + i * 240, 180 + (i % 3) * 140);
      }
    }

    _spawnButterfly(palette, x, y) {
      this.butterflies.push({
        x: x,
        y: y,
        vx: M02.rand(-25, 25),
        vy: M02.rand(-15, 15),
        tx: M02.rand(140, 1280),
        ty: M02.rand(90, 580),
        wingPhase: M02.rand(0, Math.PI * 2),
        wingSpeed: M02.rand(10, 14),
        scale: M02.rand(0.75, 1.15),
        palette: palette,
        perchTimer: 0,
        perchSpot: null,
        retargetTimer: M02.rand(2, 5),
      });
    }

    // Stamp permanent crumbs / dried mud onto the workshop stain layer
    stampCrumb(x, y, col, r) {
      const ctx = this.stainCtx;
      ctx.save();
      ctx.fillStyle = M02.rgb(M02.shadeColor(col, M02.rand(-0.18, 0.1)), M02.rand(0.65, 0.92));
      M02.traceOrganicBlob(ctx, x, y, r, r * 0.72, x * 0.13 + y * 0.07, 0.25, 8);
      ctx.fill();
      ctx.restore();
    }

    stampMudSmear(x, y, col, rx, ry, alpha) {
      const ctx = this.stainCtx;
      ctx.save();
      const g = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      g.addColorStop(0, M02.rgb(col, alpha || 0.32));
      g.addColorStop(0.7, M02.rgb(col, (alpha || 0.32) * 0.45));
      g.addColorStop(1, M02.rgb(col, 0));
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    addPuddle(x, y, targetR, isMuddy, mudColor) {
      this.puddles.push({
        x,
        y,
        r: 4,
        targetR: targetR || M02.rand(16, 30),
        life: 0,
        maxLife: M02.rand(24, 42),
        isMuddy: !!isMuddy,
        color: mudColor || { r: 74, g: 52, b: 34 },
        seed: Math.random() * 100,
      });
      if (this.puddles.length > 26) {
        const old = this.puddles.shift();
        this._bakeDriedPuddleRing(old);
      }
    }

    _bakeDriedPuddleRing(p) {
      const ctx = this.stainCtx;
      ctx.save();
      M02.traceOrganicBlob(ctx, p.x, p.y, p.r, p.r * 0.52, p.seed, 0.14, 16);
      if (p.isMuddy) {
        ctx.fillStyle = M02.rgb(p.color, 0.22);
        ctx.fill();
      }
      ctx.strokeStyle = p.isMuddy ? M02.rgb(p.color, 0.32) : 'rgba(92, 62, 36, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    sweepArea(x, y, radius) {
      // Gently lighten/clear loose crumbs on stainCanvas where brushed
      const ctx = this.stainCtx;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
      g.addColorStop(0, 'rgba(0,0,0,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    addRipple(x, y, maxR) {
      this.ripples.push({
        x: x !== undefined ? x : L.waterBowl.x + M02.rand(-24, 24),
        y: y !== undefined ? y : L.waterBowl.y - 6 + M02.rand(-10, 10),
        r: 4,
        maxR: maxR || M02.rand(26, 48),
        alpha: 0.85,
      });
    }

    spawnParticles(type, x, y, count, opts) {
      opts = opts || {};
      for (let i = 0; i < count; i++) {
        const a = opts.angle !== undefined ? opts.angle + M02.rand(-0.7, 0.7) : M02.rand(0, Math.PI * 2);
        const spd = M02.rand(opts.minSpd || 25, opts.maxSpd || 110);
        this.particles.push({
          type: type, // 'dust', 'crumb', 'water', 'sparkle', 'petal', 'seed', 'sweat', 'heart'
          x: x + M02.rand(-8, 8),
          y: y + M02.rand(-8, 8),
          vx: Math.cos(a) * spd + (opts.vx || 0),
          vy: Math.sin(a) * spd - (opts.lift || 25),
          r: M02.rand(opts.minR || 2.5, opts.maxR || 6),
          life: 0,
          maxLife: M02.rand(opts.minLife || 0.45, opts.maxLife || 1.25),
          color: opts.color || '#c89b6e',
          rot: M02.rand(0, Math.PI * 2),
          vrot: M02.rand(-4, 4),
          gravity: opts.gravity !== undefined ? opts.gravity : type === 'water' || type === 'crumb' ? 320 : type === 'dust' ? -18 : 35,
          stampOnLand: !!opts.stampOnLand,
          landY: opts.landY || L.workSpot.y + M02.rand(-15, 55),
        });
      }
      if (this.particles.length > 260) {
        this.particles.splice(0, this.particles.length - 260);
      }
    }

    // --- MOLE EMOTION & CHOREOGRAPHY ---
    setMoleMood(mood, duration, pointTarget) {
      this.mole.mood = mood;
      this.mole.moodTimer = duration || 3.2;
      this.mole.pointTarget = pointTarget || null;
      if (mood === 'overjoyed') {
        this.mole.hopVy = -310;
        this.mole.patBlush = 1.0;
        this.audio.playMoleVoice(mood);
        this.spawnParticles('sparkle', this.mole.x, this.mole.y - 62, 10, {
          color: '#fff6b8',
          minR: 5,
          maxR: 11,
          lift: 75,
          gravity: -10,
        });
      } else if (mood === 'happy') {
        this.mole.hopVy = -235;
        this.audio.playMoleVoice(mood);
        this.spawnParticles('sparkle', this.mole.x, this.mole.y - 58, 5, {
          color: '#fff8d4',
          minR: 4,
          maxR: 8,
          lift: 55,
          gravity: -10,
        });
      } else if (mood === 'amazed') {
        this.mole.hopVy = -185;
        this.audio.playMoleVoice('amazed');
        this.spawnParticles('sparkle', this.mole.x, this.mole.y - 56, 7, {
          color: '#e8f6ff',
          minR: 4,
          maxR: 9,
          lift: 60,
          gravity: -12,
        });
      } else if (mood === 'grumpy') {
        this.mole.shakeAmp = 1.15;
        this.mole.hopVy = -140;
        this.audio.playMoleVoice('grumpy');
      } else if (mood === 'worried' || mood === 'sad') {
        this.audio.playMoleVoice(mood);
      }
    }

    // Visibly shrink a soil mound when scooped!
    consumeMound(moundId) {
      if (this.moundAmount[moundId] !== undefined) {
        this.moundAmount[moundId] = Math.max(0.24, this.moundAmount[moundId] - 0.16);
        this.moundBounce[moundId] = 1.0;
      }
    }

    refillMounds(amount) {
      for (const k in this.moundAmount) {
        this.moundAmount[k] = Math.min(1.0, this.moundAmount[k] + (amount || 0.35));
      }
    }

    // --- PLAYER ACTIONS (called from main.js on taps & drags) ---
    onPlayerActivity(x, y) {
      this.idleTime = 0;
      this.mole.lookX = x;
      this.mole.lookY = y;
      if (this.mole.mood === 'sleepy') {
        this.mole.mood = 'curious';
        this.mole.hopVy = -90;
      }
    }

    ensureActiveBall(pigment) {
      if (!this.activeBall) {
        const p = pigment || M02.PIGMENTS.cocoa;
        this.activeBall = new M02.Dorodango({
          color: { ...p.color },
          glossBoost: p.glossBoost,
          drySpeed: p.drySpeed,
          radius: 40,
          roundness: 0.14,
          polish: 0.04,
          moisture: 0.48,
          seed: Math.random() * 1000,
        });
        this.activeBallPos.x = L.workSpot.x;
        this.activeBallPos.y = L.workSpot.y;
        this.activeBall.wobbleAmp = 0.22;
        this.ballBounceY = -22;
        this.autoNewBallTimer = 0;
        this.audio.playMudPlop(0.45);
        return true;
      }
      return false;
    }

    tossSoilToBall(pigmentId, fromX, fromY, mode) {
      const pig = M02.PIGMENTS[pigmentId] || M02.PIGMENTS.cocoa;
      if (mode !== 'slip' && mode !== 'bucket') {
        this.consumeMound(pigmentId);
      }
      this.audio.playSoilScoop(mode === 'dust' || pig.isFineSand);
      this.spawnParticles('crumb', fromX, fromY - 12, 10, {
        color: M02.rgb(pig.color),
        minR: 2.5,
        maxR: 5.5,
        stampOnLand: true,
        landY: fromY + M02.rand(10, 35),
      });

      this.flyingItems.push({
        type: 'soil',
        pigment: pig,
        mode: mode === 'bucket' ? 'clump' : (mode || (pig.isFineSand ? 'dust' : 'clump')),
        sx: fromX,
        sy: fromY - 14,
        tx: L.workSpot.x + M02.rand(-10, 10),
        ty: L.workSpot.y - 10,
        t: 0,
        dur: 0.34,
      });
    }

    applySoilDirect(pigmentId, x, y, mode) {
      const pig = M02.PIGMENTS[pigmentId] || M02.PIGMENTS.cocoa;
      // Check if dropped playfully on the Mole!
      if (M02.dist(x, y, this.mole.x, this.mole.y - 24) < 68) {
        this.spawnParticles('dust', this.mole.x, this.mole.y - 38, 14, {
          color: M02.rgb(pig.light || pig.color),
          minR: 3.5,
          maxR: 8,
        });
        this.setMoleMood('grumpy', 3.0);
        return;
      }

      // Generous target radius around active work spot so dragging soil toward the ball always lands!
      if (M02.dist(x, y, L.workSpot.x, L.workSpot.y) < 165) {
        const created = this.ensureActiveBall(pig);
        if (!created) {
          this.activeBall.addPigment(pig, mode === 'dust' ? 0.65 : 0.72, mode);
        }
        this.ballBounceY = -14;
        this.audio.playMudPlop(0.5);
        this.spawnParticles('dust', L.workSpot.x, L.workSpot.y - 12, 16, {
          color: M02.rgb(pig.light || pig.color),
          minR: 5,
          maxR: 12,
        });
        this.spawnParticles('crumb', L.workSpot.x, L.workSpot.y + 8, 10, {
          color: M02.rgb(pig.color),
          minR: 2.5,
          maxR: 5.5,
          stampOnLand: true,
          landY: L.workSpot.y + M02.rand(22, 48),
        });
        this.mole.targetX = M02.clamp(L.workSpot.x - 165, 360, 740);
        this.setMoleMood('amazed', 2.2);
      } else if (M02.pointInPoly(x, y, L.tablePoly) || y > 720) {
        // Dropped onto table or ground -> leaves persistent crumbs!
        for (let i = 0; i < 11; i++) {
          this.stampCrumb(x + M02.rand(-24, 24), y + M02.rand(-12, 12), pig.color, M02.rand(2.5, 5.8));
        }
        this.audio.playSoilScoop(true);
      }
    }

    splashWaterToBall(fromX, fromY) {
      this.addRipple(fromX, fromY, 44);
      this.audio.playWaterSplash();
      this.spawnParticles('water', fromX, fromY - 6, 8, {
        color: '#b8e4f5',
        minR: 2.5,
        maxR: 5,
        lift: 65,
      });
      this.flyingItems.push({
        type: 'water',
        sx: fromX,
        sy: fromY - 8,
        tx: L.workSpot.x,
        ty: L.workSpot.y - 12,
        t: 0,
        dur: 0.34,
      });
    }

    applyWaterDirect(x, y, amount) {
      // Splash on Mole -> adorable grumpy shake!
      if (M02.dist(x, y, this.mole.x, this.mole.y - 24) < 64) {
        this.spawnParticles('water', this.mole.x, this.mole.y - 36, 14, {
          color: '#bfe8f7',
          minR: 2.5,
          maxR: 5,
          lift: 75,
        });
        this.audio.playWaterSplash();
        this.setMoleMood('grumpy', 3.0);
        return;
      }

      if (this.activeBall && M02.dist(x, y, L.workSpot.x, L.workSpot.y) < 155) {
        const hadCracks = this.activeBall.cracks.length > 0;
        const healed = this.activeBall.addWater(amount || 0.16);
        this.ballBounceY = -10;
        this.audio.playWaterDrop(1.0);
        this.spawnParticles('water', L.workSpot.x, L.workSpot.y - 10, 14, {
          color: '#bde6f5',
          minR: 2.5,
          maxR: 5.5,
          lift: 62,
        });
        // Visible wet puddle spreading around the ball
        this.addPuddle(
          L.workSpot.x + M02.rand(-48, 48),
          L.workSpot.y + M02.rand(24, 48),
          M02.rand(18, 30),
          this.activeBall.moisture > 0.68,
          this.activeBall.color
        );

        if (healed) {
          this.audio.playHeal();
          this.spawnParticles('sparkle', L.workSpot.x, L.workSpot.y - 14, 14, {
            color: '#fff8d0',
            minR: 6,
            maxR: 12,
            lift: 42,
            gravity: -15,
          });
          this.setMoleMood('overjoyed', 3.0);
        } else if (hadCracks) {
          this.setMoleMood('happy', 1.8);
        } else if (this.activeBall.moisture > 0.84) {
          this.setMoleMood('worried', 3.4, { x: L.mounds[0].x, y: L.mounds[0].y });
        } else {
          this.setMoleMood('happy', 1.6);
        }
      } else {
        // Splashed onto workbench/ground -> spreading puddle!
        this.addPuddle(x, y, M02.rand(18, 30), false);
        this.audio.playWaterDrop(1.1);
        this.spawnParticles('water', x, y, 7, { color: '#bde6f5', minR: 2, maxR: 4 });
      }
    }

    applyPetalOrMica(kind, x, y, petalColor) {
      if (this.activeBall && M02.dist(x, y, L.workSpot.x, L.workSpot.y) < 115) {
        if (kind === 'mica') {
          this.activeBall.addMica(0.4);
          this.activeBall.addPigment(M02.PIGMENTS.slate, 0.16, 'dust');
          this.audio.playSparkle(1.0);
          this.spawnParticles('sparkle', L.workSpot.x, L.workSpot.y - 12, 12, {
            color: '#e8f5ff',
            minR: 5,
            maxR: 10,
            lift: 40,
            gravity: -15,
          });
          this.setMoleMood('amazed', 2.6);
        } else if (kind === 'lavender') {
          this.activeBall.addPigment(M02.PIGMENTS.plum, 0.24, 'dust');
          for (let i = 0; i < 3; i++) this.activeBall.paintPetalFleck('#b99ee0');
          this.audio.playSparkle(0.75);
          this.spawnParticles('petal', L.workSpot.x, L.workSpot.y - 16, 8, {
            color: '#b79be0',
            minR: 4,
            maxR: 7,
            lift: 45,
          });
          this.setMoleMood('happy', 2.2);
        } else if (kind === 'daisy') {
          for (let i = 0; i < 4; i++) this.activeBall.paintPetalFleck(petalColor || '#fffdf2');
          this.activeBall.paintPetalFleck('#f5ca52');
          this.audio.playSparkle(0.7);
          this.spawnParticles('petal', L.workSpot.x, L.workSpot.y - 16, 8, {
            color: '#fffdf2',
            minR: 4,
            maxR: 7,
            lift: 45,
          });
          this.setMoleMood('happy', 2.0);
        }
      } else {
        this.spawnParticles('petal', x, y, 7, { color: petalColor || '#fffdf2', minR: 4, maxR: 7, lift: 50 });
        this.audio.playSparkle(0.45);
      }
    }

    rubActiveBall(speedPx, dt, tool, px, py, distPx) {
      if (!this.activeBall || this.autoShelfTimer > 0) return;
      const res = this.activeBall.applyRub(speedPx, dt, tool, distPx);
      this.audio.updateRub(M02.clamp(speedPx / 420, 0, 1), this.activeBall.polish, this.activeBall.moisture, tool === 'cloth');

      // Enthusiastic bear/mole tracking & rhythmic cheering while player rubs!
      this.mole.targetX = M02.clamp(L.workSpot.x - 155, 380, 720);
      if (this.mole.mood === 'curious' && Math.random() < dt * 2.2) {
        this.mole.hopVy = Math.min(this.mole.hopVy, -110);
      }

      if (res.tooWet) {
        // Squishy wet mud drips & splashes while rubbing!
        if (Math.random() < dt * 7) {
          this.spawnParticles('crumb', px, py, 2, {
            color: M02.rgb(this.activeBall.color),
            minR: 3,
            maxR: 5.5,
            stampOnLand: true,
            landY: L.workSpot.y + M02.rand(24, 52),
          });
          this.addPuddle(
            L.workSpot.x + M02.rand(-52, 52),
            L.workSpot.y + M02.rand(26, 48),
            M02.rand(12, 22),
            true,
            this.activeBall.color
          );
          this.audio.playMudPlop(0.8);
        }
        if (this.mole.mood !== 'worried' && this.mole.mood !== 'sad') {
          this.setMoleMood('worried', 2.4, { x: L.mounds[0].x, y: L.mounds[0].y });
        }
      }

      // Dust & sparkle feedback based on material stage!
      if (res.dustAmount > 0.2 && Math.random() < dt * 15 * res.dustAmount) {
        const isRough = this.activeBall.polish < 0.35;
        this.spawnParticles(isRough ? 'crumb' : 'dust', px, py, 1, {
          color: M02.rgb(M02.shadeColor(this.activeBall.color, isRough ? -0.1 : 0.25)),
          minR: isRough ? 1.8 : 4,
          maxR: isRough ? 3.5 : 10,
          stampOnLand: isRough,
          landY: L.workSpot.y + M02.rand(24, 55),
          lift: isRough ? 30 : 12,
        });
      }

      if (this.activeBall.polish > 0.48 && Math.random() < dt * 12) {
        this.spawnParticles('sparkle', px + M02.rand(-28, 28), py + M02.rand(-28, 28), 1, {
          color: '#fffbe0',
          minR: 5,
          maxR: 11,
          lift: 32,
          gravity: -18,
          minLife: 0.4,
          maxLife: 0.85,
        });
      }

      if (res.completed) {
        // MAX MIRROR GLOSS REACHED! Big joyful celebration -> automatically flies onto the shelf!
        this.autoShelfTimer = 0.72;
        this.ballBounceY = -18;
        this.audio.playStageUp(2);
        this.spawnParticles('sparkle', L.workSpot.x, L.workSpot.y - 16, 24, {
          color: '#fff8cf',
          minR: 7,
          maxR: 16,
          lift: 85,
          gravity: -14,
        });
        this.spawnParticles('petal', L.workSpot.x, L.workSpot.y - 20, 12, {
          color: '#ffe5ec',
          minR: 5,
          maxR: 9,
          lift: 90,
        });
        this.setMoleMood('overjoyed', 4.5);
        if (this.butterflies.length > 0) {
          this.butterflies[0].tx = L.workSpot.x + M02.rand(-35, 35);
          this.butterflies[0].ty = L.workSpot.y - 72;
        }
      } else if (res.cracked) {
        this.audio.playCrack();
        this.spawnParticles('crumb', L.workSpot.x, L.workSpot.y, 9, {
          color: M02.rgb(this.activeBall.color),
          minR: 2.5,
          maxR: 5,
        });
        this.setMoleMood('worried', 4.2, { x: L.waterBowl.x, y: L.waterBowl.y });
      } else if (res.stageCrossed > 0) {
        this.audio.playStageUp(res.stageCrossed - 1);
        this.ballBounceY = -14;
        this.spawnParticles('sparkle', L.workSpot.x, L.workSpot.y - 16, 12 + res.stageCrossed * 5, {
          color: '#fff8cf',
          minR: 6,
          maxR: 14,
          lift: 68,
          gravity: -14,
        });
        if (res.stageCrossed === 1) {
          this.setMoleMood('happy', 2.8);
        } else if (res.stageCrossed === 2) {
          this.setMoleMood('amazed', 3.4);
        } else if (res.stageCrossed === 3) {
          this.setMoleMood('overjoyed', 4.2);
        }
      }
    }

    // Animated tool sweep when child taps the cloth or brush directly!
    triggerToolSweep(tool) {
      if (!this.activeBall || this.autoShelfTimer > 0) return;
      this.toolSweepAnim = { tool, t: 0, dur: 0.42 };
      this.rubActiveBall(520, 0.36, tool, L.workSpot.x, L.workSpot.y, 260);
      if (tool === 'brush') this.audio.playBrush();
      else this.audio.playSparkle(0.95);
    }

    findNearestEmptyShelfSlot(x, y) {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < L.shelfSlots.length; i++) {
        if (this.shelf[i]) continue;
        const s = L.shelfSlots[i];
        const d = x !== undefined ? M02.dist(x, y, s.x, s.y) : i;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    placeActiveBallOnShelf(slotIdx) {
      if (!this.activeBall) return false;
      if (slotIdx === undefined || slotIdx < 0 || this.shelf[slotIdx]) {
        slotIdx = this.findNearestEmptyShelfSlot();
      }
      if (slotIdx < 0) {
        // Shelf completely full! Gently replace oldest back-row slot if tapped directly, or swap!
        slotIdx = 0;
      }

      const ball = this.activeBall;
      this.activeBall = null;
      const s = L.shelfSlots[slotIdx];
      this.flyingItems.push({
        type: 'toShelf',
        ball: ball,
        slotIdx: slotIdx,
        sx: this.activeBallPos.x,
        sy: this.activeBallPos.y,
        tx: s.x,
        ty: s.y,
        t: 0,
        dur: 0.52,
      });
      this.mole.targetX = M02.clamp(s.x, 340, 960);
      this.setMoleMood(ball.polish > 0.45 ? 'overjoyed' : 'happy', 3.8);
      this.autoNewBallTimer = 1.25;
      return true;
    }

    takeBallFromShelf(slotIdx) {
      const ball = this.shelf[slotIdx];
      if (!ball) return false;
      // If workbench already has a ball, swap it cleanly onto this shelf slot!
      const prev = this.activeBall;
      this.shelf[slotIdx] = prev || null;
      this.activeBall = ball;
      this.activeBallPos.x = L.workSpot.x;
      this.activeBallPos.y = L.workSpot.y;
      this.activeBall.wobbleAmp = 0.16;
      this.ballBounceY = -20;
      this.audio.playShelfPlace(ball.polish, ball.radius);
      this.setMoleMood('curious', 2.0);
      return true;
    }

    triggerWateringCan() {
      if (this.wateringCanAnim.active) return;
      this.wateringCanAnim.active = true;
      this.wateringCanAnim.t = 0;
      this.bowlWaterLevel = 1.0;
      this.audio.playWaterSplash();
      this.gardenBloomLevel = Math.min(10, this.gardenBloomLevel + 1);
      this._spawnExtraBloom();
      this.setMoleMood('happy', 2.5);
    }

    blowDandelion(idx) {
      const d = L.dandelions[idx];
      const st = this.dandelionState[idx];
      if (!d || st.fullness < 0.15) return;
      st.fullness = Math.max(0, st.fullness - 0.65);
      st.sway = 1.0;
      this.audio.playDandelionBlow();
      for (let i = 0; i < 11; i++) {
        this.particles.push({
          type: 'seed',
          x: d.x + M02.rand(-18, 18),
          y: d.y + M02.rand(-18, 18),
          vx: M02.rand(35, 95),
          vy: M02.rand(-55, -15),
          r: M02.rand(6, 9),
          life: 0,
          maxLife: M02.rand(4.5, 8.5),
          rot: M02.rand(-0.3, 0.3),
          vrot: M02.rand(-0.8, 0.8),
          gravity: -4,
        });
      }
    }

    patMole() {
      this.mole.patBlush = 1.0;
      this.setMoleMood('overjoyed', 2.6);
      this.spawnParticles('sparkle', this.mole.x, this.mole.y - 54, 7, {
        color: '#ffe0e8',
        minR: 5,
        maxR: 9,
        lift: 55,
        gravity: -15,
      });
    }

    _spawnExtraBloom() {
      if (this.extraBlooms.length >= 16) return;
      const zones = [
        { x: M02.rand(120, 420), y: M02.rand(420, 560) },
        { x: M02.rand(860, 1140), y: M02.rand(360, 480) },
        { x: M02.rand(1240, 1410), y: M02.rand(430, 620) },
      ];
      const z = zones[this.extraBlooms.length % zones.length];
      const colors = [
        ['#fffdf5', '#f2bc42'],
        ['#ffd6e2', '#f7cc54'],
        ['#b8d8f8', '#f5d661'],
        ['#f8e59a', '#e38f3a'],
        ['#d7c2f0', '#f5da70'],
      ];
      const c = colors[this.extraBlooms.length % colors.length];
      this.extraBlooms.push({
        x: z.x,
        y: z.y,
        r: M02.rand(12, 18),
        petal: c[0],
        center: c[1],
        grow: 0.05,
        rot: M02.rand(0, Math.PI),
      });
    }

    // === MAIN CONTINUOUS SIMULATION UPDATE ===
    update(dt) {
      this.time += dt;
      this.idleTime += dt;

      this._updateWeatherAndEvents(dt);
      this._updateFlyingItems(dt);
      this._updateBalls(dt);
      this._updatePuddlesAndRipples(dt);
      this._updateMole(dt);
      this._updateCreatures(dt);
      this._updateParticles(dt);

      // Decay UI prop bounces, animate depleting mounds, auto-roll a fresh clump after shelf placement!
      for (const k in this.moundBounce) {
        this.moundBounce[k] = Math.max(0, this.moundBounce[k] - dt * 3.8);
        this.moundVis[k] = M02.lerp(this.moundVis[k], this.moundAmount[k], Math.min(1, dt * 8));
        // Very gentle natural replenishment when nearly empty so workshop stays playable forever
        if (this.moundAmount[k] < 0.35) {
          this.moundAmount[k] = Math.min(1.0, this.moundAmount[k] + dt * 0.008);
        }
      }
      // Auto-place completed mirror-glossy dorodango onto the wooden shelf after its brief celebration beat!
      if (this.activeBall && this.autoShelfTimer > 0) {
        this.autoShelfTimer -= dt;
        if (this.autoShelfTimer <= 0) {
          this.placeActiveBallOnShelf();
        }
      }
      if (!this.activeBall && this.autoNewBallTimer > 0) {
        this.autoNewBallTimer -= dt;
        if (this.autoNewBallTimer <= 0) {
          this.bucketBounce = 1.0;
          this.tossSoilToBall('cocoa', L.bucket.x, L.bucket.y - 18, 'bucket');
        }
      }
      if (this.toolSweepAnim) {
        this.toolSweepAnim.t += dt / this.toolSweepAnim.dur;
        if (this.toolSweepAnim.t >= 1) this.toolSweepAnim = null;
      }
      this.bucketBounce = Math.max(0, this.bucketBounce - dt * 3.5);
      for (let i = 0; i < this.dandelionState.length; i++) {
        this.dandelionState[i].fullness = Math.min(1, this.dandelionState[i].fullness + dt * 0.035);
        this.dandelionState[i].sway *= Math.exp(-dt * 4);
      }
      for (let i = 0; i < this.extraBlooms.length; i++) {
        this.extraBlooms[i].grow = Math.min(1, this.extraBlooms[i].grow + dt * 1.4);
      }

      // Watering can pouring arc
      if (this.wateringCanAnim.active) {
        this.wateringCanAnim.t += dt;
        if (this.wateringCanAnim.t > 0.25 && this.wateringCanAnim.t < 1.65) {
          if (Math.random() < dt * 26) {
            this.spawnParticles('water', L.wateringCan.x - 62, L.wateringCan.y + 4, 2, {
              color: '#a8dff5',
              vx: -48,
              lift: -10,
              minSpd: 10,
              maxSpd: 35,
              minR: 2.5,
              maxR: 4.5,
              gravity: 340,
            });
          }
          if (Math.random() < dt * 4) {
            this.addRipple();
            this.addPuddle(L.wateringCan.x - 86 + M02.rand(-24, 24), L.wateringCan.y + 72 + M02.rand(-10, 16), M02.rand(12, 20), false);
          }
        }
        if (this.wateringCanAnim.t >= 2.0) {
          this.wateringCanAnim.active = false;
        }
      }
    }

    _updateWeatherAndEvents(dt) {
      const w = this.weather;
      // Continuously drifting golden sunbeam angle & gentle time-of-day warmth!
      w.sunAngle = -0.82 + Math.sin(this.time * 0.055) * 0.26;
      w.sunWarmth = 0.38 + 0.34 * Math.sin(this.time * 0.042 + 0.5);
      w.breeze = 0.24 + 0.22 * Math.sin(this.time * 0.23) + 0.12 * Math.sin(this.time * 0.61);

      // Drifting cloud shadow wave sweeping across garden
      w.cloudShadowX += dt * 36;
      if (w.cloudShadowX > L.fullW + 420) {
        w.cloudShadowX = -650;
      }

      // Autonomous World Event Director ("次々と新しいことが起きる"!)
      w.nextEventTimer -= dt;
      if (w.nextEventTimer <= 0) {
        w.eventPhase = (w.eventPhase + 1) % 3;
        if (w.eventPhase === 1) {
          // Event A: Gentle Dandelion & Pollen Breeze!
          w.breeze = 0.9;
          for (let i = 0; i < L.dandelions.length; i++) {
            const d = L.dandelions[i];
            this.particles.push({
              type: 'seed',
              x: d.x,
              y: d.y,
              vx: M02.rand(42, 78),
              vy: M02.rand(-30, -8),
              r: M02.rand(6, 9),
              life: 0,
              maxLife: 7.5,
              rot: 0,
              vrot: 0.4,
              gravity: -3,
            });
          }
          for (let i = 0; i < 6; i++) {
            this.spawnParticles('petal', M02.rand(40, 260), M02.rand(140, 480), 1, {
              color: i % 2 === 0 ? '#fffdf5' : '#ffdce6',
              vx: 65,
              lift: 10,
              gravity: 16,
              minLife: 3.0,
              maxLife: 5.5,
            });
          }
          w.nextEventTimer = 22;
        } else if (w.eventPhase === 2) {
          // Event B: Sparkling Sunshower (天気雨) -> Rainbow!
          w.rainTarget = 1.0;
          w.nextEventTimer = 11;
        } else {
          // End Sunshower -> shimmer rainbow + fresh bloom!
          if (w.rainTarget > 0) {
            w.rainTarget = 0;
            w.rainbowAlpha = 1.0;
            this._spawnExtraBloom();
          }
          w.nextEventTimer = 26;
        }
      }

      w.rainStrength = M02.lerp(w.rainStrength, w.rainTarget, Math.min(1, dt * 1.1));
      w.sunStrength = M02.lerp(1.0, 0.72, w.rainStrength);
      this.audio.setRainLevel(w.rainStrength);

      if (w.rainbowAlpha > 0 && w.rainTarget === 0) {
        w.rainbowAlpha = Math.max(0, w.rainbowAlpha - dt * 0.065);
      }

      // Raindrop streaks during sunshower
      if (w.rainStrength > 0.08) {
        if (Math.random() < dt * 48 * w.rainStrength) {
          this.rainDrops.push({
            x: M02.rand(-60, M02.LOGICAL_W + 120),
            y: -40,
            vx: -75,
            vy: M02.rand(540, 720),
            len: M02.rand(16, 28),
            landY: M02.rand(420, 910),
          });
        }
        if (Math.random() < dt * 3.5 * w.rainStrength) {
          this.addRipple();
        }
        if (Math.random() < dt * 1.2 * w.rainStrength) {
          this.addPuddle(M02.rand(360, 1100), M02.rand(640, 840), M02.rand(10, 18), false);
        }
      }
      for (let i = this.rainDrops.length - 1; i >= 0; i--) {
        const rd = this.rainDrops[i];
        rd.x += rd.vx * dt;
        rd.y += rd.vy * dt;
        if (rd.y >= rd.landY) {
          this.spawnParticles('water', rd.x, rd.y, 2, {
            color: '#c9ecfa',
            minR: 1.5,
            maxR: 3,
            minSpd: 18,
            maxSpd: 45,
            lift: 35,
            minLife: 0.2,
            maxLife: 0.4,
          });
          this.rainDrops.splice(i, 1);
        }
      }

      // Occasional gentle ambient sun-motes drifting in the diagonal sunbeams
      if (Math.random() < dt * 2.4) {
        this.particles.push({
          type: 'sparkle',
          x: M02.rand(180, 1280),
          y: M02.rand(60, 620),
          vx: M02.rand(6, 18),
          vy: M02.rand(-10, 8),
          r: M02.rand(2.2, 4.5),
          life: 0,
          maxLife: M02.rand(2.2, 4.2),
          color: '#fff9d6',
          rot: 0,
          vrot: 0,
          gravity: 0,
        });
      }
    }

    _updateFlyingItems(dt) {
      for (let i = this.flyingItems.length - 1; i >= 0; i--) {
        const f = this.flyingItems[i];
        f.t += dt / f.dur;
        if (f.t >= 1) {
          if (f.type === 'soil') {
            this.applySoilDirect(f.pigment.id, L.workSpot.x, L.workSpot.y, f.mode);
          } else if (f.type === 'water') {
            this.applyWaterDirect(L.workSpot.x, L.workSpot.y, 0.18);
          } else if (f.type === 'toShelf') {
            this.shelf[f.slotIdx] = f.ball;
            f.ball.wobbleAmp = 0.16;
            this.totalPlacedCount++;
            this.audio.playShelfPlace(f.ball.polish, f.ball.radius);
            const s = L.shelfSlots[f.slotIdx];
            this.spawnParticles('sparkle', s.x, s.y - 12, 18, {
              color: '#fff8cf',
              minR: 6,
              maxR: 14,
              lift: 62,
              gravity: -12,
            });
            this.spawnParticles('petal', s.x, s.y - 18, 10, {
              color: '#ffe8ef',
              minR: 5,
              maxR: 8,
              lift: 72,
            });
            this.refillMounds(0.25);
            // Unlock richer garden life as collection grows!
            this._spawnExtraBloom();
            if (this.butterflies.length < 8 && this.totalPlacedCount % 2 === 1) {
              const pals = [
                { primary: '#f08b36', edge: '#362116', dot: '#fff8e2' },
                { primary: '#7ebae6', edge: '#3b5775', dot: '#eef8ff' },
                { primary: '#f5dc6e', edge: '#695424', dot: '#fffdf0' },
              ];
              this._spawnButterfly(pals[this.butterflies.length % pals.length], -30, M02.rand(120, 340));
            }
          }
          this.flyingItems.splice(i, 1);
        }
      }
    }

    _updateBalls(dt) {
      if (this.activeBall) {
        this.activeBall.update(dt, false, this.weather);
        this.ballBounceY *= Math.exp(-dt * 12);

        // Over-wet ball physically drips liquid mud onto the workbench!
        if (this.activeBall.moisture > 0.74 && Math.random() < dt * 1.4) {
          this.addPuddle(
            this.activeBallPos.x + M02.rand(-44, 44),
            this.activeBallPos.y + M02.rand(26, 44),
            M02.rand(13, 24),
            true,
            this.activeBall.color
          );
          this.audio.playWaterDrop(0.75);
        }

        // If ball melts really flat, mole looks sympathetically sad!
        if (this.activeBall.slump > 0.68 && this.mole.mood !== 'sad' && this.mole.moodTimer <= 0) {
          this.setMoleMood('sad', 3.0, { x: L.mounds[0].x, y: L.mounds[0].y });
        }
      }

      for (let i = 0; i < this.shelf.length; i++) {
        if (this.shelf[i]) {
          this.shelf[i].update(dt, true, this.weather);
        }
      }
    }

    _updatePuddlesAndRipples(dt) {
      for (let i = this.puddles.length - 1; i >= 0; i--) {
        const p = this.puddles[i];
        p.life += dt;
        // Liquid visibly spreads outward first, then slowly evaporates!
        p.r = M02.lerp(p.r, p.targetR, Math.min(1, dt * 1.8));
        if (p.life >= p.maxLife) {
          this._bakeDriedPuddleRing(p);
          this.puddles.splice(i, 1);
        }
      }

      // Gentle ambient ripple in water bowl every few seconds
      if (Math.random() < dt * 0.45) {
        this.addRipple(L.waterBowl.x + M02.rand(-20, 20), L.waterBowl.y - 6 + M02.rand(-8, 8), M02.rand(22, 42));
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 34;
        rp.alpha = Math.max(0, 1 - rp.r / rp.maxR) * 0.72;
        if (rp.r >= rp.maxR) this.ripples.splice(i, 1);
      }
    }

    _updateMole(dt) {
      const m = this.mole;
      m.breathPhase += dt * 2.4;
      m.patBlush = Math.max(0, m.patBlush - dt * 0.45);
      m.umbrellaOpen = M02.lerp(m.umbrellaOpen, this.weather.rainStrength > 0.15 ? 1 : 0, Math.min(1, dt * 4));

      // Smooth horizontal scurry behind the workbench
      m.x = M02.lerp(m.x, m.targetX, Math.min(1, dt * 2.5));

      // Hop physics
      if (m.hopY < 0 || m.hopVy !== 0) {
        m.hopY += m.hopVy * dt;
        m.hopVy += 760 * dt;
        if (m.hopY >= 0) {
          m.hopY = 0;
          m.hopVy = 0;
        }
      }

      // Head-shake decay (for grumpy wet shake)
      if (m.shakeAmp > 0.01) {
        m.shakePhase += dt * 36;
        m.shakeAmp *= Math.exp(-dt * 3.2);
      } else {
        m.shakeAmp = 0;
      }

      // Blinking
      m.blinkTimer -= dt;
      if (m.blinkTimer <= 0) {
        m.blinkDur = 0.14;
        m.blinkTimer = M02.rand(2.4, 5.2);
      }
      if (m.blinkDur > 0) m.blinkDur = Math.max(0, m.blinkDur - dt);

      // Mood timer -> return to curious or idle behavior
      if (m.moodTimer > 0) {
        m.moodTimer -= dt;
        if (m.moodTimer <= 0 && m.mood !== 'sleepy') {
          m.mood = 'curious';
          m.pointTarget = null;
        }
      }

      // Wake up gently in wonder when a sparkling sunshower begins!
      if (this.weather.rainStrength > 0.15 && m.mood === 'sleepy') {
        m.mood = 'curious';
        m.hopVy = -100;
      }

      // Autonomous idle personality (looks at shelf balls, wanders, yawns, naps!)
      if (this.idleTime > 16 && this.weather.rainStrength < 0.15) {
        if (m.mood !== 'sleepy') {
          m.mood = 'sleepy';
          m.targetX = L.moleHome.x;
        }
        m.dreamPhase += dt;
      } else if (this.idleTime > 5 && m.mood === 'curious') {
        // Occasionally scurry to admire a shelf dorodango or watch a butterfly!
        if (Math.random() < dt * 0.25) {
          const filled = [];
          for (let i = 0; i < this.shelf.length; i++) {
            if (this.shelf[i]) filled.push(L.shelfSlots[i]);
          }
          if (filled.length > 0) {
            const pick = filled[Math.floor(Math.random() * filled.length)];
            m.targetX = M02.clamp(pick.x, 360, 880);
            m.lookX = pick.x;
            m.lookY = pick.y;
          }
        }
      }
    }

    _updateCreatures(dt) {
      // Butterflies (continuous graceful flight + occasional perching on shelf balls or flowers!)
      for (let i = 0; i < this.butterflies.length; i++) {
        const b = this.butterflies[i];
        b.wingPhase += dt * (b.perchTimer > 0 ? 3.2 : b.wingSpeed);

        if (b.perchTimer > 0) {
          b.perchTimer -= dt;
          if (b.perchTimer <= 0) {
            b.tx = M02.rand(120, 1300);
            b.ty = M02.rand(80, 520);
          }
          continue;
        }

        b.retargetTimer -= dt;
        const dx = b.tx - b.x;
        const dy = b.ty - b.y;
        const d = Math.hypot(dx, dy);

        if (d < 22 || b.retargetTimer <= 0) {
          // 35% chance to perch briefly on a shiny shelf dorodango or the mole's nose!
          if (Math.random() < 0.35 && d < 28) {
            b.perchTimer = M02.rand(2.0, 4.5);
            // If perched right on sleeping mole, gently tickle them awake!
            if (M02.dist(b.x, b.y, this.mole.x, this.mole.y - 36) < 42 && this.mole.mood === 'sleepy') {
              this.setMoleMood('amazed', 2.0);
            }
          } else {
            b.retargetTimer = M02.rand(2.5, 5.5);
            if (Math.random() < 0.42) {
              // Fly to a placed dorodango on the shelf!
              const filled = [];
              for (let j = 0; j < this.shelf.length; j++) if (this.shelf[j]) filled.push(L.shelfSlots[j]);
              if (filled.length > 0) {
                const s = filled[Math.floor(Math.random() * filled.length)];
                b.tx = s.x + M02.rand(-18, 18);
                b.ty = s.y - 46;
              } else {
                b.tx = M02.rand(140, 1280);
                b.ty = M02.rand(80, 520);
              }
            } else {
              b.tx = M02.rand(110, 1330);
              b.ty = M02.rand(70, 560);
            }
          }
        } else {
          const desiredVx = (dx / d) * 86 + Math.sin(this.time * 2.1 + i) * 24;
          const desiredVy = (dy / d) * 68 + Math.cos(this.time * 2.9 + i * 2) * 18;
          b.vx = M02.lerp(b.vx, desiredVx, Math.min(1, dt * 2.6));
          b.vy = M02.lerp(b.vy, desiredVy, Math.min(1, dt * 2.6));
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
      }

      // Visiting Garden Sparrow (flies in periodically to admire the shelf & drop sparkling gifts!)
      const sp = this.sparrow;
      if (sp.state === 'away') {
        sp.nextVisit -= dt;
        if (sp.nextVisit <= 0) {
          sp.state = 'flyingIn';
          sp.x = 1540;
          sp.y = M02.rand(80, 220);
          // Pick a cozy spot on the right picket fence or empty/filled shelf edge
          sp.targetX = M02.rand(1090, 1265);
          sp.targetY = sp.targetX > 1185 ? 298 : 234;
          sp.facing = -1;
          sp.gifted = false;
        }
      } else if (sp.state === 'flyingIn') {
        sp.x = M02.lerp(sp.x, sp.targetX, Math.min(1, dt * 2.6));
        sp.y = M02.lerp(sp.y, sp.targetY, Math.min(1, dt * 2.6));
        sp.hopPhase += dt * 22;
        if (M02.dist(sp.x, sp.y, sp.targetX, sp.targetY) < 12) {
          sp.state = 'perched';
          sp.perchTimer = M02.rand(7, 13);
          this.audio.playBirdChirp();
        }
      } else if (sp.state === 'perched') {
        sp.perchTimer -= dt;
        sp.hopPhase += dt * 4;
        if (!sp.gifted && sp.perchTimer < 5.5) {
          sp.gifted = true;
          this.audio.playBirdChirp();
          // Drop a cute shimmering sparkle/petal down toward the workshop!
          this.spawnParticles('sparkle', sp.x - 10, sp.y + 8, 5, {
            color: '#fff6c4',
            minR: 4,
            maxR: 8,
            lift: 20,
            gravity: 35,
          });
        }
        if (sp.perchTimer <= 0) {
          sp.state = 'flyingOut';
          sp.facing = 1;
        }
      } else if (sp.state === 'flyingOut') {
        sp.x += dt * 240;
        sp.y -= dt * 95;
        sp.hopPhase += dt * 24;
        if (sp.x > 1620 || sp.y < -80) {
          sp.state = 'away';
          sp.nextVisit = M02.rand(18, 32);
        }
      }

      // Friendly Ladybug crawling along the front wooden edge of the shelf!
      const lb = this.ladybug;
      if (lb.pauseTimer > 0) {
        lb.pauseTimer -= dt;
      } else {
        lb.t += dt * 0.022 * lb.dir;
        lb.wiggle += dt * 16;
        if (lb.t > 0.92) {
          lb.t = 0.92;
          lb.dir = -1;
          lb.pauseTimer = M02.rand(1.5, 4);
        } else if (lb.t < 0.08) {
          lb.t = 0.08;
          lb.dir = 1;
          lb.pauseTimer = M02.rand(1.5, 4);
        } else if (Math.random() < dt * 0.15) {
          lb.pauseTimer = M02.rand(1.2, 3.0);
        }
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.type === 'seed') {
          p.vx += (this.weather.breeze * 28 - p.vx * 0.35) * dt;
          p.vy += (Math.sin(this.time * 2.2 + p.rot * 5) * 14 - 2) * dt;
        } else if (p.type === 'petal') {
          p.vx += Math.sin(this.time * 3 + i) * 30 * dt;
          p.vy += p.gravity * dt;
        } else {
          p.vy += p.gravity * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        // Crumbs landing on the workbench leave real persistent dirt specks!
        if (p.stampOnLand && p.y >= p.landY && p.vy > 0) {
          if (M02.pointInPoly(p.x, p.y, L.tablePoly) || p.y > 760) {
            this.stampCrumb(p.x, p.y, M02.PIGMENTS.cocoa.color, p.r * 0.72);
          }
          this.particles.splice(i, 1);
          continue;
        }

        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
    }

    // === MASTER RENDER PIPELINE ===
    render(ctx) {
      const w = this.weather;

      // 1. Pre-baked painterly garden backdrop, wooden wall, picket fence & shelf
      ctx.drawImage(this.art.bgCanvas, -L.ox, -L.oy);

      // 2. Soft rainbow arc across right sunlit meadow after a sunshower!
      if (w.rainbowAlpha > 0.01) {
        this._drawRainbow(ctx, w.rainbowAlpha);
      }

      // 3. Extra unlocked/watered garden blooms swaying gently in the breeze
      this._drawExtraBlooms(ctx);

      // 4. Shelf Dorodango (back row first, then front row, plus gentle empty-slot invitations!)
      this._drawShelf(ctx);

      // 5. Crawling Ladybug on shelf front edge + Visiting Sparrow
      this._drawLadybug(ctx);
      this._drawSparrow(ctx);

      // 6. Sky-blue Metal Watering Can (exact position from m02.jpg, tilts when pouring!)
      this._drawWateringCan(ctx);

      // 7. Resident Master Mole Artisan (right behind the workbench!)
      this._drawMole(ctx);

      // 8. Rustic Wooden Workbench base planks & legs
      ctx.drawImage(this.art.tableCanvas, -L.ox, -L.oy);

      // 9. Persistent Workshop Mess/Stains + Dynamic Expanding/Evaporating Liquid Puddles
      ctx.drawImage(this.stainCanvas, -L.ox, -L.oy);
      this._drawPuddles(ctx);

      // 10. Workbench Interactive Materials & Tools (exact matching props from m02.jpg!)
      this._drawWaterBowl(ctx);
      this._drawBrush(ctx);
      this._drawCloth(ctx);
      this._drawSlipTray(ctx);
      this._drawSoilMounds(ctx);
      this._drawSpoon(ctx);
      this._drawMossTuft(ctx);
      this._drawMicaDish(ctx);
      this._drawBucket(ctx);

      // 11. Active Dorodango on the central craft mat (with soft visual cues!)
      if (this.activeBall) {
        this.activeBall.draw(ctx, this.activeBallPos.x, this.activeBallPos.y + this.ballBounceY, this.time, {
          sunAngle: w.sunAngle,
          sunWarmth: w.sunWarmth,
          shadowAlpha: 0.36,
          isShelf: false,
        });
      }
      if (this.toolSweepAnim) {
        const sw = this.toolSweepAnim;
        const sx = L.workSpot.x + Math.sin(sw.t * Math.PI * 2) * 42;
        const sy = L.workSpot.y - 10 + Math.cos(sw.t * Math.PI * 2) * 16;
        this._drawDragCursor(ctx, { kind: sw.tool, x: sx, y: sy });
      }

      // 12. Flying items (tossed soil, water splash orb, dorodango arcing up to shelf!)
      this._drawFlyingItems(ctx);

      // 13. Foreground framing leaves, daisies & swaying dandelion clocks
      ctx.drawImage(this.art.fgCanvas, -L.ox, -L.oy);
      this._drawDandelions(ctx);

      // 14. Fluttering Butterflies & All Particles (dust, droplets, petals, sparkles, seeds, rain)
      this._drawParticles(ctx);
      this._drawButterflies(ctx);
      this._drawRain(ctx);

      // 15. Dynamic Diagonal Sunbeams, Drifting Cloud Shadows & Golden Hour Warmth
      this._drawAtmosphere(ctx);

      // 16. Active Drag / Hand / Cloth / Brush Visual Feedback (tactile & adorable!)
      if (this.dragVisual) {
        this._drawDragCursor(ctx, this.dragVisual);
      }

      // 17. Subtle Storybook Watercolor Paper Grain Overlay
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = this.art.paperPattern;
      ctx.fillRect(-L.ox, -L.oy, L.fullW, L.fullH);
      ctx.restore();
    }

    _drawRainbow(ctx, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.36;
      const cx = 1280, cy = 440;
      const bands = ['#f59a8c', '#f7c982', '#f5ee98', '#a8de9e', '#99d2f2', '#c3b2eb'];
      for (let i = 0; i < bands.length; i++) {
        ctx.strokeStyle = bands[i];
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, 290 - i * 10, Math.PI * 1.05, Math.PI * 1.82);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawExtraBlooms(ctx) {
      const sway = Math.sin(this.time * 1.9) * 0.1 * (0.5 + this.weather.breeze);
      for (let i = 0; i < this.extraBlooms.length; i++) {
        const b = this.extraBlooms[i];
        const s = b.grow;
        if (s <= 0.05) continue;
        M02.drawDaisy(ctx, b.x + Math.sin(this.time * 1.7 + i) * 2.5, b.y, b.r * s, b.petal, b.center, b.rot + sway);
      }
    }

    _drawShelf(ctx) {
      const w = this.weather;
      const nextEmpty = this.activeBall && this.activeBall.polish >= 0.45 ? this.findNearestEmptyShelfSlot() : -1;

      // Subtle warm sunlit cushion rings on empty shelf spots (and an unmistakable glowing invitation when ready!)
      for (let i = 0; i < L.shelfSlots.length; i++) {
        if (this.shelf[i]) continue;
        const s = L.shelfSlots[i];
        ctx.save();
        if (i === nextEmpty) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
          const g = ctx.createRadialGradient(s.x, s.y + 12, 4, s.x, s.y + 12, 54);
          g.addColorStop(0, `rgba(255, 248, 194, ${0.48 + pulse * 0.34})`);
          g.addColorStop(0.6, `rgba(255, 236, 152, ${0.24 + pulse * 0.16})`);
          g.addColorStop(1, 'rgba(255, 245, 188, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 16, 52, 24, -0.09, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 246, 186, ${0.55 + pulse * 0.4})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 18, 38 * s.scale, 14 * s.scale, -0.09, 0, Math.PI * 2);
          ctx.stroke();
          M02.drawSparkle(ctx, s.x, s.y - 12 + Math.sin(this.time * 3.8) * 6, 9 + pulse * 6, 0.72 + pulse * 0.28);

          // Gentle twinkling star trail rising from the polished ball toward the glowing shelf spot!
          for (let k = 0; k < 3; k++) {
            const u = ((this.time * 0.55 + k / 3) % 1);
            const tx = M02.lerp(this.activeBallPos.x, s.x, u);
            const ty = M02.lerp(this.activeBallPos.y - 44, s.y + 6, u) - Math.sin(u * Math.PI) * 38;
            M02.drawSparkle(ctx, tx, ty, 4 + Math.sin(u * Math.PI) * 5, Math.sin(u * Math.PI) * 0.75);
          }
        } else {
          ctx.fillStyle = 'rgba(72, 46, 24, 0.1)';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 22, 32 * s.scale, 11 * s.scale, -0.09, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Back row (0..8) then front row (9..17) for true 3D overlap just like assets/m02.jpg!
      for (let i = 0; i < L.shelfSlots.length; i++) {
        const ball = this.shelf[i];
        if (!ball) continue;
        const s = L.shelfSlots[i];
        ball.draw(ctx, s.x, s.y, this.time + i * 0.3, {
          scale: s.scale,
          sunAngle: w.sunAngle,
          sunWarmth: w.sunWarmth,
          shadowAlpha: s.row === 0 ? 0.42 : 0.34,
          isShelf: true,
        });
      }
    }

    _drawLadybug(ctx) {
      const lb = this.ladybug;
      const x = M02.lerp(205, 1185, lb.t);
      const y = M02.lerp(402, 282, lb.t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.11 + Math.sin(lb.wiggle) * 0.06);
      if (lb.dir < 0) ctx.scale(-1, 1);
      // Shell
      ctx.fillStyle = '#d94532';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.fillStyle = '#33221a';
      ctx.beginPath();
      ctx.arc(7, 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Tiny spots
      for (const [dx, dy] of [[-2.5, -1.8], [1.5, -2], [-1, 1.8]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSparrow(ctx) {
      const sp = this.sparrow;
      if (sp.state === 'away') return;
      ctx.save();
      const hop = sp.state === 'perched' ? Math.abs(Math.sin(sp.hopPhase)) * -6 : Math.sin(sp.hopPhase) * 4;
      ctx.translate(sp.x, sp.y + hop);
      ctx.scale(sp.facing, 1);

      // Cute plump sparrow body
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.8;
      // Legs when perched
      if (sp.state === 'perched') {
        ctx.beginPath();
        ctx.moveTo(-4, 14);
        ctx.lineTo(-6, 22);
        ctx.moveTo(4, 14);
        ctx.lineTo(5, 22);
        ctx.stroke();
      }
      // Tail
      ctx.fillStyle = '#8b6548';
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.lineTo(-30, -6);
      ctx.lineTo(-27, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Round tummy & back
      ctx.fillStyle = '#f2e4cc';
      ctx.beginPath();
      ctx.ellipse(0, 4, 17, 13, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Warm chestnut cap & wing
      ctx.fillStyle = '#a3714b';
      ctx.beginPath();
      ctx.arc(8, -7, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Flapping wing
      const wingAng = sp.state === 'perched' ? 0.15 : Math.sin(sp.hopPhase) * 0.9;
      ctx.save();
      ctx.translate(-2, 0);
      ctx.rotate(wingAng);
      ctx.fillStyle = '#996a46';
      ctx.beginPath();
      ctx.ellipse(-4, 2, 13, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Cheek patch & eye & beak
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.arc(10, -5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d1c12';
      ctx.beginPath();
      ctx.arc(12, -8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e89d38';
      ctx.beginPath();
      ctx.moveTo(18, -8);
      ctx.lineTo(26, -5);
      ctx.lineTo(18, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawWateringCan(ctx) {
      const wc = L.wateringCan;
      const anim = this.wateringCanAnim;
      let tilt = 0;
      let lift = 0;
      if (anim.active) {
        const p = anim.t < 0.35 ? anim.t / 0.35 : anim.t > 1.65 ? Math.max(0, (2.0 - anim.t) / 0.35) : 1;
        tilt = -0.52 * p;
        lift = -22 * p;
      }

      ctx.save();
      ctx.translate(wc.x, wc.y + lift);
      // Ground shadow
      ctx.fillStyle = 'rgba(46, 30, 16, 0.28)';
      ctx.beginPath();
      ctx.ellipse(2, 42 - lift, 46, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(tilt);
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';

      // Top curved handle
      ctx.strokeStyle = '#6f8ea1';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(4, -22, 28, Math.PI * 1.05, Math.PI * 1.98);
      ctx.stroke();
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, -22, 31, Math.PI * 1.05, Math.PI * 1.98);
      ctx.stroke();

      // Long spout pointing left (exact silhouette of m02.jpg!)
      const spoutG = ctx.createLinearGradient(-72, -16, -24, 24);
      spoutG.addColorStop(0, '#a3c6d8');
      spoutG.addColorStop(1, '#6f93a8');
      ctx.fillStyle = spoutG;
      ctx.beginPath();
      ctx.moveTo(-26, 18);
      ctx.lineTo(-68, -14);
      ctx.lineTo(-62, -23);
      ctx.lineTo(-22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rose sprinkler head
      ctx.fillStyle = '#c5dce8';
      ctx.beginPath();
      ctx.ellipse(-67, -20, 7, 12, -0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Side handle
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#7ea1b5';
      ctx.beginPath();
      ctx.arc(34, 4, 16, -Math.PI * 0.45, Math.PI * 0.48);
      ctx.stroke();

      // Main galvanized blue-grey body
      const bodyG = ctx.createLinearGradient(-34, 0, 34, 0);
      bodyG.addColorStop(0, '#b5d4e3');
      bodyG.addColorStop(0.45, '#89b0c4');
      bodyG.addColorStop(1, '#5e8194');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.moveTo(-28, -24);
      ctx.lineTo(28, -24);
      ctx.lineTo(34, 34);
      ctx.quadraticCurveTo(0, 44, -34, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top opening oval
      ctx.fillStyle = '#6c8fa3';
      ctx.beginPath();
      ctx.ellipse(0, -24, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#486678';
      ctx.beginPath();
      ctx.ellipse(-4, -24, 15, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // === ADORABLE STORYBOOK MASTER MOLE ARTISAN ===
    _drawMole(ctx) {
      const m = this.mole;
      const breath = Math.sin(m.breathPhase) * 2.2;
      const shakeX = Math.sin(m.shakePhase) * m.shakeAmp * 9;
      const cx = m.x + shakeX;
      const cy = m.y + m.hopY + breath;

      ctx.save();
      ctx.translate(cx, cy);

      // Cozy molehill tuft beneath mole
      ctx.fillStyle = '#755336';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.8;
      M02.traceOrganicBlob(ctx, 0, 38, 52, 20, 91, 0.14, 18);
      ctx.fill();
      ctx.stroke();

      // Body (plump velvety cocoa fur)
      const bodyG = ctx.createRadialGradient(-12, -16, 6, 0, 6, 56);
      bodyG.addColorStop(0, '#8d6a53');
      bodyG.addColorStop(0.55, '#6b4c39');
      bodyG.addColorStop(1, '#4c3425');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(0, 8, 42, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute cream workshop apron!
      ctx.fillStyle = '#f3e5cb';
      ctx.beginPath();
      ctx.moveTo(-24, 6);
      ctx.quadraticCurveTo(0, 12, 24, 6);
      ctx.lineTo(28, 42);
      ctx.quadraticCurveTo(0, 50, -28, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Apron pocket with tiny mud smudge
      ctx.fillStyle = '#e5d1b0';
      ctx.beginPath();
      ctx.roundRect(-12, 20, 24, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(130, 82, 48, 0.45)';
      ctx.beginPath();
      ctx.arc(5, 28, 4, 0, Math.PI * 2);
      ctx.fill();

      // Head (slight tilt depending on emotion!)
      let headTilt = 0;
      if (m.mood === 'curious') headTilt = 0.08 * Math.sin(this.time * 1.4);
      else if (m.mood === 'sleepy') headTilt = 0.18 + Math.sin(m.dreamPhase * 1.3) * 0.08;
      else if (m.mood === 'sad') headTilt = -0.12;
      else if (m.mood === 'overjoyed') headTilt = Math.sin(this.time * 12) * 0.12;

      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(headTilt);

      // Cute little round ears (droop when sad!)
      const earDroop = m.mood === 'sad' ? 8 : 0;
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#634534';
        ctx.beginPath();
        ctx.ellipse(side * 30, -14 + earDroop, 11, 9, side * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e4a6a0';
        ctx.beginPath();
        ctx.ellipse(side * 30, -13 + earDroop, 5.5, 4.5, side * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main head sphere
      const headG = ctx.createRadialGradient(-10, -14, 6, 0, 0, 38);
      headG.addColorStop(0, '#96725a');
      headG.addColorStop(0.6, '#6f4f3c');
      headG.addColorStop(1, '#4f3627');
      ctx.fillStyle = headG;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm cream muzzle patch
      ctx.fillStyle = '#eedcc2';
      ctx.beginPath();
      ctx.ellipse(0, 9, 21, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Puffed rosy cheeks (extra rosy when patted, overjoyed, or grumpy!)
      const blush = m.mood === 'overjoyed' || m.mood === 'grumpy' ? 0.65 : 0.32 + m.patBlush * 0.45;
      const cheekR = m.mood === 'grumpy' ? 9.5 : 7;
      ctx.fillStyle = `rgba(236, 130, 128, ${blush})`;
      ctx.beginPath();
      ctx.arc(-20, 7, cheekR, 0, Math.PI * 2);
      ctx.arc(20, 7, cheekR, 0, Math.PI * 2);
      ctx.fill();

      // Eyes (expressive tracking + distinct emotional shapes!)
      const eyeLookX = M02.clamp((m.lookX - m.x) / 260, -1, 1) * 3.2;
      const eyeLookY = M02.clamp((m.lookY - m.y) / 260, -1, 1) * 2.4;
      const isBlinking = m.blinkDur > 0 || m.mood === 'sleepy';

      for (const side of [-1, 1]) {
        const ex = side * 14;
        const ey = -4;
        if (isBlinking) {
          // Soft peaceful closed-eye curve
          ctx.strokeStyle = '#332016';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, ey + 2, 6, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        } else if (m.mood === 'happy' || m.mood === 'overjoyed') {
          // Happy joyful crescent eyes (^ ^)
          ctx.strokeStyle = '#332016';
          ctx.lineWidth = 2.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, ey + 3, 6.5, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        } else {
          // Big glistening dark eyes (extra wide & starry when amazed!)
          const er = m.mood === 'amazed' ? 7.6 : m.mood === 'worried' ? 6.4 : 5.6;
          ctx.fillStyle = '#291910';
          ctx.beginPath();
          ctx.arc(ex + eyeLookX, ey + eyeLookY, er, 0, Math.PI * 2);
          ctx.fill();
          // Eye specular catchlights
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + eyeLookX - 2, ey + eyeLookY - 2, er * 0.36, 0, Math.PI * 2);
          ctx.fill();
          if (m.mood === 'amazed') {
            M02.drawSparkle(ctx, ex + eyeLookX + 2.2, ey + eyeLookY + 2, 3.6, 0.95);
          }
        }

        // Expressive eyebrows (furrowed for grumpy, raised inner for worried/sad!)
        ctx.strokeStyle = '#3c2519';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (m.mood === 'grumpy') {
          ctx.moveTo(ex - side * 6, ey - 10);
          ctx.lineTo(ex + side * 6, ey - 14);
        } else if (m.mood === 'worried' || m.mood === 'sad') {
          ctx.moveTo(ex - side * 6, ey - 14);
          ctx.lineTo(ex + side * 6, ey - 9);
        } else if (m.mood === 'amazed') {
          ctx.arc(ex, ey - 8, 7, Math.PI * 1.2, Math.PI * 1.8);
        }
        ctx.stroke();
      }

      // Cute pink mole snout/nose (wiggles slightly!)
      const noseWig = Math.sin(this.time * 6) * (m.mood === 'curious' ? 1.2 : 0.4);
      ctx.fillStyle = '#e88b92';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(noseWig, 4, 6.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,245,245,0.7)';
      ctx.beginPath();
      ctx.arc(noseWig - 1.8, 2.5, 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Expressive Mouth (NO letters!)
      ctx.strokeStyle = '#3b2417';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (m.mood === 'overjoyed' || m.mood === 'happy') {
        ctx.fillStyle = '#d96b6b';
        ctx.arc(0, 12, 6.5, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      } else if (m.mood === 'amazed') {
        ctx.fillStyle = '#cf6b6b';
        ctx.ellipse(0, 14, 4.2, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (m.mood === 'worried') {
        ctx.moveTo(-6, 15);
        ctx.quadraticCurveTo(-2, 12, 0, 15);
        ctx.quadraticCurveTo(2, 18, 6, 14);
        ctx.stroke();
      } else if (m.mood === 'sad') {
        ctx.arc(0, 19, 6, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
      } else if (m.mood === 'grumpy') {
        ctx.moveTo(-7, 14);
        ctx.quadraticCurveTo(0, 11, 7, 14);
        ctx.stroke();
      } else {
        // Gentle friendly little smile
        ctx.moveTo(-5, 12);
        ctx.quadraticCurveTo(0, 16, 5, 12);
        ctx.stroke();
      }

      // Pictorial emotion emblems (ZERO text/letters!)
      if (m.mood === 'worried') {
        // Cute blue sweat-drop!
        ctx.fillStyle = '#8ad2f0';
        ctx.strokeStyle = '#3d6d82';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(28, -22);
        ctx.quadraticCurveTo(34, -12, 28, -8);
        ctx.quadraticCurveTo(22, -12, 28, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (m.mood === 'grumpy') {
        // Cute pink puff-cloud / cross-puff!
        ctx.strokeStyle = '#e06458';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(24, -22, 5, 0.2, 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(33, -22, 5, 1.7, 3.0);
        ctx.stroke();
      } else if (m.mood === 'sleepy') {
        // Floating translucent dream bubble showing a tiny shiny dorodango (NO "Z" letters!)
        const dy = Math.sin(m.dreamPhase * 1.8) * 5;
        ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
        ctx.strokeStyle = 'rgba(110, 82, 56, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(28, -28 + dy * 0.4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(40, -44 + dy * 0.7, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(58, -64 + dy, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny glowing golden dorodango inside the dream bubble!
        ctx.fillStyle = '#d98842';
        ctx.beginPath();
        ctx.arc(58, -64 + dy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffdf2';
        ctx.beginPath();
        ctx.arc(55, -67 + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end head

      // Expressive Little Paws (waving when joyful, crossed when grumpy, pointing subtly to water/soil when helpful!)
      const wave = m.mood === 'overjoyed' ? Math.sin(this.time * 14) * 18 : m.mood === 'happy' ? Math.sin(this.time * 8) * 8 : 0;
      const pawCol = '#e6b1a6';
      ctx.fillStyle = pawCol;
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.9;

      // Left paw
      let lx = -34, ly = 10 - wave;
      if (m.mood === 'grumpy') { lx = -12; ly = 14; }
      else if (m.pointTarget && m.pointTarget.x < m.x) { lx = -48; ly = 2; }
      ctx.beginPath();
      ctx.ellipse(lx, ly, 12, 8.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Right paw
      let rx = 34, ry = 10 + (m.mood === 'overjoyed' ? wave : -wave);
      if (m.mood === 'grumpy') { rx = 12; ry = 14; }
      else if (m.pointTarget && m.pointTarget.x >= m.x) { rx = 48; ry = 2; }
      ctx.beginPath();
      ctx.ellipse(rx, ry, 12, 8.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big green leaf umbrella held overhead during a sparkling sunshower!
      if (m.umbrellaOpen > 0.05) {
        ctx.save();
        ctx.globalAlpha = m.umbrellaOpen;
        ctx.translate(22, -62);
        ctx.scale(m.umbrellaOpen, m.umbrellaOpen);
        // Stem held by paw
        ctx.strokeStyle = '#537534';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(8, 66);
        ctx.quadraticCurveTo(4, 24, -14, -18);
        ctx.stroke();
        // Big heart-shaped garden leaf canopy
        const lg = ctx.createLinearGradient(-56, -34, 34, 4);
        lg.addColorStop(0, '#96be57');
        lg.addColorStop(1, '#588235');
        ctx.fillStyle = lg;
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-64, -6);
        ctx.quadraticCurveTo(-22, -46, 36, -12);
        ctx.quadraticCurveTo(-12, -2, -64, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawPuddles(ctx) {
      for (let i = 0; i < this.puddles.length; i++) {
        const p = this.puddles[i];
        const fade = p.life > p.maxLife * 0.7 ? 1 - (p.life - p.maxLife * 0.7) / (p.maxLife * 0.3) : 1;
        ctx.save();
        ctx.globalAlpha = fade;
        M02.traceOrganicBlob(ctx, p.x, p.y, p.r, p.r * 0.52, p.seed, 0.14, 18);
        if (p.isMuddy) {
          ctx.fillStyle = M02.rgb(M02.shadeColor(p.color, -0.25), 0.58);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(66, 48, 32, 0.28)';
          ctx.fill();
        }
        // Glistening wet reflection inside puddle
        ctx.fillStyle = 'rgba(218, 240, 250, 0.36)';
        ctx.beginPath();
        ctx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.12, p.r * 0.36, p.r * 0.12, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawWaterBowl(ctx) {
      const b = L.waterBowl;
      ctx.save();
      ctx.translate(b.x, b.y);

      // Shadow on wooden table
      ctx.fillStyle = 'rgba(48, 28, 14, 0.32)';
      ctx.beginPath();
      ctx.ellipse(4, 34, b.rx * 0.96, b.ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glazed handmade ceramic bowl exterior (exact warm blue-grey & brown drip glaze from m02.jpg!)
      const extG = ctx.createLinearGradient(-b.rx, 0, b.rx, 0);
      extG.addColorStop(0, '#c6cfbe');
      extG.addColorStop(0.45, '#9ea999');
      extG.addColorStop(0.82, '#7d8274');
      extG.addColorStop(1, '#68685c');
      ctx.fillStyle = extG;
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-b.rx, -4);
      ctx.bezierCurveTo(-b.rx * 0.94, 56, b.rx * 0.94, 56, b.rx, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Earthy mud drip smudge on the front rim (charming authentic touch from m02.jpg!)
      ctx.fillStyle = 'rgba(130, 82, 46, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-42, 22);
      ctx.quadraticCurveTo(-24, 38, -8, 28);
      ctx.quadraticCurveTo(-18, 16, -42, 22);
      ctx.fill();

      // Ceramic rim ellipse
      ctx.fillStyle = '#ddd5be';
      ctx.beginPath();
      ctx.ellipse(0, -4, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner water surface
      const waterY = -4 + (1 - this.bowlWaterLevel) * 10;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -3, b.rx - 9, b.ry - 6, 0, 0, Math.PI * 2);
      ctx.clip();

      const wg = ctx.createRadialGradient(-18, -10, 6, 0, 0, b.rx);
      wg.addColorStop(0, '#cde5eb');
      wg.addColorStop(0.55, '#9ec3cf');
      wg.addColorStop(1, '#6f96a6');
      ctx.fillStyle = wg;
      ctx.fillRect(-b.rx, -b.ry - 6, b.rx * 2, b.ry * 2 + 12);

      // Live expanding concentric water ripples!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        ctx.globalAlpha = rp.alpha;
        ctx.beginPath();
        ctx.ellipse(rp.x - b.x, rp.y - b.y + waterY + 4, rp.r, rp.r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Sky reflection shimmer arc
      ctx.strokeStyle = 'rgba(255, 255, 252, 0.65)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, -4, b.rx - 22, b.ry - 14, 0, Math.PI * 1.15, Math.PI * 1.72);
      ctx.stroke();
      ctx.restore();

      // Subtle glowing hint ring when the active ball has cracks!
      if (this.activeBall && this.activeBall.cracks.length > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
        ctx.strokeStyle = `rgba(170, 232, 255, ${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, -4, b.rx + 5, b.ry + 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawBrush(ctx) {
      const br = L.brush;
      ctx.save();
      ctx.translate(br.x, br.y);
      ctx.rotate(-0.22);

      // Shadow
      ctx.fillStyle = 'rgba(48, 28, 14, 0.25)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 54, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden handle
      ctx.fillStyle = '#c9945d';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(14, -4, 48, 14, 7);
      ctx.fill();
      ctx.stroke();

      // Bristles (warm cream fibers, exact match to m02.jpg!)
      ctx.fillStyle = '#ead7ae';
      ctx.beginPath();
      ctx.roundRect(-48, -22, 68, 24, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 78, 42, 0.42)';
      ctx.lineWidth = 1.2;
      for (let x = -42; x <= 14; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, -21);
        ctx.lineTo(x + (x % 12 === 0 ? -1.5 : 1.5), 1);
        ctx.stroke();
      }

      // Wooden brush back block
      ctx.fillStyle = '#b9824e';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-50, -3, 72, 15, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawCloth(ctx) {
      const cl = L.cloth;
      ctx.save();
      ctx.translate(cl.x, cl.y);

      // Shadow
      ctx.fillStyle = 'rgba(48, 28, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2, 18, 42, 16, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Soft folded linen cloth (cream folds matching m02.jpg!)
      const g = ctx.createLinearGradient(-34, -22, 34, 22);
      g.addColorStop(0, '#faf3e3');
      g.addColorStop(0.55, '#e8dcc4');
      g.addColorStop(1, '#cfc0a5');
      ctx.fillStyle = g;
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.quadraticCurveTo(-28, -22, 0, -24);
      ctx.quadraticCurveTo(32, -20, 38, 6);
      ctx.quadraticCurveTo(18, 22, -6, 18);
      ctx.quadraticCurveTo(-26, 22, -36, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Soft fabric fold creases
      ctx.strokeStyle = 'rgba(92, 68, 44, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-20, -8);
      ctx.quadraticCurveTo(2, 0, 24, -6);
      ctx.moveTo(-14, 6);
      ctx.quadraticCurveTo(8, 12, 28, 4);
      ctx.stroke();

      // Gentle shine invitation when ball is smoothed and ready for mirror cloth polish!
      if (this.activeBall && this.activeBall.polish >= 0.42 && this.activeBall.polish < 0.88) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
        M02.drawSparkle(ctx, 18, -16, 6 + pulse * 4, 0.45 + pulse * 0.45);
      }
      ctx.restore();
    }

    _drawSlipTray(ctx) {
      const tr = L.slipTray;
      ctx.save();
      ctx.translate(tr.x, tr.y);

      // Shadow
      ctx.fillStyle = 'rgba(46, 28, 14, 0.28)';
      ctx.beginPath();
      ctx.moveTo(-52, 16);
      ctx.lineTo(14, 34);
      ctx.lineTo(58, 10);
      ctx.lineTo(-8, -6);
      ctx.closePath();
      ctx.fill();

      // Square glazed ceramic mud-slip tray (matching front-left square tray in m02.jpg!)
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      // Front outer walls
      ctx.fillStyle = '#c8c4b4';
      ctx.beginPath();
      ctx.moveTo(-50, -4);
      ctx.lineTo(10, 18);
      ctx.lineTo(10, 34);
      ctx.lineTo(-50, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#aba695';
      ctx.beginPath();
      ctx.moveTo(10, 18);
      ctx.lineTo(54, -4);
      ctx.lineTo(54, 12);
      ctx.lineTo(10, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rim top diamond
      ctx.fillStyle = '#dedbd0';
      ctx.beginPath();
      ctx.moveTo(-50, -4);
      ctx.lineTo(-6, -24);
      ctx.lineTo(54, -4);
      ctx.lineTo(10, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Creamy silky mud-slip filling inside
      ctx.fillStyle = '#b98153';
      ctx.beginPath();
      ctx.moveTo(-38, -4);
      ctx.lineTo(-6, -18);
      ctx.lineTo(40, -4);
      ctx.lineTo(10, 10);
      ctx.closePath();
      ctx.fill();
      // Swirl highlight on creamy slip
      ctx.strokeStyle = 'rgba(248, 222, 186, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(2, -4, 13, 0.4, 2.5);
      ctx.stroke();
      ctx.restore();
    }

    _drawSoilMounds(ctx) {
      for (let i = 0; i < L.mounds.length; i++) {
        const m = L.mounds[i];
        const pig = M02.PIGMENTS[m.pigmentId];
        const bounce = this.moundBounce[m.id] || 0;
        const amt = this.moundVis[m.id] !== undefined ? this.moundVis[m.id] : 1.0;
        const rx = m.rx * (0.58 + 0.42 * amt);
        const ry = m.ry * (0.62 + 0.38 * amt);
        const mh = m.h * (0.26 + 0.74 * amt);
        const scX = 1 + Math.sin(bounce * Math.PI) * 0.1;
        const scY = 1 - Math.sin(bounce * Math.PI) * 0.12;

        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.scale(scX, scY);

        // Ground shadow (soft ring showing original footprint + current mound shadow)
        ctx.fillStyle = 'rgba(46, 28, 14, 0.14)';
        ctx.beginPath();
        ctx.ellipse(4, 12, m.rx * 1.04, m.ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(46, 28, 14, 0.28)';
        ctx.beginPath();
        ctx.ellipse(3, 12, rx * 1.04, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        // Organic bumpy hand-drawn earth mound contour (shrinks visibly as you scoop!)
        const rng = M02.makeRng(m.seed * 73);
        const grad = ctx.createRadialGradient(-rx * 0.24, -mh * 0.55, 4, 4, 2, rx * 1.15);
        grad.addColorStop(0, M02.rgb(pig.light));
        grad.addColorStop(0.52, M02.rgb(pig.color));
        grad.addColorStop(1, M02.rgb(pig.deep));
        ctx.fillStyle = grad;
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';

        // Build bumpy irregular soil ridge points
        const steps = 14;
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const px = M02.lerp(-rx, rx, u);
          const ridge = Math.sin(u * Math.PI);
          const peakCurve = Math.pow(ridge, 1.25);
          const bump = (rng() - 0.5) * 14 * (0.25 + ridge * 0.75) * (0.4 + 0.6 * amt);
          const py = 10 - peakCurve * mh + bump;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        // Organic ragged bottom skirt
        for (let s = steps; s >= 0; s--) {
          const u = s / steps;
          const px = M02.lerp(-rx, rx, u);
          const belly = Math.sin(u * Math.PI) * ry * 0.56;
          const py = 10 + belly + (rng() - 0.5) * 6;
          ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Layered overlapping organic soil clods & warm-lit facets (matches m02.jpg!)
        const clodCount = Math.max(8, Math.round(22 * (0.35 + 0.65 * amt)));
        for (let j = 0; j < clodCount; j++) {
          const u = (rng() - 0.5) * 1.5;
          const v = rng();
          const px = u * rx * (0.2 + v * 0.72);
          const py = -mh * (1 - v) * 0.8 + v * ry * 0.42;
          const cr = (4.2 + rng() * 8.0) * (0.65 + 0.35 * amt);
          const isSunSide = px < 10 && py < 2;
          ctx.fillStyle = isSunSide
            ? M02.rgb(M02.shadeColor(pig.light, (rng() - 0.3) * 0.14), 0.78)
            : M02.rgb(M02.shadeColor(pig.deep, (rng() - 0.5) * 0.15), 0.72);
          ctx.strokeStyle = 'rgba(54, 34, 20, 0.35)';
          ctx.lineWidth = 1.0;
          M02.traceOrganicBlob(ctx, px, py, cr, cr * 0.7, m.seed + j * 13, 0.22, 8);
          ctx.fill();
          if (cr > 8) ctx.stroke();
        }

        // Loose spilled dirt pebbles hugging the base of the mound
        for (let j = 0; j < 10; j++) {
          const ang = rng() * Math.PI * 2;
          const px = Math.cos(ang) * (m.rx * (0.78 + rng() * 0.35));
          const py = 10 + Math.sin(ang) * (m.ry * (0.62 + rng() * 0.38));
          const cr = 2.2 + rng() * 3.8;
          ctx.fillStyle = j % 2 === 0 ? M02.rgb(pig.color, 0.9) : M02.rgb(pig.deep, 0.85);
          ctx.beginPath();
          ctx.ellipse(px, py, cr, cr * 0.72, rng() * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle golden shimmer specks on fine ochre sand mound!
        if (pig.isFineSand) {
          for (let j = 0; j < 4; j++) {
            const tw = 0.5 + 0.5 * Math.sin(this.time * 3.2 + j * 1.8);
            M02.drawSparkle(ctx, -rx * 0.35 + j * (rx * 0.24), -mh * 0.5 + (j % 2) * 14, 3.5 + tw * 2.5, 0.35 + tw * 0.4);
          }
        }
        ctx.restore();
      }
    }

    _drawSpoon(ctx) {
      const sp = L.spoon;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(0.45);
      // Shadow
      ctx.fillStyle = 'rgba(46, 28, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2, 6, 36, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Silver metal spoon (exact prop in front-center of m02.jpg!)
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#d4d8dc';
      ctx.beginPath();
      ctx.roundRect(-4, -3.5, 42, 7, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e5e9ed';
      ctx.beginPath();
      ctx.ellipse(-16, 0, 16, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny scoop of sparkling golden sand inside spoon
      ctx.fillStyle = '#e6ba5c';
      ctx.beginPath();
      ctx.ellipse(-16, 0, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawMossTuft(ctx) {
      const mt = L.mossTuft;
      ctx.save();
      ctx.translate(mt.x, mt.y);
      ctx.fillStyle = 'rgba(46, 28, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2, 12, 48, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(-10, -10, 5, 0, 0, 46);
      g.addColorStop(0, '#adc46a');
      g.addColorStop(0.55, '#7e994e');
      g.addColorStop(1, '#526832');
      ctx.fillStyle = g;
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.9;
      M02.traceOrganicBlob(ctx, 0, 0, 44, 24, 314, 0.16, 18);
      ctx.fill();
      ctx.stroke();
      // Tiny velvety moss clumps
      for (const [dx, dy, r] of [[-14, -6, 9], [6, -9, 10], [18, 2, 8], [-4, 6, 8]]) {
        ctx.fillStyle = 'rgba(176, 198, 114, 0.55)';
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMicaDish(ctx) {
      const md = L.micaDish;
      ctx.save();
      ctx.translate(md.x, md.y);
      // Small rustic pebble & sparkling slate-mica stone bowl on right table corner
      ctx.fillStyle = 'rgba(46, 28, 14, 0.26)';
      ctx.beginPath();
      ctx.ellipse(2, 10, 38, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9aa8b0';
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 18, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Smooth slate pebbles & shimmering mica crystals inside
      for (const [dx, dy, r, col] of [
        [-12, -2, 9, '#7f909b'],
        [8, -4, 10, '#8ea0ac'],
        [0, 4, 8, '#a6b7c2'],
        [-4, -6, 6, '#e6f2fa'],
      ]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(dx, dy, r, r * 0.72, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const tw = 0.5 + 0.5 * Math.sin(this.time * 3.8);
      M02.drawSparkle(ctx, -2, -8, 5 + tw * 4, 0.5 + tw * 0.45, '#e8f6ff');
      ctx.restore();
    }

    _drawBucket(ctx) {
      const bk = L.bucket;
      const sc = 1 + Math.sin(this.bucketBounce * Math.PI) * 0.07;
      ctx.save();
      ctx.translate(bk.x, bk.y);
      ctx.scale(sc, 2 - sc);

      // Ground shadow
      ctx.fillStyle = 'rgba(46, 28, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(4, 52, 82, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Raw lumpy mud clods mounded inside bucket (exact detail from bottom-left of m02.jpg!)
      ctx.strokeStyle = M02.INK;
      ctx.lineWidth = 2.0;
      const clods = [
        [-36, -24, 24, 18, '#8d6443'],
        [24, -22, 25, 19, '#7d5536'],
        [-6, -34, 28, 22, '#9a6e4a'],
        [-22, -10, 26, 18, '#875d3d'],
        [18, -8, 24, 17, '#754d30'],
      ];
      for (const [cx, cy, rx, ry, col] of clods) {
        ctx.fillStyle = col;
        M02.traceOrganicBlob(ctx, cx, cy, rx, ry, cx + cy, 0.14, 14);
        ctx.fill();
        ctx.stroke();
      }

      // Wooden barrel staves
      const bg = ctx.createLinearGradient(-74, 0, 74, 0);
      bg.addColorStop(0, '#c89b6b');
      bg.addColorStop(0.5, '#ae7e4f');
      bg.addColorStop(1, '#7d5430');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-76, -16);
      ctx.quadraticCurveTo(0, 14, 76, -16);
      ctx.lineTo(62, 46);
      ctx.quadraticCurveTo(0, 68, -62, 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vertical plank seams
      ctx.strokeStyle = 'rgba(56, 36, 22, 0.65)';
      ctx.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const tx = i * 19;
        ctx.beginPath();
        ctx.moveTo(tx, -2 + Math.abs(i) * -2.5);
        ctx.lineTo(tx * 0.84, 52 - Math.abs(i) * 2.5);
        ctx.stroke();
      }
      // Wooden hoops
      ctx.strokeStyle = '#5e3d22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-71, 6);
      ctx.quadraticCurveTo(0, 28, 71, 6);
      ctx.moveTo(-66, 30);
      ctx.quadraticCurveTo(0, 52, 66, 30);
      ctx.stroke();

      // Gentle inviting sparkle when workbench is empty so player knows tapping bucket makes a new ball!
      if (!this.activeBall) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
        M02.drawSparkle(ctx, -6, -42, 8 + pulse * 6, 0.6 + pulse * 0.4);
      }
      ctx.restore();
    }

    _drawDandelions(ctx) {
      for (let i = 0; i < L.dandelions.length; i++) {
        const d = L.dandelions[i];
        const st = this.dandelionState[i];
        const swayX = Math.sin(this.time * 1.8 + i * 2) * (4 + this.weather.breeze * 6) + Math.sin(st.sway * 18) * st.sway * 12;
        const hx = d.x + swayX;
        const hy = d.y;

        ctx.save();
        // Slender green stem
        ctx.strokeStyle = '#6d8f44';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d.stemX, d.stemY);
        ctx.quadraticCurveTo((d.stemX + hx) * 0.5 - 6, (d.stemY + hy) * 0.5, hx, hy);
        ctx.stroke();

        // Fluffy white dandelion seed sphere
        const r = d.r * (0.35 + st.fullness * 0.65);
        const g = ctx.createRadialGradient(hx - 4, hy - 4, 2, hx, hy, r);
        g.addColorStop(0, 'rgba(255, 253, 245, 0.92)');
        g.addColorStop(0.65, 'rgba(246, 242, 228, 0.55)');
        g.addColorStop(1, 'rgba(246, 242, 228, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hx, hy, r, 0, Math.PI * 2);
        ctx.fill();

        // Delicate spoke filaments
        ctx.strokeStyle = 'rgba(255, 252, 242, 0.78)';
        ctx.lineWidth = 1.1;
        const spokes = Math.floor(8 + st.fullness * 12);
        for (let s = 0; s < spokes; s++) {
          const a = (s / spokes) * Math.PI * 2 + i;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx + Math.cos(a) * r * 0.9, hy + Math.sin(a) * r * 0.9);
          ctx.stroke();
        }
        // Center seed head
        ctx.fillStyle = '#7e6948';
        ctx.beginPath();
        ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawFlyingItems(ctx) {
      for (let i = 0; i < this.flyingItems.length; i++) {
        const f = this.flyingItems[i];
        const t = M02.clamp(f.t, 0, 1);
        const arc = Math.sin(t * Math.PI) * (f.type === 'toShelf' ? 145 : 72);
        const x = M02.lerp(f.sx, f.tx, t);
        const y = M02.lerp(f.sy, f.ty, t) - arc;

        if (f.type === 'toShelf') {
          const sc = M02.lerp(1.0, L.shelfSlots[f.slotIdx].scale, t);
          f.ball.draw(ctx, x, y, this.time, { scale: sc, sunAngle: this.weather.sunAngle, shadowAlpha: 0.12 });
        } else if (f.type === 'soil') {
          ctx.save();
          ctx.fillStyle = M02.rgb(f.pigment.color);
          ctx.strokeStyle = M02.INK;
          ctx.lineWidth = 1.6;
          M02.traceOrganicBlob(ctx, x, y, 16, 13, i + 7, 0.22, 12);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (f.type === 'water') {
          ctx.save();
          ctx.fillStyle = 'rgba(176, 228, 246, 0.85)';
          ctx.strokeStyle = 'rgba(90, 148, 174, 0.7)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x - 3, y - 3, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    _drawButterflies(ctx) {
      for (let i = 0; i < this.butterflies.length; i++) {
        const b = this.butterflies[i];
        const flap = Math.abs(Math.cos(b.wingPhase));
        const angle = b.perchTimer > 0 ? -0.35 : Math.atan2(b.vy, b.vx) * 0.25;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(angle);
        ctx.scale(b.scale, b.scale);

        const wScale = 0.22 + flap * 0.82;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.scale(side * wScale, 1);
          // Upper wing
          ctx.fillStyle = b.palette.primary;
          ctx.strokeStyle = b.palette.edge;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(10, -20, 28, -16, 22, 2);
          ctx.quadraticCurveTo(12, 6, 0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Lower wing
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.bezierCurveTo(18, 4, 20, 18, 6, 16);
          ctx.quadraticCurveTo(0, 12, 0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Wing white spot
          ctx.fillStyle = b.palette.dot;
          ctx.beginPath();
          ctx.arc(14, -7, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Body
        ctx.fillStyle = '#362216';
        ctx.beginPath();
        ctx.ellipse(0, 2, 2.2, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const t = p.life / p.maxLife;
        const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.type === 'sparkle') {
          M02.drawSparkle(ctx, p.x, p.y, p.r * (0.7 + Math.sin(t * Math.PI) * 0.5), alpha, p.color);
        } else if (p.type === 'dust') {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1 + t * 1.4));
          g.addColorStop(0, p.color);
          g.addColorStop(1, 'rgba(240, 224, 196, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 + t * 1.4), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'water') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.2, p.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'seed') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.strokeStyle = 'rgba(255, 253, 245, 0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.lineTo(0, -3);
          ctx.moveTo(-6, -6);
          ctx.lineTo(0, -2);
          ctx.lineTo(6, -6);
          ctx.moveTo(-3, -8);
          ctx.lineTo(0, -2);
          ctx.lineTo(3, -8);
          ctx.stroke();
          ctx.fillStyle = '#7c6544';
          ctx.beginPath();
          ctx.arc(0, 7, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawRain(ctx) {
      if (this.rainDrops.length === 0) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(222, 245, 255, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const rd = this.rainDrops[i];
        ctx.moveTo(rd.x, rd.y);
        ctx.lineTo(rd.x + rd.vx * 0.035, rd.y + rd.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawAtmosphere(ctx) {
      const w = this.weather;
      const shift = Math.sin(this.time * 0.14) * 58;

      // Soft feathered diagonal golden sunbeams drifting across the garden (no hard polygon edges!)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const beamAlpha = (0.14 + w.sunWarmth * 0.09) * w.sunStrength;
      const beams = [
        [240 + shift, 190],
        [610 + shift * 0.85, 270],
        [1020 + shift * 0.7, 300],
      ];
      for (const [bx, bw] of beams) {
        ctx.save();
        ctx.translate(bx, -L.oy);
        ctx.transform(1, 0, -0.34, 1, 0, 0);
        const g = ctx.createLinearGradient(0, 0, bw, 0);
        g.addColorStop(0, 'rgba(255, 244, 194, 0)');
        g.addColorStop(0.32, `rgba(255, 244, 194, ${beamAlpha * 0.8})`);
        g.addColorStop(0.5, `rgba(255, 248, 206, ${beamAlpha})`);
        g.addColorStop(0.68, `rgba(255, 244, 194, ${beamAlpha * 0.75})`);
        g.addColorStop(1, 'rgba(255, 244, 194, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, bw, M02.LOGICAL_H + L.oy * 2);
        ctx.restore();
      }
      ctx.restore();

      // Gentle drifting cloud shadow passing across the workshop
      ctx.save();
      const cg = ctx.createRadialGradient(w.cloudShadowX, 420, 60, w.cloudShadowX, 420, 420);
      cg.addColorStop(0, 'rgba(62, 54, 46, 0.12)');
      cg.addColorStop(1, 'rgba(62, 54, 46, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(-L.ox, -L.oy, L.fullW, L.fullH);
      ctx.restore();

      // Warm golden-hour sunlit tint
      if (w.sunWarmth > 0.45 && w.rainStrength < 0.3) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 198, 108, ${(w.sunWarmth - 0.45) * 0.16})`;
        ctx.fillRect(-L.ox, -L.oy, L.fullW, L.fullH);
        ctx.restore();
      }
    }

    _drawDragCursor(ctx, dv) {
      ctx.save();
      ctx.translate(dv.x, dv.y);

      if (dv.kind === 'rubHand') {
        // Gentle translucent warm hand palm stroking the dorodango!
        ctx.rotate(-0.22 + Math.sin(this.time * 16) * 0.08);
        ctx.fillStyle = 'rgba(255, 224, 196, 0.84)';
        ctx.strokeStyle = 'rgba(92, 58, 36, 0.72)';
        ctx.lineWidth = 2.0;
        // Soft palm + cute rounded fingers
        ctx.beginPath();
        ctx.ellipse(0, 12, 22, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const [fx, fy, fr] of [[-16, -6, 6.5], [-6, -12, 7], [6, -12, 7], [16, -5, 6.5], [-24, 9, 6]]) {
          ctx.beginPath();
          ctx.ellipse(fx, fy, fr, fr * 1.45, fx * 0.015, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (dv.kind === 'cloth') {
        // Soft billowing polishing cloth buffing the ball!
        ctx.rotate(Math.sin(this.time * 18) * 0.14);
        ctx.fillStyle = 'rgba(250, 242, 225, 0.92)';
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 2;
        M02.traceOrganicBlob(ctx, 0, 0, 34, 24, 15, 0.12, 16);
        ctx.fill();
        ctx.stroke();
        M02.drawSparkle(ctx, -12, -10, 7, 0.85);
      } else if (dv.kind === 'brush') {
        ctx.rotate(-0.35 + Math.sin(this.time * 20) * 0.1);
        ctx.fillStyle = '#ead7ae';
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.roundRect(-28, -10, 44, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b9824e';
        ctx.beginPath();
        ctx.roundRect(-30, -18, 62, 12, 5);
        ctx.fill();
        ctx.stroke();
      } else if (dv.kind === 'soil') {
        const pig = M02.PIGMENTS[dv.pigmentId] || M02.PIGMENTS.cocoa;
        ctx.fillStyle = M02.rgb(pig.color, 0.92);
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 1.8;
        M02.traceOrganicBlob(ctx, 0, 0, 22, 16, 44, 0.22, 14);
        ctx.fill();
        ctx.stroke();
      } else if (dv.kind === 'water') {
        ctx.fillStyle = 'rgba(176, 228, 246, 0.86)';
        ctx.strokeStyle = 'rgba(72, 132, 158, 0.8)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-5, -5, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (dv.kind === 'petal' || dv.kind === 'mica') {
        ctx.fillStyle = dv.kind === 'mica' ? '#dff2ff' : dv.color || '#c0a6e6';
        ctx.strokeStyle = M02.INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 9, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        M02.drawSparkle(ctx, 0, 0, 8, 0.9);
      } else if (dv.kind === 'carryBall' && dv.ball) {
        dv.ball.draw(ctx, 0, 0, this.time, {
          scale: 0.96,
          sunAngle: this.weather.sunAngle,
          shadowAlpha: 0.16,
        });
      }

      ctx.restore();
    }
  }

  M02.World = World;
})();

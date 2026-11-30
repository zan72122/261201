(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});
  const PALETTES = JellySea.PALETTES;
  const JellyCreature = JellySea.JellyCreature;
  const createMergedJelly = JellySea.createMergedJelly;
  const RibbonFish = JellySea.RibbonFish;
  const SeaBunny = JellySea.SeaBunny;
  const WhaleVisitor = JellySea.WhaleVisitor;
  const JellyDroplet = JellySea.JellyDroplet;
  const Bubble = JellySea.Bubble;
  const FloraPatch = JellySea.FloraPatch;
  const ElderReefMound = JellySea.ElderReefMound;
  const FluidField = JellySea.FluidField;
  const SeaRenderer = JellySea.SeaRenderer;
  const SoundEngine = JellySea.SoundEngine;

  class JellySeaWorld {
    constructor(canvas) {
      this.canvas = canvas;
      this.width = window.innerWidth || 1024;
      this.height = window.innerHeight || 768;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.audio = new SoundEngine();
      this.fluid = new FluidField(this.width, this.height);
      this.renderer = new SeaRenderer(canvas);
      this.renderer.resize(this.width, this.height, this.dpr);

      this.time = 0;
      this.frameCount = 0;
      this.lastTimestamp = 0;

      // World state & accumulation progression
      this.gardenEnergy = 0;
      this.gardenStage = 0; // 0 -> 4 as child plays and nourishes the jelly sea!
      this.mergeTotal = 0;
      this.splitTotal = 0;
      this.eventTimer = 14;
      this.nextEventIdx = 0;

      // Entities
      this.jellies = [];
      this.distantJellies = [];
      this.fish = [];
      this.bunnies = [];
      this.droplets = [];
      this.bubbles = [];
      this.sparkles = [];
      this.flora = [];
      this.reef = new ElderReefMound();
      this.whale = new WhaleVisitor(this.width, this.height);

      // Active pointer states (multi-touch ready)
      this.pointers = new Map();
      this.dragFlowEnergy = 0;

      this._initWorld();
      this._bindEvents();
      this._exposeDebug();
    }

    _scaleFactor() {
      return Math.max(0.72, Math.min(1.28, Math.min(this.width, this.height) / 740));
    }

    getSeabedY(x) {
      const nx = x / Math.max(1, this.width);
      const valley = Math.sin(nx * Math.PI) * 0.04;
      const rightRise = Math.pow(Math.max(0, nx - 0.5), 1.8) * 0.14;
      const leftRise = Math.pow(Math.max(0, 0.35 - nx), 1.8) * 0.12;
      return (0.81 + valley - rightRise - leftRise) * this.height;
    }

    _initWorld() {
      const W = this.width;
      const H = this.height;
      const sc = this._scaleFactor();

      // Start slightly "unfinished" (modest sizes & density) so playing blossoms it toward assets/m07.jpg!
      const starters = [
        { nx: 0.15, ny: 0.27, tier: 2, pal: 0 }, // Rose-pink top-left
        { nx: 0.27, ny: 0.44, tier: 2, pal: 0 }, // Rose-pink mid-left
        { nx: 0.42, ny: 0.32, tier: 1, pal: 2 }, // Sky-blue under sunbeams
        { nx: 0.20, ny: 0.62, tier: 2, pal: 1 }, // Seafoam-mint left
        { nx: 0.52, ny: 0.56, tier: 1, pal: 3 }, // Lavender center
        { nx: 0.87, ny: 0.24, tier: 2, pal: 4 }, // Butter-gold top-right
        { nx: 0.88, ny: 0.56, tier: 1, pal: 5 }, // Peach mid-right
        { nx: 0.17, ny: 0.76, tier: 2, pal: 0 }, // Foreground rose-pink bottom-left
        { nx: 0.86, ny: 0.77, tier: 2, pal: 1 }  // Foreground mint bottom-right
      ];

      for (let i = 0; i < starters.length; i++) {
        const s = starters[i];
        this.jellies.push(new JellyCreature({
          x: W * s.nx,
          y: H * s.ny,
          tier: s.tier,
          scale: sc,
          color: PALETTES[s.pal],
          homeYNorm: s.ny,
          mergeCooldown: 0.8
        }));
      }

      // Soft faraway background jellies for atmospheric depth
      const farDefs = [
        { nx: 0.22, ny: 0.22, r: 12, hue: 348, alpha: 0.48 },
        { nx: 0.28, ny: 0.28, r: 10, hue: 205, alpha: 0.42 },
        { nx: 0.55, ny: 0.25, r: 14, hue: 344, alpha: 0.46 },
        { nx: 0.64, ny: 0.24, r: 15, hue: 152, alpha: 0.44 },
        { nx: 0.34, ny: 0.38, r: 9,  hue: 196, alpha: 0.36 }
      ];
      for (let i = 0; i < farDefs.length; i++) {
        this.distantJellies.push(Object.assign({ phase: i * 1.3 }, farDefs[i]));
      }

      // Permanent Ocean Residents: Schooling Pastel Ribbon Fish
      for (let i = 0; i < 6; i++) {
        this.fish.push(new RibbonFish(
          W * (0.28 + i * 0.08),
          H * (0.42 + (i % 3) * 0.11),
          PALETTES[i % PALETTES.length],
          i
        ));
      }

      // Permanent Ocean Residents: Two adorable Pastel Sea-Bunnies (Dumbo Octopuses)
      this.bunnies.push(new SeaBunny(0.24, 0.77, PALETTES[3])); // Lavender sea-bunny on left ridge
      this.bunnies.push(new SeaBunny(0.66, 0.79, PALETTES[4])); // Butter-gold sea-bunny near right coral

      // Initial Flora (starts modest, grows lush and sprouts new patches as player nourishes seabed!)
      const floraDefs = [
        { nx: 0.04, ny: 0.56, kind: 'kelp',  hue: 108, sat: 36, light: 74, height: 0.22, growth: 0.62, branches: 3 },
        { nx: 0.13, ny: 0.63, kind: 'kelp',  hue: 124, sat: 34, light: 76, height: 0.16, growth: 0.48, branches: 3 },
        { nx: 0.65, ny: 0.87, kind: 'kelp',  hue: 118, sat: 36, light: 76, height: 0.14, growth: 0.46, branches: 3 },
        { nx: 0.79, ny: 0.84, kind: 'coral', hue: 18,  sat: 54, light: 80, height: 0.15, growth: 0.50, branches: 3 },
        { nx: 0.96, ny: 0.72, kind: 'coral', hue: 38,  sat: 58, light: 79, height: 0.21, growth: 0.58, branches: 3 },
        { nx: 0.96, ny: 0.46, kind: 'coral', hue: 350, sat: 46, light: 81, height: 0.11, growth: 0.42, branches: 2 }
      ];
      for (let i = 0; i < floraDefs.length; i++) {
        this.flora.push(new FloraPatch(Object.assign({ chimeIdx: i }, floraDefs[i])));
      }

      // Ambient shimmering plankton & four-point star glints (rich fairy-tale sparkle density)
      for (let i = 0; i < 96; i++) {
        this.sparkles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          size: 2.6 + Math.random() * 6.4,
          hue: i % 3 === 0 ? 46 : (i % 3 === 1 ? 196 : 340),
          alpha: 0.56 + Math.random() * 0.42,
          speed: 1.4 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          isStar: i % 2 === 0,
          temporary: false,
          life: 0,
          maxLife: 1
        });
      }

      // A few initial gentle rising bubbles
      for (let i = 0; i < 8; i++) {
        this.spawnBubble(Math.random() * W, H * (0.3 + Math.random() * 0.6), 4 + Math.random() * 6);
      }
    }

    spawnBubble(x, y, r, color) {
      if (this.bubbles.length > 70) this.bubbles.shift();
      this.bubbles.push(new Bubble(x, y, r, color));
    }

    spawnDroplet(x, y, vx, vy, color, r) {
      if (this.droplets.length > 85) this.droplets.shift();
      this.droplets.push(new JellyDroplet(x, y, vx, vy, color, r));
    }

    spawnSparkle(x, y, hue) {
      if (this.sparkles.length > 150) {
        // Remove oldest temporary sparkle
        for (let i = 0; i < this.sparkles.length; i++) {
          if (this.sparkles[i].temporary) {
            this.sparkles.splice(i, 1);
            break;
          }
        }
      }
      this.sparkles.push({
        x: x,
        y: y,
        size: 4 + Math.random() * 6,
        hue: hue || 46,
        alpha: 0.92,
        speed: 3.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        isStar: true,
        temporary: true,
        life: 0,
        maxLife: 1.6 + Math.random() * 1.4
      });
    }

    spawnSparkleBurst(x, y, color, count) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const d = 10 + Math.random() * 34;
        this.spawnSparkle(x + Math.cos(a) * d, y + Math.sin(a) * d, color ? color.h : 46);
      }
    }

    nourishGarden(x, y, color, amount) {
      this.gardenEnergy += amount || 1;
      this.reef.absorbColor(color, 0.018 * (amount || 1));

      // Nearby flora grows lusher!
      for (let i = 0; i < this.flora.length; i++) {
        const fl = this.flora[i];
        const dist = Math.hypot(fl.nx * this.width - x, fl.ny * this.height - y);
        if (dist < this.width * 0.26) {
          fl.targetGrowth = Math.min(1.22, fl.targetGrowth + 0.055);
          fl.glow = Math.min(1, fl.glow + 0.45);
        }
      }

      // Check accumulation milestones (Stage 0 -> 1 -> 2 -> 3 -> 4)
      const thresholds = [0, 8, 22, 44, 76];
      let newStage = this.gardenStage;
      while (newStage < 4 && this.gardenEnergy >= thresholds[newStage + 1]) {
        newStage++;
      }
      if (newStage > this.gardenStage) {
        this.gardenStage = newStage;
        this._onGardenStageUp(newStage, color);
      }
    }

    _onGardenStageUp(stage, color) {
      this.audio.playBloomChord();
      this.reef.tapPulse(3.2);
      this.reef.targetGrowth = Math.min(1.12, this.reef.targetGrowth + 0.16);

      // Sprout new lush storybook flora & welcome new friendly fish & sparkle density!
      const W = this.width;
      const H = this.height;

      if (stage === 1) {
        this.flora.push(new FloraPatch({ nx: 0.08, ny: 0.86, kind: 'coral', hue: 346, sat: 50, light: 80, height: 0.13, growth: 0.15, branches: 3, chimeIdx: 6 }));
        this.flora[this.flora.length - 1].targetGrowth = 0.88;
        this.fish.push(new RibbonFish(W * 0.45, H * 0.34, PALETTES[4], this.fish.length));
      } else if (stage === 2) {
        this.flora.push(new FloraPatch({ nx: 0.56, ny: 0.89, kind: 'kelp', hue: 146, sat: 42, light: 76, height: 0.15, growth: 0.15, branches: 3, chimeIdx: 7 }));
        this.flora[this.flora.length - 1].targetGrowth = 0.95;
        this.flora.push(new FloraPatch({ nx: 0.90, ny: 0.86, kind: 'coral', hue: 30, sat: 60, light: 80, height: 0.15, growth: 0.15, branches: 4, chimeIdx: 8 }));
        this.flora[this.flora.length - 1].targetGrowth = 0.95;
        this.fish.push(new RibbonFish(W * 0.62, H * 0.40, PALETTES[0], this.fish.length));
      } else if (stage === 3) {
        this.flora.push(new FloraPatch({ nx: 0.34, ny: 0.91, kind: 'coral', hue: 282, sat: 48, light: 82, height: 0.13, growth: 0.15, branches: 3, chimeIdx: 9 }));
        this.flora[this.flora.length - 1].targetGrowth = 1.0;
        for (let i = 0; i < 16; i++) {
          this.sparkles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            size: 3 + Math.random() * 5.5,
            hue: 44,
            alpha: 0.62,
            speed: 1.8 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            isStar: true,
            temporary: false,
            life: 0,
            maxLife: 1
          });
        }
      } else if (stage === 4) {
        // Enchanted Sea Bloom: add radiant crystal baby jelly & celebratory fish!
        this.fish.push(new RibbonFish(W * 0.36, H * 0.28, PALETTES[2], this.fish.length));
        this._spawnBabyFromCanopy(PALETTES[4], 'starAntlers');
      }

      // Celebratory golden sparkle wave across the reef
      this.spawnSparkleBurst(W * 0.72, H * 0.46, color || PALETTES[4], 14);
    }

    _spawnBabyFromCanopy(palette, ornament) {
      if (this.jellies.length >= 16) return;
      const W = this.width;
      const H = this.height;
      const pal = palette || PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const x = W * (0.28 + Math.random() * 0.24);
      const y = H * 0.16;
      const j = new JellyCreature({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 35,
        vy: 32 + Math.random() * 20,
        tier: 1,
        scale: this._scaleFactor(),
        color: pal,
        ornament: ornament || 'none',
        emotion: 'happy',
        emotionTimer: 2.2,
        mergeCooldown: 0.8
      });
      this.jellies.push(j);
      this.fluid.addRipple(x, y, pal, 72);
      this.spawnSparkleBurst(x, y, pal, 6);
    }

    // Periodic autonomous world events ("次々と新しいことが起きる")
    _runWorldEvent() {
      const W = this.width;
      const H = this.height;
      const kind = this.nextEventIdx % 3;
      this.nextEventIdx++;

      if (kind === 0) {
        // Event A: Shimmering Coral Pearl-Bubble Updraft!
        const fl = this.flora[Math.floor(Math.random() * this.flora.length)];
        const gx = fl ? fl.nx * W : W * 0.5;
        const gy = fl ? fl.ny * H - 15 : H * 0.82;
        const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        if (fl) fl.poke((Math.random() - 0.5) * 2.2, this);
        this.fluid.addForce(gx, gy - 60, (Math.random() - 0.5) * 40, -180, 150);
        for (let i = 0; i < 12; i++) {
          this.spawnBubble(gx + (Math.random() - 0.5) * 44, gy - i * 12, 5 + Math.random() * 9, pal);
        }
        this.spawnSparkleBurst(gx, gy - 30, pal, 7);
      } else if (kind === 1) {
        // Event B: Fresh pastel baby jelly descends from sunlit surface opening!
        this._spawnBabyFromCanopy();
        this.audio.playBubble(1.1);
      } else {
        // Event C: Elder Reef warm pulse & floating jelly-nectar petals!
        this.reef.tapPulse(2.2);
        const rx = W * 0.72;
        const ry = H * 0.45;
        this.fluid.addRadialPulse(rx, ry, 95, 220);
        const pal = this.reef.tintTop;
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          this.spawnDroplet(rx + Math.cos(a) * 50, ry + Math.sin(a) * 40, Math.cos(a) * 45, -20 + Math.sin(a) * 25, pal, 5.5);
        }
        this.spawnSparkleBurst(rx, ry, pal, 10);
      }
    }

    _handleJellyCollisions(dt) {
      const list = this.jellies;
      const sc = this._scaleFactor();

      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        let nearest = null;
        let nearestDist = 170;

        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          // Track nearby friend for cute eye-looking!
          if (dist < nearestDist) {
            nearestDist = dist;
            nearest = b;
          }

          const touchDist = (a.radius + b.radius) * 0.78;
          if (dist < touchDist) {
            const canMerge = a.mergeCooldown <= 0 && b.mergeCooldown <= 0 && !(a.tier === 5 && b.tier === 5);

            if (canMerge) {
              // Determine collision style for combinatorial evolution!
              const relSpeed = Math.hypot(a.vx - b.vx, a.vy - b.vy);
              const flowMid = this.fluid.sample((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
              const flowSpd = Math.hypot(flowMid.vx, flowMid.vy);
              let collisionType = 'gentle';
              if (Math.abs(a.tier - b.tier) >= 2) {
                collisionType = 'bigSwallow';
              } else if (flowSpd > 95 || Math.abs(a.tilt - b.tilt) > 0.34) {
                collisionType = 'spin';
              } else if (relSpeed > 78) {
                collisionType = 'bounce';
              }

              // Release any active drag smoothly onto merged jelly
              const draggedPtr = a.draggedBy || b.draggedBy;
              const merged = createMergedJelly(a, b, collisionType, sc);
              if (draggedPtr) {
                const ptr = this.pointers.get(draggedPtr);
                if (ptr) {
                  ptr.grabbedJelly = merged;
                  merged.draggedBy = draggedPtr;
                }
              }

              // Replace a & b with merged jelly!
              list.splice(j, 1);
              list.splice(i, 1, merged);
              this.mergeTotal++;

              // Schedule cute surprised -> delighted happy expression transition!
              setTimeout(() => {
                if (this.jellies.indexOf(merged) >= 0 && merged.emotion === 'surprised') {
                  merged.setEmotion('happy', 2.8);
                  this.audio.playEmotion('happy');
                }
              }, 520);

              // Sound, fluid splash, dissolving colored droplets, ripples & sparkles!
              this.audio.playMerge(merged.tier, collisionType);
              this.fluid.addRadialPulse(merged.x, merged.y, 120 + merged.tier * 25, merged.radius * 3.4);
              this.fluid.addRipple(merged.x, merged.y, merged.color, merged.radius * 3.2);
              this.fluid.addDyePlume(merged.x, merged.y, merged.color, merged.radius * 0.9, 0, 8);

              const dropCount = 4 + merged.tier * 2;
              for (let d = 0; d < dropCount; d++) {
                const ang = (d / dropCount) * Math.PI * 2 + Math.random() * 0.5;
                const spd = 45 + Math.random() * 75;
                const dc = merged.colorHistory[d % merged.colorHistory.length];
                this.spawnDroplet(merged.x, merged.y, Math.cos(ang) * spd, Math.sin(ang) * spd - 20, dc, 4.5 + Math.random() * 3.5);
              }
              this.spawnSparkleBurst(merged.x, merged.y, merged.color, 8 + merged.tier * 3);
              this.nourishGarden(merged.x, merged.y, merged.color, 1.5 + merged.tier * 0.8);

              // Nearby fish & sea-bunnies celebrate big merges!
              if (merged.tier >= 3) {
                for (let f = 0; f < this.fish.length; f++) {
                  this.fish[f].mood = 'celebrate';
                  this.fish[f].moodTimer = 4.5;
                  this.fish[f].celebrateTarget = merged;
                }
                for (let bn = 0; bn < this.bunnies.length; bn++) {
                  this.bunnies[bn].emotion = 'happy';
                  this.bunnies[bn].emotionTimer = 3.2;
                  this.bunnies[bn].hop = 1;
                }
              }
              return; // One merge per frame for ultra-clean feel
            } else if (dist > 0.5) {
              // Soft elastic jelly bounce apart (e.g. just split or two giant Tier 5 Elders bumping!)
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = touchDist - dist;
              const push = overlap * 0.45;
              a.x -= nx * push;
              a.y -= ny * push;
              b.x += nx * push;
              b.y += ny * push;
              const bounce = 55;
              a.vx -= nx * bounce * dt * 8;
              a.vy -= ny * bounce * dt * 8;
              b.vx += nx * bounce * dt * 8;
              b.vy += ny * bounce * dt * 8;
              if (a.tier === 5 && b.tier === 5 && a.emotion !== 'happy') {
                // Two Sea Elders sing harmoniously when greeting each other!
                a.setEmotion('happy', 2.4);
                b.setEmotion('happy', 2.4);
                this.audio.playBloomChord();
                this.spawnSparkleBurst((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, a.color, 10);
              }
            }
          }
        }

        // Cute curious eye-tracking when approaching another jelly
        if (nearest && !a.draggedBy) {
          const d = Math.hypot(nearest.x - a.x, nearest.y - a.y) || 1;
          a.lookX += ((nearest.x - a.x) / d - a.lookX) * Math.min(1, dt * 6);
          a.lookY += ((nearest.y - a.y) / d - a.lookY) * Math.min(1, dt * 6);
          if (d < (a.radius + nearest.radius) * 1.45 && a.emotion === 'calm' && a.mergeCooldown <= 0) {
            a.emotion = 'curious';
            a.emotionTimer = 0.45;
          }
        } else if (!a.draggedBy) {
          a.lookX *= Math.exp(-3 * dt);
          a.lookY *= Math.exp(-3 * dt);
        }
      }
    }

    splitJelly(j) {
      if (j.tier < 2 || this.jellies.length >= 18) return false;
      const idx = this.jellies.indexOf(j);
      if (idx < 0) return false;

      const sc = this._scaleFactor();
      const childTier = Math.max(1, j.tier - 1);
      const sepAngle = (Math.random() - 0.5) * 0.9; // mostly left-right pop!
      const dx = Math.cos(sepAngle);
      const dy = Math.sin(sepAngle);

      // Both split children inherit the mixed blended color (with delicate pastel light/hue sibling nuance)
      const c1 = { h: (j.color.h - 9 + 360) % 360, s: j.color.s, l: Math.min(86, j.color.l + 2) };
      const c2 = { h: (j.color.h + 9) % 360, s: j.color.s, l: Math.max(74, j.color.l - 2) };
      const hist1 = [c1].concat(j.colorHistory.slice(0, 4));
      const hist2 = [c2].concat(j.colorHistory.slice(0, 4));

      const left = new JellyCreature({
        x: j.x - dx * j.radius * 0.55,
        y: j.y - dy * j.radius * 0.55,
        vx: j.vx - dx * 125,
        vy: j.vy - dy * 110 - 55,
        tier: childTier,
        scale: sc,
        color: c1,
        colorHistory: hist1,
        ornament: j.ornament,
        pattern: j.pattern,
        tentacleStyle: j.tentacleStyle,
        mergeCount: Math.max(0, j.mergeCount - 1),
        emotion: 'dizzy',
        emotionTimer: 1.75,
        mergeCooldown: 1.65
      });

      const right = new JellyCreature({
        x: j.x + dx * j.radius * 0.55,
        y: j.y + dy * j.radius * 0.55,
        vx: j.vx + dx * 125,
        vy: j.vy + dy * 110 - 55,
        tier: childTier,
        scale: sc,
        color: c2,
        colorHistory: hist2,
        ornament: j.ornament,
        pattern: j.pattern,
        tentacleStyle: j.tentacleStyle,
        mergeCount: Math.max(0, j.mergeCount - 1),
        emotion: 'dizzy',
        emotionTimer: 1.75,
        mergeCooldown: 1.65
      });

      left.impulseSquash(-2.2, 0.24);
      right.impulseSquash(-2.2, 0.24);

      this.jellies.splice(idx, 1, left, right);
      this.splitTotal++;

      this.audio.playSplit();
      this.fluid.addRadialPulse(j.x, j.y, 130, j.radius * 3.0);
      this.fluid.addRipple(j.x, j.y, j.color, j.radius * 2.5);
      this.fluid.addDyePlume(j.x, j.y, j.color, j.radius * 0.85, 0, 6);

      // Spray juicy dissolving droplets & rising bubbles!
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
        this.spawnDroplet(j.x, j.y, Math.cos(a) * 85, Math.sin(a) * 70 - 25, i % 2 === 0 ? c1 : c2, 4.5 + Math.random() * 2.5);
        this.spawnBubble(j.x + Math.cos(a) * 14, j.y + Math.sin(a) * 14, 4 + Math.random() * 5, j.color);
      }
      this.spawnSparkleBurst(j.x, j.y, j.color, 8);
      return true;
    }

    _hitTestJelly(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (let i = this.jellies.length - 1; i >= 0; i--) {
        const j = this.jellies[i];
        const d = Math.hypot(x - j.x, y - j.y);
        if (d <= j.radius * 1.28 && d < bestDist) {
          best = j;
          bestDist = d;
        }
      }
      return best;
    }

    _onTap(x, y, grabbedJelly) {
      const now = performance.now();

      // 1. Tapped a Jelly Creature!
      if (grabbedJelly && this.jellies.indexOf(grabbedJelly) >= 0) {
        const j = grabbedJelly;
        const quickDouble = (now - j.lastTapTime) < 680;
        const alreadyEnergetic = Math.hypot(j.vx, j.vy) > 95 || j.wobbleAmp > 0.16;
        j.lastTapTime = now;
        j.pokeCount++;
        j.pokeResetTimer = 3.0;

        // Tier 2+ jellies split cleanly on double-tap OR strong energized tap!
        if (j.tier >= 2 && (quickDouble || alreadyEnergetic)) {
          if (this.splitJelly(j)) return;
        }

        // Otherwise juicy elastic bounce + expressive emotion!
        const dx = j.x - x;
        const dy = j.y - y;
        const d = Math.hypot(dx, dy) || 1;
        j.vx += (dx / d) * 65 + (Math.random() - 0.5) * 45;
        j.vy -= 145 + (5 - j.tier) * 14;
        j.impulseSquash(2.6, 0.22);
        this.audio.playJellyBoing(j.tier, 0.9);
        this.fluid.addRadialPulse(j.x, j.y, 85, j.radius * 2.5);

        // Varied character emotions (not just happy!):
        // Poking a small jelly repeatedly makes it adorably pouty & puff a grumpy bubble!
        if (j.tier === 1 && j.pokeCount >= 3) {
          j.setEmotion('pouty', 2.4);
          j.pokeCount = 0;
          this.audio.playEmotion('pouty');
          this.spawnBubble(j.x + j.radius * 0.4, j.y - j.radius * 0.4, 8.5, j.color);
        } else if (j.emotion === 'sleepy') {
          j.setEmotion('surprised', 1.6);
          this.audio.playEmotion('surprised');
        } else {
          j.setEmotion(Math.random() < 0.35 ? 'surprised' : 'happy', 2.1);
          this.audio.playEmotion('happy');
        }

        // Shed dissolving jelly droplets & bubbles!
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2;
          this.spawnDroplet(j.x, j.y, Math.cos(a) * 55, Math.sin(a) * 45 - 20, j.color, 4 + Math.random() * 2.5);
          this.spawnBubble(j.x + (Math.random() - 0.5) * j.radius, j.y, 4 + Math.random() * 5, j.color);
        }
        return;
      }

      // 2. Tapped a Sea-Bunny resident!
      for (let i = 0; i < this.bunnies.length; i++) {
        const b = this.bunnies[i];
        if (Math.hypot(x - b.x, y - b.y) < 34) {
          b.emotion = Math.random() < 0.4 ? 'shy' : 'happy';
          b.emotionTimer = 2.4;
          b.hop = 1;
          this.audio.playEmotion(b.emotion);
          this.spawnSparkleBurst(b.x, b.y - 12, b.earColor, 6);
          this.spawnBubble(b.x, b.y - 16, 6, b.color);
          return;
        }
      }

      // 3. Tapped a Ribbon Fish! (playfully darts shyly behind nearest seaweed!)
      for (let i = 0; i < this.fish.length; i++) {
        const f = this.fish[i];
        if (Math.hypot(x - f.x, y - f.y) < 28) {
          f.mood = 'shy';
          f.moodTimer = 2.6;
          // Find nearest flora to peek behind
          let nearFl = this.flora[0];
          let bestD = Infinity;
          for (let k = 0; k < this.flora.length; k++) {
            const fx = this.flora[k].nx * this.width;
            const fy = this.flora[k].ny * this.height - 25;
            const d = Math.hypot(fx - f.x, fy - f.y);
            if (d < bestD) { bestD = d; nearFl = { x: fx, y: fy }; }
          }
          f.hideTarget = nearFl;
          this.audio.playEmotion('shy');
          this.spawnBubble(f.x, f.y, 5, f.color);
          return;
        }
      }

      // 4. Tapped Flora (Seaweed / Coral)!
      for (let i = 0; i < this.flora.length; i++) {
        const fl = this.flora[i];
        const fx = fl.nx * this.width;
        const fy = fl.ny * this.height;
        const fh = fl.baseHeight * this.height * fl.growth;
        if (Math.abs(x - fx) < 42 && y <= fy + 16 && y >= fy - fh - 20) {
          fl.poke((x < fx ? 1 : -1) * 2.6, this);
          const col = { h: fl.hue, s: fl.sat + 15, l: fl.light + 6 };
          this.spawnSparkleBurst(x, y, col, 6);
          for (let k = 0; k < 3; k++) {
            this.spawnBubble(x + (Math.random() - 0.5) * 24, y - k * 8, 4 + Math.random() * 5, col);
          }
          this.spawnDroplet(x, y, (Math.random() - 0.5) * 40, -55, col, 5);
          // Occasionally sprout a fresh baby jelly pearl if sea has room!
          if (this.jellies.length < 11 && Math.random() < 0.45) {
            this.jellies.push(new JellyCreature({
              x: fx,
              y: fy - fh * 0.7,
              vx: (Math.random() - 0.5) * 40,
              vy: -75,
              tier: 1,
              scale: this._scaleFactor(),
              color: PALETTES[Math.floor(Math.random() * PALETTES.length)],
              emotion: 'happy',
              emotionTimer: 2.0
            }));
          }
          return;
        }
      }

      // 5. Tapped the Giant Right-Side Elder Jelly Reef Mound!
      const reefX = this.width * 0.72;
      const reefY = this.height * 0.48;
      if (Math.hypot((x - reefX) / 1.15, y - reefY) < Math.min(this.width, this.height) * 0.21) {
        this.reef.tapPulse(3.2);
        this.audio.playJellyBoing(5, 0.9);
        this.fluid.addRadialPulse(x, y, 130, 210);
        this.fluid.addRipple(x, y, this.reef.tintTop, 135);
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          this.spawnDroplet(x, y, Math.cos(a) * 60, Math.sin(a) * 45 - 30, this.reef.tintTop, 5);
          this.spawnBubble(x + Math.cos(a) * 24, y + Math.sin(a) * 18, 5 + Math.random() * 6, this.reef.tintLeft);
        }
        this.spawnSparkleBurst(x, y, this.reef.tintTop, 10);
        if (this.jellies.length < 10) {
          this._spawnBabyFromCanopy(this.reef.tintTop);
        }
        return;
      }

      // 6. Tapped Open Water -> Buoyant iridescent bubble cluster + ripple + soft upward flow!
      const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      this.audio.playBubble(0.95 + Math.random() * 0.3);
      this.fluid.addRipple(x, y, pal, 84);
      this.fluid.addRadialPulse(x, y, 70, 120);
      const count = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.spawnBubble(
          x + (Math.random() - 0.5) * 28,
          y + (Math.random() - 0.5) * 18,
          4 + Math.random() * 7.5,
          pal
        );
      }
      this.spawnSparkleBurst(x, y, pal, 4);
    }

    _bindEvents() {
      const canvas = this.canvas;

      const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
      };

      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        const pos = getPos(e);
        const hitJelly = this._hitTestJelly(pos.x, pos.y);
        if (hitJelly && !hitJelly.draggedBy) {
          hitJelly.draggedBy = e.pointerId;
          hitJelly.impulseSquash(1.2, 0.12);
        }
        this.pointers.set(e.pointerId, {
          id: e.pointerId,
          startX: pos.x,
          startY: pos.y,
          x: pos.x,
          y: pos.y,
          prevX: pos.x,
          prevY: pos.y,
          vx: 0,
          vy: 0,
          movedDist: 0,
          angleAccum: 0,
          prevAngle: null,
          grabbedJelly: hitJelly && hitJelly.draggedBy === e.pointerId ? hitJelly : null,
          startTime: performance.now()
        });
      }, { passive: false });

      canvas.addEventListener('pointermove', (e) => {
        const ptr = this.pointers.get(e.pointerId);
        if (!ptr) return;
        e.preventDefault();
        const pos = getPos(e);
        const dx = pos.x - ptr.x;
        const dy = pos.y - ptr.y;
        const step = Math.hypot(dx, dy);
        if (step < 1) return;

        ptr.prevX = ptr.x;
        ptr.prevY = ptr.y;
        ptr.x = pos.x;
        ptr.y = pos.y;
        ptr.vx = dx * 28;
        ptr.vy = dy * 28;
        ptr.movedDist += step;

        // Track swirl angular curvature to detect circular whirlpool gestures!
        const ang = Math.atan2(dy, dx);
        if (ptr.prevAngle !== null) {
          let da = ang - ptr.prevAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          ptr.angleAccum = ptr.angleAccum * 0.92 + da;
        }
        ptr.prevAngle = ang;

        if (ptr.grabbedJelly && this.jellies.indexOf(ptr.grabbedJelly) >= 0) {
          // Elastic stretch-pull of the jelly creature!
          const j = ptr.grabbedJelly;
          if (ptr.movedDist > 12) {
            const tx = pos.x - j.x;
            const ty = pos.y - j.y;
            j.vx += tx * 0.42;
            j.vy += ty * 0.42;
            j.stretchX = Math.max(-45, Math.min(45, tx * 0.55));
            j.stretchY = Math.max(-45, Math.min(45, ty * 0.55));
            j.lookX = Math.max(-1, Math.min(1, tx / 40));
            j.lookY = Math.max(-1, Math.min(1, ty / 40));
            if (Math.hypot(tx, ty) > 28 && j.emotion !== 'surprised') {
              j.setEmotion('surprised', 0.8);
            }
            this.fluid.addForce(j.x, j.y, dx * 4.5, dy * 4.5, j.radius * 2.2);
            if (Math.random() < 0.25) {
              this.spawnDroplet(j.x, j.y, -dx * 2, -dy * 2, j.color, 3.5);
            }
          }
        } else if (ptr.movedDist > 6) {
          // Open-water drag -> silky luminous current wave + real FluidField velocity!
          const fx = Math.max(-280, Math.min(280, dx * 11));
          const fy = Math.max(-280, Math.min(280, dy * 11));
          this.fluid.addForce(pos.x, pos.y, fx, fy, Math.min(this.width, this.height) * 0.16);
          if (Math.abs(ptr.angleAccum) > 1.35) {
            this.fluid.addSwirl(pos.x, pos.y, Math.sign(ptr.angleAccum) * 115, Math.min(this.width, this.height) * 0.22);
          }
          this.fluid.addWaveRibbonPoint(e.pointerId, pos.x, pos.y, fx, fy, { h: 196 + (pos.x / this.width) * 50 });
          this.dragFlowEnergy = Math.min(1, this.dragFlowEnergy + step * 0.012);

          if (Math.random() < 0.24) {
            this.spawnBubble(pos.x + (Math.random() - 0.5) * 16, pos.y + (Math.random() - 0.5) * 16, 2.5 + Math.random() * 4);
          }
          if (Math.random() < 0.18) {
            this.spawnSparkle(pos.x + (Math.random() - 0.5) * 20, pos.y + (Math.random() - 0.5) * 20, 46);
          }
        }
      }, { passive: false });

      const releasePointer = (e) => {
        const ptr = this.pointers.get(e.pointerId);
        if (!ptr) return;
        const j = ptr.grabbedJelly;
        if (j) {
          j.draggedBy = null;
        }
        this.fluid.closeWaveRibbon(e.pointerId);

        const elapsed = performance.now() - ptr.startTime;
        if (ptr.movedDist < 16 && elapsed < 420) {
          this._onTap(ptr.x, ptr.y, j);
        } else if (j && this.jellies.indexOf(j) >= 0) {
          // Elastic slingshot release!
          j.vx = Math.max(-280, Math.min(280, j.vx + ptr.vx * 0.45));
          j.vy = Math.max(-280, Math.min(280, j.vy + ptr.vy * 0.45));
          j.impulseSquash(-2.0, 0.22);
          j.setEmotion('happy', 1.8);
          this.audio.playJellyBoing(j.tier, 0.75);
        }
        this.pointers.delete(e.pointerId);
      };

      canvas.addEventListener('pointerup', releasePointer);
      canvas.addEventListener('pointercancel', releasePointer);

      window.addEventListener('resize', () => {
        this.width = window.innerWidth || 1024;
        this.height = window.innerHeight || 768;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.fluid.resize(this.width, this.height);
        this.renderer.resize(this.width, this.height, this.dpr);
        const sc = this._scaleFactor();
        for (let i = 0; i < this.jellies.length; i++) {
          this.jellies[i].updateScale(sc);
        }
      });
    }

    step(dt) {
      this.time += dt;
      this.frameCount++;

      // Smooth water swoosh audio feedback
      this.dragFlowEnergy = Math.max(0, this.dragFlowEnergy - dt * 1.4);
      this.audio.setWaterFlow(this.dragFlowEnergy);

      // Step fluid velocity, watercolor dye plumes, ribbons, ripples
      this.fluid.step(dt);

      // Step reef mound & whale visitor
      this.reef.update(dt);
      this.whale.update(dt, this.fluid, this);

      // Step flora
      for (let i = 0; i < this.flora.length; i++) {
        this.flora[i].update(dt, this.fluid, this);
      }

      // Step jelly creatures & check combinatorial merges/bounces
      for (let i = 0; i < this.jellies.length; i++) {
        this.jellies[i].update(dt, this.fluid, this);
      }
      this._handleJellyCollisions(dt);

      // Step ocean residents
      for (let i = 0; i < this.fish.length; i++) {
        this.fish[i].update(dt, this.fluid, this);
      }
      for (let i = 0; i < this.bunnies.length; i++) {
        this.bunnies[i].update(dt, this.fluid, this);
      }

      // Step dissolving jelly droplets
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        if (!this.droplets[i].update(dt, this.fluid, this)) {
          this.droplets.splice(i, 1);
        }
      }

      // Step buoyant bubbles (and let large bubbles lift nearby baby jellies gently!)
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (!b.update(dt, this.fluid, this)) {
          this.bubbles.splice(i, 1);
          continue;
        }
        if (b.r > 6) {
          for (let j = 0; j < this.jellies.length; j++) {
            const jl = this.jellies[j];
            if (Math.hypot(jl.x - b.x, jl.y - b.y) < jl.radius + b.r) {
              jl.vy -= 18 * dt;
            }
          }
        }
      }

      // Ambient slow rising bubbles so world always breathes
      if (Math.random() < dt * 1.35 && this.bubbles.length < 32) {
        this.spawnBubble(
          this.width * (0.08 + Math.random() * 0.84),
          this.height * (0.78 + Math.random() * 0.16),
          3 + Math.random() * 5.5
        );
      }

      // Step sparkles & drifting plankton
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        const f = this.fluid.sample(sp.x, sp.y);
        sp.x += f.vx * 0.16 * dt;
        sp.y += (f.vy * 0.14 - 4) * dt;
        if (sp.temporary) {
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            this.sparkles.splice(i, 1);
          }
        } else {
          if (sp.x < -10) sp.x = this.width + 10;
          if (sp.x > this.width + 10) sp.x = -10;
          if (sp.y < -10) sp.y = this.height + 10;
          if (sp.y > this.height + 10) sp.y = -10;
        }
      }

      // Autonomous world events every ~16-24s so new things keep happening!
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        this.eventTimer = 16 + Math.random() * 8;
        this._runWorldEvent();
      }

      // Keep the jelly sea gracefully populated when multiple merges reduce count
      if (this.jellies.length < 7 && Math.random() < dt * 0.35) {
        this._spawnBabyFromCanopy();
      }
    }

    _loop(ts) {
      if (!this.lastTimestamp) this.lastTimestamp = ts;
      const rawDt = (ts - this.lastTimestamp) / 1000;
      this.lastTimestamp = ts;
      // Clamp dt safely so tab-switches never explode springs
      const dt = Math.max(0.001, Math.min(0.05, rawDt));

      this.step(dt);
      this.renderer.render(this);

      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }

    start() {
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _exposeDebug() {
      const self = this;
      window.__JELLY_SEA_DEBUG__ = {
        getState: function () {
          return {
            time: Number(self.time.toFixed(2)),
            frameCount: self.frameCount,
            width: self.width,
            height: self.height,
            jellyCount: self.jellies.length,
            jellies: self.jellies.map(function (j) {
              return {
                id: j.id,
                x: Math.round(j.x),
                y: Math.round(j.y),
                tier: j.tier,
                radius: Math.round(j.radius),
                hue: Math.round(j.color.h),
                historyLen: j.colorHistory.length,
                ornament: j.ornament,
                pattern: j.pattern,
                tentacleStyle: j.tentacleStyle,
                emotion: j.emotion
              };
            }),
            fishCount: self.fish.length,
            bunnyCount: self.bunnies.length,
            dropletCount: self.droplets.length,
            bubbleCount: self.bubbles.length,
            dyePlumeCount: self.fluid.dyePlumes.length,
            seabedStainCount: self.fluid.seabedStains.length,
            floraCount: self.flora.length,
            gardenEnergy: Number(self.gardenEnergy.toFixed(2)),
            gardenStage: self.gardenStage,
            reefGrowth: Number(self.reef.growth.toFixed(3)),
            mergeTotal: self.mergeTotal,
            splitTotal: self.splitTotal,
            whaleActive: self.whale.active
          };
        }
      };
    }
  }

  window.addEventListener('DOMContentLoaded', function () {
    const canvas = document.getElementById('sea-canvas');
    if (!canvas) return;
    const world = new JellySeaWorld(canvas);
    world.start();
  });
})();

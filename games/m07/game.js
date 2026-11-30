(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});
  const PALETTES = JellySea.PALETTES;
  const ZONE_PROFILES = JellySea.ZONE_PROFILES;
  const mixColors = JellySea.mixColors;
  const JellyCreature = JellySea.JellyCreature;
  const createMergedJelly = JellySea.createMergedJelly;
  const RibbonFish = JellySea.RibbonFish;
  const SeaBunny = JellySea.SeaBunny;
  const SeaSprite = JellySea.SeaSprite;
  const WhaleVisitor = JellySea.WhaleVisitor;
  const JellyDroplet = JellySea.JellyDroplet;
  const Bubble = JellySea.Bubble;
  const FloraPatch = JellySea.FloraPatch;
  const FluidField = JellySea.FluidField;
  const SeaRenderer = JellySea.SeaRenderer;
  const SoundEngine = JellySea.SoundEngine;

  const MAX_JELLIES = 28;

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

      // World accumulation, location-order branching & persistent sea palette tint
      this.gardenEnergy = 0;
      this.gardenStage = 0;
      this.mergeTotal = 0;
      this.splitTotal = 0;
      this.awakenTotal = 0;
      this.touchSequence = [];
      this.sequenceBranches = [];
      this.seaTint = {
        hue: 204,
        strength: 0,
        dominantZone: 'sun',
        zoneCounts: { sun: 0, kelp: 0, reef: 0, deep: 0 }
      };

      this.eventTimer = 18;
      this.nextEventIdx = 0;

      // Entities (ALL visible jellyfish — including the 3 giant right-side Elders — are real interactive JellyCreatures!)
      this.jellies = [];
      this.distantJellies = [];
      this.fish = [];
      this.bunnies = [];
      this.sprites = [];
      this.droplets = [];
      this.bubbles = [];
      this.sparkles = [];
      this.flora = [];
      this.whale = new WhaleVisitor(this.width, this.height);

      this.pointers = new Map();
      this.dragFlowEnergy = 0;

      this._initWorld();
      this._bindEvents();
      this._exposeDebug();
    }

    _scaleFactor() {
      return Math.max(0.72, Math.min(1.28, Math.min(this.width, this.height) / 740));
    }

    getZoneAt(x, y) {
      const nx = x / Math.max(1, this.width);
      const ny = y / Math.max(1, this.height);
      if (ny < 0.34) return 'sun';
      if (nx < 0.38) return 'kelp';
      if (nx > 0.62) return 'reef';
      return 'deep';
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

      // 3 Giant Right-Side Elder Jellies (matching assets/m07.jpg's iconic reef cluster — ALL 100% interactive!)
      const elders = [
        { nx: 0.62, ny: 0.45, tier: 4, pal: 0 }, // Giant Rose-Pink Elder
        { nx: 0.75, ny: 0.35, tier: 5, pal: 2 }, // Monumental Mint-Aqua Crown Elder
        { nx: 0.69, ny: 0.57, tier: 4, pal: 3 }  // Lower Sky-Blue Elder
      ];
      for (let i = 0; i < elders.length; i++) {
        const e = elders[i];
        this.jellies.push(new JellyCreature({
          x: W * e.nx,
          y: H * e.ny,
          tier: e.tier,
          isElder: true,
          scale: sc,
          awakened: 0,
          color: PALETTES[e.pal],
          homeXNorm: e.nx,
          homeYNorm: e.ny,
          mergeCooldown: 0.6
        }));
      }

      // 6 Swimming Starter Jellies (calm untouched pale pastel — every tap immediately transforms them!)
      const starters = [
        { nx: 0.15, ny: 0.28, tier: 2, pal: 0 }, // Rose-Pink top-left
        { nx: 0.29, ny: 0.45, tier: 1, pal: 3 }, // Sky-Blue mid-left
        { nx: 0.44, ny: 0.31, tier: 2, pal: 4 }, // Lavender under sunbeams
        { nx: 0.21, ny: 0.66, tier: 1, pal: 2 }, // Seafoam-Mint lower-left
        { nx: 0.51, ny: 0.57, tier: 1, pal: 5 }, // Coral-Peach center
        { nx: 0.89, ny: 0.27, tier: 2, pal: 1 }  // Lemon-Gold top-right
      ];

      for (let i = 0; i < starters.length; i++) {
        const s = starters[i];
        this.jellies.push(new JellyCreature({
          x: W * s.nx,
          y: H * s.ny,
          tier: s.tier,
          isElder: false,
          scale: sc,
          awakened: 0,
          color: PALETTES[s.pal],
          homeXNorm: s.nx,
          homeYNorm: s.ny,
          mergeCooldown: 0.6
        }));
      }

      const farDefs = [
        { nx: 0.22, ny: 0.21, r: 10, hue: 344, alpha: 0.38 },
        { nx: 0.32, ny: 0.26, r: 9,  hue: 204, alpha: 0.34 },
        { nx: 0.56, ny: 0.24, r: 11, hue: 344, alpha: 0.36 }
      ];
      for (let i = 0; i < farDefs.length; i++) {
        this.distantJellies.push(Object.assign({ phase: i * 1.3 }, farDefs[i]));
      }

      for (let i = 0; i < 4; i++) {
        this.fish.push(new RibbonFish(
          W * (0.28 + i * 0.11),
          H * (0.42 + (i % 2) * 0.12),
          PALETTES[i % PALETTES.length],
          i
        ));
      }

      this.bunnies.push(new SeaBunny(0.24, 0.77, PALETTES[4]));

      const floraDefs = [
        { nx: 0.04, ny: 0.56, kind: 'kelp',  hue: 108, sat: 36, light: 74, height: 0.21, growth: 0.56, branches: 3 },
        { nx: 0.13, ny: 0.63, kind: 'kelp',  hue: 124, sat: 34, light: 76, height: 0.15, growth: 0.44, branches: 3 },
        { nx: 0.65, ny: 0.87, kind: 'kelp',  hue: 118, sat: 36, light: 76, height: 0.13, growth: 0.42, branches: 3 },
        { nx: 0.79, ny: 0.84, kind: 'coral', hue: 18,  sat: 54, light: 80, height: 0.14, growth: 0.46, branches: 3 },
        { nx: 0.96, ny: 0.72, kind: 'coral', hue: 38,  sat: 58, light: 79, height: 0.19, growth: 0.52, branches: 3 }
      ];
      for (let i = 0; i < floraDefs.length; i++) {
        this.flora.push(new FloraPatch(Object.assign({ chimeIdx: i }, floraDefs[i])));
      }

      for (let i = 0; i < 88; i++) {
        this.sparkles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          size: 2.5 + Math.random() * 6.0,
          hue: i % 3 === 0 ? 46 : (i % 3 === 1 ? 196 : 340),
          alpha: 0.52 + Math.random() * 0.42,
          speed: 1.4 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          isStar: i % 2 === 0,
          temporary: false,
          life: 0,
          maxLife: 1
        });
      }

      for (let i = 0; i < 8; i++) {
        this.spawnBubble(Math.random() * W, H * (0.3 + Math.random() * 0.6), 4 + Math.random() * 6);
      }
    }

    _recordZoneAction(zoneKey, x, y) {
      const profile = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const prevZone = this.touchSequence.length > 0 ? this.touchSequence[this.touchSequence.length - 1] : null;
      this.touchSequence.push(zoneKey);
      if (this.touchSequence.length > 16) this.touchSequence.shift();

      this.seaTint.zoneCounts[zoneKey] = (this.seaTint.zoneCounts[zoneKey] || 0) + 1;
      const prevHue = this.seaTint.hue;
      const dh = ((profile.color.h - prevHue + 540) % 360) - 180;
      const hueBlend = this.seaTint.strength < 0.05 ? 1.0 : 0.45;
      this.seaTint.hue = (prevHue + dh * hueBlend + 360) % 360;
      this.seaTint.strength = Math.min(0.84, this.seaTint.strength + 0.20);
      this.seaTint.dominantZone = zoneKey;

      this.fluid.addSeabedStain(x / Math.max(1, this.width), Math.max(0.68, Math.min(0.92, y / Math.max(1, this.height))), profile.color, 0.11);

      if (prevZone) {
        const pairKey = prevZone + '->' + zoneKey;
        const isNewBranch = this.sequenceBranches.indexOf(pairKey) < 0;
        if (isNewBranch) {
          this.sequenceBranches.push(pairKey);
        }
        const pairColor = mixColors((ZONE_PROFILES[prevZone] || profile).color, profile.color, 0.5);
        this._applyOrderBranchEffect(prevZone, zoneKey, pairColor, x, y, isNewBranch);
      }
    }

    _applyOrderBranchEffect(prevZone, curZone, pairColor, x, y, isNewBranch) {
      const W = this.width;
      const H = this.height;

      if (prevZone === curZone) {
        if (this.flora.length < 13 && (isNewBranch || Math.random() < 0.4)) {
          const fl = new FloraPatch({
            nx: Math.max(0.05, Math.min(0.95, x / W + (Math.random() - 0.5) * 0.08)),
            ny: Math.max(0.74, Math.min(0.91, this.getSeabedY(x) / H + 0.06)),
            kind: curZone === 'kelp' ? 'kelp' : 'coral',
            hue: pairColor.h,
            sat: 64,
            light: 78,
            height: 0.15,
            growth: 0.18,
            branches: 3,
            chimeIdx: this.flora.length
          });
          fl.targetGrowth = 1.02;
          this.flora.push(fl);
        }
        if (this.fish.length < 14 && (isNewBranch || Math.random() < 0.45)) {
          this.fish.push(new RibbonFish(x, y, pairColor, this.fish.length));
        }
        return;
      }

      if ((prevZone === 'sun' && curZone === 'reef') || (prevZone === 'reef' && curZone === 'sun')) {
        if (this.sprites.length < 4 && (isNewBranch || this.sprites.length < 2)) {
          this.sprites.push(new SeaSprite(x, y, 'manta', pairColor));
          this.audio.playBloomChord();
        }
        if (this.fish.length < 14) {
          this.fish.push(new RibbonFish(W * 0.5, H * 0.35, pairColor, this.fish.length));
        }
      } else if ((prevZone === 'kelp' && curZone === 'sun') || (prevZone === 'sun' && curZone === 'kelp')) {
        if (this.sprites.length < 4 && (isNewBranch || this.sprites.length < 2)) {
          this.sprites.push(new SeaSprite(x, y, 'turtle', pairColor));
          this.audio.playBloomChord();
        }
        if (this.flora.length < 13) {
          const fl = new FloraPatch({
            nx: 0.10 + Math.random() * 0.25,
            ny: 0.84,
            kind: 'kelp',
            hue: pairColor.h,
            sat: 54,
            light: 76,
            height: 0.17,
            growth: 0.2,
            branches: 4,
            chimeIdx: this.flora.length
          });
          fl.targetGrowth = 1.06;
          this.flora.push(fl);
        }
      } else if ((prevZone === 'reef' && curZone === 'deep') || (prevZone === 'deep' && curZone === 'reef')) {
        if (this.bunnies.length < 4) {
          const slots = [0.66, 0.46, 0.82];
          const nx = slots[(this.bunnies.length - 1) % slots.length];
          const b = new SeaBunny(nx, 0.79, pairColor);
          b.earColor = ZONE_PROFILES[curZone].color;
          b.emotion = 'happy';
          b.emotionTimer = 3.0;
          b.hop = 1;
          this.bunnies.push(b);
          this.audio.playBloomChord();
        }
      }
    }

    spawnBubble(x, y, r, color) {
      if (this.bubbles.length > 75) this.bubbles.shift();
      this.bubbles.push(new Bubble(x, y, r, color));
    }

    spawnDroplet(x, y, vx, vy, color, r) {
      if (this.droplets.length > 90) this.droplets.shift();
      this.droplets.push(new JellyDroplet(x, y, vx, vy, color, r));
    }

    spawnSparkle(x, y, hue) {
      if (this.sparkles.length > 165) {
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
        size: 4.5 + Math.random() * 6.5,
        hue: hue || 46,
        alpha: 0.94,
        speed: 3.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        isStar: true,
        temporary: true,
        life: 0,
        maxLife: 2.0 + Math.random() * 1.4
      });
    }

    spawnSparkleBurst(x, y, color, count) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const d = 10 + Math.random() * 38;
        this.spawnSparkle(x + Math.cos(a) * d, y + Math.sin(a) * d, color ? color.h : 46);
      }
    }

    nourishGarden(x, y, color, amount) {
      this.gardenEnergy += amount || 1;
      for (let i = 0; i < this.flora.length; i++) {
        const fl = this.flora[i];
        const dist = Math.hypot(fl.nx * this.width - x, fl.ny * this.height - y);
        if (dist < this.width * 0.28) {
          fl.targetGrowth = Math.min(1.25, fl.targetGrowth + 0.065);
          fl.glow = Math.min(1, fl.glow + 0.5);
        }
      }

      const thresholds = [0, 6, 16, 32, 56];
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
      const W = this.width;
      const H = this.height;

      if (stage === 1) {
        const fl = new FloraPatch({ nx: 0.08, ny: 0.86, kind: 'coral', hue: color ? color.h : 346, sat: 56, light: 78, height: 0.14, growth: 0.18, branches: 3, chimeIdx: 6 });
        fl.targetGrowth = 0.94;
        this.flora.push(fl);
        if (this.fish.length < 14) this.fish.push(new RibbonFish(W * 0.45, H * 0.34, color || PALETTES[1], this.fish.length));
      } else if (stage === 2) {
        const fl1 = new FloraPatch({ nx: 0.56, ny: 0.89, kind: 'kelp', hue: 146, sat: 46, light: 76, height: 0.15, growth: 0.18, branches: 3, chimeIdx: 7 });
        fl1.targetGrowth = 0.96;
        const fl2 = new FloraPatch({ nx: 0.90, ny: 0.86, kind: 'coral', hue: 30, sat: 62, light: 78, height: 0.15, growth: 0.18, branches: 4, chimeIdx: 8 });
        fl2.targetGrowth = 0.96;
        this.flora.push(fl1, fl2);
        if (this.bunnies.length < 4) this.bunnies.push(new SeaBunny(0.66, 0.79, PALETTES[1]));
      } else if (stage === 3) {
        const fl = new FloraPatch({ nx: 0.34, ny: 0.91, kind: 'coral', hue: 282, sat: 56, light: 78, height: 0.14, growth: 0.18, branches: 3, chimeIdx: 9 });
        fl.targetGrowth = 1.04;
        this.flora.push(fl);
        for (let i = 0; i < 16; i++) {
          this.sparkles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            size: 3 + Math.random() * 5.5,
            hue: 44,
            alpha: 0.65,
            speed: 1.8 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
            isStar: true,
            temporary: false,
            life: 0,
            maxLife: 1
          });
        }
      } else if (stage === 4) {
        if (this.sprites.length < 4) {
          this.sprites.push(new SeaSprite(W * 0.38, H * 0.28, 'manta', color || PALETTES[1]));
        }
      }

      this.spawnSparkleBurst(W * 0.70, H * 0.45, color || PALETTES[1], 14);
    }

    // Spawn a cute hybrid baby jelly from a parent (combining two colors -> distinct mixed child color!)
    budBabyFromJelly(parent, secondColor, zoneKey) {
      if (this.jellies.length >= MAX_JELLIES) return null;
      const W = this.width;
      const H = this.height;
      const sc = this._scaleFactor();
      const prof = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const partnerCol = secondColor || parent.colorHistory[1] || prof.color;
      const childCol = mixColors(parent.color, partnerCol, 0.5);

      // Pop baby out cleanly beside the parent so BOTH remain visible & parent stays easy to keep tapping!
      const angle = (this.splitTotal * 1.45 + Math.random() * 0.8) % (Math.PI * 2);
      const offsetDist = parent.radius + 32 * sc;
      const bx = Math.max(46, Math.min(W - 46, parent.x + Math.cos(angle) * offsetDist));
      const by = Math.max(H * 0.18, Math.min(H * 0.76, parent.y + Math.sin(angle) * offsetDist * 0.75));

      const baby = new JellyCreature({
        x: bx,
        y: by,
        vx: Math.cos(angle) * 95,
        vy: Math.sin(angle) * 75 - 45,
        tier: 1,
        isElder: false,
        scale: sc,
        awakened: 1,
        tapCount: 1,
        color: childCol,
        colorHistory: [childCol, parent.color, partnerCol],
        ornament: parent.ornament !== 'none' ? parent.ornament : prof.ornament,
        pattern: parent.pattern !== 'dewdrops' ? parent.pattern : prof.pattern,
        tentacleStyle: parent.tentacleStyle !== 'classic' ? parent.tentacleStyle : prof.tentacle,
        emotion: 'dizzy',
        emotionTimer: 1.9,
        mergeCooldown: 2.2
      });
      baby.anchorHere(W, H);
      baby.impulseSquash(-2.2, 0.25);
      this.jellies.push(baby);
      this.splitTotal++;

      this.audio.playSplit();
      this.fluid.addRadialPulse(parent.x, parent.y, 120, parent.radius * 3.0);
      this.fluid.addRipple(bx, by, childCol, 85);
      this.fluid.addDyePlume(bx, by, childCol, 34, Math.cos(angle) * 14, Math.sin(angle) * 14);
      this.spawnSparkleBurst(bx, by, childCol, 10);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        this.spawnDroplet(bx, by, Math.cos(a) * 65, Math.sin(a) * 55 - 20, childCol, 5);
        this.spawnBubble(bx + Math.cos(a) * 12, by + Math.sin(a) * 12, 4.5 + Math.random() * 4, childCol);
      }
      this.nourishGarden(bx, by, childCol, 1.5);
      return baby;
    }

    _runWorldEvent() {
      const W = this.width;
      const H = this.height;
      const kind = this.nextEventIdx % 3;
      this.nextEventIdx++;

      if (kind === 0) {
        const fl = this.flora[Math.floor(Math.random() * this.flora.length)];
        const gx = fl ? fl.nx * W : W * 0.5;
        const gy = fl ? fl.ny * H - 15 : H * 0.82;
        const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        if (fl) fl.poke((Math.random() - 0.5) * 2.2, this);
        this.fluid.addForce(gx, gy - 60, (Math.random() - 0.5) * 40, -170, 150);
        for (let i = 0; i < 12; i++) {
          this.spawnBubble(gx + (Math.random() - 0.5) * 44, gy - i * 12, 5 + Math.random() * 9, pal);
        }
        this.spawnSparkleBurst(gx, gy - 30, pal, 7);
      } else if (kind === 1) {
        this.whale.trigger(W, H);
        this.audio.playWhaleSong();
      } else {
        // Gentle golden sparkle breeze across the sunlit basin
        const rx = W * 0.45;
        const ry = H * 0.35;
        this.fluid.addRadialPulse(rx, ry, 75, 220);
        this.spawnSparkleBurst(rx, ry, PALETTES[1], 12);
      }
    }

    _handleJellyCollisions(dt) {
      const list = this.jellies;
      const sc = this._scaleFactor();

      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        let nearest = null;
        let nearestDist = 175;

        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          if (dist < nearestDist) {
            nearestDist = dist;
            nearest = b;
          }

          const isDraggedPair = (a.draggedBy !== null || b.draggedBy !== null);
          const touchDist = (a.radius + b.radius) * (isDraggedPair ? 0.92 : 0.78);
          if (dist < touchDist) {
            const playerInvolved = isDraggedPair || a.playerTouchedTimer > 0 || b.playerTouchedTimer > 0;
            const canCombine = playerInvolved && a.mergeCooldown <= 0 && b.mergeCooldown <= 0;

            if (canCombine) {
              // Special Case: Dragging/pushing a jelly onto a Giant Elder -> Elder absorbs & blends its FULL color + births 2 hybrid baby jellies!
              if (a.isElder !== b.isElder) {
                const elder = a.isElder ? a : b;
                const visitor = a.isElder ? b : a;
                const blended = mixColors(elder.color, visitor.color, 0.42);
                elder.transformOnTap(this.getZoneAt(elder.x, elder.y), sc, blended);
                elder.setEmotion('surprised', 0.65);
                setTimeout(() => {
                  if (this.jellies.indexOf(elder) >= 0 && elder.emotion === 'surprised') {
                    elder.setEmotion('happy', 2.8);
                  }
                }, 480);
                elder.mergeCooldown = 1.6;
                visitor.mergeCooldown = 1.6;
                visitor.vx = (visitor.x - elder.x) * 2.2;
                visitor.vy = (visitor.y - elder.y) * 2.2 - 50;
                visitor.setEmotion('happy', 2.4);
                this.mergeTotal++;

                this.audio.playMerge(5, 'bigSwallow');
                this.fluid.addRipple(elder.x, elder.y, blended, elder.radius * 2.8);
                this.spawnSparkleBurst(elder.x, elder.y, blended, 14);
                // Birth TWO colorful hybrid baby jellies!
                this.budBabyFromJelly(elder, visitor.color, this.getZoneAt(elder.x, elder.y));
                this.budBabyFromJelly(visitor, elder.color, this.getZoneAt(visitor.x, visitor.y));
                this.nourishGarden(elder.x, elder.y, blended, 3.0);
                return;
              }

              // Two swimming jellies overlapping -> Combinatorial Merge into vivid blended jelly + birth a hybrid baby!
              if (!a.isElder && !b.isElder && !(a.tier === 5 && b.tier === 5)) {
                const relSpeed = Math.hypot(a.vx - b.vx, a.vy - b.vy);
                const flowMid = this.fluid.sample((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
                const flowSpd = Math.hypot(flowMid.vx, flowMid.vy);
                let collisionType = 'gentle';
                if (Math.abs(a.tier - b.tier) >= 2) collisionType = 'bigSwallow';
                else if (flowSpd > 95 || Math.abs(a.tilt - b.tilt) > 0.34) collisionType = 'spin';
                else if (relSpeed > 78) collisionType = 'bounce';

                const draggedPtr = a.draggedBy !== null ? a.draggedBy : b.draggedBy;
                const colA = { h: a.color.h, s: a.color.s, l: a.color.l };
                const colB = { h: b.color.h, s: b.color.s, l: b.color.l };
                const merged = createMergedJelly(a, b, collisionType, sc);
                merged.anchorHere(this.width, this.height);

                if (draggedPtr !== null) {
                  const ptr = this.pointers.get(draggedPtr);
                  if (ptr) {
                    ptr.grabbedJelly = merged;
                    merged.draggedBy = draggedPtr;
                    merged.dragTargetX = ptr.x;
                    merged.dragTargetY = ptr.y;
                  }
                }

                list.splice(j, 1);
                list.splice(i, 1, merged);
                this.mergeTotal++;

                setTimeout(() => {
                  if (this.jellies.indexOf(merged) >= 0 && merged.emotion === 'surprised') {
                    merged.setEmotion('happy', 2.8);
                    this.audio.playEmotion('happy');
                  }
                }, 480);

                this.audio.playMerge(merged.tier, collisionType);
                this.fluid.addRadialPulse(merged.x, merged.y, 130 + merged.tier * 25, merged.radius * 3.5);
                this.fluid.addRipple(merged.x, merged.y, merged.color, merged.radius * 3.4);
                this.fluid.addDyePlume(merged.x, merged.y, merged.color, merged.radius * 1.1, 0, 8);

                // Also pop out a cute hybrid baby jelly of the blended colors so overlapping NEVER feels like you "lost" jellies!
                this.budBabyFromJelly(merged, mixColors(colA, colB, 0.3), this.getZoneAt(merged.x, merged.y));

                const dropCount = 5 + merged.tier * 2;
                for (let d = 0; d < dropCount; d++) {
                  const ang = (d / dropCount) * Math.PI * 2 + Math.random() * 0.5;
                  const spd = 45 + Math.random() * 75;
                  const dc = merged.colorHistory[d % merged.colorHistory.length];
                  this.spawnDroplet(merged.x, merged.y, Math.cos(ang) * spd, Math.sin(ang) * spd - 20, dc, 5 + Math.random() * 3.5);
                }
                this.spawnSparkleBurst(merged.x, merged.y, merged.color, 12 + merged.tier * 2);
                this.nourishGarden(merged.x, merged.y, merged.color, 2.2 + merged.tier * 0.7);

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
                return;
              }
            }

            // Soft elastic bounce apart when not combining
            if (dist > 0.5 && !(a.isElder && b.isElder)) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = touchDist - dist;
              const push = overlap * 0.42;
              if (!a.isElder) { a.x -= nx * push; a.y -= ny * push; }
              if (!b.isElder) { b.x += nx * push; b.y += ny * push; }
              const bounce = 48;
              if (!a.isElder) { a.vx -= nx * bounce * dt * 7; a.vy -= ny * bounce * dt * 7; }
              if (!b.isElder) { b.vx += nx * bounce * dt * 7; b.vy += ny * bounce * dt * 7; }
            }
          }
        }

        if (nearest && a.draggedBy === null) {
          const d = Math.hypot(nearest.x - a.x, nearest.y - a.y) || 1;
          a.lookX += ((nearest.x - a.x) / d - a.lookX) * Math.min(1, dt * 6);
          a.lookY += ((nearest.y - a.y) / d - a.lookY) * Math.min(1, dt * 6);
        } else if (a.draggedBy === null) {
          a.lookX *= Math.exp(-3 * dt);
          a.lookY *= Math.exp(-3 * dt);
        }
      }
    }

    // Generous hitbox covering BOTH the jelly bell dome AND its hanging ribbon tentacles!
    _hitTestJelly(x, y) {
      let best = null;
      let bestScore = Infinity;
      for (let i = this.jellies.length - 1; i >= 0; i--) {
        const j = this.jellies[i];
        // Bell circle hit
        const dBell = Math.hypot(x - j.x, y - j.y);
        const bellR = j.radius * 1.38 + 14;
        // Tentacle region below bell
        const dx = Math.abs(x - j.x);
        const dy = y - j.y;
        const inTentacles = dx <= j.radius * 1.05 + 10 && dy >= 0 && dy <= j.radius * 2.15;

        if (dBell <= bellR || inTentacles) {
          // Prefer swimming front jellies slightly over back Elders when overlapping
          const score = dBell + (j.isElder ? 35 : 0);
          if (score < bestScore) {
            best = j;
            bestScore = score;
          }
        }
      }
      return best;
    }

    // Executed on EVERY tap OR long-press on a JellyCreature — GUARANTEED unmistakable color shift + expressive reaction + split/bud growth!
    _activateJelly(j, x, y, isLongPress) {
      const zoneKey = this.getZoneAt(j.x, j.y);
      const sc = this._scaleFactor();

      this._recordZoneAction(zoneKey, j.x, j.y);

      // 1. GUARANTEED bold full-body color change that persists permanently!
      const oldColor = j.transformOnTap(zoneKey, sc);
      this.awakenTotal++;
      j.playerTouchedTimer = 2.8;
      j.chargeProgress = 0;

      // Gentle bounce (stays near where player tapped so repeated taps hit the SAME jelly easily!)
      if (!j.isElder) {
        j.vx += (Math.random() - 0.5) * 45;
        j.vy -= 68;
        j.anchorHere(this.width, this.height);
      }
      j.impulseSquash(3.0, 0.26);

      // 2. Clear emotional reaction: Surprised ('O') -> Laughing Happy ('^ ◡ ^') -> Permanent Sparkling Smile ('touchedHappy')!
      j.setEmotion('surprised', 0.52);
      this.audio.playJellyBoing(j.tier, 0.92);
      setTimeout(() => {
        if (this.jellies.indexOf(j) >= 0 && j.emotion === 'surprised') {
          j.setEmotion('happy', 2.2);
          this.audio.playEmotion('happy');
        }
      }, 420);

      // Luminous splash, watercolor dye plume, droplets & sparkles
      this.fluid.addRipple(j.x, j.y, j.color, j.radius * 2.8);
      this.fluid.addDyePlume(j.x, j.y, j.color, j.radius * 1.05, 0, 5);
      this.spawnSparkleBurst(j.x, j.y, j.color, 12);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        this.spawnDroplet(j.x, j.y, Math.cos(a) * 65, Math.sin(a) * 50 - 20, j.color, 5 + Math.random() * 2.5);
        this.spawnBubble(j.x + (Math.random() - 0.5) * j.radius, j.y, 4.5 + Math.random() * 4.5, j.color);
      }
      this.nourishGarden(j.x, j.y, j.color, 1.8);

      // 3. Repeated taps (Tap 2, Tap 4, Tap 6... OR Tap 3, 5, 7) OR Long-Press -> SPLITS / BUDS hybrid baby jellies so total jelly count visibly increases!
      if (isLongPress) {
        // Long-press bursts out TWO hybrid color-mixed baby jellies!
        this.budBabyFromJelly(j, oldColor, zoneKey);
        this.budBabyFromJelly(j, ZONE_PROFILES[zoneKey].color, zoneKey);
      } else if (j.tapCount >= 2 && j.tapCount % 2 === 0) {
        // Every 2nd tap (2nd, 4th, 6th...) buds a brand-new hybrid baby jelly combining oldColor + newColor!
        this.budBabyFromJelly(j, oldColor, zoneKey);
      }
    }

    _onTap(x, y, grabbedJelly, isLongPress) {
      const zoneKey = this.getZoneAt(x, y);
      const prof = ZONE_PROFILES[zoneKey];
      const sc = this._scaleFactor();

      // 1. Tapped or long-pressed ANY JellyCreature (including the 3 Giant Elders!)
      if (grabbedJelly && this.jellies.indexOf(grabbedJelly) >= 0) {
        this._activateJelly(grabbedJelly, x, y, isLongPress);
        return;
      }

      // Check once more at release point in case finger landed right on a jelly
      const hitAtRelease = this._hitTestJelly(x, y);
      if (hitAtRelease) {
        this._activateJelly(hitAtRelease, x, y, isLongPress);
        return;
      }

      this._recordZoneAction(zoneKey, x, y);

      // 2. Tapped a Sea-Bunny!
      for (let i = 0; i < this.bunnies.length; i++) {
        const b = this.bunnies[i];
        if (Math.hypot(x - b.x, y - b.y) < 38) {
          b.emotion = Math.random() < 0.35 ? 'shy' : 'happy';
          b.emotionTimer = 2.4;
          b.hop = 1;
          b.earColor = mixColors(b.earColor, prof.color, 0.45);
          this.audio.playEmotion(b.emotion);
          this.spawnSparkleBurst(b.x, b.y - 12, prof.color, 8);
          this.spawnBubble(b.x, b.y - 16, 6.5, prof.color);
          return;
        }
      }

      // 3. Tapped a Ribbon Fish!
      for (let i = 0; i < this.fish.length; i++) {
        const f = this.fish[i];
        if (Math.hypot(x - f.x, y - f.y) < 30) {
          f.mood = 'shy';
          f.moodTimer = 2.6;
          f.color = mixColors(f.color, prof.color, 0.4);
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
          this.spawnBubble(f.x, f.y, 5.5, f.color);
          return;
        }
      }

      // 4. Tapped Flora (Seaweed / Coral) -> blooms & pops out a colorful baby jelly!
      for (let i = 0; i < this.flora.length; i++) {
        const fl = this.flora[i];
        const fx = fl.nx * this.width;
        const fy = fl.ny * this.height;
        const fh = fl.baseHeight * this.height * fl.growth;
        if (Math.abs(x - fx) < 48 && y <= fy + 18 && y >= fy - fh - 22) {
          fl.poke((x < fx ? 1 : -1) * 2.8, this);
          const col = mixColors({ h: fl.hue, s: fl.sat + 24, l: 72 }, prof.color, 0.5);
          this.spawnSparkleBurst(x, y, col, 8);
          this.spawnDroplet(x, y, (Math.random() - 0.5) * 45, -60, col, 5.5);
          if (this.jellies.length < MAX_JELLIES) {
            const baby = new JellyCreature({
              x: fx,
              y: Math.max(this.height * 0.22, fy - fh * 0.8),
              vx: (Math.random() - 0.5) * 45,
              vy: -85,
              tier: 1,
              scale: sc,
              awakened: 1,
              tapCount: 1,
              color: col,
              ornament: prof.ornament,
              pattern: prof.pattern,
              tentacleStyle: prof.tentacle,
              emotion: 'happy',
              emotionTimer: 2.2
            });
            baby.anchorHere(this.width, this.height);
            this.jellies.push(baby);
            this.splitTotal++;
          }
          return;
        }
      }

      // 5. Tapped Open Water -> Buoyant bubble burst, glowing dye stain, AND summons a radiant baby jelly!
      this.audio.playBubble(0.95 + Math.random() * 0.3);
      this.fluid.addRipple(x, y, prof.color, 96);
      this.fluid.addRadialPulse(x, y, 80, 140);
      this.fluid.addDyePlume(x, y, prof.color, 36, 0, 4);
      for (let i = 0; i < 5; i++) {
        this.spawnBubble(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 18, 4.5 + Math.random() * 7.5, prof.color);
      }
      for (let i = 0; i < 3; i++) {
        this.spawnDroplet(x, y, (Math.random() - 0.5) * 60, -25 - Math.random() * 30, prof.color, 5);
      }
      this.spawnSparkleBurst(x, y, prof.color, 7);

      if (this.jellies.length < MAX_JELLIES) {
        const newborn = new JellyCreature({
          x: Math.max(46, Math.min(this.width - 46, x)),
          y: Math.max(this.height * 0.18, Math.min(this.height * 0.78, y)),
          vx: (Math.random() - 0.5) * 30,
          vy: -42,
          tier: 1,
          scale: sc,
          awakened: 1,
          tapCount: 1,
          color: prof.color,
          ornament: prof.ornament,
          pattern: prof.pattern,
          tentacleStyle: prof.tentacle,
          emotion: 'happy',
          emotionTimer: 2.4,
          mergeCooldown: 1.0
        });
        newborn.anchorHere(this.width, this.height);
        this.jellies.push(newborn);
      }
      this.nourishGarden(x, y, prof.color, 1.5);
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
        if (hitJelly && hitJelly.draggedBy === null) {
          hitJelly.draggedBy = e.pointerId;
          hitJelly.dragTargetX = pos.x;
          hitJelly.dragTargetY = pos.y;
          hitJelly.impulseSquash(1.4, 0.14);
        }
        this.pointers.set(e.pointerId, {
          id: e.pointerId,
          startX: pos.x,
          startY: pos.y,
          startZone: this.getZoneAt(pos.x, pos.y),
          x: pos.x,
          y: pos.y,
          vx: 0,
          vy: 0,
          movedDist: 0,
          sweptIds: new Set(),
          angleAccum: 0,
          prevAngle: null,
          grabbedJelly: hitJelly && hitJelly.draggedBy === e.pointerId ? hitJelly : null,
          longPressFired: false,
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

        ptr.x = pos.x;
        ptr.y = pos.y;
        ptr.vx = dx * 28;
        ptr.vy = dy * 28;
        ptr.movedDist += step;

        const curZone = this.getZoneAt(pos.x, pos.y);
        const prof = ZONE_PROFILES[curZone];
        const sc = this._scaleFactor();

        const ang = Math.atan2(dy, dx);
        if (ptr.prevAngle !== null) {
          let da = ang - ptr.prevAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          ptr.angleAccum = ptr.angleAccum * 0.92 + da;
        }
        ptr.prevAngle = ang;

        if (ptr.grabbedJelly && this.jellies.indexOf(ptr.grabbedJelly) >= 0) {
          const j = ptr.grabbedJelly;
          if (ptr.movedDist > 14) {
            j.chargeProgress = 0;
            // Directly carry the jelly smoothly right under the cursor so overlapping another jelly works EVERY TIME!
            j.dragTargetX = pos.x;
            j.dragTargetY = pos.y;
            j.playerTouchedTimer = 3.2;
            if (j.awakened === 0) {
              j.transformOnTap(curZone, sc);
              this.awakenTotal++;
            }
            if (j.emotion !== 'surprised') {
              j.setEmotion('surprised', 0.8);
            }
            this.fluid.addForce(j.x, j.y, dx * 6, dy * 6, j.radius * 2.5);
            this.fluid.addWaveRibbonPoint(e.pointerId, pos.x, pos.y, dx * 8, dy * 8, j.color);
            if (Math.random() < 0.35) {
              this.spawnDroplet(j.x, j.y, -dx * 1.6, -dy * 1.6, j.color, 4.4);
            }
          }
        } else if (ptr.movedDist > 6) {
          // Open-water sweeping drag -> strong wave, sweeps & permanently color-shifts/awakens jellies along path!
          const fx = Math.max(-340, Math.min(340, dx * 14));
          const fy = Math.max(-340, Math.min(340, dy * 14));
          this.fluid.addForce(pos.x, pos.y, fx, fy, Math.min(this.width, this.height) * 0.20);
          if (Math.abs(ptr.angleAccum) > 1.3) {
            this.fluid.addSwirl(pos.x, pos.y, Math.sign(ptr.angleAccum) * 135, Math.min(this.width, this.height) * 0.24);
          }
          this.fluid.addWaveRibbonPoint(e.pointerId, pos.x, pos.y, fx, fy, prof.color);
          this.dragFlowEnergy = Math.min(1, this.dragFlowEnergy + step * 0.014);

          const sweepRadius = Math.min(this.width, this.height) * 0.14;
          for (let i = 0; i < this.jellies.length; i++) {
            const j = this.jellies[i];
            const dist = Math.hypot(j.x - pos.x, j.y - pos.y);
            if (dist < j.radius + sweepRadius) {
              const pull = 1 - dist / (j.radius + sweepRadius);
              if (!j.isElder) {
                j.vx += dx * (6.2 * pull) + (pos.x - j.x) * 0.45 * pull;
                j.vy += dy * (6.2 * pull) + (pos.y - j.y) * 0.45 * pull;
                j.anchorHere(this.width, this.height);
              }
              j.playerTouchedTimer = 3.6;

              if (!ptr.sweptIds.has(j.id)) {
                ptr.sweptIds.add(j.id);
                j.transformOnTap(curZone, sc);
                this.awakenTotal++;
                j.impulseSquash(2.2, 0.22);
                j.setEmotion('surprised', 0.9);
                setTimeout(() => {
                  if (this.jellies.indexOf(j) >= 0 && j.emotion === 'surprised') {
                    j.setEmotion('happy', 2.2);
                  }
                }, 480);
                this.audio.playJellyBoing(j.tier, 0.7);
                this.spawnSparkleBurst(j.x, j.y, j.color, 8);
                this.spawnDroplet(j.x, j.y, dx * 2, dy * 2, j.color, 5);
              }
            }
          }

          if (Math.random() < 0.32) {
            this.spawnBubble(pos.x + (Math.random() - 0.5) * 18, pos.y + (Math.random() - 0.5) * 18, 3 + Math.random() * 4.5, prof.color);
          }
          if (Math.random() < 0.28) {
            this.spawnSparkle(pos.x + (Math.random() - 0.5) * 24, pos.y + (Math.random() - 0.5) * 24, prof.color.h);
          }
          if (Math.random() < 0.22) {
            this.spawnDroplet(pos.x, pos.y, dx * 1.5, dy * 1.5 + 15, prof.color, 4.5);
          }
        }
      }, { passive: false });

      const releasePointer = (e) => {
        const ptr = this.pointers.get(e.pointerId);
        if (!ptr) return;
        const j = ptr.grabbedJelly;
        if (j) {
          j.draggedBy = null;
          j.chargeProgress = 0;
        }
        this.fluid.closeWaveRibbon(e.pointerId);

        const elapsed = performance.now() - ptr.startTime;
        // NO arbitrary 440ms cutoff! Short tap OR stationary long-press ALWAYS activates cleanly!
        if (ptr.movedDist < 22) {
          if (!ptr.longPressFired) {
            this._onTap(ptr.x, ptr.y, j, elapsed >= 450);
          }
        } else {
          // Completed a genuine drag!
          const endZone = this.getZoneAt(ptr.x, ptr.y);
          const endProf = ZONE_PROFILES[endZone];
          this._recordZoneAction(ptr.startZone, ptr.startX, ptr.startY);
          this._recordZoneAction(endZone, ptr.x, ptr.y);

          this.fluid.addDyePlume(ptr.x, ptr.y, endProf.color, 44, ptr.vx * 0.1, ptr.vy * 0.1);
          this.fluid.addRipple(ptr.x, ptr.y, endProf.color, 115);
          this.spawnSparkleBurst(ptr.x, ptr.y, endProf.color, 10);
          for (let d = 0; d < 4; d++) {
            const a = (d / 4) * Math.PI * 2;
            this.spawnDroplet(ptr.x, ptr.y, Math.cos(a) * 55, Math.sin(a) * 40, endProf.color, 5.2);
          }
          this.nourishGarden(ptr.x, ptr.y, endProf.color, 2.2);

          if (j && this.jellies.indexOf(j) >= 0) {
            if (!j.isElder) {
              j.vx = Math.max(-260, Math.min(260, ptr.vx * 0.35));
              j.vy = Math.max(-260, Math.min(260, ptr.vy * 0.35));
              j.anchorHere(this.width, this.height);
            }
            j.playerTouchedTimer = 3.4;
            j.impulseSquash(-2.0, 0.22);
            j.setEmotion('happy', 2.2);
            this.audio.playJellyBoing(j.tier, 0.8);
          } else if (ptr.movedDist > 120) {
            if (ptr.y < this.height * 0.35 && !this.whale.active) {
              this.whale.trigger(this.width, this.height);
              this.audio.playWhaleSong();
            }
            if (this.jellies.length < MAX_JELLIES) {
              const mixCol = mixColors(ZONE_PROFILES[ptr.startZone].color, endProf.color, 0.5);
              const waveJelly = new JellyCreature({
                x: Math.max(54, Math.min(this.width - 54, ptr.x)),
                y: Math.max(this.height * 0.20, Math.min(this.height * 0.76, ptr.y)),
                vx: Math.max(-100, Math.min(100, ptr.vx * 0.2)),
                vy: -35,
                tier: 1,
                scale: this._scaleFactor(),
                awakened: 1,
                tapCount: 1,
                color: mixCol,
                colorHistory: [mixCol, ZONE_PROFILES[ptr.startZone].color, endProf.color],
                ornament: endProf.ornament,
                pattern: endProf.pattern,
                tentacleStyle: endProf.tentacle,
                emotion: 'happy',
                emotionTimer: 2.5,
                mergeCooldown: 1.2
              });
              waveJelly.anchorHere(this.width, this.height);
              this.jellies.push(waveJelly);
              this.audio.playMerge(2, 'spin');
            }
          }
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

      // Handle stationary long-press live charge & pop!
      const now = performance.now();
      this.pointers.forEach((ptr) => {
        if (!ptr.longPressFired && ptr.movedDist < 22 && ptr.grabbedJelly && this.jellies.indexOf(ptr.grabbedJelly) >= 0) {
          const heldMs = now - ptr.startTime;
          if (heldMs > 180) {
            ptr.grabbedJelly.chargeProgress = Math.min(1, (heldMs - 180) / 420);
            ptr.grabbedJelly.setEmotion('surprised', 0.4);
          }
          if (heldMs >= 600) {
            ptr.longPressFired = true;
            this._activateJelly(ptr.grabbedJelly, ptr.x, ptr.y, true);
          }
        }
      });

      this.dragFlowEnergy = Math.max(0, this.dragFlowEnergy - dt * 1.4);
      this.audio.setWaterFlow(this.dragFlowEnergy);

      this.fluid.step(dt);
      this.whale.update(dt, this.fluid, this);

      for (let i = 0; i < this.flora.length; i++) {
        this.flora[i].update(dt, this.fluid, this);
      }

      for (let i = 0; i < this.jellies.length; i++) {
        this.jellies[i].update(dt, this.fluid, this);
      }
      this._handleJellyCollisions(dt);

      for (let i = 0; i < this.fish.length; i++) {
        this.fish[i].update(dt, this.fluid, this);
      }
      for (let i = 0; i < this.sprites.length; i++) {
        this.sprites[i].update(dt, this.fluid, this);
      }
      for (let i = 0; i < this.bunnies.length; i++) {
        this.bunnies[i].update(dt, this.fluid, this);
      }

      for (let i = this.droplets.length - 1; i >= 0; i--) {
        if (!this.droplets[i].update(dt, this.fluid, this)) {
          this.droplets.splice(i, 1);
        }
      }

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (!b.update(dt, this.fluid, this)) {
          this.bubbles.splice(i, 1);
          continue;
        }
        if (b.r > 6) {
          for (let j = 0; j < this.jellies.length; j++) {
            const jl = this.jellies[j];
            if (!jl.isElder && Math.hypot(jl.x - b.x, jl.y - b.y) < jl.radius + b.r) {
              jl.vy -= 18 * dt;
            }
          }
        }
      }

      if (Math.random() < dt * 1.35 && this.bubbles.length < 34) {
        this.spawnBubble(
          this.width * (0.08 + Math.random() * 0.84),
          this.height * (0.78 + Math.random() * 0.16),
          3 + Math.random() * 5.5
        );
      }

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

      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        this.eventTimer = 18 + Math.random() * 8;
        this._runWorldEvent();
      }
    }

    _loop(ts) {
      if (!this.lastTimestamp) this.lastTimestamp = ts;
      const rawDt = (ts - this.lastTimestamp) / 1000;
      this.lastTimestamp = ts;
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
            awakenedCount: self.jellies.filter(function (j) { return j.awakened > 0; }).length,
            untouchedCount: self.jellies.filter(function (j) { return j.awakened === 0; }).length,
            jellies: self.jellies.map(function (j) {
              return {
                id: j.id,
                x: Math.round(j.x),
                y: Math.round(j.y),
                tier: j.tier,
                isElder: j.isElder,
                radius: Math.round(j.radius),
                awakened: j.awakened,
                tapCount: j.tapCount,
                orbitStars: j.orbitStars,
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
            spriteCount: self.sprites.length,
            dropletCount: self.droplets.length,
            bubbleCount: self.bubbles.length,
            seabedStainCount: self.fluid.seabedStains.length,
            floraCount: self.flora.length,
            gardenEnergy: Number(self.gardenEnergy.toFixed(2)),
            gardenStage: self.gardenStage,
            seaTint: {
              hue: Math.round(self.seaTint.hue),
              strength: Number(self.seaTint.strength.toFixed(2)),
              dominantZone: self.seaTint.dominantZone
            },
            sequenceBranches: self.sequenceBranches.slice(),
            awakenTotal: self.awakenTotal,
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

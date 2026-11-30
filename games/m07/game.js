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

      // World accumulation, location-order branching & persistent sea palette tint!
      this.gardenEnergy = 0;
      this.gardenStage = 0;
      this.mergeTotal = 0;
      this.splitTotal = 0;
      this.awakenTotal = 0;
      this.touchSequence = []; // History of zone keys ('sun','kelp','reef','deep')
      this.sequenceBranches = []; // Named distinct harmonic branches unlocked
      this.seaTint = {
        hue: 204,
        strength: 0,
        dominantZone: 'sun',
        zoneCounts: { sun: 0, kelp: 0, reef: 0, deep: 0 }
      };

      this.eventTimer = 16;
      this.nextEventIdx = 0;

      // Entities
      this.jellies = [];
      this.distantJellies = [];
      this.fish = [];
      this.bunnies = [];
      this.sprites = []; // Unlockable star-mantas & pastel sea-turtles!
      this.droplets = [];
      this.bubbles = [];
      this.sparkles = [];
      this.flora = [];
      this.reef = new ElderReefMound();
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

      // Start with 6 calm, paler UNTOUCHED jellies (awakened = 0) so every touch creates an unmistakable before/after!
      const starters = [
        { nx: 0.16, ny: 0.28, tier: 1, pal: 0 }, // Rose-pink top-left
        { nx: 0.30, ny: 0.45, tier: 1, pal: 2 }, // Sky-blue mid-left
        { nx: 0.44, ny: 0.32, tier: 2, pal: 3 }, // Lavender under sunbeams
        { nx: 0.22, ny: 0.66, tier: 1, pal: 1 }, // Seafoam-mint lower-left
        { nx: 0.56, ny: 0.56, tier: 1, pal: 5 }, // Peach center
        { nx: 0.85, ny: 0.28, tier: 2, pal: 4 }  // Butter-gold top-right
      ];

      for (let i = 0; i < starters.length; i++) {
        const s = starters[i];
        this.jellies.push(new JellyCreature({
          x: W * s.nx,
          y: H * s.ny,
          tier: s.tier,
          scale: sc,
          awakened: 0,
          color: PALETTES[s.pal],
          homeXNorm: s.nx,
          homeYNorm: s.ny,
          mergeCooldown: 0.8
        }));
      }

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

      // Modest initial resident cast (grows richly with location/order choices!)
      for (let i = 0; i < 4; i++) {
        this.fish.push(new RibbonFish(
          W * (0.30 + i * 0.11),
          H * (0.42 + (i % 2) * 0.12),
          PALETTES[i % PALETTES.length],
          i
        ));
      }

      // Start with 1 adorable Sea-Bunny; more join via zone sequences!
      this.bunnies.push(new SeaBunny(0.24, 0.77, PALETTES[3]));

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

    // Record player's touched zone & order -> shifts sea palette persistently AND spawns distinct cast & flora!
    _recordZoneAction(zoneKey, x, y, source) {
      const profile = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const prevZone = this.touchSequence.length > 0 ? this.touchSequence[this.touchSequence.length - 1] : null;
      this.touchSequence.push(zoneKey);
      if (this.touchSequence.length > 16) this.touchSequence.shift();

      // Update persistent sea color tint immediately so the whole ocean visibly responds!
      this.seaTint.zoneCounts[zoneKey] = (this.seaTint.zoneCounts[zoneKey] || 0) + 1;
      const prevHue = this.seaTint.hue;
      const dh = ((profile.color.h - prevHue + 540) % 360) - 180;
      const hueBlend = this.seaTint.strength < 0.05 ? 1.0 : 0.48;
      this.seaTint.hue = (prevHue + dh * hueBlend + 360) % 360;
      this.seaTint.strength = Math.min(0.85, this.seaTint.strength + 0.22);
      this.seaTint.dominantZone = zoneKey;

      // Always stain the seabed below the touched zone and tint the Elder Reef!
      this.fluid.addSeabedStain(x / Math.max(1, this.width), Math.max(0.68, Math.min(0.92, y / Math.max(1, this.height))), profile.color, 0.11);
      this.reef.absorbColor(profile.color, 0.045);

      // Evaluate Order-Based Branching (prevZone -> zoneKey)!
      if (prevZone) {
        const pairKey = prevZone + '->' + zoneKey;
        const isNewBranch = this.sequenceBranches.indexOf(pairKey) < 0;
        if (isNewBranch) {
          this.sequenceBranches.push(pairKey);
        }

        const pairColor = mixColors((ZONE_PROFILES[prevZone] || profile).color, profile.color, 0.45);
        this._applyOrderBranchEffect(prevZone, zoneKey, pairColor, x, y, isNewBranch);
      }
    }

    _applyOrderBranchEffect(prevZone, curZone, pairColor, x, y, isNewBranch) {
      const W = this.width;
      const H = this.height;
      const sc = this._scaleFactor();

      if (prevZone === curZone) {
        // Same-zone resonance: deepens local coral/kelp & spawns a luminous crystal fish of that zone!
        if (this.flora.length < 13 && (isNewBranch || Math.random() < 0.45)) {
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
        if (this.fish.length < 14 && (isNewBranch || Math.random() < 0.5)) {
          this.fish.push(new RibbonFish(x, y, pairColor, this.fish.length));
        }
        return;
      }

      // Cross-zone sequences unlock NEW creatures & distinct visual harmonies!
      if ((prevZone === 'sun' && curZone === 'reef') || (prevZone === 'reef' && curZone === 'sun')) {
        // Sakura Sunrise Harmony -> summons a glowing Star-Manta sprite & pastel fish!
        if (this.sprites.length < 4 && (isNewBranch || this.sprites.length < 2)) {
          this.sprites.push(new SeaSprite(x, y, 'manta', pairColor));
          this.audio.playBloomChord();
        }
        if (this.fish.length < 14) {
          this.fish.push(new RibbonFish(W * 0.5, H * 0.35, pairColor, this.fish.length));
        }
      } else if ((prevZone === 'kelp' && curZone === 'sun') || (prevZone === 'sun' && curZone === 'kelp')) {
        // Emerald Sunburst -> summons a cute Pastel Baby Sea-Turtle sprite & lush emerald kelp!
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
        // Opal Twilight -> invites a brand-new colorful Sea-Bunny resident (up to 4!)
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
      } else {
        // Other cross-zone pairings (kelp<->deep, sun<->deep, kelp<->reef) -> summons a vibrant awakened companion jelly!
        if (this.jellies.length < 17) {
          const prof = ZONE_PROFILES[curZone];
          const comp = new JellyCreature({
            x: Math.max(60, Math.min(W - 60, x + (Math.random() - 0.5) * 90)),
            y: Math.max(H * 0.2, Math.min(H * 0.74, y - 30)),
            vx: (Math.random() - 0.5) * 45,
            vy: -35,
            tier: 1,
            scale: sc,
            awakened: 1,
            color: pairColor,
            colorHistory: [pairColor, ZONE_PROFILES[prevZone].color, prof.color],
            ornament: prof.ornament,
            pattern: prof.pattern,
            tentacleStyle: prof.tentacle,
            emotion: 'happy',
            emotionTimer: 2.5,
            mergeCooldown: 1.1
          });
          comp.anchorHere(W, H);
          this.jellies.push(comp);
          this.spawnSparkleBurst(comp.x, comp.y, pairColor, 8);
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
      this.reef.absorbColor(color, 0.022 * (amount || 1));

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
      this.reef.tapPulse(3.2);
      this.reef.targetGrowth = Math.min(1.15, this.reef.targetGrowth + 0.16);

      const W = this.width;
      const H = this.height;

      if (stage === 1) {
        const fl = new FloraPatch({ nx: 0.08, ny: 0.86, kind: 'coral', hue: color ? color.h : 346, sat: 54, light: 80, height: 0.14, growth: 0.18, branches: 3, chimeIdx: 6 });
        fl.targetGrowth = 0.92;
        this.flora.push(fl);
        if (this.fish.length < 14) this.fish.push(new RibbonFish(W * 0.45, H * 0.34, color || PALETTES[4], this.fish.length));
      } else if (stage === 2) {
        const fl1 = new FloraPatch({ nx: 0.56, ny: 0.89, kind: 'kelp', hue: 146, sat: 46, light: 76, height: 0.15, growth: 0.18, branches: 3, chimeIdx: 7 });
        fl1.targetGrowth = 0.96;
        const fl2 = new FloraPatch({ nx: 0.90, ny: 0.86, kind: 'coral', hue: 30, sat: 60, light: 80, height: 0.15, growth: 0.18, branches: 4, chimeIdx: 8 });
        fl2.targetGrowth = 0.96;
        this.flora.push(fl1, fl2);
        if (this.bunnies.length < 4) this.bunnies.push(new SeaBunny(0.66, 0.79, PALETTES[4]));
      } else if (stage === 3) {
        const fl = new FloraPatch({ nx: 0.34, ny: 0.91, kind: 'coral', hue: 282, sat: 52, light: 82, height: 0.14, growth: 0.18, branches: 3, chimeIdx: 9 });
        fl.targetGrowth = 1.02;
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
          this.sprites.push(new SeaSprite(W * 0.38, H * 0.28, 'manta', color || PALETTES[4]));
        }
        this._spawnBabyFromCanopy(color || PALETTES[4], 'auroraCrest', 1);
      }

      this.spawnSparkleBurst(W * 0.72, H * 0.46, color || PALETTES[4], 14);
    }

    _spawnBabyFromCanopy(palette, ornament, awakened) {
      if (this.jellies.length >= 18) return null;
      const W = this.width;
      const H = this.height;
      const pal = palette || PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const x = W * (0.26 + Math.random() * 0.34);
      const y = H * 0.17;
      const j = new JellyCreature({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 35,
        vy: 30 + Math.random() * 20,
        tier: 1,
        scale: this._scaleFactor(),
        awakened: awakened || 0,
        color: pal,
        ornament: ornament || 'none',
        emotion: 'happy',
        emotionTimer: 2.2,
        mergeCooldown: 1.0
      });
      j.homeXNorm = x / W;
      j.homeYNorm = 0.30 + Math.random() * 0.35;
      this.jellies.push(j);
      this.fluid.addRipple(x, y, pal, 72);
      this.spawnSparkleBurst(x, y, pal, 6);
      return j;
    }

    _callCompanionNear(j, zoneKey) {
      if (this.jellies.length >= 18) return null;
      const W = this.width;
      const H = this.height;
      const prof = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const angle = Math.random() * Math.PI * 2;
      const dist = j.radius * 2.1 + 38;
      const cx = Math.max(54, Math.min(W - 54, j.x + Math.cos(angle) * dist));
      const cy = Math.max(H * 0.20, Math.min(H * 0.76, j.y + Math.sin(angle) * dist * 0.75));
      const friendCol = mixColors(j.color, prof.color, 0.35);

      const friend = new JellyCreature({
        x: cx,
        y: cy,
        vx: (j.x - cx) * 0.35,
        vy: -38,
        tier: 1,
        scale: this._scaleFactor(),
        awakened: 1,
        color: friendCol,
        colorHistory: [friendCol, j.color],
        ornament: prof.ornament,
        pattern: prof.pattern,
        tentacleStyle: prof.tentacle,
        emotion: 'happy',
        emotionTimer: 2.6,
        mergeCooldown: 1.8 // Give player time to clearly see the newly called friend!
      });
      friend.anchorHere(W, H);
      friend.impulseSquash(-1.8, 0.2);
      this.jellies.push(friend);
      this.fluid.addRipple(cx, cy, friendCol, 68);
      this.spawnSparkleBurst(cx, cy, friendCol, 7);
      return friend;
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
        if (this.jellies.length < 11) {
          this._spawnBabyFromCanopy(null, 'none', 0);
          this.audio.playBubble(1.1);
        } else {
          this.whale.trigger(W, H);
          this.audio.playWhaleSong();
        }
      } else {
        this.reef.tapPulse(2.2);
        const rx = W * 0.72;
        const ry = H * 0.45;
        this.fluid.addRadialPulse(rx, ry, 95, 220);
        const pal = this.reef.tintTop;
        for (let i = 0; i < 5; i++) {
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

          const touchDist = (a.radius + b.radius) * 0.80;
          if (dist < touchDist) {
            // Merge when actively brought together (at least one was touched/awakened/dragged/pushed)
            const playerInvolved = a.awakened > 0 || b.awakened > 0 || a.draggedBy || b.draggedBy || a.playerTouchedTimer > 0 || b.playerTouchedTimer > 0;
            const canMerge = playerInvolved && a.mergeCooldown <= 0 && b.mergeCooldown <= 0 && !(a.tier === 5 && b.tier === 5);

            if (canMerge) {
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

              const draggedPtr = a.draggedBy || b.draggedBy;
              const merged = createMergedJelly(a, b, collisionType, sc);
              merged.anchorHere(this.width, this.height);
              if (draggedPtr) {
                const ptr = this.pointers.get(draggedPtr);
                if (ptr) {
                  ptr.grabbedJelly = merged;
                  merged.draggedBy = draggedPtr;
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
              }, 500);

              this.audio.playMerge(merged.tier, collisionType);
              this.fluid.addRadialPulse(merged.x, merged.y, 125 + merged.tier * 25, merged.radius * 3.5);
              this.fluid.addRipple(merged.x, merged.y, merged.color, merged.radius * 3.4);
              this.fluid.addDyePlume(merged.x, merged.y, merged.color, merged.radius * 1.0, 0, 8);

              const dropCount = 5 + merged.tier * 2;
              for (let d = 0; d < dropCount; d++) {
                const ang = (d / dropCount) * Math.PI * 2 + Math.random() * 0.5;
                const spd = 45 + Math.random() * 75;
                const dc = merged.colorHistory[d % merged.colorHistory.length];
                this.spawnDroplet(merged.x, merged.y, Math.cos(ang) * spd, Math.sin(ang) * spd - 20, dc, 5 + Math.random() * 3.5);
              }
              this.spawnSparkleBurst(merged.x, merged.y, merged.color, 10 + merged.tier * 3);
              this.nourishGarden(merged.x, merged.y, merged.color, 2.0 + merged.tier * 0.8);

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
            } else if (dist > 0.5) {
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
                a.setEmotion('happy', 2.4);
                b.setEmotion('happy', 2.4);
                this.audio.playBloomChord();
                this.spawnSparkleBurst((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, a.color, 10);
              }
            }
          }
        }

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

    splitJelly(j, zoneKey) {
      if (j.tier < 2 || this.jellies.length >= 18) return false;
      const idx = this.jellies.indexOf(j);
      if (idx < 0) return false;

      const sc = this._scaleFactor();
      const childTier = Math.max(1, j.tier - 1);
      const sepAngle = (Math.random() - 0.5) * 0.7;
      const dx = Math.cos(sepAngle);
      const dy = Math.sin(sepAngle);

      const prof = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      // Sibling 1 keeps vivid mixed hue; Sibling 2 blends toward the tapped zone hue!
      const c1 = { h: (j.color.h - 14 + 360) % 360, s: Math.min(88, j.color.s + 6), l: Math.min(84, j.color.l + 1) };
      const c2 = mixColors(j.color, prof.color, 0.42);
      const hist1 = [c1].concat(j.colorHistory.slice(0, 4));
      const hist2 = [c2].concat(j.colorHistory.slice(0, 4));

      const left = new JellyCreature({
        x: j.x - dx * (j.radius * 0.72 + 10),
        y: j.y - dy * (j.radius * 0.65) - 6,
        vx: j.vx - dx * 135,
        vy: j.vy - dy * 105 - 55,
        tier: childTier,
        scale: sc,
        awakened: Math.max(1, j.awakened),
        color: c1,
        colorHistory: hist1,
        ornament: j.ornament !== 'none' ? j.ornament : prof.ornament,
        pattern: j.pattern,
        tentacleStyle: j.tentacleStyle !== 'classic' ? j.tentacleStyle : prof.tentacle,
        mergeCount: Math.max(0, j.mergeCount - 1),
        emotion: 'dizzy',
        emotionTimer: 1.85,
        mergeCooldown: 2.2
      });

      const right = new JellyCreature({
        x: j.x + dx * (j.radius * 0.72 + 10),
        y: j.y + dy * (j.radius * 0.65) - 6,
        vx: j.vx + dx * 135,
        vy: j.vy + dy * 105 - 55,
        tier: childTier,
        scale: sc,
        awakened: Math.max(1, j.awakened),
        color: c2,
        colorHistory: hist2,
        ornament: prof.ornament,
        pattern: prof.pattern,
        tentacleStyle: prof.tentacle,
        mergeCount: Math.max(0, j.mergeCount - 1),
        emotion: 'dizzy',
        emotionTimer: 1.85,
        mergeCooldown: 2.2
      });

      left.anchorHere(this.width, this.height);
      right.anchorHere(this.width, this.height);
      left.impulseSquash(-2.3, 0.25);
      right.impulseSquash(-2.3, 0.25);

      this.jellies.splice(idx, 1, left, right);
      this.splitTotal++;

      this.audio.playSplit();
      this.fluid.addRadialPulse(j.x, j.y, 135, j.radius * 3.2);
      this.fluid.addRipple(j.x, j.y, c2, j.radius * 2.8);
      this.fluid.addDyePlume(j.x, j.y, c1, j.radius * 0.95, -10, 6);
      this.fluid.addDyePlume(j.x, j.y, c2, j.radius * 0.95, 10, 6);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
        this.spawnDroplet(j.x, j.y, Math.cos(a) * 85, Math.sin(a) * 70 - 25, i % 2 === 0 ? c1 : c2, 5 + Math.random() * 2.5);
        this.spawnBubble(j.x + Math.cos(a) * 14, j.y + Math.sin(a) * 14, 4.5 + Math.random() * 5, i % 2 === 0 ? c1 : c2);
      }
      this.spawnSparkleBurst(j.x, j.y, c2, 10);
      this.nourishGarden(j.x, j.y, c2, 1.4);
      return true;
    }

    _hitTestJelly(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (let i = this.jellies.length - 1; i >= 0; i--) {
        const j = this.jellies[i];
        const d = Math.hypot(x - j.x, y - j.y);
        if (d <= j.radius * 1.42 + 8 && d < bestDist) {
          best = j;
          bestDist = d;
        }
      }
      return best;
    }

    _onTap(x, y, grabbedJelly) {
      const zoneKey = this.getZoneAt(x, y);
      const prof = ZONE_PROFILES[zoneKey];
      const sc = this._scaleFactor();

      // Record zone & order on EVERY tap so location & sequence visibly transform the sea & cast!
      this._recordZoneAction(zoneKey, x, y, 'tap');

      // 1. Tapped a Jelly Creature -> IMMEDIATE, UNMISTAKABLE, PERMANENT CHANGE!
      if (grabbedJelly && this.jellies.indexOf(grabbedJelly) >= 0) {
        const j = grabbedJelly;
        j.lastTapTime = performance.now();
        j.pokeCount++;
        j.pokeResetTimer = 3.5;
        j.playerTouchedTimer = 2.6;

        // Case A: Untouched jelly -> Awakens, shifts color boldly, glows with halo & orbiting stars, grows to Tier 2, AND calls a new friend!
        if (j.awakened === 0) {
          j.awakenWithZone(zoneKey, sc);
          this.awakenTotal++;
          j.vy -= 115;
          j.vx += (Math.random() - 0.5) * 60;
          j.anchorHere(this.width, this.height);
          j.impulseSquash(2.8, 0.25);
          j.setEmotion('surprised', 0.65);
          setTimeout(() => {
            if (this.jellies.indexOf(j) >= 0 && j.emotion === 'surprised') {
              j.setEmotion('happy', 2.6);
            }
          }, 480);

          this.audio.playMerge(j.tier, 'gentle');
          this.fluid.addRipple(j.x, j.y, j.color, j.radius * 3.0);
          this.fluid.addDyePlume(j.x, j.y, j.color, j.radius * 1.1, 0, 5);
          this.spawnSparkleBurst(j.x, j.y, j.color, 12);
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            this.spawnDroplet(j.x, j.y, Math.cos(a) * 65, Math.sin(a) * 50 - 25, j.color, 5 + Math.random() * 2.5);
            this.spawnBubble(j.x + (Math.random() - 0.5) * j.radius, j.y, 4.5 + Math.random() * 5, j.color);
          }
          // Call a brand-new glowing baby jelly friend right nearby (+1 count!)
          this._callCompanionNear(j, zoneKey);
          this.nourishGarden(j.x, j.y, j.color, 2.0);
          return;
        }

        // Case B: Already awakened Tier 2+ jelly -> SINGLE TAP splits cleanly into 2 glowing jellies (+1 count, dizzy eyes, blended colors)!
        if (j.tier >= 2 && this.jellies.length < 18) {
          if (this.splitJelly(j, zoneKey)) return;
        }

        // Case C: Awakened Tier 1 jelly -> Shifts color vibrantly, grows to Tier 2, gains new ornament! (And pouts adorably if poked 3x)
        j.awakenWithZone(zoneKey, sc);
        this.awakenTotal++;
        j.vx += (j.x - x) * 1.6 + (Math.random() - 0.5) * 55;
        j.vy -= 130;
        j.anchorHere(this.width, this.height);
        j.impulseSquash(2.6, 0.24);
        this.audio.playJellyBoing(j.tier, 0.92);
        this.fluid.addRipple(j.x, j.y, j.color, j.radius * 2.6);
        this.fluid.addDyePlume(j.x, j.y, j.color, j.radius * 0.95, 0, 5);

        if (j.pokeCount >= 3) {
          j.setEmotion('pouty', 2.4);
          j.pokeCount = 0;
          this.audio.playEmotion('pouty');
          this.spawnBubble(j.x + j.radius * 0.4, j.y - j.radius * 0.4, 9.5, j.color);
        } else {
          j.setEmotion('happy', 2.2);
          this.audio.playEmotion('happy');
        }
        this.spawnSparkleBurst(j.x, j.y, j.color, 9);
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2;
          this.spawnDroplet(j.x, j.y, Math.cos(a) * 60, Math.sin(a) * 50 - 20, j.color, 4.5 + Math.random() * 2.5);
        }
        this.nourishGarden(j.x, j.y, j.color, 1.5);
        return;
      }

      // 2. Tapped a Sea-Bunny or Sea-Sprite!
      for (let i = 0; i < this.bunnies.length; i++) {
        const b = this.bunnies[i];
        if (Math.hypot(x - b.x, y - b.y) < 38) {
          b.emotion = Math.random() < 0.35 ? 'shy' : 'happy';
          b.emotionTimer = 2.4;
          b.hop = 1;
          b.earColor = mixColors(b.earColor, prof.color, 0.4);
          this.audio.playEmotion(b.emotion);
          this.spawnSparkleBurst(b.x, b.y - 12, prof.color, 8);
          this.spawnBubble(b.x, b.y - 16, 6.5, prof.color);
          return;
        }
      }

      // 3. Tapped a Ribbon Fish -> shy peek + spawns shimmering bubbles
      for (let i = 0; i < this.fish.length; i++) {
        const f = this.fish[i];
        if (Math.hypot(x - f.x, y - f.y) < 30) {
          f.mood = 'shy';
          f.moodTimer = 2.6;
          f.color = mixColors(f.color, prof.color, 0.35);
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

      // 4. Tapped Flora (Seaweed / Coral) -> blooms & spawns a colorful baby jelly pearl!
      for (let i = 0; i < this.flora.length; i++) {
        const fl = this.flora[i];
        const fx = fl.nx * this.width;
        const fy = fl.ny * this.height;
        const fh = fl.baseHeight * this.height * fl.growth;
        if (Math.abs(x - fx) < 46 && y <= fy + 18 && y >= fy - fh - 22) {
          fl.poke((x < fx ? 1 : -1) * 2.8, this);
          const col = mixColors({ h: fl.hue, s: fl.sat + 18, l: fl.light + 4 }, prof.color, 0.4);
          this.spawnSparkleBurst(x, y, col, 8);
          for (let k = 0; k < 4; k++) {
            this.spawnBubble(x + (Math.random() - 0.5) * 24, y - k * 8, 4.5 + Math.random() * 5, col);
          }
          this.spawnDroplet(x, y, (Math.random() - 0.5) * 45, -60, col, 5.5);
          if (this.jellies.length < 16) {
            const baby = new JellyCreature({
              x: fx,
              y: Math.max(this.height * 0.22, fy - fh * 0.8),
              vx: (Math.random() - 0.5) * 45,
              vy: -85,
              tier: 1,
              scale: sc,
              awakened: 1,
              color: col,
              ornament: prof.ornament,
              pattern: prof.pattern,
              tentacleStyle: prof.tentacle,
              emotion: 'happy',
              emotionTimer: 2.2
            });
            baby.anchorHere(this.width, this.height);
            this.jellies.push(baby);
          }
          return;
        }
      }

      // 5. Tapped the Giant Right-Side Elder Jelly Reef Mound -> pulses, tints & buds a new glowing jelly!
      const reefX = this.width * 0.72;
      const reefY = this.height * 0.48;
      if (Math.hypot((x - reefX) / 1.15, y - reefY) < Math.min(this.width, this.height) * 0.21) {
        this.reef.tapPulse(3.4);
        this.audio.playJellyBoing(5, 0.92);
        this.fluid.addRadialPulse(x, y, 135, 220);
        this.fluid.addRipple(x, y, prof.color, 145);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          this.spawnDroplet(x, y, Math.cos(a) * 65, Math.sin(a) * 45 - 30, prof.color, 5.5);
          this.spawnBubble(x + Math.cos(a) * 24, y + Math.sin(a) * 18, 5 + Math.random() * 6, this.reef.tintLeft);
        }
        this.spawnSparkleBurst(x, y, prof.color, 12);
        if (this.jellies.length < 16) {
          this._spawnBabyFromCanopy(prof.color, prof.ornament, 1);
        }
        this.nourishGarden(x, y, prof.color, 2.0);
        return;
      }

      // 6. Tapped Open Water -> Buoyant bubble burst, glowing watercolor plume, AND summons a tiny glowing jelly when room!
      this.audio.playBubble(0.95 + Math.random() * 0.3);
      this.fluid.addRipple(x, y, prof.color, 96);
      this.fluid.addRadialPulse(x, y, 80, 140);
      this.fluid.addDyePlume(x, y, prof.color, 34, 0, 4);
      const count = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.spawnBubble(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 18, 4.5 + Math.random() * 7.5, prof.color);
      }
      for (let i = 0; i < 3; i++) {
        this.spawnDroplet(x, y, (Math.random() - 0.5) * 60, -25 - Math.random() * 30, prof.color, 5);
      }
      this.spawnSparkleBurst(x, y, prof.color, 7);

      // Awaken any nearby untouched jelly gently OR birth a tiny radiant jelly right in the tapped zone!
      let wokeNearby = false;
      for (let i = 0; i < this.jellies.length; i++) {
        const jl = this.jellies[i];
        if (Math.hypot(jl.x - x, jl.y - y) < jl.radius + 78) {
          jl.awakenWithZone(zoneKey, sc);
          jl.playerTouchedTimer = 2.4;
          jl.vx += (jl.x - x) * 1.1;
          jl.vy -= 65;
          jl.anchorHere(this.width, this.height);
          jl.setEmotion('happy', 2.2);
          wokeNearby = true;
          this.awakenTotal++;
        }
      }
      if (!wokeNearby && this.jellies.length < 16) {
        const newborn = new JellyCreature({
          x: x,
          y: Math.max(this.height * 0.18, Math.min(this.height * 0.78, y)),
          vx: (Math.random() - 0.5) * 30,
          vy: -48,
          tier: 1,
          scale: sc,
          awakened: 1,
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
        if (hitJelly && !hitJelly.draggedBy) {
          hitJelly.draggedBy = e.pointerId;
          hitJelly.impulseSquash(1.2, 0.12);
        }
        this.pointers.set(e.pointerId, {
          id: e.pointerId,
          startX: pos.x,
          startY: pos.y,
          startZone: this.getZoneAt(pos.x, pos.y),
          x: pos.x,
          y: pos.y,
          prevX: pos.x,
          prevY: pos.y,
          vx: 0,
          vy: 0,
          movedDist: 0,
          sweptIds: new Set(),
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
          if (ptr.movedDist > 12) {
            if (j.awakened === 0) {
              j.awakenWithZone(curZone, sc);
              this.awakenTotal++;
            }
            const tx = pos.x - j.x;
            const ty = pos.y - j.y;
            j.vx += tx * 0.55;
            j.vy += ty * 0.55;
            j.stretchX = Math.max(-45, Math.min(45, tx * 0.55));
            j.stretchY = Math.max(-45, Math.min(45, ty * 0.55));
            j.lookX = Math.max(-1, Math.min(1, tx / 40));
            j.lookY = Math.max(-1, Math.min(1, ty / 40));
            j.playerTouchedTimer = 3.0;
            j.anchorHere(this.width, this.height);
            if (Math.hypot(tx, ty) > 26 && j.emotion !== 'surprised') {
              j.setEmotion('surprised', 0.8);
            }
            this.fluid.addForce(j.x, j.y, dx * 5.5, dy * 5.5, j.radius * 2.5);
            this.fluid.addWaveRibbonPoint(e.pointerId, pos.x, pos.y, dx * 8, dy * 8, j.color);
            if (Math.random() < 0.35) {
              this.spawnDroplet(j.x, j.y, -dx * 1.8, -dy * 1.8, j.color, 4.2);
            }
          }
        } else if (ptr.movedDist > 6) {
          // Open-water sweeping drag -> strong visible wave, sweeps & awakens jellies along path, tints sea & seabed!
          const fx = Math.max(-340, Math.min(340, dx * 14));
          const fy = Math.max(-340, Math.min(340, dy * 14));
          this.fluid.addForce(pos.x, pos.y, fx, fy, Math.min(this.width, this.height) * 0.20);
          if (Math.abs(ptr.angleAccum) > 1.3) {
            this.fluid.addSwirl(pos.x, pos.y, Math.sign(ptr.angleAccum) * 135, Math.min(this.width, this.height) * 0.24);
          }
          this.fluid.addWaveRibbonPoint(e.pointerId, pos.x, pos.y, fx, fy, prof.color);
          this.dragFlowEnergy = Math.min(1, this.dragFlowEnergy + step * 0.014);

          // Directly sweep, relocate, and permanently awaken every jelly near the drag path!
          const sweepRadius = Math.min(this.width, this.height) * 0.14;
          for (let i = 0; i < this.jellies.length; i++) {
            const j = this.jellies[i];
            const dist = Math.hypot(j.x - pos.x, j.y - pos.y);
            if (dist < j.radius + sweepRadius) {
              const pull = 1 - dist / (j.radius + sweepRadius);
              // Strongly carry jelly along the drag stroke + gently pull toward the stroke line so swept jellies meet & merge!
              j.vx += dx * (6.2 * pull) + (pos.x - j.x) * 0.45 * pull;
              j.vy += dy * (6.2 * pull) + (pos.y - j.y) * 0.45 * pull;
              j.playerTouchedTimer = 3.6;
              j.anchorHere(this.width, this.height);

              if (!ptr.sweptIds.has(j.id)) {
                ptr.sweptIds.add(j.id);
                j.awakenWithZone(curZone, sc, prof.color);
                this.awakenTotal++;
                j.impulseSquash(2.0, 0.22);
                j.setEmotion('surprised', 1.2);
                this.audio.playJellyBoing(j.tier, 0.65);
                this.spawnSparkleBurst(j.x, j.y, j.color, 7);
                this.spawnDroplet(j.x, j.y, dx * 2, dy * 2, j.color, 5);
              }
            }
          }

          if (Math.random() < 0.34) {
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
        }
        this.fluid.closeWaveRibbon(e.pointerId);

        const elapsed = performance.now() - ptr.startTime;
        if (ptr.movedDist < 16 && elapsed < 440) {
          this._onTap(ptr.x, ptr.y, j);
        } else {
          // Meaningful sweeping drag completed! Record startZone -> endZone order branch for lasting sea & cast changes!
          const endZone = this.getZoneAt(ptr.x, ptr.y);
          const endProf = ZONE_PROFILES[endZone];
          this._recordZoneAction(ptr.startZone, ptr.startX, ptr.startY, 'dragStart');
          this._recordZoneAction(endZone, ptr.x, ptr.y, 'dragEnd');

          // Leave a lasting watercolor bloom + droplets at the drag destination!
          this.fluid.addDyePlume(ptr.x, ptr.y, endProf.color, 44, ptr.vx * 0.1, ptr.vy * 0.1);
          this.fluid.addRipple(ptr.x, ptr.y, endProf.color, 115);
          this.spawnSparkleBurst(ptr.x, ptr.y, endProf.color, 10);
          for (let d = 0; d < 4; d++) {
            const a = (d / 4) * Math.PI * 2;
            this.spawnDroplet(ptr.x, ptr.y, Math.cos(a) * 55, Math.sin(a) * 40, endProf.color, 5.2);
          }
          this.nourishGarden(ptr.x, ptr.y, endProf.color, 2.2);

          if (j && this.jellies.indexOf(j) >= 0) {
            j.vx = Math.max(-300, Math.min(300, j.vx + ptr.vx * 0.5));
            j.vy = Math.max(-300, Math.min(300, j.vy + ptr.vy * 0.5));
            j.playerTouchedTimer = 3.4;
            j.anchorHere(this.width, this.height);
            j.impulseSquash(-2.0, 0.22);
            j.setEmotion('happy', 2.0);
            this.audio.playJellyBoing(j.tier, 0.8);
          } else if (ptr.movedDist > 120) {
            // Long sweeping open-water drag across screen: summons a radiant jelly or triggers whale in upper ocean!
            if (ptr.y < this.height * 0.35 && !this.whale.active) {
              this.whale.trigger(this.width, this.height);
              this.audio.playWhaleSong();
            }
            if (this.jellies.length < 17) {
              const mixCol = mixColors(ZONE_PROFILES[ptr.startZone].color, endProf.color, 0.45);
              const waveJelly = new JellyCreature({
                x: Math.max(54, Math.min(this.width - 54, ptr.x)),
                y: Math.max(this.height * 0.20, Math.min(this.height * 0.76, ptr.y)),
                vx: Math.max(-120, Math.min(120, ptr.vx * 0.25)),
                vy: -35,
                tier: 1,
                scale: this._scaleFactor(),
                awakened: 1,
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

      this.dragFlowEnergy = Math.max(0, this.dragFlowEnergy - dt * 1.4);
      this.audio.setWaterFlow(this.dragFlowEnergy);

      this.fluid.step(dt);
      this.reef.update(dt);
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
            if (Math.hypot(jl.x - b.x, jl.y - b.y) < jl.radius + b.r) {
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
                radius: Math.round(j.radius),
                awakened: j.awakened,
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
            reefGrowth: Number(self.reef.growth.toFixed(3)),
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

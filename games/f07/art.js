(function () {
  window.Kuuki = window.Kuuki || {};

  const AIR_TYPES = {
    float: {
      id: 'float',
      color: '#73D5FF',
      soft: '#DDF6FF',
      deep: '#3CA4DC',
      rgb: [115, 213, 255],
      skyTop: [176, 232, 255],
      skyBot: [243, 252, 255]
    },
    toot: {
      id: 'toot',
      color: '#FFD054',
      soft: '#FFF5CC',
      deep: '#E0921E',
      rgb: [255, 208, 84],
      skyTop: [255, 229, 160],
      skyBot: [255, 249, 224]
    },
    fizz: {
      id: 'fizz',
      color: '#63EBC1',
      soft: '#DFFEF4',
      deep: '#24B58E',
      rgb: [99, 235, 193],
      skyTop: [190, 250, 235],
      skyBot: [255, 240, 247]
    },
    chime: {
      id: 'chime',
      color: '#B894FF',
      soft: '#EFE6FF',
      deep: '#7E57D9',
      rgb: [184, 148, 255],
      skyTop: [212, 196, 255],
      skyBot: [248, 240, 255]
    },
    giggle: {
      id: 'giggle',
      color: '#FF8DA6',
      soft: '#FFE5EC',
      deep: '#E45276',
      rgb: [255, 141, 166],
      skyTop: [255, 210, 222],
      skyBot: [255, 245, 220]
    }
  };

  window.Kuuki.AIR_TYPES = AIR_TYPES;

  // Cached soft paper grain pattern
  let grainPattern = null;
  function getGrainPattern(ctx) {
    if (grainPattern) return grainPattern;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 220 + Math.floor(Math.random() * 35);
      img.data[i] = v;
      img.data[i + 1] = v - 2;
      img.data[i + 2] = v - 6;
      img.data[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(c, 'repeat');
    return grainPattern;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rgbStr(arr, alpha = 1) {
    return `rgba(${Math.round(arr[0])},${Math.round(arr[1])},${Math.round(arr[2])},${alpha})`;
  }

  function drawStar(ctx, x, y, r, rot = 0, points = 4) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.38;
      const ang = (i * Math.PI) / points;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawNote(ctx, x, y, size, color, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, size * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-size * 0.2, size * 0.28, size * 0.36, size * 0.26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.08, size * 0.2);
    ctx.lineTo(size * 0.08, -size * 0.65);
    ctx.quadraticCurveTo(size * 0.62, -size * 0.52, size * 0.45, -size * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  // Cute expressive face helper
  function drawFace(ctx, x, y, scale, mood, time, eyeSpread = 16) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Rosy cheeks
    ctx.fillStyle = mood === 'giggle' ? 'rgba(255,115,145,0.52)' : 'rgba(255,145,165,0.34)';
    ctx.beginPath();
    ctx.ellipse(-eyeSpread * 1.15, 7, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeSpread * 1.15, 7, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3B3445';
    ctx.fillStyle = '#3B3445';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';

    if (mood === 'sleepy') {
      // Closed gentle U-curves
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * eyeSpread, 0, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      // Tiny sleepy dot mouth
      ctx.beginPath();
      ctx.arc(0, 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'gulp') {
      // Big sparkly excited eyes + wide "O" mouth!
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * eyeSpread, -2, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s * eyeSpread - 2, -4, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3B3445';
      }
      ctx.fillStyle = '#FF7B93';
      ctx.beginPath();
      ctx.ellipse(0, 10, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'dizzy') {
      // Cute silly cross/swirl eyes + goofy wavy mouth
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * eyeSpread, -1);
        ctx.rotate(time * 5 * s);
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.quadraticCurveTo(-2, 13, 0, 9);
      ctx.quadraticCurveTo(2, 5, 6, 9);
      ctx.stroke();
    } else if (mood === 'over') {
      // Huge wide eyes + puffed cheeks tight mouth!
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s * eyeSpread, -2, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3B3445';
        ctx.beginPath();
        ctx.arc(s * eyeSpread, -2, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(-5, 9);
      ctx.quadraticCurveTo(0, 6, 5, 9);
      ctx.stroke();
    } else if (mood === 'giggle') {
      // Happy ^ ^ laughing eyes + open laugh mouth
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * eyeSpread, 2, 6, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = '#FF7B93';
      ctx.beginPath();
      ctx.arc(0, 7, 7, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Happy bright sparkly eyes + warm smile
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * eyeSpread, -1, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s * eyeSpread - 1.8, -3, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3B3445';
      }
      ctx.beginPath();
      ctx.arc(0, 6, 6.2, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Draw dynamic background, Living Balloon-Hill, & Space Transformation!
  function drawBackground(ctx, w, h, time, moodWeights, harmony, clouds, dustMotes, world) {
    const spaceMix = world ? world.spaceMix : 0;
    const charge = world ? world.charge : 0;
    const hillStage = world ? world.hillStage : 0;
    const hillBounce = world ? world.hillBounce : 0;

    // Compute blended daytime sky gradient
    const baseTop = [208, 238, 255];
    const baseBot = [255, 248, 232];
    let top = [...baseTop];
    let bot = [...baseBot];

    let totalWeight = 0;
    for (const k in moodWeights) totalWeight += moodWeights[k];

    if (totalWeight > 0.01) {
      const influence = Math.min(0.82, totalWeight * 0.45);
      let wtTop = [0, 0, 0];
      let wtBot = [0, 0, 0];
      for (const k in moodWeights) {
        const share = moodWeights[k] / totalWeight;
        const info = AIR_TYPES[k];
        for (let i = 0; i < 3; i++) {
          wtTop[i] += info.skyTop[i] * share;
          wtBot[i] += info.skyBot[i] * share;
        }
      }
      for (let i = 0; i < 3; i++) {
        top[i] = lerp(baseTop[i], wtTop[i], influence);
        bot[i] = lerp(baseBot[i], wtBot[i], influence);
      }
    }

    // Blend seamlessly Day -> Rosy Sunset Cloud-Break (0.45) -> Cozy Pastel Space (1.0)
    if (spaceMix > 0.001) {
      const sunsetTop = [255, 174, 200];
      const sunsetBot = [255, 226, 168];
      const spaceTop = [26, 25, 74];
      const spaceBot = [78, 56, 134];
      if (spaceMix < 0.48) {
        const t = spaceMix / 0.48;
        for (let i = 0; i < 3; i++) {
          top[i] = lerp(top[i], sunsetTop[i], t);
          bot[i] = lerp(bot[i], sunsetBot[i], t);
        }
      } else {
        const t = (spaceMix - 0.48) / 0.52;
        for (let i = 0; i < 3; i++) {
          top[i] = lerp(sunsetTop[i], spaceTop[i], t);
          bot[i] = lerp(sunsetBot[i], spaceBot[i], t);
        }
      }
    }

    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.88);
    grad.addColorStop(0, rgbStr(top));
    grad.addColorStop(1, rgbStr(bot));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // COSMIC NEBULA, STARFIELD, CRESCENT MOON, & SHOOTING STARS in Space!
    if (spaceMix > 0.12 && world) {
      const sAlpha = Math.min(1, (spaceMix - 0.12) / 0.65);
      ctx.save();

      // Soft pastel nebula ribbons
      const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.26, 10, w * 0.22, h * 0.26, w * 0.34);
      neb1.addColorStop(0, `rgba(255, 154, 206, ${0.24 * sAlpha})`);
      neb1.addColorStop(1, 'rgba(255, 154, 206, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, w, h);

      const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.32, 10, w * 0.78, h * 0.32, w * 0.34);
      neb2.addColorStop(0, `rgba(115, 224, 255, ${0.22 * sAlpha})`);
      neb2.addColorStop(1, 'rgba(115, 224, 255, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, w, h);

      // Constellation shimmer lines when chime air or harmony is active!
      if (world.cosmicStars && world.cosmicStars.length > 6 && (moodWeights.chime > 0.1 || harmony > 0.2)) {
        ctx.strokeStyle = `rgba(218, 202, 255, ${0.28 * sAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = world.cosmicStars[i];
          const b = world.cosmicStars[(i + 1) % 8];
          ctx.moveTo(a.x * w, a.y * h);
          ctx.lineTo(b.x * w, b.y * h);
        }
        ctx.stroke();
      }

      // Twinkling pastel stars
      if (world.cosmicStars) {
        world.cosmicStars.forEach((st) => {
          const tw = 0.45 + 0.55 * Math.sin(time * st.spd + st.phase);
          ctx.globalAlpha = sAlpha * tw;
          ctx.fillStyle = st.color;
          if (st.big) {
            drawStar(ctx, st.x * w, st.y * h, st.r * 2.1, time * 0.25 + st.phase, 4);
          } else {
            ctx.beginPath();
            ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Friendly smiling pastel Crescent Moon (upper left-mid)
      ctx.globalAlpha = sAlpha;
      const mx = w * 0.16;
      const my = h * 0.21 + Math.sin(time * 1.1) * 6;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.18 + Math.sin(time * 0.8) * 0.05);
      // Soft halo
      const mHalo = ctx.createRadialGradient(0, 0, 14, 0, 0, 56);
      mHalo.addColorStop(0, 'rgba(255, 240, 168, 0.35)');
      mHalo.addColorStop(1, 'rgba(255, 240, 168, 0)');
      ctx.fillStyle = mHalo;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
      // Crescent shape
      ctx.fillStyle = '#FFF2A6';
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.quadraticCurveTo(-8, 0, Math.cos(0.25 * Math.PI) * 32, Math.sin(0.25 * Math.PI) * 32);
      ctx.fill();
      // Cute sleepy eye & cheek on the crescent
      ctx.fillStyle = 'rgba(255, 145, 170, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-10, 6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6A5B32';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-13, -2, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // Tiny distant candy planet (upper right-mid)
      const px = w * 0.84;
      const py = h * 0.2 + Math.cos(time * 0.9) * 5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(0.22);
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      const pGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, 20);
      pGrad.addColorStop(0, '#FFD4E5');
      pGrad.addColorStop(1, '#FF8EB6');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cute pastel Shooting Stars
      if (world.shootingStars) {
        world.shootingStars.forEach((sh) => {
          const a = Math.max(0, sh.life / sh.maxLife) * sAlpha;
          ctx.globalAlpha = a;
          ctx.strokeStyle = '#FFF7C2';
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sh.x, sh.y);
          ctx.lineTo(sh.x - sh.vx * 0.12, sh.y - sh.vy * 0.12);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          drawStar(ctx, sh.x, sh.y, 7, time * 4, 4);
        });
      }

      ctx.restore();
    }

    // Rainbow Harmony Arch when 3+ distinct airs are active!
    if (harmony > 0.02) {
      ctx.save();
      const colors = ['#FF9BB0', '#FFD875', '#87F0CE', '#8AD8FF', '#C4A5FF'];
      const cx = w * 0.5;
      const cy = h * 0.84;
      const baseR = Math.min(w * 0.46, h * 0.72);
      ctx.globalAlpha = harmony * (0.34 + spaceMix * 0.12);
      colors.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(12, h * 0.028);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR - idx * (ctx.lineWidth * 0.92), Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      });
      ctx.restore();
    }

    // Mood-specific sky magic
    if (moodWeights.toot > 0.1) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.22, moodWeights.toot * 0.14);
      ctx.translate(w * 0.5, h * 0.16);
      ctx.rotate(time * 0.06);
      for (let i = 0; i < 10; i++) {
        ctx.rotate((Math.PI * 2) / 10);
        ctx.fillStyle = '#FFE28A';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, h * 0.9);
        ctx.lineTo(28, h * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if (moodWeights.chime > 0.1) {
      ctx.save();
      const alpha = Math.min(0.55, moodWeights.chime * 0.4);
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = '#C9AEFF';
      ctx.lineWidth = h * 0.09;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = -40; x <= w + 40; x += 40) {
        const y = h * 0.22 + Math.sin(x * 0.005 + time * 0.9) * 28;
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 14; i++) {
        const sx = ((i * 197.3) % 1) * w;
        const sy = (0.06 + ((i * 83.7) % 1) * 0.42) * h;
        const tw = 0.4 + 0.6 * Math.sin(time * 2.4 + i * 1.7);
        ctx.globalAlpha = alpha * tw;
        drawStar(ctx, sx, sy, 5 + (i % 3) * 2.5, time * 0.3 + i, 4);
      }
      ctx.restore();
    }

    if (moodWeights.giggle > 0.1) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.22, moodWeights.giggle * 0.16);
      for (let i = 0; i < 12; i++) {
        const px = ((i * 0.093 + 0.04) % 1) * w;
        const py = (0.12 + ((i * 0.27) % 0.48)) * h + Math.sin(time * 2.5 + i) * 10;
        ctx.fillStyle = i % 2 === 0 ? '#FFB2C4' : '#FFE08E';
        ctx.beginPath();
        ctx.arc(px, py, 14 + (i % 3) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (moodWeights.fizz > 0.1) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.24, moodWeights.fizz * 0.18);
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 131.1) % 1) * w;
        const by = h * 0.72 - (((time * 28 + i * 77) % (h * 0.65)));
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx + Math.sin(time + i) * 14, by, 10 + (i % 4) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft drifting clouds (fade smoothly once deep in space, rush vertically during liftoff/descent!)
    const cloudAlpha = spaceMix < 0.75 ? 0.72 * (1 - Math.max(0, (spaceMix - 0.35) / 0.4)) : 0;
    if (cloudAlpha > 0.01) {
      clouds.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.s, c.s);
        ctx.fillStyle = `rgba(255,255,255,${cloudAlpha})`;
        ctx.beginPath();
        ctx.arc(-28, 6, 22, 0, Math.PI * 2);
        ctx.arc(0, -6, 30, 0, Math.PI * 2);
        ctx.arc(32, 6, 22, 0, Math.PI * 2);
        ctx.arc(10, 12, 24, 0, Math.PI * 2);
        ctx.arc(-14, 12, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Rising wind-lift streaks right before & during liftoff!
    if ((hillStage >= 3 && spaceMix < 0.85) || (world && Math.abs(world.transitionVel) > 40)) {
      ctx.save();
      const liftIntensity = world && Math.abs(world.transitionVel) > 40 ? 0.55 : 0.32;
      ctx.strokeStyle = `rgba(255,255,255,${liftIntensity})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const lx = ((i * 0.107 + 0.05) % 1) * w;
        const speed = world && Math.abs(world.transitionVel) > 40 ? 520 : 210;
        const ly = h - ((time * speed + i * 130) % (h + 120));
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 44);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle floating air dust motes / stardust that visibly ride the wind!
    ctx.save();
    dustMotes.forEach((m) => {
      ctx.fillStyle = spaceMix > 0.5 ? `rgba(255,244,190,${m.alpha * 1.15})` : `rgba(255,255,255,${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * (1 + spaceMix * 0.25), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // === THE LIVING BALLOON-HILL (Stage 0..3 swell & face -> Cosmic Cloud-Cradle in Space!) ===
    const swell =
      spaceMix > 0.05
        ? Math.sin(Math.min(1, spaceMix) * Math.PI) * 58
        : charge * 42 + Math.sin(time * (2.2 + hillStage * 1.4)) * (2 + hillStage * 3) + hillBounce * 18;
    const floorY = h * 0.72 - swell * 0.65;

    ctx.save();
    if (spaceMix < 0.92) {
      ctx.globalAlpha = 1 - Math.max(0, (spaceMix - 0.35) / 0.57);

      // Cute fluttering white cloud-wings sprouting on left & right of the hill at Stage 3!
      if (hillStage >= 3 || spaceMix > 0.02) {
        const wingFlap = Math.sin(time * 10) * 0.32;
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(w * 0.5 + s * Math.min(w * 0.34, 340), floorY - 14);
          ctx.rotate(s * wingFlap);
          ctx.fillStyle = 'rgba(255,255,255,0.94)';
          ctx.strokeStyle = '#73D5FF';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(s * 28, 0, 44, 24, s * -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Puffing green Balloon-Hill silhouette!
      const gGrad = ctx.createLinearGradient(0, floorY - 24, 0, h * 0.9);
      gGrad.addColorStop(0, hillStage >= 2 ? '#C4F5BC' : '#D7F2D0');
      gGrad.addColorStop(1, '#AEE8A8');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.moveTo(0, floorY + 16);
      ctx.quadraticCurveTo(w * 0.25, floorY - 20 - swell * 0.35, w * 0.5, floorY - 12 - swell * 0.65);
      ctx.quadraticCurveTo(w * 0.75, floorY - 20 - swell * 0.35, w, floorY + 14);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Glossy balloon-shine on the hill as it inflates!
      if (hillStage >= 1) {
        ctx.fillStyle = `rgba(255,255,255,${0.18 + hillStage * 0.08})`;
        ctx.beginPath();
        ctx.ellipse(w * 0.42, floorY + 2 - swell * 0.28, 66, 16, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // THE GIANT CUTE LIVING FACE ON THE HILL!! (Appears from Stage 1 onward!)
      if (hillStage >= 1 || spaceMix > 0.02) {
        const fx = w * 0.5;
        const fy = floorY + 28 - swell * 0.22;
        const faceAlpha = hillStage >= 2 || spaceMix > 0.02 ? 0.92 : 0.68;
        ctx.save();
        ctx.globalAlpha *= faceAlpha;
        const hillMood = spaceMix > 0.02 ? 'giggle' : hillStage === 1 ? 'sleepy' : hillStage === 2 ? 'happy' : 'gulp';
        drawFace(ctx, fx, fy, 1.35, hillMood, time, 28);
        // Starry sparkle highlights near Stage 3 eyes!
        if (hillStage >= 3 && spaceMix < 0.05) {
          ctx.fillStyle = '#FFF59D';
          drawStar(ctx, fx - 54, fy - 12, 9, time * 3, 4);
          drawStar(ctx, fx + 54, fy - 12, 9, -time * 3, 4);
        }
        ctx.restore();
      }
    }

    // Foreground shelf hill (transforms from cozy warm cream meadow -> glowing lavender-star cosmic cloud shelf!)
    const shelfY = h * 0.81;
    const shelfTop = [lerp(255, 114, spaceMix), lerp(245, 92, spaceMix), lerp(225, 186, spaceMix)];
    const shelfBot = [lerp(246, 68, spaceMix), lerp(228, 56, spaceMix), lerp(197, 128, spaceMix)];
    const hillGrad = ctx.createLinearGradient(0, shelfY - 16, 0, h);
    hillGrad.addColorStop(0, rgbStr(shelfTop));
    hillGrad.addColorStop(1, rgbStr(shelfBot));
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(0, shelfY);
    ctx.quadraticCurveTo(w * 0.28, shelfY - 18, w * 0.5, shelfY - 8);
    ctx.quadraticCurveTo(w * 0.75, shelfY + 6, w, shelfY - 12);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Glowing rim highlight
    ctx.strokeStyle = spaceMix > 0.5 ? 'rgba(220, 210, 255, 0.78)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, shelfY + 2);
    ctx.quadraticCurveTo(w * 0.28, shelfY - 16, w * 0.5, shelfY - 6);
    ctx.quadraticCurveTo(w * 0.75, shelfY + 8, w, shelfY - 10);
    ctx.stroke();

    // Cute smiling Cosmic-Earth peek in the center of the space shelf!
    if (spaceMix > 0.45) {
      const ca = (spaceMix - 0.45) / 0.55;
      ctx.save();
      ctx.globalAlpha = ca * 0.65;
      ctx.fillStyle = '#FFF5B8';
      for (let i = 0; i < 6; i++) {
        const sx = w * (0.08 + i * 0.168);
        const sy = shelfY + 14 + (i % 2) * 16;
        drawStar(ctx, sx, sy, 5.5, time + i, 4);
      }
      ctx.restore();
    }
    ctx.restore();

    // Subtle storybook paper grain overlay (lighter in space so stars stay crisp!)
    const pat = getGrainPattern(ctx);
    if (pat && spaceMix < 0.85) {
      ctx.save();
      ctx.globalAlpha = 1 - spaceMix * 0.85;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Shimmering Translucent Air-Bubble Space Helmet helper!
  function drawSpaceHelmet(ctx, r, alpha) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft luminous glass-air bubble dome
    const hGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    hGrad.addColorStop(0, 'rgba(255,255,255,0.34)');
    hGrad.addColorStop(0.7, 'rgba(160, 232, 255, 0.12)');
    hGrad.addColorStop(1, 'rgba(210, 245, 255, 0.48)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 248, 255, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Curved specular crescent highlight on helmet
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();
    ctx.restore();
  }

  // Draw one of the 5 squishy Air-Makers along the bottom hill
  function drawAirMaker(ctx, m, time, spaceMix = 0) {
    const info = AIR_TYPES[m.airType];
    const breathe = Math.sin(time * 2.5 + m.phase) * 0.035;
    const sx = m.scaleX * (1 + breathe);
    const sy = m.scaleY * (1 - breathe);
    const r = m.radius;
    const floatBob = spaceMix > 0.2 ? Math.sin(time * 2.2 + m.phase) * 6 * spaceMix : 0;

    ctx.save();
    ctx.translate(m.x, m.y + floatBob);

    // Soft ground shadow (fades into starlight halo in Space)
    ctx.fillStyle = spaceMix > 0.5 ? 'rgba(215, 200, 255, 0.22)' : 'rgba(130, 105, 80, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.72, r * 0.92 * sx, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle colored cushion halo underneath so each flavor is unmistakable
    ctx.fillStyle = info.soft;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.65, r * 0.85, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anchor squash/stretch near bottom
    ctx.translate(0, r * 0.58);
    ctx.scale(sx, sy);
    ctx.translate(0, -r * 0.58);

    const sc = r / 46;
    ctx.scale(sc, sc);

    if (m.airType === 'float') {
      // Fluffy Cloud-Sheep!
      // Ears behind cloud puffs
      ctx.fillStyle = '#B8EAFF';
      ctx.strokeStyle = '#5B9BC2';
      ctx.lineWidth = 3;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 34, -4);
        ctx.rotate(s * 0.45);
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Clean fluffy cloud puffs (each circle stroked softly behind, then filled cleanly on top)
      const puffs = [
        [-22, 5, 20],
        [22, 5, 20],
        [-15, -14, 21],
        [15, -14, 21],
        [0, -21, 22],
        [0, 9, 25]
      ];
      ctx.fillStyle = '#73D5FF';
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr + 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFace(ctx, 0, -1, 0.9, m.puffAnim > 0.1 ? 'gulp' : 'happy', time, 14);
    } else if (m.airType === 'toot') {
      // Brass Trumpet-Duck!
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#A66C14';
      ctx.lineWidth = 3;
      // Cute head feather tuft
      ctx.beginPath();
      ctx.moveTo(-6, -34);
      ctx.quadraticCurveTo(-14, -48, 0, -42);
      ctx.quadraticCurveTo(6, -50, 8, -34);
      ctx.fill();
      ctx.stroke();
      // Little wing behind left side
      ctx.fillStyle = '#FFD042';
      ctx.beginPath();
      ctx.ellipse(-34, 6, 11, 8, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Round duck body
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.ellipse(-4, 2, 34, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shiny Brass Trumpet Beak pointing up-right!
      ctx.save();
      ctx.translate(18, -10);
      ctx.rotate(-0.42);
      const bGrad = ctx.createLinearGradient(0, -14, 28, 14);
      bGrad.addColorStop(0, '#FFE47A');
      bGrad.addColorStop(0.5, '#F5A623');
      bGrad.addColorStop(1, '#FFF3B0');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.quadraticCurveTo(14, -8, 28, -17);
      ctx.lineTo(28, 17);
      ctx.quadraticCurveTo(14, 8, -2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Trumpet opening
      ctx.fillStyle = '#9C580F';
      ctx.beginPath();
      ctx.ellipse(28, 0, 5.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawFace(ctx, -8, 0, 0.85, m.puffAnim > 0.1 ? 'gulp' : 'happy', time, 12);
    } else if (m.airType === 'fizz') {
      // Adorable Mint Bubble-Whale!
      ctx.strokeStyle = '#1E7D63';
      ctx.lineWidth = 3;
      // Cute tail on left
      ctx.fillStyle = '#47D6AE';
      ctx.beginPath();
      ctx.moveTo(-28, 8);
      ctx.quadraticCurveTo(-48, -6, -42, -16);
      ctx.quadraticCurveTo(-30, -10, -24, 2);
      ctx.fill();
      ctx.stroke();
      // Spout bubbles on top
      const sp = Math.sin(time * 4) * 3;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeStyle = '#53E0B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -39 + sp, 6, 0, Math.PI * 2);
      ctx.arc(-9, -46 - sp * 0.5, 4.5, 0, Math.PI * 2);
      ctx.arc(10, -45 + sp * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Plump whale body
      ctx.fillStyle = '#6BECC6';
      ctx.strokeStyle = '#1E7D63';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(2, 2, 37, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Creamy belly stripe
      ctx.fillStyle = '#E8FFF7';
      ctx.beginPath();
      ctx.ellipse(4, 19, 26, 11, 0, 0, Math.PI);
      ctx.fill();
      drawFace(ctx, 4, -1, 0.88, m.puffAnim > 0.1 ? 'gulp' : 'happy', time, 15);
    } else if (m.airType === 'chime') {
      // Crystal Star-Bell!
      // Swinging star clapper underneath
      const swing = Math.sin(time * 3.2 + m.phase) * 5 + m.puffAnim * 12;
      ctx.fillStyle = '#FFE066';
      drawStar(ctx, swing, 32, 10, time * 0.8, 5);
      // Bell dome
      const cGrad = ctx.createLinearGradient(-30, -34, 30, 26);
      cGrad.addColorStop(0, '#E3D4FF');
      cGrad.addColorStop(0.5, '#B894FF');
      cGrad.addColorStop(1, '#926DF0');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#5E3DA8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-36, 22);
      ctx.quadraticCurveTo(-30, 8, -28, -8);
      ctx.arc(0, -8, 28, Math.PI, 0);
      ctx.quadraticCurveTo(30, 8, 36, 22);
      ctx.quadraticCurveTo(0, 30, -36, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-13, -14, 7, 13, 0.35, 0, Math.PI * 2);
      ctx.fill();
      // Cute top loop & star
      ctx.fillStyle = '#FFE066';
      drawStar(ctx, 0, -40, 11, -time * 0.6, 4);
      drawFace(ctx, 0, 2, 0.86, m.puffAnim > 0.1 ? 'gulp' : 'happy', time, 14);
    } else if (m.airType === 'giggle') {
      // Patchwork Tickle-Cushion!
      ctx.strokeStyle = '#B8395B';
      ctx.lineWidth = 3;
      // Corner tassels
      ctx.fillStyle = '#FFD36B';
      for (const [tx, ty] of [[-32, -26], [32, -26], [-34, 24], [34, 24]]) {
        ctx.beginPath();
        ctx.arc(tx, ty, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Squishy rounded pillow body
      ctx.fillStyle = '#FF93AC';
      ctx.beginPath();
      ctx.moveTo(-28, -26);
      ctx.quadraticCurveTo(0, -35, 28, -26);
      ctx.quadraticCurveTo(38, 0, 30, 24);
      ctx.quadraticCurveTo(0, 34, -30, 24);
      ctx.quadraticCurveTo(-38, 0, -28, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Playful polka dots
      ctx.fillStyle = 'rgba(255, 245, 220, 0.55)';
      for (const [dx, dy, dr] of [[-20, -14, 5], [22, -12, 4.5], [-21, 14, 4.5], [20, 15, 5.5]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFace(ctx, 0, 0, 0.9, m.puffAnim > 0.1 ? 'gulp' : 'giggle', time, 14);
    }

    // Air-Bubble Space Helmet pops onto Air-Makers in Space!
    if (spaceMix > 0.4) {
      drawSpaceHelmet(ctx, 48, Math.min(1, (spaceMix - 0.4) / 0.45));
    }

    ctx.restore();
  }

  // Draw an organic wobbling translucent Air-Puff!
  function drawAirPuff(ctx, p, time) {
    const primary = AIR_TYPES[p.airs[0]];
    const secondary = p.airs.length > 1 ? AIR_TYPES[p.airs[1]] : null;
    const r = p.radius;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Build smooth organic wobbly outline (10 control points)
    const pts = [];
    const N = 10;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2;
      const wob =
        1 +
        Math.sin(ang * 3 + time * 4.2 + p.phase) * 0.08 +
        Math.cos(ang * 2 - time * 3.1 + p.phase) * 0.06;
      pts.push({
        x: Math.cos(ang) * r * wob,
        y: Math.sin(ang) * r * wob
      });
    }

    const traceBlob = () => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % N];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        if (i === 0) {
          const prev = pts[N - 1];
          ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
        }
        ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
      }
      ctx.closePath();
    };

    // Soft outer glow when grabbed or fresh
    if (p.grabbedBy !== null || p.isStarter) {
      ctx.save();
      ctx.shadowColor = primary.color;
      ctx.shadowBlur = 22;
      traceBlob();
      ctx.fillStyle = rgbStr(primary.rgb, 0.22);
      ctx.fill();
      ctx.restore();
    }

    // Translucent marbled body fill
    traceBlob();
    if (secondary) {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, rgbStr(primary.rgb, 0.62));
      g.addColorStop(0.5, 'rgba(255,255,255,0.58)');
      g.addColorStop(1, rgbStr(secondary.rgb, 0.65));
      ctx.fillStyle = g;
    } else {
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.15);
      g.addColorStop(0, 'rgba(255,255,255,0.82)');
      g.addColorStop(0.55, rgbStr(primary.rgb, 0.48));
      g.addColorStop(1, rgbStr(primary.rgb, 0.72));
      ctx.fillStyle = g;
    }
    ctx.fill();

    // Rim stroke
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Internal rotating translucent wind swirls (makes it unmistakably AIR!)
    ctx.save();
    ctx.rotate(time * 1.4 + p.phase);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0.2, Math.PI * 1.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, Math.PI * 1.25, Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();

    // Glossy soap-bubble specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.22, r * 0.11, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // Flavor micro-emblem inside the air pocket!
    p.airs.forEach((airId, idx) => {
      const ox = p.airs.length > 1 ? (idx === 0 ? -r * 0.26 : r * 0.26) : 0;
      const oy = p.airs.length > 1 ? (idx === 0 ? -r * 0.1 : r * 0.12) : 0;
      const info = AIR_TYPES[airId];
      if (airId === 'float') {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(ox - 5, oy + 2, 5.5, 0, Math.PI * 2);
        ctx.arc(ox + 1, oy - 2, 7, 0, Math.PI * 2);
        ctx.arc(ox + 7, oy + 2, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (airId === 'toot') {
        drawNote(ctx, ox, oy + 2, 13, info.deep, Math.sin(time * 4) * 0.18);
      } else if (airId === 'fizz') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox - 5, oy + 4, 5, 0, Math.PI * 2);
        ctx.arc(ox + 5, oy - 4, 6.5, 0, Math.PI * 2);
        ctx.arc(ox + 7, oy + 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (airId === 'chime') {
        ctx.fillStyle = '#FFFFFF';
        drawStar(ctx, ox, oy, 11, time * 1.4, 4);
      } else if (airId === 'giggle') {
        ctx.strokeStyle = info.deep;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox - 9, oy + 2);
        ctx.quadraticCurveTo(ox - 4, oy - 8, ox, oy + 2);
        ctx.quadraticCurveTo(ox + 4, oy + 10, ox + 9, oy - 2);
        ctx.stroke();
      }
    });

    ctx.restore();
  }

  // Draw one of the 7 quirky inflatable Vessels!
  function drawVessel(ctx, v, time, spaceMix = 0) {
    const inf = v.inflationVisual; // 0 .. 3+
    const isEmpty = v.airs.length === 0 && !v.zipping;
    const primaryAir = v.airs.length > 0 ? AIR_TYPES[v.airs[0]] : null;
    const secondAir = v.airs.length > 1 ? AIR_TYPES[v.airs[1]] : null;

    // Hanging string for the secret sky Star-Sun (dissolves in Space when it becomes Saturn!)
    if (v.kind === 'sun' && spaceMix < 0.75) {
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (spaceMix - 0.25) / 0.5);
      ctx.strokeStyle = 'rgba(130, 118, 150, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(v.anchorX, 0);
      ctx.quadraticCurveTo((v.anchorX + v.x) * 0.5, v.y * 0.5, v.x, v.y - 26 * (0.7 + inf * 0.22));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(v.x, v.y);

    // Ground shadow for floor toys (fades out in zero-G Space!)
    if (v.kind !== 'sun' && !v.zipping && spaceMix < 0.75) {
      const distFromFloor = Math.max(0, v.homeY - v.y);
      const shadowScale = Math.max(0.28, 1 - distFromFloor / 360);
      const shadowAlpha = Math.max(0.05, 0.18 * shadowScale) * (1 - spaceMix / 0.75);
      ctx.save();
      ctx.translate(0, v.homeY - v.y + (22 + Math.min(1, inf) * 14));
      ctx.fillStyle = `rgba(90, 115, 95, ${shadowAlpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, (46 + inf * 10) * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Anticipation magnetic glow ring when a dragged air-puff hovers nearby!
    if (v.anticipation > 0.02) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 9) * 0.07;
      ctx.strokeStyle = `rgba(255,255,255,${v.anticipation * 0.9})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 36;
      ctx.beginPath();
      ctx.arc(0, 0, (56 + inf * 14) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Compute inflation morph: flat pancake (0) -> round chubby (1..2) -> huge taut balloon (3)
    const isRoundSaturn = v.kind === 'sun' && spaceMix > 0.35;
    const flatX = isEmpty && !isRoundSaturn ? 1.12 : 1.0;
    const flatY = isEmpty && !isRoundSaturn ? 0.54 : 1.0;
    const grow = 1 + inf * 0.24;
    const overTrembleX = v.overTimer > 0 ? Math.sin(time * 48) * 3.5 : 0;
    const overTrembleY = v.overTimer > 0 ? Math.cos(time * 54) * 3.5 : 0;
    const giggleWobble = v.airs.includes('giggle') ? Math.sin(time * 11 + v.phase) * 0.065 : 0;
    const squishX = 1 + v.squishProgress * 0.34;
    const squishY = 1 - v.squishProgress * 0.36;

    const totalScaleX = (lerp(flatX, grow, Math.min(1, inf)) + Math.max(0, inf - 1) * 0.24) * v.scaleX * (1 + giggleWobble) * squishX * v.baseScale;
    const totalScaleY = (lerp(flatY, grow, Math.min(1, inf)) + Math.max(0, inf - 1) * 0.24) * v.scaleY * (1 - giggleWobble) * squishY * v.baseScale;

    ctx.translate(overTrembleX, overTrembleY);
    ctx.rotate(v.rotation);

    // Flavor Aura behind the toy when inflated!
    if (inf > 0.2 && primaryAir) {
      ctx.save();
      // Float air gives cute fluttering cloud-wings!
      if (v.airs.includes('float')) {
        const wingFlap = Math.sin(time * 7 + v.phase) * 0.28;
        const wx = 44 * totalScaleX;
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * wx, -4);
          ctx.rotate(s * wingFlap);
          ctx.fillStyle = 'rgba(255,255,255,0.86)';
          ctx.strokeStyle = '#73D5FF';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(s * 12, 0, 16, 10, s * -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      // Subtle colored balloon glow aura
      const auraR = 54 * Math.max(totalScaleX, totalScaleY);
      const aGrad = ctx.createRadialGradient(0, 0, auraR * 0.3, 0, 0, auraR * 1.25);
      aGrad.addColorStop(0, rgbStr(primaryAir.rgb, 0.28));
      aGrad.addColorStop(1, rgbStr(primaryAir.rgb, 0));
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Little tied balloon knot & whimsical curly string at the bottom when inflated!
    if (inf > 0.25 && primaryAir && v.kind !== 'sun') {
      ctx.save();
      const ky = 35 * totalScaleY;
      // Curly ribbon string dangling gently!
      const sway = Math.sin(time * 3.2 + v.phase) * 7;
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, ky + 9);
      ctx.quadraticCurveTo(sway, ky + 22, -sway * 0.5, ky + 34);
      ctx.stroke();

      ctx.fillStyle = primaryAir.color;
      ctx.strokeStyle = primaryAir.deep;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, ky - 4);
      ctx.lineTo(-9, ky + 10);
      ctx.lineTo(9, ky + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Apply body morph transform
    ctx.save();
    ctx.scale(totalScaleX, totalScaleY);

    // Choose facial expression
    let faceMood = 'sleepy';
    if (v.dizzyTimer > 0) faceMood = 'dizzy';
    else if (v.anticipation > 0.25 || v.gulpTimer > 0) faceMood = 'gulp';
    else if (v.overTimer > 0 || v.zipping) faceMood = 'over';
    else if (v.airs.includes('giggle')) faceMood = 'giggle';
    else if (!isEmpty) faceMood = 'happy';

    // Draw specific vessel illustration!
    if (v.kind === 'cat') {
      // PANCAKE-CAT!
      ctx.strokeStyle = '#9E6234';
      ctx.lineWidth = 3;
      // Wagging tail
      ctx.save();
      ctx.translate(34, 10);
      ctx.rotate(Math.sin(time * (isEmpty ? 1.5 : 6) + v.phase) * 0.3);
      ctx.strokeStyle = '#F29D52';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16, -8, 18, -22);
      ctx.stroke();
      ctx.restore();

      // Little stubby paws poking out when round!
      if (inf > 0.2) {
        ctx.fillStyle = '#FFE3B8';
        ctx.strokeStyle = '#9E6234';
        ctx.lineWidth = 2.5;
        for (const [px, py] of [[-24, 28], [24, 28]]) {
          ctx.beginPath();
          ctx.ellipse(px, py, 9, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Ears
      ctx.fillStyle = '#FFBE78';
      ctx.strokeStyle = '#9E6234';
      ctx.lineWidth = 3;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 12, -26);
        ctx.lineTo(s * 28, -46);
        ctx.lineTo(s * 34, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFAEC0';
        ctx.beginPath();
        ctx.moveTo(s * 16, -26);
        ctx.lineTo(s * 26, -39);
        ctx.lineTo(s * 30, -21);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFBE78';
      }

      // Cat body (morphs into huge plump loaf!)
      const cGrad = ctx.createRadialGradient(-10, -12, 8, 0, 0, 44);
      cGrad.addColorStop(0, '#FFF2D6');
      cGrad.addColorStop(1, '#FFC482');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forehead tabby stripes
      ctx.fillStyle = '#E58D42';
      for (const sx of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.ellipse(sx, -24, 2.8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Whiskers
      ctx.strokeStyle = '#9E6234';
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 24, 2);
        ctx.lineTo(s * 38, -1);
        ctx.moveTo(s * 24, 8);
        ctx.lineTo(s * 37, 10);
        ctx.stroke();
      }
      drawFace(ctx, 0, -2, 0.9, faceMood, time, 14);
    } else if (v.kind === 'rock') {
      // SLEEPY PEBBLE-ROCK!
      // Tiny cute green sprout on top
      ctx.strokeStyle = '#4B9B54';
      ctx.fillStyle = '#7ED968';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(2, -31);
      ctx.quadraticCurveTo(4, -44, 0, -48);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-7, -46, 8, 4.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(8, -45, 8, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Smooth river stone silhouette
      const rGrad = ctx.createRadialGradient(-12, -14, 8, 0, 0, 46);
      rGrad.addColorStop(0, '#B9C8D9');
      rGrad.addColorStop(1, '#7D8FA3');
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#4D5C6E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.bezierCurveTo(-44, -18, -22, -34, 2, -33);
      ctx.bezierCurveTo(28, -32, 45, -14, 40, 14);
      ctx.bezierCurveTo(36, 34, -35, 34, -40, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy balloon highlight when inflated!
      if (inf > 0.3) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.ellipse(-15, -16, 12, 6, -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFace(ctx, 0, 2, 0.9, faceMood, time, 15);
    } else if (v.kind === 'teapot') {
      // POLKA-DOT TEAPOT!
      ctx.strokeStyle = '#2B757E';
      ctx.lineWidth = 3;
      // Handle (left)
      ctx.strokeStyle = '#4FBAC4';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(-34, 2, 16, Math.PI * 0.55, Math.PI * 1.48);
      ctx.stroke();
      ctx.strokeStyle = '#2B757E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-34, 2, 20, Math.PI * 0.55, Math.PI * 1.48);
      ctx.stroke();

      // Spout (right)
      ctx.fillStyle = '#5CCAD4';
      ctx.beginPath();
      ctx.moveTo(30, 8);
      ctx.quadraticCurveTo(46, 2, 48, -14);
      ctx.lineTo(39, -16);
      ctx.quadraticCurveTo(36, -4, 26, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Teapot round belly
      const tGrad = ctx.createRadialGradient(-10, -10, 6, 0, 4, 42);
      tGrad.addColorStop(0, '#96ECF2');
      tGrad.addColorStop(1, '#4BBEC9');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 37, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Polka dots
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      for (const [dx, dy] of [[-22, 12], [22, 14], [-18, -12], [20, -10]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clattering dancing lid!
      const lidHop = inf > 0.2 ? Math.abs(Math.sin(time * (4 + inf * 2) + v.phase)) * (5 + inf * 4) : 0;
      ctx.save();
      ctx.translate(0, -25 - lidHop);
      ctx.rotate(lidHop * 0.03 * Math.sin(time * 9));
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -10, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawFace(ctx, 0, 4, 0.88, faceMood, time, 14);
    } else if (v.kind === 'boot') {
      // SUNNY RAINBOOT!
      ctx.strokeStyle = '#B87A14';
      ctx.lineWidth = 3;
      // Boot silhouette (tall cuff + chunky toe!)
      const bGrad = ctx.createLinearGradient(-26, -34, 34, 32);
      bGrad.addColorStop(0, '#FFE97A');
      bGrad.addColorStop(1, '#F7BE2C');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-24, -34);
      ctx.lineTo(14, -34);
      ctx.quadraticCurveTo(16, -4, 16, 4);
      ctx.quadraticCurveTo(42, 4, 42, 22);
      ctx.quadraticCurveTo(42, 34, 22, 34);
      ctx.lineTo(-22, 34);
      ctx.quadraticCurveTo(-30, 34, -28, 14);
      ctx.lineTo(-24, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White top trim & sole
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-25, -36, 40, 8);
      ctx.strokeRect(-25, -36, 40, 8);
      ctx.fillStyle = '#FFF3D1';
      ctx.beginPath();
      ctx.roundRect(-28, 28, 70, 8, 4);
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, -4, -4, 0.82, faceMood, time, 11);
    } else if (v.kind === 'umbrella') {
      // TULIP-UMBRELLA!
      // Wooden J-handle
      ctx.strokeStyle = '#A0643C';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 28);
      ctx.arc(8, 28, 8, Math.PI, 0, true);
      ctx.stroke();

      // Canopy expands wider as it inflates!
      const openFactor = Math.min(1, 0.52 + inf * 0.34);
      const canopyW = 48 * openFactor;
      const uGrad = ctx.createRadialGradient(-8, -22, 6, 0, -10, canopyW + 10);
      uGrad.addColorStop(0, '#FFB5C9');
      uGrad.addColorStop(1, '#F06A93');
      ctx.fillStyle = uGrad;
      ctx.strokeStyle = '#A83259';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(-canopyW, 4);
      ctx.bezierCurveTo(-canopyW, -42, canopyW, -42, canopyW, 4);
      // Scalloped bottom petals
      const scallops = 3;
      const step = (canopyW * 2) / scallops;
      for (let i = scallops - 1; i >= 0; i--) {
        const sx = -canopyW + i * step;
        ctx.quadraticCurveTo(sx + step * 0.5, -7, sx, 4);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top finial tip
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, -37, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, 0, -13, 0.82 * (0.76 + openFactor * 0.25), faceMood, time, 12);
    } else if (v.kind === 'house') {
      // CARDBOARD TINY-HOUSE!
      ctx.strokeStyle = '#9C5540';
      ctx.lineWidth = 3;
      // Cute chimney
      ctx.fillStyle = '#E08265';
      ctx.beginPath();
      ctx.roundRect(14, -40, 13, 22, 3);
      ctx.fill();
      ctx.stroke();

      // Cozy cream walls (swells round!)
      ctx.fillStyle = '#FFF5E1';
      ctx.beginPath();
      ctx.roundRect(-34, -10, 68, 44, 12);
      ctx.fill();
      ctx.stroke();

      // Terracotta roof
      ctx.fillStyle = '#F28466';
      ctx.beginPath();
      ctx.moveTo(-42, -8);
      ctx.quadraticCurveTo(0, -50, 42, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing arched door nestled cleanly below the face
      ctx.fillStyle = isEmpty ? '#C4A484' : '#FFE066';
      ctx.beginPath();
      ctx.arc(0, 26, 7.5, Math.PI, 0);
      ctx.lineTo(7.5, 34);
      ctx.lineTo(-7.5, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, 0, 1, 0.82, faceMood, time, 16);
    } else if (v.kind === 'sun') {
      // HANGING PAPER STAR-SUN -> morphs into GIGANTIC SMILING RINGED SATURN-PLANET in Space!
      if (spaceMix > 0.35) {
        const satAlpha = Math.min(1, (spaceMix - 0.35) / 0.45);
        ctx.save();
        ctx.globalAlpha = satAlpha;
        // Back half of rainbow Saturn ring
        ctx.save();
        ctx.rotate(-0.22);
        ctx.strokeStyle = primaryAir && inf > 0.2 ? primaryAir.color : '#FFB3D9';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 62, 16, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FFF2A6';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 13, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }

      const rays = 10;
      if (spaceMix < 0.85) {
        ctx.save();
        ctx.globalAlpha = 1 - Math.max(0, (spaceMix - 0.35) / 0.5);
        ctx.rotate(time * (0.2 + inf * 0.35));
        ctx.fillStyle = primaryAir && inf > 0.2 ? primaryAir.color : '#FFD75E';
        ctx.strokeStyle = '#C98A1A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i < rays * 2; i++) {
          const rr = i % 2 === 0 ? 38 + inf * 5 : 27;
          const a = (i * Math.PI) / rays;
          const rx = Math.cos(a) * rr;
          const ry = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const planetR = 27 + spaceMix * 11;
      const sGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, planetR + 4);
      sGrad.addColorStop(0, '#FFF8CC');
      sGrad.addColorStop(1, spaceMix > 0.5 ? '#FFB673' : '#FFD452');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#C98A1A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, planetR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawFace(ctx, 0, -2, 0.82 + spaceMix * 0.14, faceMood, time, 12 + spaceMix * 2);

      // Front half of rainbow Saturn ring!
      if (spaceMix > 0.35) {
        const satAlpha = Math.min(1, (spaceMix - 0.35) / 0.45);
        ctx.save();
        ctx.globalAlpha = satAlpha;
        ctx.rotate(-0.22);
        ctx.strokeStyle = primaryAir && inf > 0.2 ? primaryAir.color : '#73D5FF';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 62, 16, 0, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = '#FFF2A6';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 13, 0, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Subtle glossy air-tint sheen across inflated body
    if (inf > 0.2 && primaryAir) {
      ctx.fillStyle = rgbStr(primaryAir.rgb, 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.fill();
      if (secondAir) {
        ctx.fillStyle = rgbStr(secondAir.rgb, 0.14);
        ctx.beginPath();
        ctx.arc(10, 6, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glossy balloon reflection
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-14, -14, 11, 5.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // end body scale

    // Shimmering Air-Bubble Space Helmet around every Toy (except Saturn-Sun) in Space!
    if (spaceMix > 0.42 && v.kind !== 'sun') {
      const helmetR = 48 * Math.max(totalScaleX, totalScaleY);
      drawSpaceHelmet(ctx, helmetR, Math.min(1, (spaceMix - 0.42) / 0.45));
    }

    // Flavor orbiting sparkles / sound rings around inflated toy
    if (inf > 0.25) {
      const orbitR = 46 * Math.max(totalScaleX, totalScaleY);
      if (v.airs.includes('chime')) {
        ctx.fillStyle = '#FFF5B8';
        for (let i = 0; i < 3; i++) {
          const a = time * 1.8 + i * ((Math.PI * 2) / 3) + v.phase;
          drawStar(ctx, Math.cos(a) * orbitR, Math.sin(a) * orbitR * 0.78, 7, time * 2, 4);
        }
      }
      if (v.airs.includes('giggle')) {
        ctx.strokeStyle = '#FF7B9C';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
          const gx = s * (orbitR + 6);
          const gy = Math.sin(time * 12 + s) * 5;
          ctx.beginPath();
          ctx.arc(gx, gy, 8, s > 0 ? -0.7 : Math.PI - 0.7, s > 0 ? 0.7 : Math.PI + 0.7);
          ctx.stroke();
        }
      }
    }

    // Cute orbiting stars when dizzy after landing!
    if (v.dizzyTimer > 0) {
      ctx.fillStyle = '#FFE055';
      for (let i = 0; i < 3; i++) {
        const a = time * 5.2 + i * ((Math.PI * 2) / 3);
        drawStar(ctx, Math.cos(a) * 28, -42 + Math.sin(a) * 8, 7, a, 4);
      }
    }

    ctx.restore();
  }

  // Draw iridescent poppable soap bubble
  function drawBubble(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const wobX = 1 + Math.sin(time * 5 + b.phase) * 0.05;
    const wobY = 1 - Math.sin(time * 5 + b.phase) * 0.05;
    ctx.scale(wobX, wobY);

    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
    g.addColorStop(0, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.55, `hsla(${b.hue}, 90%, 78%, 0.22)`);
    g.addColorStop(0.85, `hsla(${(b.hue + 60) % 360}, 95%, 74%, 0.42)`);
    g.addColorStop(1, 'rgba(255,255,255,0.85)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `hsla(${(b.hue + 110) % 360}, 90%, 82%, 0.85)`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Twin specular sparkles
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.34, -b.r * 0.34, b.r * 0.22, b.r * 0.12, -0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.r * 0.32, b.r * 0.28, b.r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw silky translucent Wind Ribbons (glowing stardust comet trails in Space!)
  function drawWindRibbons(ctx, ribbons, spaceMix = 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ribbons.forEach((rb) => {
      if (rb.points.length < 2) return;
      for (let i = 1; i < rb.points.length; i++) {
        const p0 = rb.points[i - 1];
        const p1 = rb.points[i];
        const life = Math.min(p0.life, p1.life);
        if (life <= 0) continue;
        ctx.strokeStyle =
          spaceMix > 0.5
            ? `rgba(255, 238, 175, ${life * 0.82})`
            : `rgba(255, 255, 255, ${life * 0.72})`;
        ctx.lineWidth = 3 + life * 11;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  // Draw celebratory & feedback particles (notes, stars, ghost-bubbles, balloon-zip trails)
  function drawParticles(ctx, particles) {
    ctx.save();
    particles.forEach((pt) => {
      const a = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.kind === 'note') {
        drawNote(ctx, pt.x, pt.y, pt.size, pt.color, pt.rot);
      } else if (pt.kind === 'star') {
        ctx.fillStyle = pt.color;
        drawStar(ctx, pt.x, pt.y, pt.size * (0.4 + a * 0.6), pt.rot, 4);
      } else if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3.5 * a;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.8 - a * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'ghost') {
        // Empty-toy wordless hint: hollow dashed air bubble!
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // Draw wordless subtle onboarding cue pointing from starter puff to Pancake-Cat
  function drawOnboardingCue(ctx, puff, targetVessel, time, alpha) {
    if (!puff || !targetVessel || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Gentle expanding ripple around the starter puff
    const cycle = (time * 0.75) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${(1 - cycle) * 0.85})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.radius + 6 + cycle * 28, 0, Math.PI * 2);
    ctx.stroke();

    // Soft curved dotted breeze path into the flat Pancake-Cat
    const mx = (puff.x + targetVessel.x) * 0.5;
    const my = Math.min(puff.y, targetVessel.y) - 44;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 12]);
    ctx.lineDashOffset = -time * 42;
    ctx.beginPath();
    ctx.moveTo(puff.x, puff.y);
    ctx.quadraticCurveTo(mx, my, targetVessel.x, targetVessel.y - 16);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving little glowing air dot riding along the curve
    const t = (time * 0.65) % 1;
    const omt = 1 - t;
    const dx = omt * omt * puff.x + 2 * omt * t * mx + t * t * targetVessel.x;
    const dy = omt * omt * puff.y + 2 * omt * t * my + t * t * (targetVessel.y - 16);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw minimal zero-text top-corner icon buttons (Sound, Sky-Toggle after discovery, & Pinwheel Reset)
  function drawCornerButtons(ctx, buttons, muted, pinwheelAngle, world) {
    // 1) Sound button (top-left)
    const sb = buttons.sound;
    ctx.save();
    ctx.translate(sb.x, sb.y);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.strokeStyle = 'rgba(120,145,170,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, sb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Speaker icon
    ctx.fillStyle = muted ? '#A39BB0' : '#4E6B8A';
    ctx.strokeStyle = muted ? '#A39BB0' : '#4E6B8A';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-4, -5);
    ctx.lineTo(3, -11);
    ctx.lineTo(3, 11);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();

    if (muted) {
      ctx.strokeStyle = '#E6677F';
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(15, 5);
      ctx.moveTo(15, -5);
      ctx.lineTo(8, 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(5, 0, 6, -0.7, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, 0, 11, -0.75, 0.75);
      ctx.stroke();
    }
    ctx.restore();

    // 2) Sky-Toggle Button (appears ONLY once the player discovers Space! Sun in Space / Saturn in Meadow)
    if (world && world.hasVisitedSpace && buttons.sky) {
      const kb = buttons.sky;
      const inSpace = world.spaceMix > 0.5;
      ctx.save();
      ctx.translate(kb.x, kb.y);
      ctx.fillStyle = inSpace ? 'rgba(255,250,232,0.88)' : 'rgba(66,52,126,0.86)';
      ctx.strokeStyle = inSpace ? 'rgba(255,204,80,0.65)' : 'rgba(186,162,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, kb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (inSpace) {
        // Warm sunny icon -> tap to glide back down to the sunny meadow!
        ctx.fillStyle = '#FFBE3B';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFBE3B';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
          ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
          ctx.stroke();
        }
      } else {
        // Cute ringed Saturn planet icon -> tap to fly back up to Space anytime!
        ctx.save();
        ctx.rotate(-0.28);
        ctx.strokeStyle = '#9BE2FF';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFD46E';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3) Pinwheel Whirl-Reset button (top-right)
    const rb = buttons.reset;
    ctx.save();
    ctx.translate(rb.x, rb.y);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.strokeStyle = 'rgba(120,145,170,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, rb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(pinwheelAngle);
    const bladeColors = ['#73D5FF', '#FFD054', '#63EBC1', '#FF8DA6'];
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = bladeColors[i];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, -4, 15, -13);
      ctx.quadraticCurveTo(3, -15, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#5E6E82';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  window.Kuuki.art = {
    drawBackground,
    drawAirMaker,
    drawAirPuff,
    drawVessel,
    drawBubble,
    drawWindRibbons,
    drawParticles,
    drawOnboardingCue,
    drawCornerButtons
  };
})();

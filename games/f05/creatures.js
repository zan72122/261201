// 6 Real Household Objects (with directional lamp lighting & tactile materials)
// + 15 Real Animal Shadow-Puppet Silhouettes cast onto the living room wall!
// Origin (0, 0) is bottom-center (resting contact point on oak table / wall base).
(function (global) {
  'use strict';

  const BASE_IDS = ['teapot', 'can', 'banana', 'boot', 'plant', 'horn'];

  const HYBRID_LIST = [
    { id: 'can+teapot',     parents: ['can', 'teapot'],     animal: 'elephant' },
    { id: 'banana+teapot',  parents: ['banana', 'teapot'],  animal: 'duck' },
    { id: 'boot+teapot',    parents: ['boot', 'teapot'],    animal: 'ostrich' },
    { id: 'plant+teapot',   parents: ['plant', 'teapot'],   animal: 'turtle' },
    { id: 'horn+teapot',    parents: ['horn', 'teapot'],    animal: 'whale' },
    { id: 'banana+can',     parents: ['banana', 'can'],     animal: 'giraffe' },
    { id: 'boot+can',       parents: ['boot', 'can'],       animal: 'penguin' },
    { id: 'can+plant',      parents: ['can', 'plant'],      animal: 'butterfly' },
    { id: 'can+horn',       parents: ['can', 'horn'],       animal: 'dino' },
    { id: 'banana+boot',    parents: ['banana', 'boot'],    animal: 'dog' },
    { id: 'banana+plant',   parents: ['banana', 'plant'],   animal: 'snail' },
    { id: 'banana+horn',    parents: ['banana', 'horn'],    animal: 'cat' },
    { id: 'boot+plant',     parents: ['boot', 'plant'],     animal: 'rabbit' },
    { id: 'boot+horn',      parents: ['boot', 'horn'],      animal: 'flamingo' },
    { id: 'horn+plant',     parents: ['horn', 'plant'],     animal: 'owl' },
  ];

  const HYBRID_MAP = Object.fromEntries(HYBRID_LIST.map((h) => [h.id, h]));

  function getPairId(a, b) {
    if (a === b) return 'twin:' + a;
    return [a, b].sort().join('+');
  }

  function getHybrid(id) {
    return HYBRID_MAP[id] || null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // Helper for directional lighting shift (-1 = light from left, +1 = light from right)
  function lightOffset(st, mag = 16) {
    return (st.lightDir ?? -0.4) * mag;
  }

  // =========================================================================
  // 6 REAL EVERYDAY HOUSEHOLD OBJECTS (Tabletop Material Rendering + Shadow Mode)
  // =========================================================================

  // 1. Ceramic Glazed Teapot (とうきの きゅうす)
  function drawTeapotReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';
    const lx = lightOffset(st, 14);
    const lidRattle = st.rock ? Math.abs(st.rock) * 5 : 0;

    ctx.save();
    // Handle (left)
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = sh ? shCol : '#B86446';
    ctx.beginPath();
    ctx.arc(-28, -33, 16, Math.PI * 0.52, Math.PI * 1.54);
    ctx.stroke();
    if (!sh) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255, 240, 224, 0.45)';
      ctx.beginPath();
      ctx.arc(-29, -34, 17, Math.PI * 0.85, Math.PI * 1.45);
      ctx.stroke();
    }

    // Curved Spout (right)
    ctx.fillStyle = sh ? shCol : '#C97252';
    ctx.beginPath();
    ctx.moveTo(23, -22);
    ctx.bezierCurveTo(40, -24, 46, -40, 49, -52);
    ctx.lineTo(41, -55);
    ctx.bezierCurveTo(37, -42, 33, -36, 22, -37);
    ctx.closePath();
    ctx.fill();

    // Foot ring
    ctx.fillStyle = sh ? shCol : '#8E4933';
    roundRectPath(ctx, -22, -8, 44, 8, 3);
    ctx.fill();

    // Main Ceramic Pot Body with realistic 3D radial glaze shading
    if (sh) {
      ctx.fillStyle = shCol;
    } else {
      const grad = ctx.createRadialGradient(lx, -44, 5, 0, -32, 42);
      grad.addColorStop(0, '#F5C4A6');
      grad.addColorStop(0.42, '#D77D5C');
      grad.addColorStop(0.85, '#9F4F36');
      grad.addColorStop(1, '#783622');
      ctx.fillStyle = grad;
    }
    ctx.beginPath();
    ctx.ellipse(0, -32, 34, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!sh) {
      // Subtle cream ceramic band & specular glaze reflection
      ctx.strokeStyle = 'rgba(250, 240, 224, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -32, 31, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 242, 0.52)';
      ctx.beginPath();
      ctx.ellipse(lx * 0.85 - 4, -44, 11, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Porcelain Lid & Knob
    ctx.save();
    ctx.translate(0, -lidRattle);
    ctx.fillStyle = sh ? shCol : '#F4ECE0';
    ctx.beginPath();
    ctx.ellipse(0, -59, 19, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sh ? shCol : '#D77D5C';
    ctx.beginPath();
    ctx.arc(0, -67, 6.2, 0, Math.PI * 2);
    ctx.fill();
    if (!sh) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(lx * 0.15 - 2, -69, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // 2. Enamel Metal Garden Watering Can (みどりの じょうろ)
  function drawCanReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';
    const lx = lightOffset(st, 12);

    ctx.save();
    // Curved rear & top carrying handle
    ctx.strokeStyle = sh ? shCol : '#3F6E54';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.bezierCurveTo(-46, -24, -44, -68, -14, -68);
    ctx.quadraticCurveTo(4, -68, 12, -55);
    ctx.stroke();

    // Long watering neck + brass rose nozzle (right)
    ctx.fillStyle = sh ? shCol : '#4D8063';
    ctx.beginPath();
    ctx.moveTo(16, -18);
    ctx.lineTo(50, -54);
    ctx.lineTo(44, -60);
    ctx.lineTo(14, -34);
    ctx.closePath();
    ctx.fill();

    // Brass sprinkler rose
    ctx.save();
    ctx.translate(50, -58);
    ctx.rotate(-0.72);
    ctx.fillStyle = sh ? shCol : '#D4A54D';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!sh) {
      ctx.fillStyle = '#8F6822';
      for (const dy of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.arc(2.5, dy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Cylindrical enameled metal can body
    if (sh) {
      ctx.fillStyle = shCol;
    } else {
      const grad = ctx.createLinearGradient(-28 + lx * 0.5, 0, 28 + lx * 0.5, 0);
      grad.addColorStop(0, '#3D6B51');
      grad.addColorStop(0.32, '#78B08E');
      grad.addColorStop(0.65, '#4F8466');
      grad.addColorStop(1, '#2D523E');
      ctx.fillStyle = grad;
    }
    ctx.beginPath();
    ctx.moveTo(-26, -50);
    ctx.lineTo(22, -50);
    ctx.lineTo(25, -4);
    ctx.quadraticCurveTo(25, 0, 18, 0);
    ctx.lineTo(-22, 0);
    ctx.quadraticCurveTo(-28, 0, -28, -4);
    ctx.closePath();
    ctx.fill();

    // Top rim & dark interior opening
    ctx.fillStyle = sh ? shCol : '#2E4F3D';
    ctx.beginPath();
    ctx.ellipse(-2, -50, 24, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!sh) {
      ctx.strokeStyle = '#9BC9AC';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Subtle metal rib bands
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, -34); ctx.lineTo(23, -34);
      ctx.moveTo(-27, -14); ctx.lineTo(24, -14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Bunch of Real Ripe Bananas (バナナ)
  function drawBananaReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';
    const lx = lightOffset(st, 10);

    ctx.save();
    // Draw 3 overlapping curved bananas in a real hand-bunch
    const fingers = [
      { ox: -4, oy: -4, rot: -0.18, s: 0.94, c1: '#E5BD3E', c2: '#B88D22' },
      { ox: 4,  oy: -2, rot: 0.04,  s: 1.00, c1: '#F7D75C', c2: '#CCA12B' },
      { ox: 12, oy: 2,  rot: 0.22,  s: 0.92, c1: '#FCE274', c2: '#D4A832' },
    ];

    fingers.forEach((f) => {
      ctx.save();
      ctx.translate(f.ox, f.oy);
      ctx.rotate(f.rot);
      ctx.scale(f.s, f.s);

      if (sh) {
        ctx.fillStyle = shCol;
      } else {
        const g = ctx.createLinearGradient(-32 + lx, -48, 30, 0);
        g.addColorStop(0, f.c1);
        g.addColorStop(0.6, '#E8BE3C');
        g.addColorStop(1, f.c2);
        ctx.fillStyle = g;
      }
      ctx.beginPath();
      ctx.moveTo(-26, -48);
      ctx.bezierCurveTo(-34, -14, -6, 6, 32, -8);
      ctx.bezierCurveTo(40, -11, 42, -16, 36, -19);
      ctx.bezierCurveTo(6, -14, -14, -26, -16, -50);
      ctx.closePath();
      ctx.fill();

      if (!sh) {
        // Longitudinal ridge highlight & dark brown tip
        ctx.strokeStyle = 'rgba(255, 252, 224, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-21, -43);
        ctx.bezierCurveTo(-22, -18, 0, -5, 31, -13);
        ctx.stroke();

        ctx.fillStyle = '#593D22';
        ctx.beginPath();
        ctx.arc(37, -14, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Woody green-brown stem crown joining the bunch
    ctx.fillStyle = sh ? shCol : '#6E6632';
    ctx.beginPath();
    ctx.moveTo(-34, -56);
    ctx.lineTo(-14, -62);
    ctx.lineTo(-10, -45);
    ctx.lineTo(-29, -42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 4. Yellow Rubber Rain Boot (きいろの ながぐつ)
  function drawBootReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';
    const lx = lightOffset(st, 12);

    ctx.save();
    // Main molded rubber shaft & rounded toe
    if (sh) {
      ctx.fillStyle = shCol;
    } else {
      const grad = ctx.createLinearGradient(-26 + lx * 0.5, -50, 34 + lx * 0.5, -20);
      grad.addColorStop(0, '#C99824');
      grad.addColorStop(0.35, '#F5CE4E');
      grad.addColorStop(0.75, '#E2B32E');
      grad.addColorStop(1, '#B8881B');
      ctx.fillStyle = grad;
    }
    ctx.beginPath();
    ctx.moveTo(-22, -74);
    ctx.lineTo(14, -74);
    ctx.lineTo(14, -30);
    ctx.bezierCurveTo(36, -28, 44, -18, 44, -8);
    ctx.lineTo(-24, -8);
    ctx.lineTo(-24, -70);
    ctx.quadraticCurveTo(-24, -74, -22, -74);
    ctx.closePath();
    ctx.fill();

    // Darker ochre-brown treaded rubber sole + heel
    ctx.fillStyle = sh ? shCol : '#6E4C2D';
    ctx.beginPath();
    ctx.moveTo(-25, -9);
    ctx.lineTo(45, -9);
    ctx.quadraticCurveTo(46, 0, 36, 0);
    ctx.lineTo(-20, 0);
    ctx.quadraticCurveTo(-26, 0, -25, -9);
    ctx.closePath();
    ctx.fill();

    // Rolled cuff collar & glossy rubber highlight
    ctx.fillStyle = sh ? shCol : '#EFE4C8';
    roundRectPath(ctx, -25, -77, 42, 8.5, 4);
    ctx.fill();

    if (!sh) {
      // Soft matte-gloss rubber vertical reflection
      ctx.fillStyle = 'rgba(255, 250, 224, 0.45)';
      roundRectPath(ctx, -12 + lx * 0.3, -64, 7, 42, 3.5);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(24, -18, 9, 3.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Pull tab at back
      ctx.fillStyle = '#C79624';
      roundRectPath(ctx, -29, -74, 6, 12, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Real Potted Houseplant (かんようしょくぶつ)
  function drawPlantReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';
    const lx = lightOffset(st, 10);
    const t = st.time || 0;
    const wind = st.wind || 0; // Real flutter speed when near the Table Fan or Evening Breeze!
    const swayAmt = 0.04 + wind * 0.24;
    const swayFreq = 2.1 + wind * 11;

    ctx.save();
    // 5 Botanical leaves sprouting from the soil
    const leaves = [
      { ang: -0.78, len: 52, w: 17, col: '#3B7A4A' },
      { ang: -0.35, len: 64, w: 19, col: '#4E945C' },
      { ang: 0.04,  len: 68, w: 20, col: '#5AA365' },
      { ang: 0.42,  len: 60, w: 18, col: '#468754' },
      { ang: 0.84,  len: 48, w: 16, col: '#366E43' },
    ];

    leaves.forEach((lf, i) => {
      const flutter = Math.sin(t * swayFreq + i * 1.1 + (st.phase || 0)) * swayAmt;
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(lf.ang + flutter);

      // Stem
      ctx.strokeStyle = sh ? shCol : '#2E5E39';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -lf.len * 0.45);
      ctx.stroke();

      // Leaf blade
      ctx.fillStyle = sh ? shCol : lf.col;
      ctx.beginPath();
      ctx.moveTo(0, -lf.len * 0.3);
      ctx.bezierCurveTo(-lf.w, -lf.len * 0.58, -lf.w * 0.85, -lf.len * 0.92, 0, -lf.len);
      ctx.bezierCurveTo(lf.w * 0.85, -lf.len * 0.92, lf.w, -lf.len * 0.58, 0, -lf.len * 0.3);
      ctx.closePath();
      ctx.fill();

      if (!sh) {
        // Leaf center vein & soft sunlight edge
        ctx.strokeStyle = 'rgba(218, 245, 205, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -lf.len * 0.35);
        ctx.lineTo(0, -lf.len * 0.88);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Unglazed Terracotta Clay Pot
    if (sh) {
      ctx.fillStyle = shCol;
    } else {
      const potG = ctx.createLinearGradient(-24 + lx * 0.5, 0, 24 + lx * 0.5, 0);
      potG.addColorStop(0, '#A25335');
      potG.addColorStop(0.35, '#D87D56');
      potG.addColorStop(0.75, '#BD6440');
      potG.addColorStop(1, '#843E24');
      ctx.fillStyle = potG;
    }
    ctx.beginPath();
    ctx.moveTo(-24, -34);
    ctx.lineTo(24, -34);
    ctx.lineTo(18, 0);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();

    // Terracotta pot lip rim
    ctx.fillStyle = sh ? shCol : '#CF754E';
    roundRectPath(ctx, -27, -42, 54, 10, 3.5);
    ctx.fill();
    if (!sh) {
      ctx.fillStyle = 'rgba(72, 46, 30, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, -42, 23, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Brass Toy Trumpet / Horn (しんちゅうの ラッパおもちゃ)
  function drawHornReal(ctx, st) {
    const sh = !!st.isShadow;
    const shCol = st.shadowColor || '#26201C';

    ctx.save();
    ctx.translate(-34, -22);
    ctx.rotate(-0.18);

    // Wooden mouthpiece (left)
    ctx.fillStyle = sh ? shCol : '#9C6236';
    roundRectPath(ctx, -6, -6, 12, 12, 3);
    ctx.fill();

    // Main gleaming brass tube & flared bell
    if (sh) {
      ctx.fillStyle = shCol;
    } else {
      const g = ctx.createLinearGradient(0, -24, 0, 24);
      g.addColorStop(0, '#FFF1B8');
      g.addColorStop(0.32, '#E5B443');
      g.addColorStop(0.7, '#B88320');
      g.addColorStop(1, '#F3CD68');
      ctx.fillStyle = g;
    }
    ctx.beginPath();
    ctx.moveTo(5, -5.5);
    ctx.lineTo(42, -7.5);
    ctx.quadraticCurveTo(60, -12, 70, -28);
    ctx.quadraticCurveTo(76, 0, 70, 28);
    ctx.quadraticCurveTo(60, 12, 42, 7.5);
    ctx.lineTo(5, 5.5);
    ctx.closePath();
    ctx.fill();

    // Brass finger valves on top
    ctx.fillStyle = sh ? shCol : '#D9A83B';
    for (let i = 0; i < 3; i++) {
      roundRectPath(ctx, 18 + i * 8, -16, 5, 10, 2);
      ctx.fill();
    }

    if (!sh) {
      // Inner dark bronze bell recess
      ctx.fillStyle = '#7E5412';
      ctx.beginPath();
      ctx.ellipse(70, 0, 6, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCE69B';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Metallic highlight streak
      ctx.strokeStyle = 'rgba(255, 252, 232, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, -2.5);
      ctx.lineTo(46, -4.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  const OBJECT_RENDERERS = {
    teapot: drawTeapotReal,
    can: drawCanReal,
    banana: drawBananaReal,
    boot: drawBootReal,
    plant: drawPlantReal,
    horn: drawHornReal,
  };

  // =========================================================================
  // 15 REAL ANIMAL SHADOW-PUPPET SILHOUETTES (Cast onto the Living Room Wall!)
  // Clean crisp shadow cutouts with subtle light-gap eye pinholes!
  // =========================================================================

  function cutEyeHole(ctx, x, y, r, wallTint) {
    ctx.save();
    ctx.fillStyle = wallTint || 'rgba(248, 240, 224, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAnimalShadow(ctx, animal, st) {
    const col = st.shadowColor || 'rgba(34, 28, 26, 0.84)';
    const eyeCol = st.wallTint || 'rgba(246, 236, 218, 0.72)';
    const t = st.time || 0;
    const motion = (st.wind || 0) * 1.4 + (st.rock ? Math.abs(st.rock) * 2.2 : 0) + 0.18;
    const wave = Math.sin(t * (3.5 + (st.wind || 0) * 8) + (st.phase || 0)) * motion;

    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (animal === 'elephant') {
      // Plump elephant body, legs, big flapping ear, curving raised trunk!
      ctx.beginPath();
      ctx.ellipse(-6, -44, 34, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      roundRectPath(ctx, -32, -26, 13, 26, 5); ctx.fill();
      roundRectPath(ctx, -10, -26, 13, 26, 5); ctx.fill();
      roundRectPath(ctx, 12, -26, 13, 26, 5); ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(24, -60, 20, 0, Math.PI * 2);
      ctx.fill();
      // Flapping big ear
      ctx.save();
      ctx.translate(10, -64);
      ctx.rotate(-0.2 + wave * 0.25);
      ctx.beginPath();
      ctx.ellipse(-10, 4, 16, 22, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Curved raised trunk
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(38, -56);
      ctx.bezierCurveTo(58, -52, 64, -76 + wave * 10, 50, -86 + wave * 12);
      ctx.stroke();
      // Tail
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-38, -44);
      ctx.quadraticCurveTo(-50, -34, -46, -24);
      ctx.stroke();
      cutEyeHole(ctx, 30, -64, 3.2, eyeCol);
    } else if (animal === 'duck') {
      // Plump swimming/standing duck with curved neck & beak
      ctx.beginPath();
      ctx.ellipse(-6, -28, 34, 21, -0.06, 0, Math.PI * 2);
      ctx.fill();
      // Pointed tail
      ctx.beginPath();
      ctx.moveTo(-34, -32); ctx.lineTo(-50, -48); ctx.lineTo(-28, -42); ctx.closePath(); ctx.fill();
      // Neck & head
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(18, -34);
      ctx.quadraticCurveTo(26, -54, 24, -68);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, -72, 15, 0, Math.PI * 2);
      ctx.fill();
      // Duck bill
      ctx.beginPath();
      ctx.ellipse(42, -70 + wave * 3, 14, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Feet
      roundRectPath(ctx, -10, -12, 8, 12, 3); ctx.fill();
      roundRectPath(ctx, 6, -12, 8, 12, 3); ctx.fill();
      cutEyeHole(ctx, 27, -75, 3, eyeCol);
    } else if (animal === 'ostrich') {
      // Tall striding ostrich with long legs & neck
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-8, -44); ctx.lineTo(-14 + wave * 8, 0);
      ctx.moveTo(8, -44); ctx.lineTo(16 - wave * 8, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-2, -52, 26, 20, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Plume tail
      ctx.beginPath();
      ctx.ellipse(-28, -58, 14, 9, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Tall neck & head
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(16, -58);
      ctx.quadraticCurveTo(28, -78, 22, -102);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(22, -104, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(30, -107); ctx.lineTo(48, -103); ctx.lineTo(30, -98); ctx.closePath(); ctx.fill();
      cutEyeHole(ctx, 25, -106, 2.6, eyeCol);
    } else if (animal === 'turtle') {
      // Domed turtle shell, outstretched head, 4 flippers
      ctx.beginPath();
      ctx.arc(-4, -16, 36, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-26, -8, 13, 7, -0.15, 0, Math.PI * 2);
      ctx.ellipse(20, -8, 13, 7, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Outstretched head
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(26, -24);
      ctx.quadraticCurveTo(44, -26, 46, -42 + wave * 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(46, -46 + wave * 5, 12, 0, Math.PI * 2);
      ctx.fill();
      // Tiny tail
      ctx.beginPath();
      ctx.moveTo(-38, -16); ctx.lineTo(-50, -14); ctx.lineTo(-38, -10); ctx.closePath(); ctx.fill();
      cutEyeHole(ctx, 50, -48 + wave * 5, 2.8, eyeCol);
    } else if (animal === 'whale') {
      // Plump whale body, sweeping tail fluke, fountain spray arcs
      ctx.save();
      ctx.translate(0, -34);
      ctx.beginPath();
      ctx.ellipse(6, 0, 42, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail
      ctx.save();
      ctx.translate(-34, 4);
      ctx.rotate(wave * 0.25);
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(-20, -24, -26, -14);
      ctx.quadraticCurveTo(-14, 0, -26, 14);
      ctx.quadraticCurveTo(-18, 22, 4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Water spray arcs from blowhole
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(14, -24); ctx.quadraticCurveTo(4, -52, -8, -46);
      ctx.moveTo(14, -24); ctx.quadraticCurveTo(24, -52, 36, -46);
      ctx.stroke();
      cutEyeHole(ctx, 28, -4, 3.2, eyeCol);
      ctx.restore();
    } else if (animal === 'giraffe') {
      // Long legs, sloped body, tall graceful neck & tiny horns
      ctx.lineWidth = 6.5;
      for (const lx of [-20, -10, 8, 18]) {
        ctx.beginPath();
        ctx.moveTo(lx, -42); ctx.lineTo(lx, 0);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(-2, -46, 24, 15, -0.22, 0, Math.PI * 2);
      ctx.fill();
      // Long giraffe neck
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(12, -52);
      ctx.lineTo(28 + wave * 4, -106);
      ctx.stroke();
      // Head & snout
      ctx.beginPath();
      ctx.ellipse(34 + wave * 4, -108, 13, 8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Little ossicones & ears
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(26 + wave * 4, -114); ctx.lineTo(24 + wave * 4, -124);
      ctx.moveTo(31 + wave * 4, -114); ctx.lineTo(31 + wave * 4, -124);
      ctx.stroke();
      cutEyeHole(ctx, 35 + wave * 4, -110, 2.5, eyeCol);
    } else if (animal === 'penguin') {
      // Upright penguin silhouette with outstretched flippers
      ctx.beginPath();
      ctx.ellipse(0, -44, 24, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -82, 17, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.beginPath();
      ctx.moveTo(14, -86); ctx.lineTo(32, -80); ctx.lineTo(14, -76); ctx.closePath(); ctx.fill();
      // Outstretched flippers
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 20, -56);
        ctx.rotate(dir * (0.55 + wave * 0.25));
        ctx.beginPath();
        ctx.ellipse(dir * 10, 8, 8, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Feet
      ctx.beginPath();
      ctx.ellipse(-10, -4, 12, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(12, -4, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      cutEyeHole(ctx, 6, -84, 2.8, eyeCol);
    } else if (animal === 'butterfly') {
      // Large graceful symmetrical fluttering butterfly silhouette!
      ctx.save();
      ctx.translate(0, -54);
      const flapScale = 1 - Math.abs(Math.sin(t * (4 + (st.wind || 0) * 10))) * 0.22;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir * flapScale, 1);
        // Upper wing
        ctx.beginPath();
        ctx.moveTo(4, -4);
        ctx.bezierCurveTo(22, -48, 62, -44, 54, -4);
        ctx.bezierCurveTo(48, 12, 22, 10, 4, 4);
        ctx.closePath();
        ctx.fill();
        // Lower wing
        ctx.beginPath();
        ctx.moveTo(4, 4);
        ctx.bezierCurveTo(24, 4, 46, 26, 32, 42);
        ctx.bezierCurveTo(18, 46, 8, 28, 4, 14);
        ctx.closePath();
        ctx.fill();
        // Cutout wing spot
        cutEyeHole(ctx, 32, -16, 6, eyeCol);
        ctx.restore();
      }
      // Body & antennae
      ctx.beginPath();
      ctx.ellipse(0, 2, 6, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, -24); ctx.quadraticCurveTo(-12, -42, -18, -40);
      ctx.moveTo(2, -24); ctx.quadraticCurveTo(12, -42, 18, -40);
      ctx.stroke();
      ctx.restore();
    } else if (animal === 'dino') {
      // Friendly long-necked Brontosaurus silhouette
      ctx.beginPath();
      ctx.ellipse(-4, -36, 32, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      roundRectPath(ctx, -26, -24, 12, 24, 5); ctx.fill();
      roundRectPath(ctx, 8, -24, 12, 24, 5); ctx.fill();
      // Long sweeping tail (left)
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-30, -34);
      ctx.quadraticCurveTo(-56, -24, -64, -8);
      ctx.stroke();
      // Long curving neck & friendly head (right)
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(18, -42);
      ctx.bezierCurveTo(32, -62, 34, -86, 40, -98 + wave * 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(48, -98 + wave * 5, 15, 10, 0.1, 0, Math.PI * 2);
      ctx.fill();
      cutEyeHole(ctx, 49, -100 + wave * 5, 2.8, eyeCol);
    } else if (animal === 'dog') {
      // Cute sitting puppy silhouette with floppy ear & wagging tail
      ctx.beginPath();
      ctx.ellipse(-6, -28, 26, 22, -0.25, 0, Math.PI * 2);
      ctx.fill();
      roundRectPath(ctx, 4, -28, 10, 28, 5); ctx.fill();
      roundRectPath(ctx, -22, -18, 12, 18, 5); ctx.fill();
      // Head & snout
      ctx.beginPath();
      ctx.arc(16, -62, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(32, -58, 14, 9, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Floppy ear
      ctx.beginPath();
      ctx.ellipse(6, -56, 8, 18, 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Wagging tail
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-28, -24);
      ctx.quadraticCurveTo(-44, -40 + wave * 12, -38, -54 + wave * 10);
      ctx.stroke();
      cutEyeHole(ctx, 22, -66, 3, eyeCol);
    } else if (animal === 'snail') {
      // Real garden snail silhouette with round shell & two upright antennae
      ctx.beginPath();
      ctx.ellipse(0, -9, 44, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Round spiral shell
      ctx.beginPath();
      ctx.arc(-10, -34, 28, 0, Math.PI * 2);
      ctx.fill();
      // Subtle spiral cutout line on shell
      ctx.save();
      ctx.strokeStyle = eyeCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(-10, -34, 14, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
      // Head & swaying eyestalks
      ctx.beginPath();
      ctx.arc(34, -22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, -30); ctx.lineTo(42 + wave * 5, -52);
      ctx.moveTo(39, -28); ctx.lineTo(50 + wave * 5, -48);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(42 + wave * 5, -53, 4, 0, Math.PI * 2);
      ctx.arc(50 + wave * 5, -49, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (animal === 'cat') {
      // Classic sitting cat silhouette with pointy ears & graceful S-tail!
      ctx.beginPath();
      ctx.ellipse(-4, -30, 24, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4, -68, 19, 0, Math.PI * 2);
      ctx.fill();
      // Pointy cat ears
      ctx.beginPath();
      ctx.moveTo(-12, -78); ctx.lineTo(-14, -104); ctx.lineTo(2, -84); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -84); ctx.lineTo(20, -104); ctx.lineTo(22, -78); ctx.closePath(); ctx.fill();
      // Graceful curving tail
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-22, -12);
      ctx.bezierCurveTo(-50, -12, -52, -58, -32 + wave * 8, -72);
      ctx.stroke();
      cutEyeHole(ctx, -2, -70, 3, eyeCol);
      cutEyeHole(ctx, 11, -70, 3, eyeCol);
    } else if (animal === 'rabbit') {
      // Classic hand-shadow sitting rabbit with two long upright ears & cotton tail!
      ctx.beginPath();
      ctx.ellipse(-6, -26, 26, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fluffy cotton tail
      ctx.beginPath();
      ctx.arc(-32, -20, 10, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(14, -52, 18, 0, Math.PI * 2);
      ctx.fill();
      // Two tall bunny ears
      ctx.save();
      ctx.translate(8, -68);
      ctx.rotate(-0.2 + wave * 0.14);
      ctx.beginPath(); ctx.ellipse(0, -22, 8, 25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(18, -68);
      ctx.rotate(0.18 - wave * 0.14);
      ctx.beginPath(); ctx.ellipse(0, -22, 8, 25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      cutEyeHole(ctx, 21, -54, 3, eyeCol);
    } else if (animal === 'flamingo') {
      // Graceful flamingo standing on one slender leg with S-neck!
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(0, -48); ctx.lineTo(0, 0);
      ctx.moveTo(-4, -48); ctx.lineTo(-18, -28); ctx.lineTo(0, -24);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-4, -56, 28, 18, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Curved S-neck
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(18, -62);
      ctx.bezierCurveTo(36, -74, 10, -96, 22, -108);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, -108, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(32, -110);
      ctx.quadraticCurveTo(46, -108, 42, -96);
      ctx.lineTo(31, -102);
      ctx.closePath();
      ctx.fill();
      cutEyeHole(ctx, 26, -109, 2.5, eyeCol);
    } else if (animal === 'owl') {
      // Perched owl silhouette with ear tufts & gently spreading wings!
      ctx.beginPath();
      ctx.ellipse(0, -42, 27, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      // Spreading wings
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 22, -52);
        ctx.rotate(dir * (0.35 + wave * 0.22));
        ctx.beginPath();
        ctx.ellipse(dir * 12, 12, 12, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Ear tufts
      ctx.beginPath();
      ctx.moveTo(-18, -72); ctx.lineTo(-26, -92); ctx.lineTo(-8, -78); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18, -72); ctx.lineTo(26, -92); ctx.lineTo(8, -78); ctx.closePath(); ctx.fill();
      // Two bright round owl eye holes
      cutEyeHole(ctx, -10, -60, 5.2, eyeCol);
      cutEyeHole(ctx, 10, -60, 5.2, eyeCol);
    }

    ctx.restore();
  }

  // Master Renderer:
  // - On the oak table (`isShadow = false`): ALWAYS draws the REAL physical object(s)!
  //   (Combined pair = the 2 real objects physically nested together on the table!)
  // - On the living room wall (`isShadow = true`):
  //   - Base object -> exact optical silhouette of that object
  //   - Combined pair -> crisp, unmistakable REAL ANIMAL SHADOW-PUPPET silhouette!
  //   - Twin pair -> stacked double-object silhouette!
  function drawCreature(ctx, id, state = {}) {
    ctx.save();

    if (state.isShadow) {
      if (id.includes('+')) {
        const h = HYBRID_MAP[id];
        if (h) {
          drawAnimalShadow(ctx, h.animal, state);
          ctx.restore();
          return;
        }
      }
      if (id.startsWith('twin:')) {
        const base = id.slice(5);
        const fn = OBJECT_RENDERERS[base] || drawTeapotReal;
        fn(ctx, state);
        ctx.translate(4, -58);
        ctx.scale(0.82, 0.82);
        fn(ctx, state);
        ctx.restore();
        return;
      }
      const fn = OBJECT_RENDERERS[id] || drawTeapotReal;
      fn(ctx, state);
      ctx.restore();
      return;
    }

    // REAL TABLETOP RENDERING (grounded real household objects!)
    if (id.includes('+')) {
      const [p1, p2] = id.split('+');
      const fn1 = OBJECT_RENDERERS[p1] || drawTeapotReal;
      const fn2 = OBJECT_RENDERERS[p2] || drawBootReal;
      // Physically nested side-by-side/slightly staggered on the wooden table
      ctx.save();
      ctx.translate(-14, -4);
      ctx.scale(0.84, 0.84);
      fn1(ctx, state);
      ctx.restore();

      ctx.save();
      ctx.translate(16, 2);
      ctx.scale(0.84, 0.84);
      fn2(ctx, state);
      ctx.restore();
    } else if (id.startsWith('twin:')) {
      const base = id.slice(5);
      const fn = OBJECT_RENDERERS[base] || drawTeapotReal;
      fn(ctx, state);
      ctx.save();
      ctx.translate(4, -56);
      ctx.scale(0.8, 0.8);
      fn(ctx, state);
      ctx.restore();
    } else {
      const fn = OBJECT_RENDERERS[id] || drawTeapotReal;
      fn(ctx, state);
    }

    ctx.restore();
  }

  // Crisp thumbnail renderer (for Wooden Tray Dock & Craft-Paper Shadow Sketchbook)
  function renderThumbnail(canvas, id, opts = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = opts.width || 96;
    const h = opts.height || 96;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const scale = opts.scale || 0.62;
    const offsetY = opts.offsetY || h * 0.86;
    ctx.translate(w / 2, offsetY);
    ctx.scale(scale, scale);

    drawCreature(ctx, id, {
      time: opts.time ?? 0.4,
      phase: 0,
      isShadow: !!opts.isShadow,
      shadowColor: opts.shadowColor || '#38302A',
      wallTint: opts.wallTint || '#FAF3E3',
      lightDir: -0.45,
      wind: 0,
      rock: 0,
    });
    ctx.restore();
  }

  global.Creatures = {
    BASE_IDS,
    HYBRID_LIST,
    getPairId,
    getHybrid,
    drawCreature,
    renderThumbnail,
  };
})(window);

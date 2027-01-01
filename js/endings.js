// Bespoke 2D Canvas animated hilarious ending scenes for all 8 shrimp dishes

function drawCartoonShrimp(ctx, x, y, opts = {}) {
  const {
    scale = 1,
    rot = 0,
    color = '#ff6b3d',
    stripe = '#d63e1f',
    sunglasses = false,
    spiralEyes = false,
    tears = false,
    blush = false,
    towel = false,
    basil = false,
    noriBelt = false,
    golden = false,
    umbrella = false,
    mug = false,
    sweat = false,
    accessory = 'none',
    t = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const bodyFill = golden ? '#f6b93b' : color;
  const stripeFill = golden ? '#e58e26' : stripe;

  // Tail fan
  ctx.save();
  ctx.translate(72, 22);
  ctx.rotate(0.45 + Math.sin(t * 4) * 0.08);
  ctx.fillStyle = golden ? '#e55039' : stripeFill;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(20, i * 11, 22, 9, i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Antennae
  ctx.strokeStyle = golden ? '#ffd447' : stripeFill;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(-66, -18 + s * 6);
    ctx.bezierCurveTo(-125, -62 + s * 18, -140, 20 + Math.sin(t * 4 + s) * 14, -105, 66);
    ctx.stroke();
  });

  // Curved segmented shrimp body
  const segs = [
    { x: -48, y: -6, rx: 42, ry: 30, col: bodyFill },
    { x: -8, y: -14, rx: 36, ry: 27, col: stripeFill },
    { x: 26, y: -8, rx: 31, ry: 24, col: bodyFill },
    { x: 52, y: 6, rx: 25, ry: 19, col: stripeFill },
    { x: 70, y: 20, rx: 19, ry: 14, col: bodyFill },
  ];
  segs.forEach((s) => {
    ctx.fillStyle = s.col;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0.18, 0, Math.PI * 2);
    ctx.fill();
    if (golden) {
      // Crispy batter bumps
      ctx.fillStyle = '#ffe58f';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(s.x + (i - 1.5) * 13, s.y - s.ry * 0.65, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Cute outline gloss
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(-20, -24, 34, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = stripeFill;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const kick = Math.sin(t * 7 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(-25 + i * 18, 18);
    ctx.lineTo(-32 + i * 18 + kick, 40);
    ctx.stroke();
  }

  // Nori belt for sushi
  if (noriBelt) {
    ctx.fillStyle = '#182c25';
    ctx.fillRect(-16, -42, 34, 62);
    ctx.strokeStyle = '#2d4f43';
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -42, 34, 62);
  }

  // Cape drawn behind head when equipped
  if (accessory === 'cape') {
    ctx.save();
    ctx.fillStyle = '#e62e3d';
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.quadraticCurveTo(32, -56 + Math.sin(t * 7) * 10, 88, -32 + Math.sin(t * 7) * 14);
    ctx.lineTo(74, -4 + Math.sin(t * 7) * 10);
    ctx.quadraticCurveTo(18, -14, -22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd447';
    ctx.beginPath();
    ctx.arc(-26, -18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floatie ring around waist when equipped
  if (accessory === 'floatie') {
    ctx.save();
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(26, 2, 22, 34, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff5c0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(24, -6, 16, 22, 0.2, Math.PI, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();
  }

  // Face
  if (sunglasses || accessory === 'sunglasses') {
    ctx.fillStyle = '#111';
    ctx.fillRect(-84, -30, 26, 17);
    ctx.fillRect(-52, -30, 24, 17);
    ctx.fillRect(-60, -24, 10, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-79, -27, 8, 4);
    ctx.fillRect(-47, -27, 8, 4);
  } else if (spiralEyes) {
    [-68, -44].forEach((ex) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, -20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.4) {
        const r = a * 0.68;
        const px = ex + Math.cos(a + t * 8) * r;
        const py = -20 + Math.sin(a + t * 8) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else {
    [-68, -44].forEach((ex) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex, -20, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(ex + Math.sin(t * 3) * 2, -20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Blush
  if (blush) {
    ctx.fillStyle = 'rgba(255, 80, 110, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-74, -6, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(-36, -6, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth (screaming or chilling)
  ctx.strokeStyle = '#40140a';
  ctx.lineWidth = 3;
  if (tears) {
    ctx.fillStyle = '#5c1414';
    ctx.beginPath();
    ctx.ellipse(-56, -2, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tears spraying
    ctx.fillStyle = '#70e5ff';
    const ty = (t * 60) % 24;
    ctx.beginPath();
    ctx.arc(-76, -8 + ty, 5, 0, Math.PI * 2);
    ctx.arc(-36, -8 + ((ty + 10) % 24), 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (blush) {
    ctx.beginPath();
    ctx.arc(-56, -6, 8, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-66, -3);
    ctx.quadraticCurveTo(-56, 3, -46, -4);
    ctx.stroke();
  }

  // Sweat drops
  if (sweat) {
    const sy = (t * 35) % 18;
    ctx.fillStyle = '#8ef6ff';
    ctx.beginPath();
    ctx.ellipse(-86, -34 + sy, 4, 7, -0.3, 0, Math.PI * 2);
    ctx.ellipse(-28, -38 + ((sy + 9) % 18), 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sauna towel on head
  if (towel) {
    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.roundRect(-78, -56, 52, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#d4e9f7';
    ctx.fillRect(-74, -48, 44, 4);
  }

  // Basil leaf hat
  if (basil) {
    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.ellipse(-52, -52, 24, 12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#138a45';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-72, -46);
    ctx.lineTo(-32, -58);
    ctx.stroke();
  }

  // Tiny cocktail umbrella
  if (umbrella) {
    ctx.save();
    ctx.translate(-95, -24);
    ctx.rotate(-0.42);
    ctx.strokeStyle = '#f5d7a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(0, -44, 28, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd447';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(-10, -44);
    ctx.lineTo(10, -44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Tiny beer mug
  if (mug) {
    ctx.save();
    ctx.translate(-96, 2 + Math.sin(t * 4) * 5);
    ctx.rotate(-0.25 + Math.sin(t * 3) * 0.12);
    ctx.fillStyle = '#f7b731';
    ctx.fillRect(-10, -14, 20, 26);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-4, -15, 7, 0, Math.PI * 2);
    ctx.arc(4, -16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(-10, -14, 20, 26);
    ctx.restore();
  }

  // Equipped headgear cosmetic
  if (accessory === 'straw_hat') {
    ctx.save();
    ctx.translate(-52, -46);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#f4cf6b';
    ctx.beginPath();
    ctx.ellipse(0, 8, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 4, 26, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-26, -2, 52, 7);
    ctx.restore();
  } else if (accessory === 'headband') {
    ctx.save();
    ctx.strokeStyle = '#ff2e43';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-84, -36);
    ctx.quadraticCurveTo(-50, -44, -18, -32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20, -33);
    ctx.lineTo(14, -48 + Math.sin(t * 8) * 6);
    ctx.moveTo(-18, -31);
    ctx.lineTo(18, -30 + Math.cos(t * 8) * 6);
    ctx.stroke();
    ctx.restore();
  } else if (accessory === 'chef_hat') {
    ctx.save();
    ctx.translate(-50, -48);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-24, -12, 48, 22);
    ctx.beginPath();
    ctx.arc(-16, -20, 16, 0, Math.PI * 2);
    ctx.arc(0, -28, 19, 0, Math.PI * 2);
    ctx.arc(16, -20, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d5e3ec';
    ctx.lineWidth = 2;
    ctx.strokeRect(-24, -12, 48, 22);
    ctx.restore();
  }

  ctx.restore();
}

function drawSpeechBubble(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 17px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const w = Math.max(150, ctx.measureText(text).width + 32);
  const h = 40;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#2d1c12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 16);
  ctx.fill();
  ctx.stroke();

  // Tail
  ctx.beginPath();
  ctx.moveTo(x - 8, y + h / 2 - 2);
  ctx.lineTo(x + 2, y + h / 2 + 12);
  ctx.lineTo(x + 12, y + h / 2 - 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#23130c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export class EndingScenePlayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = 0;
    this.endingId = 'grilled';
    this.accessoryId = 'none';
    this.startTime = 0;
    this.particles = [];
  }

  start(endingId = 'grilled', accessoryId = 'none') {
    this.stop();
    this.endingId = endingId;
    this.accessoryId = accessoryId || 'none';
    this.startTime = performance.now();
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      vy: 30 + Math.random() * 80,
      vx: (Math.random() - 0.5) * 35,
      r: 3 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2,
    }));
    const tick = (now) => {
      this.render((now - this.startTime) / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  render(t) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    switch (this.endingId) {
      case 'grilled':
        this.drawGrilled(ctx, W, H, t);
        break;
      case 'salt_baked':
        this.drawSaltBaked(ctx, W, H, t);
        break;
      case 'thai_sauce':
        this.drawThaiSauce(ctx, W, H, t);
        break;
      case 'garlic_steam':
        this.drawGarlicSteam(ctx, W, H, t);
        break;
      case 'beer_drunk':
        this.drawBeerDrunk(ctx, W, H, t);
        break;
      case 'tempura':
        this.drawTempura(ctx, W, H, t);
        break;
      case 'three_cup':
        this.drawThreeCup(ctx, W, H, t);
        break;
      case 'sushi':
      default:
        this.drawSushi(ctx, W, H, t);
        break;
    }
  }

  drawGrilled(ctx, W, H, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a0c08');
    bg.addColorStop(1, '#7a1f0c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Charcoal embers glow
    for (let i = 0; i < 16; i++) {
      const gx = 40 + i * 38;
      const pulse = 0.7 + Math.sin(t * 5 + i) * 0.3;
      ctx.fillStyle = `rgba(255, ${90 + (i % 3) * 45}, 20, ${pulse})`;
      ctx.beginPath();
      ctx.arc(gx, H - 30 + (i % 2) * 10, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flames
    for (let i = 0; i < 12; i++) {
      const fx = 60 + i * 50;
      const fh = 36 + Math.sin(t * 10 + i * 1.4) * 18;
      ctx.fillStyle = i % 2 === 0 ? '#ff6b22' : '#ffd447';
      ctx.beginPath();
      ctx.moveTo(fx - 20, H - 55);
      ctx.quadraticCurveTo(fx, H - 55 - fh * 1.8, fx + 20, H - 55);
      ctx.fill();
    }

    // Grill bars
    ctx.fillStyle = '#333';
    for (let y = 175; y < 275; y += 26) ctx.fillRect(50, y, W - 100, 6);
    for (let x = 70; x < W - 50; x += 48) ctx.fillRect(x, 165, 6, 115);

    // Grilled shrimp with sunglasses
    drawCartoonShrimp(ctx, W * 0.52, 200 + Math.sin(t * 3) * 4, {
      scale: 1.55,
      rot: -0.05,
      color: '#ff6333',
      stripe: '#a8230a',
      sunglasses: true,
      sweat: true,
      accessory: this.accessoryId,
      t,
    });

    // Falling coarse salt & black pepper
    for (const p of this.particles) {
      const py = (p.y + t * (p.vy + 40)) % H;
      ctx.fillStyle = p.r > 7 ? '#ffffff' : '#241812';
      ctx.fillRect(p.x, py, p.r > 7 ? 5 : 3.5, p.r > 7 ? 5 : 3.5);
    }

    // Smoke puffs
    for (let i = 0; i < 8; i++) {
      const sx = 180 + i * 44 + Math.sin(t * 2 + i) * 16;
      const sy = 150 - ((t * 45 + i * 28) % 140);
      ctx.fillStyle = `rgba(255, 240, 230, ${0.14 * (sy / 150)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 22 + (150 - sy) * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.54, 70, '老闆～翻個面啦，快焦了！');
  }

  drawSaltBaked(ctx, W, H, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#42291f');
    bg.addColorStop(1, '#854e34');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ceramic pot
    ctx.fillStyle = '#4a3228';
    ctx.beginPath();
    ctx.roundRect(70, 195, W - 140, 125, 42);
    ctx.fill();

    // Big salt mound
    ctx.fillStyle = '#eef5f8';
    ctx.beginPath();
    ctx.ellipse(W / 2, 235, 235, 65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shrimp taking a sauna
    drawCartoonShrimp(ctx, W * 0.52, 192, {
      scale: 1.5,
      rot: 0.04,
      color: '#ff5247',
      stripe: '#c92a2a',
      towel: true,
      sweat: true,
      tears: true,
      accessory: this.accessoryId,
      t,
    });

    // Raining salt crystals
    for (const p of this.particles) {
      const py = (p.y + t * (p.vy + 70)) % 250;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(p.x, py, 5, 5);
    }

    // Front salt burying tail
    ctx.fillStyle = '#dce8ed';
    ctx.beginPath();
    ctx.ellipse(W / 2 + 12, 260, 210, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rising steam
    for (let i = 0; i < 6; i++) {
      const sy = 160 - ((t * 50 + i * 35) % 130);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(170 + i * 62 + Math.sin(t * 2 + i) * 14, sy, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.5, 64, '好燙！這三溫暖鹽加太多了吧！');
  }

  drawThaiSauce(ctx, W, H, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#143d2c');
    bg.addColorStop(1, '#266b46');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Plate
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.ellipse(W / 2, 245, 250, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ced4da';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sauce pool
    ctx.fillStyle = 'rgba(235, 59, 45, 0.85)';
    ctx.beginPath();
    ctx.ellipse(W / 2, 248, 175 + Math.sin(t * 4) * 8, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lime wedges
    [130, 505].forEach((lx) => {
      ctx.fillStyle = '#7bed9f';
      ctx.beginPath();
      ctx.arc(lx, 248, 28, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#26de81';
      ctx.lineWidth = 6;
      ctx.stroke();
    });

    // Shrimp with umbrella crying spicy tears
    drawCartoonShrimp(ctx, W * 0.53, 195 + Math.sin(t * 9) * 3, {
      scale: 1.48,
      rot: -0.06,
      color: '#ff6f59',
      stripe: '#d63031',
      umbrella: true,
      tears: true,
      accessory: this.accessoryId,
      t,
    });

    // Pouring chili-garlic sauce stream from top
    ctx.fillStyle = '#e84118';
    const sway = Math.sin(t * 6) * 8;
    ctx.beginPath();
    ctx.moveTo(W * 0.49 - 14, 0);
    ctx.quadraticCurveTo(W * 0.49 + sway, 100, W * 0.49 - 22, 235);
    ctx.lineTo(W * 0.49 + 22, 235);
    ctx.quadraticCurveTo(W * 0.49 + sway + 14, 100, W * 0.49 + 14, 0);
    ctx.fill();

    // Flying chili specks
    for (const p of this.particles) {
      const py = (p.y + t * (p.vy + 110)) % 280;
      ctx.fillStyle = p.r > 7 ? '#ff3f34' : '#ffeaa7';
      ctx.beginPath();
      ctx.arc(W * 0.49 + (p.x - W * 0.5) * 0.55, py, p.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.52, 62, '嗚嗚嗚眼睛好辣！別再擠檸檬了！');
  }

  drawGarlicSteam(ctx, W, H, t) {
    ctx.fillStyle = '#2d261e';
    ctx.fillRect(0, 0, W, H);

    // Bamboo steamer
    ctx.fillStyle = '#d4a359';
    ctx.beginPath();
    ctx.ellipse(W / 2, 225, 255, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5833e';
    ctx.beginPath();
    ctx.ellipse(W / 2, 225, 232, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vermicelli noodle blanket
    ctx.strokeStyle = '#fff8e1';
    ctx.lineWidth = 7;
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      const y = 205 + i * 9;
      ctx.moveTo(140, y);
      ctx.bezierCurveTo(240, y - 14, 390, y + 14, 500, y);
      ctx.stroke();
    }

    drawCartoonShrimp(ctx, W * 0.52, 185, {
      scale: 1.5,
      rot: 0.02,
      color: '#ff8a65',
      stripe: '#e65100',
      blush: true,
      accessory: this.accessoryId,
      t,
    });

    // Golden garlic pieces + green scallions falling
    for (const p of this.particles) {
      const py = (p.y + t * (p.vy * 0.6)) % 270;
      ctx.fillStyle = p.r > 6 ? '#ffd54f' : '#2ecc71';
      ctx.beginPath();
      ctx.arc(p.x, py, p.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Billowing steam clouds
    for (let i = 0; i < 10; i++) {
      const sx = 110 + i * 48 + Math.sin(t * 1.8 + i) * 18;
      const sy = 200 - ((t * 48 + i * 24) % 210);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.2 * (sy / 200)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.5, 62, '冬粉棉被好暖…蒜味晚安 Zzz…');
  }

  drawBeerDrunk(ctx, W, H, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#4f3300');
    bg.addColorStop(1, '#c4830e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Beer foam waves
    ctx.fillStyle = '#fff9e6';
    for (let x = 0; x <= W + 40; x += 48) {
      ctx.beginPath();
      ctx.arc(x, 128 + Math.sin(t * 3 + x * 0.04) * 7, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising fizzy bubbles
    for (const p of this.particles) {
      const py = H - ((p.y + t * (p.vy + 25)) % (H - 110));
      ctx.strokeStyle = 'rgba(255,255,230,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(t * 3 + p.phase) * 8, py, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawCartoonShrimp(ctx, W * 0.52, 222 + Math.sin(t * 2.5) * 14, {
      scale: 1.5,
      rot: Math.sin(t * 2.1) * 0.16,
      color: '#ff6f61',
      stripe: '#cc2936',
      spiralEyes: true,
      blush: true,
      mug: true,
      accessory: this.accessoryId,
      t,
    });

    drawSpeechBubble(ctx, W * 0.5, 64, '嗝！我沒醉…還能再游五百米！');
  }

  drawTempura(ctx, W, H, t) {
    const bg = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 380);
    bg.addColorStop(0, '#ffeaa7');
    bg.addColorStop(0.55, '#e58e26');
    bg.addColorStop(1, '#5e2c04');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Golden sunburst rays
    ctx.save();
    ctx.translate(W / 2, H * 0.58);
    ctx.rotate(t * 0.35);
    ctx.fillStyle = 'rgba(255, 255, 220, 0.18)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -320);
      ctx.lineTo(22, -320);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawCartoonShrimp(ctx, W * 0.5, 212, {
      scale: 1.62,
      rot: -0.14,
      golden: true,
      sunglasses: true,
      accessory: this.accessoryId,
      t,
    });

    // Sparkles
    for (let i = 0; i < 14; i++) {
      const a = t * 1.4 + i * 0.5;
      const sx = W * 0.5 + Math.cos(a) * (135 + (i % 3) * 45);
      const sy = 205 + Math.sin(a * 1.3) * 80;
      const sz = 6 + Math.sin(t * 8 + i) * 4;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, sz), 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.5, 62, '黃金聖衣著裝！別咬我尾巴啊！');
  }

  drawThreeCup(ctx, W, H, t) {
    ctx.fillStyle = '#1c120d';
    ctx.fillRect(0, 0, W, H);

    // Wok fire underneath
    for (let i = 0; i < 10; i++) {
      const fx = 135 + i * 40;
      const fh = 32 + Math.sin(t * 11 + i) * 16;
      ctx.fillStyle = i % 2 === 0 ? '#ff6348' : '#ffa502';
      ctx.beginPath();
      ctx.moveTo(fx - 22, H);
      ctx.quadraticCurveTo(fx, H - fh - 35, fx + 22, H);
      ctx.fill();
    }

    // Cast iron wok
    ctx.fillStyle = '#2f3542';
    ctx.beginPath();
    ctx.ellipse(W / 2, 232, 250, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a2e14';
    ctx.beginPath();
    ctx.ellipse(W / 2, 234, 212, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ginger slices
    ctx.fillStyle = '#f8c291';
    [[185, 250], [450, 238], [240, 265]].forEach(([gx, gy]) => {
      ctx.beginPath();
      ctx.ellipse(gx, gy, 24, 12, 0.25, 0, Math.PI * 2);
      ctx.fill();
    });

    drawCartoonShrimp(ctx, W * 0.52, 198 + Math.sin(t * 8) * 3, {
      scale: 1.5,
      rot: -0.04,
      color: '#d35400',
      stripe: '#8c2d00',
      basil: true,
      blush: true,
      accessory: this.accessoryId,
      t,
    });

    // Sizzle drops
    for (const p of this.particles) {
      const py = 230 - ((t * 120 + p.y) % 150);
      ctx.fillStyle = 'rgba(255, 200, 90, 0.65)';
      ctx.beginPath();
      ctx.arc(140 + (p.x % 360), py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, W * 0.5, 62, '九層塔好香…香到想咬自己一口！');
  }

  drawSushi(ctx, W, H, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e272e');
    bg.addColorStop(1, '#3d3028');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Wooden sushi geta board
    ctx.fillStyle = '#d2a679';
    ctx.fillRect(90, 255, W - 180, 32);
    ctx.fillStyle = '#a47548';
    ctx.fillRect(140, 287, 36, 28);
    ctx.fillRect(W - 176, 287, 36, 28);

    // Rice pillow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(190, 195, 260, 68, 34);
    ctx.fill();
    ctx.fillStyle = '#eceff1';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse(220 + i * 19, 240 + (i % 2) * 8, 8, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wasabi dab
    ctx.fillStyle = '#88d45c';
    ctx.beginPath();
    ctx.arc(495, 242, 18, 0, Math.PI * 2);
    ctx.fill();

    // Shrimp lying peacefully on rice with nori belt
    drawCartoonShrimp(ctx, W * 0.5, 188, {
      scale: 1.5,
      rot: 0,
      color: '#ff6b57',
      stripe: '#e84118',
      noriBelt: true,
      sweat: true,
      accessory: this.accessoryId,
      t,
    });

    // Descending chopsticks shadow bobbing playfully
    const chopY = 30 + Math.sin(t * 2.5) * 20;
    ctx.strokeStyle = '#3b2217';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W + 20, chopY);
    ctx.lineTo(W * 0.62, chopY + 80);
    ctx.moveTo(W + 20, chopY + 26);
    ctx.lineTo(W * 0.62, chopY + 102);
    ctx.stroke();

    drawSpeechBubble(ctx, W * 0.44, 62, '師傅…叫客人別沾太多醬油啦！');
  }
}

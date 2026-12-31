import { sound } from './audio.js';

const PALETTES = [
  ['#f5c563', '#fde68a', '#ff9f43'],
  ['#67e8f9', '#a5f3fc', '#38bdf8'],
  ['#f472b6', '#fbcfe8', '#c084fc'],
  ['#86efac', '#fde68a', '#67e8f9'],
  ['#fb923c', '#f5c563', '#fef3c7'],
];

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class SkyEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mode = 'sky';
    this.gameActive = false;

    this.stars = [];
    this.rockets = [];
    this.particles = [];
    this.lanterns = [];
    this.targets = [];
    this.floatingTexts = [];
    this.shootingStars = [];

    this.autoTimer = 0;
    this.spawnTimer = 0;
    this.lastTime = performance.now();

    this.resize();
    this.initStars();
    window.addEventListener('resize', () => this.resize());
    this.loop(this.lastTime);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.stars.length) this.initStars();
  }

  initStars() {
    const count = Math.min(180, Math.floor((this.width * this.height) / 8500));
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height * 0.85,
      r: rand(0.5, 1.9),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.6, 2.2),
    }));
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'game') {
      this.gameActive = false;
      this.targets = [];
    }
  }

  startGame() {
    this.gameActive = true;
    this.targets = [];
    this.spawnTimer = 0.2;
  }

  stopGame() {
    this.gameActive = false;
    this.targets = [];
  }

  launchFirework(targetX, targetY, opts = {}) {
    const startX = opts.startX ?? rand(this.width * 0.2, this.width * 0.8);
    const startY = this.height + 10;
    const palette = opts.palette ?? pick(PALETTES);
    const duration = opts.duration ?? rand(0.62, 0.92);

    this.rockets.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX,
      targetY,
      t: 0,
      duration,
      color: palette[0],
      palette,
      shape: opts.shape ?? pick(['chrysanthemum', 'ring', 'willow', 'double']),
      scale: opts.scale ?? 1,
      trail: [],
    });
    if (!opts.silent) sound.playLaunch();
  }

  launchSalvo(count = 6) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const tx = this.width * (0.14 + (0.72 * i) / Math.max(1, count - 1)) + rand(-35, 35);
        const ty = rand(this.height * 0.14, this.height * 0.42);
        this.launchFirework(tx, ty, { scale: rand(0.95, 1.35) });
      }, i * 160);
    }
  }

  burstAt(x, y, palette = pick(PALETTES), shape = 'chrysanthemum', scale = 1, silent = false) {
    const baseCount = this.reducedMotion ? 22 : Math.floor(rand(46, 72) * scale);

    if (shape === 'ring') {
      for (let i = 0; i < baseCount; i++) {
        const angle = (Math.PI * 2 * i) / baseCount;
        const speed = rand(2.6, 3.2) * scale;
        this.particles.push(this._makeParticle(x, y, angle, speed, palette[i % palette.length], 0.04, 0.96, 1.4));
      }
    } else if (shape === 'double') {
      for (let i = 0; i < baseCount; i++) {
        const angle = (Math.PI * 2 * i) / baseCount;
        const inner = i % 2 === 0;
        const speed = (inner ? rand(1.4, 2.2) : rand(3.0, 4.6)) * scale;
        this.particles.push(this._makeParticle(x, y, angle, speed, inner ? palette[1] : palette[0], 0.06, 0.95, 1.2));
      }
    } else if (shape === 'willow') {
      for (let i = 0; i < baseCount; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.9, 3.6) * scale;
        this.particles.push(this._makeParticle(x, y, angle, speed, palette[0], 0.11, 0.94, 0.72));
      }
    } else {
      for (let i = 0; i < baseCount; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(1.1, 4.8) * scale;
        this.particles.push(this._makeParticle(x, y, angle, speed, pick(palette), 0.065, 0.955, rand(0.9, 1.5)));
      }
    }

    // Core flash glow
    this.particles.push({
      x, y, vx: 0, vy: 0,
      size: 26 * scale,
      alpha: 0.75,
      decay: 2.8,
      color: '#ffffff',
      flash: true,
    });

    if (!silent) sound.playBurst(scale);
  }

  _makeParticle(x, y, angle, speed, color, gravity, friction, decayRate) {
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: rand(1.6, 3.1),
      color,
      alpha: 1,
      gravity,
      friction,
      decay: rand(0.65, 1.05) * decayRate,
      flash: false,
    };
  }

  releaseLantern(text, author) {
    const x = rand(this.width * 0.16, this.width * 0.84);
    const lantern = {
      x,
      y: this.height + 36,
      vx: rand(-10, 10),
      vy: rand(-48, -32),
      swayPhase: rand(0, Math.PI * 2),
      scale: rand(0.92, 1.16),
      text: text || 'Wishing joy, health & courage in 2027!',
      author: author || 'Anonymous',
      alpha: 1,
    };
    this.lanterns.push(lantern);
    this.launchFirework(x, rand(this.height * 0.16, this.height * 0.34), {
      palette: ['#f5c563', '#fde68a', '#ff9f43'],
      scale: 1.15,
    });
  }

  spawnFloatingText(x, y, text, color = '#fde68a', size = 20) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      vy: -55,
      alpha: 1,
      decay: 1.15,
    });
  }

  handlePointer(x, y) {
    // In game mode, test target hit first
    if (this.mode === 'game' && this.gameActive) {
      for (let i = this.targets.length - 1; i >= 0; i--) {
        const t = this.targets[i];
        const dist = Math.hypot(x - t.x, y - t.y);
        if (dist <= t.radius + 14) {
          this.targets.splice(i, 1);
          this._onTargetHit(t);
          return { hitTarget: true };
        }
      }
      this.burstAt(x, y, ['#94a3b8', '#cbd5e1'], 'ring', 0.45, true);
      return { hitTarget: false };
    }

    // Check if user clicked a floating wish lantern
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      if (Math.hypot(x - l.x, y - l.y) < 32 * l.scale) {
        if (this.callbacks.onLanternClick) {
          this.callbacks.onLanternClick(l, x, y);
        }
        return { hitLantern: true };
      }
    }

    // Otherwise launch a firework to the clicked spot
    this.launchFirework(x, y, { scale: rand(0.9, 1.25) });
    return { launched: true };
  }

  _onTargetHit(target) {
    if (target.kind === 'supernova') {
      const bonus = this.targets.filter((t) => t.kind !== 'dud').length;
      this.targets = [];
      this.burstAt(target.x, target.y, ['#f472b6', '#f5c563', '#67e8f9'], 'double', 1.7);
      this.spawnFloatingText(target.x, target.y - 10, `SUPERNOVA!`, '#fbcfe8', 24);
      sound.playFanfare();
      if (this.callbacks.onGameHit) {
        this.callbacks.onGameHit({ ...target, bonusCleared: bonus });
      }
      return;
    }

    if (target.kind === 'dud') {
      this.burstAt(target.x, target.y, ['#ef4444', '#7f1d1d'], 'willow', 0.7, true);
      this.spawnFloatingText(target.x, target.y - 8, 'COMBO LOST', '#fca5a5', 18);
      sound.playDud();
    } else if (target.kind === 'clock') {
      this.burstAt(target.x, target.y, ['#67e8f9', '#a5f3fc'], 'ring', 1.0);
      this.spawnFloatingText(target.x, target.y - 8, '+3s!', '#67e8f9', 22);
      sound.playChime(783.99, 0.25);
    } else if (target.kind === 'lantern') {
      this.burstAt(target.x, target.y, ['#ff9f43', '#f5c563'], 'double', 1.15);
      sound.playChime(659.25, 0.2);
    } else {
      this.burstAt(target.x, target.y, ['#fde68a', '#f5c563'], 'chrysanthemum', 0.85);
      sound.playChime(523.25 + Math.random() * 140, 0.16);
    }

    if (this.callbacks.onGameHit) {
      this.callbacks.onGameHit(target);
    }
  }

  _spawnGameTarget() {
    const r = Math.random();
    let kind = 'star';
    let radius = 21;
    let color = '#fde68a';
    let points = 10;

    if (r < 0.16) {
      kind = 'dud';
      radius = 22;
      color = '#dc2626';
      points = 0;
    } else if (r < 0.24) {
      kind = 'clock';
      radius = 20;
      color = '#67e8f9';
      points = 15;
    } else if (r < 0.30) {
      kind = 'supernova';
      radius = 23;
      color = '#f472b6';
      points = 40;
    } else if (r < 0.56) {
      kind = 'lantern';
      radius = 24;
      color = '#ff9f43';
      points = 25;
    }

    const fromBottom = Math.random() < 0.65;
    const x = rand(56, this.width - 56);
    const y = fromBottom ? this.height + 30 : rand(140, this.height - 90);
    const vy = fromBottom ? rand(-165, -95) : rand(-35, 35);
    const vx = rand(-42, 42);

    this.targets.push({
      kind,
      x,
      y,
      vx,
      vy,
      radius,
      color,
      points,
      life: kind === 'dud' ? 3.2 : 4.2,
      pulse: rand(0, Math.PI * 2),
    });
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.update(dt, now);
    this.draw(now);
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt, now) {
    // Periodic ambient fireworks in Sky/Fortune mode
    if (this.mode !== 'game' && !this.reducedMotion) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.launchFirework(rand(this.width * 0.14, this.width * 0.86), rand(this.height * 0.12, this.height * 0.42), {
          scale: rand(0.75, 1.1),
          silent: true,
        });
        this.autoTimer = rand(1.4, 2.8);
      }
      if (Math.random() < 0.006) {
        this.shootingStars.push({
          x: rand(0, this.width * 0.8),
          y: rand(0, this.height * 0.35),
          vx: rand(420, 620),
          vy: rand(120, 220),
          life: 0.75,
        });
      }
    }

    // Spawn game targets
    if (this.mode === 'game' && this.gameActive) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnGameTarget();
        this.spawnTimer = rand(0.36, 0.72);
      }
    }

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.t += dt / r.duration;
      const ease = 1 - Math.pow(1 - Math.min(1, r.t), 2.4);
      r.x = r.startX + (r.targetX - r.startX) * ease;
      r.y = r.startY + (r.targetY - r.startY) * ease;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      if (r.t >= 1) {
        this.burstAt(r.targetX, r.targetY, r.palette, r.shape, r.scale);
        this.rockets.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.flash) {
        p.vx *= Math.pow(p.friction, dt * 60);
        p.vy = p.vy * Math.pow(p.friction, dt * 60) + p.gravity * (dt * 60);
        p.x += p.vx * (dt * 60);
        p.y += p.vy * (dt * 60);
      }
      p.alpha -= p.decay * dt;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }

    // Wish lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.swayPhase += dt * 1.4;
      l.x += (l.vx + Math.sin(l.swayPhase) * 14) * dt;
      l.y += l.vy * dt;
      if (l.y < -90) {
        this.lanterns.splice(i, 1);
      }
    }

    // Shooting stars
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.shootingStars.splice(i, 1);
    }

    // Game targets
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.pulse += dt * 5;
      t.life -= dt;
      if (t.x < 30 || t.x > this.width - 30) t.vx *= -1;
      if (t.life <= 0 || t.y < -60) this.targets.splice(i, 1);
    }

    // Floating score texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y += f.vy * dt;
      f.alpha -= f.decay * dt;
      if (f.alpha <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  draw(now) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Stars
    for (const s of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(now * 0.002 * s.speed + s.phase);
      ctx.globalAlpha = twinkle * 0.85;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Shooting stars
    for (const s of this.shootingStars) {
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - 65, s.y - 22);
      grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, s.life)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - 65, s.y - 22);
      ctx.stroke();
    }

    // Wish lanterns
    for (const l of this.lanterns) {
      this._drawLantern(ctx, l.x, l.y, l.scale);
    }

    // Game targets
    for (const t of this.targets) {
      this._drawTarget(ctx, t);
    }

    // Rockets
    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (const pt of r.trail) ctx.lineTo(pt.x, pt.y);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.7;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.flash ? p.size * (1.2 - p.alpha) : p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // Floating texts
    for (const f of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.font = `800 ${f.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  _drawLantern(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Outer glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255, 200, 95, 0.52)');
    glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // Lantern body
    const body = ctx.createLinearGradient(0, -18, 0, 18);
    body.addColorStop(0, '#fef3c7');
    body.addColorStop(0.55, '#f59e0b');
    body.addColorStop(1, '#b45309');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-12, -16, 24, 30, 8);
    ctx.fill();

    // Bottom rim
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-7, 13, 14, 3);
    ctx.restore();
  }

  _drawTarget(ctx, t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    const scale = 1 + Math.sin(t.pulse) * 0.08;
    ctx.scale(scale, scale);

    if (t.kind === 'lantern') {
      this._drawLantern(ctx, 0, 0, 1.08);
    } else if (t.kind === 'star') {
      ctx.shadowBlur = 16;
      ctx.shadowColor = t.color;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * i) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? t.radius : t.radius * 0.45;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (t.kind === 'clock') {
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#67e8f9';
      ctx.fillStyle = 'rgba(14, 116, 144, 0.85)';
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ecfeff';
      ctx.fillText('+3s', 0, 1);
    } else if (t.kind === 'supernova') {
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#f472b6';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, t.radius);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.5, '#f472b6');
      g.addColorStop(1, '#7e22ce');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💥', 0, 1);
    } else if (t.kind === 'dud') {
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('✕', 0, 1);
    }
    ctx.restore();
  }
}

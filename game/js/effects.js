// Lantern Clash — particles, hit sparks, screen shake and hitstop.
// Feel lives here: a hit that lands freezes the frame, kicks the camera
// and bursts into sparks; without it a fight reads as two puppets.

export class Effects {
  constructor() {
    this.particles = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.hitstopUntil = 0;
    this.flash = 0;
  }

  /** Freeze the action for ms milliseconds (hitstop). */
  hitstop(ms) {
    this.hitstopUntil = Math.max(this.hitstopUntil, performance.now() + ms);
  }

  get inHitstop() {
    return performance.now() < this.hitstopUntil;
  }

  shake(ms, mag) {
    this.shakeTime = Math.max(this.shakeTime, ms);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  /** A burst of sparks at a hit: bright core, coloured shards, a ring. */
  burst(x, y, color, count, power) {
    for (let i = 0; i < (count || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (Math.random() * 0.7 + 0.3) * (power || 5);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.5,
        life: 14 + Math.random() * 12,
        maxLife: 26,
        size: 2 + Math.random() * 3.5,
        color: Math.random() < 0.35 ? '#ffe9a8' : color,
        grav: 0.22,
        spark: true,
      });
    }
    this.particles.push({ x, y, vx: 0, vy: 0, life: 6, maxLife: 6, size: 26, color, ring: true, grav: 0 });
  }

  /** Soft dust where feet land or slide. */
  dust(x, y, count) {
    for (let i = 0; i < (count || 5); i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -Math.random() * 1.2,
        life: 16 + Math.random() * 10,
        maxLife: 26,
        size: 2.5 + Math.random() * 3,
        color: '#cbb59a',
        grav: 0.04,
        spark: false,
      });
    }
  }

  /** Warm embers drifting up through the stage, always alive. */
  ember(x, y) {
    this.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.4 - Math.random() * 0.7,
      life: 90 + Math.random() * 60,
      maxLife: 150,
      size: 1.5 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ffb03c' : '#ff7a3c',
      grav: -0.004,
      spark: true,
    });
  }

  update() {
    this.particles = this.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.grav;
      p.life--;
      return p.life > 0;
    });
    if (this.shakeTime > 0) this.shakeTime -= 16;
    if (this.shakeTime <= 0) this.shakeMag = 0;
    if (this.flash > 0) this.flash -= 0.06;
  }

  /** Camera offset for this frame: a decaying random kick. */
  shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const m = this.shakeMag * (this.shakeTime / 90);
    return {
      x: (Math.random() - 0.5) * m,
      y: (Math.random() - 0.5) * m,
    };
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.ring) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - a) * 22, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

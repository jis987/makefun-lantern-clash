// Lantern Clash — the stage.
// A rooftop at dusk: a low sun, pagoda silhouettes, tiled roof, two paper
// lanterns swaying on poles, embers drifting up. Everything is painted
// from code, no images, and the lanterns and clouds keep moving so the
// stage never reads as a flat backdrop.

import { GROUND_Y, VIEW_W, VIEW_H } from './config.js';

export class Stage {
  constructor() {
    this.time = 0;
    this.clouds = [
      { x: 80, y: 70, s: 1.2, v: 0.12 },
      { x: 420, y: 46, s: 0.9, v: 0.08 },
      { x: 700, y: 96, s: 1.5, v: 0.1 },
      { x: 240, y: 130, s: 0.7, v: 0.15 },
    ];
    this.lanterns = [
      { x: 130, y: 150, len: 120, sway: 0.0, phase: 0.0, color: '#ff9a3c' },
      { x: 830, y: 150, len: 150, sway: 0.0, phase: 2.1, color: '#ff5a4e' },
    ];
  }

  update(dt) {
    this.time += dt;
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > VIEW_W + 120) c.x = -140;
    }
    for (const l of this.lanterns) {
      l.sway = Math.sin(this.time * 0.0011 + l.phase) * 0.09;
    }
  }

  draw(ctx) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#241a4d');
    sky.addColorStop(0.45, '#6b2d5e');
    sky.addColorStop(0.72, '#c65a3c');
    sky.addColorStop(1, '#f08a3c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Low sun, half-sunk behind the roofs.
    const sunX = 480;
    const sunY = 330;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    glow.addColorStop(0.35, 'rgba(255, 150, 80, 0.35)');
    glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffd682';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();

    // Clouds.
    ctx.fillStyle = 'rgba(255, 190, 150, 0.5)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 62 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 34 * c.s, c.y + 5, 40 * c.s, 10 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant pagoda rooftops, two layers of silhouette.
    this.drawRoofs(ctx, '#3a2350', 0.45, 385);
    this.drawRoofs(ctx, '#2a183c', 0.7, 415);

    // The fighters' rooftop: wooden planks and a tiled ridge.
    ctx.fillStyle = '#5d3a28';
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = '#6d4630';
    for (let x = 0; x < VIEW_W; x += 46) {
      ctx.fillRect(x, GROUND_Y, 2, VIEW_H - GROUND_Y);
    }
    ctx.fillStyle = '#4a2c1e';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
    ctx.fillStyle = '#7d5238';
    for (let x = 8; x < VIEW_W; x += 52) {
      ctx.beginPath();
      ctx.arc(x, GROUND_Y + 4, 9, Math.PI, 0);
      ctx.fill();
    }
    // Front edge of the roof, dark, so the fighters stand out.
    ctx.fillStyle = '#2e1a12';
    ctx.fillRect(0, 512, VIEW_W, 28);

    // Hanging paper lanterns on their poles.
    for (const l of this.lanterns) {
      this.drawLantern(ctx, l);
    }
  }

  drawRoofs(ctx, color, scale, baseY) {
    ctx.fillStyle = color;
    const roofs = [
      { x: 40, w: 190, h: 60 },
      { x: 300, w: 240, h: 84 },
      { x: 620, w: 200, h: 66 },
      { x: 850, w: 170, h: 52 },
    ];
    for (const r of roofs) {
      const w = r.w * scale;
      const h = r.h * scale;
      const x = r.x;
      const y = baseY - h;
      // The hall's body, so the tiers sit on something.
      ctx.fillRect(x + w * 0.3, y + h * 0.42, w * 0.4, h * 0.58);
      // Two tiers of roof, each with eaves that flick up at the ends.
      this.roofTier(ctx, x - 10, y + h * 0.42, w + 20, h * 0.3);
      this.roofTier(ctx, x - 6, y + h * 0.1, w * 0.72 + 12, h * 0.26);
      // A small spire on the peak.
      ctx.fillRect(x + w / 2 - 1.5, y - h * 0.12, 3, h * 0.14);
    }
  }

  /** One roof tier: a trapezoid whose eave ends curl upward. */
  roofTier(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - 8, y + h);
    ctx.quadraticCurveTo(x + w * 0.12, y + h * 0.5, x + w * 0.2, y);
    ctx.lineTo(x + w * 0.8, y);
    ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.5, x + w + 8, y + h);
    ctx.closePath();
    ctx.fill();
  }

  drawLantern(ctx, l) {
    const topX = l.x;
    const topY = l.y;
    const swayX = Math.sin(l.sway) * l.len;
    const cx = topX + swayX;
    const cy = topY + l.len;
    // Pole.
    ctx.strokeStyle = '#2e1a12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(topX, topY - 14);
    ctx.lineTo(topX, topY);
    ctx.stroke();
    // Cord.
    ctx.strokeStyle = '#1c100a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(cx, cy - 26);
    ctx.stroke();
    // Glow.
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 64);
    glow.addColorStop(0, 'rgba(255, 180, 90, 0.5)');
    glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 64, cy - 64, 128, 128);
    // Paper lantern body.
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 40, 20, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * 9, 22 - Math.abs(i) * 3, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tassel.
    ctx.strokeStyle = '#ffd682';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 30);
    ctx.lineTo(cx + Math.sin(l.sway * 2) * 6, cy + 44);
    ctx.stroke();
  }
}

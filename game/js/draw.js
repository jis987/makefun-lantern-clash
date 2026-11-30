// Lantern Clash — drawing the fighters.
// Flat vector figures with distinct silhouettes: Ember's spiked hair and
// red headband against Gale's topknot and teal sash. Every pose is a
// function of the fighter's state and its frame inside that state, so a
// punch visibly extends and retracts instead of snapping.

import { GROUND_Y } from './config.js';

/** A thick round-capped line: a limb, a sash, a headband tail. */
function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** How far an attack has extended: 0 at wind-up, 1 through the active frames. */
function attackExtend(f, move) {
  if (!move) return 0;
  const s = f.stateFrame;
  if (s <= move.startup) return (s / move.startup) * 0.85;
  if (s <= move.startup + move.active) return 1;
  const r = (s - move.startup - move.active) / move.recover;
  return Math.max(0, 1 - r);
}

export function drawFighter(ctx, f, time) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(time * 0.006 + f.x) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.stateFrame * 0.45) * 10 : 0;

  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(20, 8, 8, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawKnockedOut(ctx, f, d);
    ctx.restore();
    return;
  }

  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing, 1);
  // A hit throws the fighter backwards: lean away from the blow.
  if (f.state === 'hit') ctx.rotate(-0.13);

  const crouch = f.state === 'crouch' || f.state === 'crouchBlock';
  const squash = crouch ? 0.78 : 1;
  ctx.scale(1, squash);

  const hipY = -56;
  const shoulderY = -96;
  const headY = -116;

  // Back leg.
  const backFootX = -12 + (f.state === 'walk' ? -walkSwing : 0);
  limb(ctx, -4, hipY, backFootX, -2, 11, d.dark);
  // Back arm.
  const backHand = backHandPos(f);
  limb(ctx, -2, shoulderY + 4, backHand.x, backHand.y, 9, d.cloth);

  // Torso: gi top with a coloured trim and belt.
  ctx.fillStyle = d.cloth;
  ctx.beginPath();
  ctx.moveTo(-13, shoulderY - 4);
  ctx.lineTo(13, shoulderY - 4);
  ctx.lineTo(11, hipY + 2);
  ctx.lineTo(-11, hipY + 2);
  ctx.closePath();
  ctx.fill();
  // Gi fold.
  ctx.strokeStyle = d.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2, shoulderY - 2);
  ctx.lineTo(10, hipY - 8);
  ctx.stroke();
  // Belt.
  ctx.fillStyle = d.primary;
  ctx.fillRect(-12, hipY - 4, 24, 7);
  ctx.fillStyle = d.accent;
  ctx.fillRect(4, hipY - 4, 5, 7);

  // Front leg.
  const frontFootX = 12 + (f.state === 'walk' ? walkSwing : 0);
  limb(ctx, 4, hipY, frontFootX, -2, 11, d.dark);

  // Front arm / attacking arm.
  const frontHand = frontHandPos(f);
  limb(ctx, 2, shoulderY + 4, frontHand.x, frontHand.y, 9, d.cloth);
  circle(ctx, frontHand.x, frontHand.y, 6, d.primary);

  // Head.
  circle(ctx, 2, headY, 13, '#f0c8a0');
  // Eye, on the facing side.
  ctx.fillStyle = '#1c100a';
  ctx.beginPath();
  ctx.arc(8, headY - 1, 2, 0, Math.PI * 2);
  ctx.fill();

  if (d.id === 'ember') {
    // Spiked hair and a red headband with flowing tails.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(-11, headY - 4);
    ctx.lineTo(-14, headY - 18);
    ctx.lineTo(-6, headY - 12);
    ctx.lineTo(-2, headY - 22);
    ctx.lineTo(3, headY - 13);
    ctx.lineTo(9, headY - 20);
    ctx.lineTo(12, headY - 10);
    ctx.lineTo(14, headY - 4);
    ctx.lineTo(10, headY - 8);
    ctx.lineTo(-8, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.primary;
    ctx.fillRect(-11, headY - 9, 26, 4);
    const wave = Math.sin(time * 0.008) * 3;
    limb(ctx, -11, headY - 7, -24, headY - 2 + wave, 3, d.primary);
    limb(ctx, -11, headY - 7, -20, headY + 6 + wave, 3, d.accent);
  } else {
    // Topknot bun and a teal sash.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, headY - 9, 26, 4);
    ctx.fillStyle = d.accent;
    ctx.fillRect(-11, headY - 9, 26, 2);
    const wave = Math.sin(time * 0.008 + 1) * 3;
    limb(ctx, -11, headY - 7, -22, headY + 2 + wave, 3, d.accent);
  }

  // Kick: the front leg extends instead of the arm.
  if (f.state === 'kick' || f.state === 'jumpKick') {
    const ext = attackExtend(f, { startup: 9, active: 4, recover: 14 });
    const kx = 12 + ext * 52;
    const ky = -34 - ext * 12;
    limb(ctx, 4, hipY, kx, ky, 11, d.dark);
    circle(ctx, kx, ky, 6, d.primary);
  }

  ctx.restore();
}

function backHandPos(f) {
  if (f.state === 'block' || f.state === 'crouchBlock') return { x: 12, y: -88 };
  if (f.state === 'hit') return { x: -16, y: -108 };
  if (f.winPose) return { x: -14, y: -118 };
  return { x: -8, y: -72 };
}

function frontHandPos(f) {
  if (f.state === 'punch') {
    const ext = attackExtend(f, { startup: 5, active: 3, recover: 8 });
    return { x: 10 + ext * 40, y: -90 };
  }
  if (f.state === 'special') {
    const ext = attackExtend(f, { startup: 14, active: 1, recover: 20 });
    return { x: 8 + ext * 34, y: -80 };
  }
  if (f.state === 'block' || f.state === 'crouchBlock') return { x: 14, y: -98 };
  if (f.state === 'hit') return { x: -14, y: -100 };
  if (f.winPose) return { x: 16, y: -128 };
  if (f.state === 'jump' || f.state === 'jumpKick') return { x: 10, y: -104 };
  return { x: 10, y: -76 };
}

/** A fighter flat on the rooftop, stars circling, out cold. */
function drawKnockedOut(ctx, f, d) {
  ctx.translate(f.x, GROUND_Y);
  ctx.scale(f.facing, 1);
  ctx.fillStyle = d.cloth;
  ctx.beginPath();
  ctx.roundRect(-52, -16, 104, 26, 10);
  ctx.fill();
  ctx.fillStyle = d.dark;
  ctx.beginPath();
  ctx.roundRect(-52, -16, 34, 26, 10);
  ctx.fill();
  circle(ctx, 62, -6, 13, '#f0c8a0');
  if (d.id === 'ember') {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(60, -14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.primary;
    ctx.fillRect(50, -12, 24, 4);
  } else {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(58, -16, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  limb(ctx, -40, -2, -58, -18, 7, d.dark);
  limb(ctx, -30, 4, -52, 18, 7, d.dark);
  limb(ctx, 20, -10, 34, -24, 7, d.cloth);
  limb(ctx, 22, 2, 40, 12, 7, d.cloth);
  // Dizzy stars.
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 3; i++) {
    const a = (Date.now() / 300 + i * 2.1) % (Math.PI * 2);
    circle(ctx, 62 + Math.cos(a) * 24, -30 + Math.sin(a) * 7, 3, '#ffe9a8');
  }
}

/** A special's bolt: a bright core with a coloured tail. */
export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 8);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(0.4, p.accent);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(-p.direction * 3, -2, p.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

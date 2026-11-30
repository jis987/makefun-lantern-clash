// Lantern Clash — screens: title, how-to, HUD, banners, match end.
// The title screen runs a live CPU-vs-CPU fight behind the menu, so the
// game never sits still. The HUD is drawn on the canvas so every screenshot
// carries the health bars, the timer and the meters with it.

import { MAX_HEALTH, MAX_METER, ROUND_TIME, VIEW_W, VIEW_H } from './config.js';
import { MOVES } from './config.js';

export const BUTTONS = {
  twoP: { x: 330, y: 300, w: 300, h: 52, label: '2P FIGHT', key: '1' },
  cpu: { x: 330, y: 364, w: 300, h: 52, label: 'VS CPU', key: '2' },
  howto: { x: 330, y: 428, w: 300, h: 52, label: 'HOW TO PLAY', key: '3' },
  back: { x: 380, y: 460, w: 200, h: 44, label: 'BACK', key: 'Esc' },
  rematch: { x: 280, y: 400, w: 180, h: 52, label: 'REMATCH (R)' },
  menu: { x: 500, y: 400, w: 180, h: 52, label: 'MENU (Esc)' },
};

function inRect(mx, my, r) {
  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

/** Which title button is under the mouse, if any. */
export function titleButtonAt(mx, my) {
  for (const name of ['twoP', 'cpu', 'howto']) {
    if (inRect(mx, my, BUTTONS[name])) return name;
  }
  return null;
}

export function overButtonAt(mx, my) {
  if (inRect(mx, my, BUTTONS.rematch)) return 'rematch';
  if (inRect(mx, my, BUTTONS.menu)) return 'menu';
  return null;
}

function button(ctx, r, label, hover) {
  ctx.save();
  if (hover) {
    ctx.shadowColor = 'rgba(255, 176, 60, 0.9)';
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = hover ? '#ffb03c' : 'rgba(20, 10, 20, 0.78)';
  ctx.strokeStyle = '#ffb03c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#241408' : '#ffe9c4';
  ctx.font = '700 22px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  ctx.restore();
}

export function drawTitle(ctx, match, mouse, time) {
  // Dim the attract fight behind the menu.
  ctx.fillStyle = 'rgba(12, 6, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '900 64px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 40, 0.9)';
  ctx.shadowBlur = 24;
  ctx.fillText('LANTERN CLASH', VIEW_W / 2, 118);
  ctx.shadowBlur = 0;
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Two fighters. One rooftop. No mercy after dark.', VIEW_W / 2, 152);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#e8c9a0';
  ctx.fillText('EMBER, the Rooftop Flame  —  vs  —  GALE, the Night Wind', VIEW_W / 2, 182);

  const hover = titleButtonAt(mouse.x, mouse.y);
  button(ctx, BUTTONS.twoP, BUTTONS.twoP.label, hover === 'twoP');
  button(ctx, BUTTONS.cpu, BUTTONS.cpu.label, hover === 'cpu');
  button(ctx, BUTTONS.howto, BUTTONS.howto.label, hover === 'howto');

  ctx.font = '500 13px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 233, 196, 0.75)';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H fireball', VIEW_W / 2, 500);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · . punch · / kick · , fireball', VIEW_W / 2, 520);
}

export function drawHowTo(ctx, mouse) {
  ctx.fillStyle = 'rgba(12, 6, 24, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '900 34px "Arial Black", Arial, sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 80);
  ctx.font = '600 17px Arial, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    ['P1 — EMBER', 'A/D move · W jump · S block · F punch · G kick · H fireball'],
    ['P2 — GALE', '←/→ move · ↑ jump · ↓ block · . punch · / kick · , fireball'],
    ['Block', 'Hold S / ↓ to block. A block takes 1 chip damage and builds meter.'],
    ['Meter', 'Deal and take damage to fill it. At 30, H / , throws a fireball.'],
    ['Rounds', 'First to 2 rounds takes the match. 60 seconds a round.'],
    ['Jump kick', 'Kick in the air for a jumping kick — it beats a standing block.'],
    ['Pause / mute', 'P pauses · M mutes · R rematches after a match.'],
  ];
  let y = 140;
  for (const [head, body] of lines) {
    ctx.fillStyle = '#ffb03c';
    ctx.fillText(head, 150, y);
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(body, 300, y);
    y += 42;
  }
  const hover = inRect(mouse.x, mouse.y, BUTTONS.back);
  button(ctx, BUTTONS.back, BUTTONS.back.label, hover);
}

/** The fight HUD: health bars, names, round pips, timer, meters. */
export function drawHUD(ctx, match) {
  const { p1, p2 } = match;
  const barW = 380;
  const barH = 22;
  const y = 20;

  // P1 health (drains from the right), P2 health (drains from the left).
  drawHealthBar(ctx, 30, y, barW, barH, p1.health / MAX_HEALTH, '#e2482a', false);
  drawHealthBar(ctx, VIEW_W - 30 - barW, y, barW, barH, p2.health / MAX_HEALTH, '#1f9d8f', true);

  ctx.font = '800 17px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('EMBER', 34, y + barH + 20);
  ctx.textAlign = 'right';
  ctx.fillText('GALE', VIEW_W - 34, y + barH + 20);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    circle(ctx, 44 + i * 22, y + barH + 40, 7, i < p1.roundsWon ? '#ffb03c' : 'rgba(255,233,196,0.25)');
    circle(ctx, VIEW_W - 44 - i * 22, y + barH + 40, 7, i < p2.roundsWon ? '#7fe8d8' : 'rgba(255,233,196,0.25)');
  }

  // Timer.
  ctx.fillStyle = 'rgba(20, 10, 20, 0.8)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, y + 16, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb03c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = Math.ceil(match.timer) <= 10 ? '#ff5a4e' : '#ffe9c4';
  ctx.font = '800 24px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), VIEW_W / 2, y + 17);
  ctx.textBaseline = 'alphabetic';

  // Meters.
  drawMeter(ctx, 30, y + barH + 58, barW, 9, p1.meter / MAX_METER, '#ffb03c');
  drawMeter(ctx, VIEW_W - 30 - barW, y + barH + 58, barW, 9, p2.meter / MAX_METER, '#7fe8d8');
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.meter >= 30 ? '#ffb03c' : 'rgba(255,233,196,0.5)';
  ctx.fillText('FIREBALL READY (H)', 32, y + barH + 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.meter >= 30 ? '#7fe8d8' : 'rgba(255,233,196,0.5)';
  ctx.fillText('FIREBALL READY (,)', VIEW_W - 32, y + barH + 82);

  if (match.paused) {
    ctx.fillStyle = 'rgba(12, 6, 24, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '900 44px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '600 16px Arial, sans-serif';
    ctx.fillText('P to resume · Esc for menu', VIEW_W / 2, VIEW_H / 2 + 34);
  }
}

function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(20, 10, 20, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  // Damage ghost: the bar drains toward the centre.
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (flip) {
    ctx.roundRect(x + w - fw, y, fw, h, [0, 5, 5, 0]);
  } else {
    ctx.roundRect(x, y, fw, h, [5, 0, 0, 5]);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 233, 196, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.stroke();
}

function drawMeter(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(20, 10, 20, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(4, w * frac), h, 4);
    ctx.fill();
  }
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The big centre banner: ROUND 1, FIGHT!, K.O., and the winner's name. */
export function drawBanner(ctx, match, time) {
  if (!match.banner) return;
  const age = time - match.bannerAt;
  // A staged screenshot holds its pose, so its banner never expires.
  if (age > 1400 && !match.frozen) return;
  const pop = age < 160 ? age / 160 : 1;
  const size = match.banner.size * (0.7 + 0.3 * pop);
  ctx.save();
  ctx.globalAlpha = age > 1100 && !match.frozen ? Math.max(0, 1 - (age - 1100) / 300) : 1;
  ctx.textAlign = 'center';
  ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
  ctx.shadowColor = match.banner.shadow || 'rgba(255, 90, 40, 0.9)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = match.banner.color || '#ffe9c4';
  ctx.fillText(match.banner.text, VIEW_W / 2, 250);
  ctx.restore();
  if (match.banner.sub) {
    ctx.fillStyle = 'rgba(255, 233, 196, 0.9)';
    ctx.font = '600 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(match.banner.sub, VIEW_W / 2, 288);
  }
}

export function drawOver(ctx, match, mouse) {
  ctx.fillStyle = 'rgba(12, 6, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb03c';
  ctx.font = '900 54px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 40, 0.9)';
  ctx.shadowBlur = 22;
  ctx.fillText(`${match.winner.name} WINS`, VIEW_W / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText(match.winner.def.title, VIEW_W / 2, 236);
  ctx.font = '600 16px Arial, sans-serif';
  ctx.fillText(`Rounds: ${match.p1.roundsWon} — ${match.p2.roundsWon}`, VIEW_W / 2, 268);
  const hover = overButtonAt(mouse.x, mouse.y);
  button(ctx, BUTTONS.rematch, BUTTONS.rematch.label, hover === 'rematch');
  button(ctx, BUTTONS.menu, BUTTONS.menu.label, hover === 'menu');
}

/**
 * Stage a screenshot through the game's own state: the shot functions
 * pose the live match — positions, health, a move mid-swing, a bolt in
 * flight, a KO — and the renderer draws it as it would any frame.
 * The images are real renders of the game's code, never composites.
 */
export function stageShot(name, match, fx) {
  const { p1, p2 } = match;
  if (name === 'clash') {
    match.screen = 'fight';
    match.phase = 'fight';
    p1.reset(400, 1);
    p2.reset(520, -1);
    p1.health = 64;
    p2.health = 81;
    p1.meter = 55;
    p2.meter = 22;
    p2.setState('kick');
    p2.stateFrame = 10; // mid-swing, foot out
    p1.setState('hit');
    p1.stateFrame = 2;
    fx.burst(478, 380, '#ff7a3c', 18, 6);
    fx.shake(120, 7);
    match.banner = null;
  } else if (name === 'special') {
    match.screen = 'fight';
    match.phase = 'fight';
    p1.reset(300, 1);
    p2.reset(660, -1);
    p1.health = 88;
    p2.health = 74;
    p1.meter = 40;
    p2.meter = 90;
    p1.setState('special');
    p1.stateFrame = 15;
    match.projectiles.push({
      owner: p1, x: 560, y: 392, vx: 7.5, direction: 1,
      color: '#e2482a', accent: '#ffb03c', radius: 16, damage: 9, dead: false, age: 0,
      update() { this.x += this.vx; this.age++; },
    });
    p2.setState('block');
    match.banner = null;
  } else if (name === 'ko') {
    match.screen = 'fight';
    match.phase = 'roundEnd';
    p1.reset(380, 1);
    p2.reset(620, -1);
    p1.health = 41;
    p2.health = 0;
    p2.setState('ko');
    p2.koPose = 1;
    p1.winPose = true;
    p1.roundsWon = 2;
    p2.roundsWon = 1;
    match.banner = { text: 'K.O.!', size: 84, color: '#ff5a4e', shadow: 'rgba(255, 40, 20, 0.9)', sub: 'EMBER takes the match' };
    match.bannerAt = performance.now();
    fx.burst(600, 400, '#ff5a4e', 22, 7);
  }
  // 'title' needs nothing: the attract fight is already running.
}

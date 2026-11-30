// Lantern Clash — the match.
// Owns the loop, the round flow and the moment a hit lands. Two fighters,
// one rooftop, best of three rounds: intro, fight, KO or time, next round,
// and the match end. Hitstop freezes the update while the render keeps
// going, which is what makes a landed blow feel heavy.

import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GROUND_Y, MAX_HEALTH, MOVES,
  ROUNDS_TO_WIN, ROUND_TIME, VIEW_H, VIEW_W, CHIP_DAMAGE,
} from './config.js';
import { Fighter } from './fighter.js';
import { Projectile, cancelProjectiles } from './moves.js';
import { Stage } from './stage.js';
import { Effects } from './effects.js';
import { drawFighter, drawProjectile } from './draw.js';
import { CPU } from './ai.js';
import {
  endFrame, getMouse, initInput, keyPressed, mouseClicked, readPlayer,
  MENU_KEYS,
} from './input.js';
import {
  drawBanner, drawHUD, drawHowTo, drawOver, drawTitle, overButtonAt,
  stageShot, titleButtonAt,
} from './screens.js';
import {
  ensureAudio, sfxBell, sfxBlock, sfxBurst, sfxClick, sfxJump, sfxKick,
  sfxKO, sfxPunch, sfxShoot, startDrums, stopDrums, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const stage = new Stage();
const fx = new Effects();
const cpu1 = new CPU();
const cpu2 = new CPU();

const match = {
  screen: 'title',
  mode: '2p',
  phase: 'intro',
  phaseTime: 0,
  round: 1,
  timer: ROUND_TIME,
  p1: new Fighter(FIGHTERS.ember, 250, 1, false),
  p2: new Fighter(FIGHTERS.gale, 710, -1, false),
  projectiles: [],
  banner: null,
  bannerAt: 0,
  winner: null,
  paused: false,
};

function setBanner(text, size, color, shadow, sub) {
  match.banner = { text, size: size || 64, color, shadow, sub: sub || null };
  match.bannerAt = performance.now();
}

function startMatch(mode) {
  match.mode = mode;
  match.screen = 'fight';
  match.round = 1;
  match.p1.roundsWon = 0;
  match.p2.roundsWon = 0;
  match.p1.isCPU = false;
  match.p2.isCPU = mode === 'cpu';
  cpu1.reset(mode === 'cpu' ? 0.5 : 0.45);
  cpu2.reset(0.5);
  startRound();
  ensureAudio();
  startDrums();
  sfxClick();
}

function startRound() {
  match.p1.reset(340, 1);
  match.p2.reset(620, -1);
  match.projectiles = [];
  match.timer = ROUND_TIME;
  match.phase = 'intro';
  match.phaseTime = 0;
  match.winner = null;
  match.paused = false;
  setBanner(`ROUND ${match.round}`, 64, '#ffe9c4', 'rgba(255, 90, 40, 0.9)');
  sfxBell();
}

function endRound(winner, reason) {
  match.phase = 'roundEnd';
  match.phaseTime = 0;
  winner.roundsWon++;
  winner.winPose = true;
  const loser = winner === match.p1 ? match.p2 : match.p1;
  if (reason === 'ko') {
    setBanner('K.O.!', 84, '#ff5a4e', 'rgba(255, 40, 20, 0.9)', `${winner.name} takes round ${match.round}`);
    sfxKO();
    fx.shake(300, 10);
  } else {
    setBanner('TIME UP', 64, '#ffe9c4', 'rgba(255, 90, 40, 0.9)', `${winner.name} takes round ${match.round}`);
    sfxBell();
  }
  loser.setState('ko');
  loser.koPose = 1;
}

function endMatch() {
  match.phase = 'matchEnd';
  match.screen = 'over';
  match.winner = match.p1.roundsWon > match.p2.roundsWon ? match.p1 : match.p2;
  stopDrums();
}

/** Keep the fighters from standing inside each other. */
function separate() {
  const { p1, p2 } = match;
  if (!p1.onGround || !p2.onGround) return;
  const minGap = p1.halfW + p2.halfW + 2;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x = Math.max(ARENA_LEFT, p1.x - push * dir);
    p2.x = Math.min(ARENA_RIGHT, p2.x + push * dir);
  }
}

/** Apply one landed attack: damage, knockback, meter, sparks, hitstop. */
function applyHit(attacker, defender, moveName) {
  const move = MOVES[moveName];
  const hx = defender.x - defender.facing * 10;
  const hy = defender.y - 78;
  if (defender.isBlocking) {
    defender.takeChip(CHIP_DAMAGE, attacker.facing);
    fx.burst(hx, hy, '#9fd8ff', 8, 3.5);
    fx.hitstop(45);
    sfxBlock();
    return;
  }
  defender.takeDamage(move.damage, move.knock, attacker.facing);
  attacker.gainMeter(move.meter);
  defender.gainMeter(move.meter * 0.6);
  fx.burst(hx, hy, attacker.def.primary, 16, 6);
  fx.hitstop(move.hitstop);
  fx.shake(110, move.damage > 8 ? 8 : 5);
  if (moveName === 'kick' || moveName === 'jumpKick') sfxKick();
  else sfxPunch();
}

function updateFight(dt) {
  const { p1, p2 } = match;
  if (match.phase === 'intro') {
    match.phaseTime += dt;
    if (match.phaseTime > 900) {
      match.phase = 'fight';
      setBanner('FIGHT!', 72, '#ffb03c', 'rgba(255, 140, 40, 0.9)');
      sfxBell();
    }
    return;
  }
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    match.phaseTime += dt;
    if (match.phase === 'roundEnd' && match.phaseTime > 1800) {
      if (p1.roundsWon >= ROUNDS_TO_WIN || p2.roundsWon >= ROUNDS_TO_WIN) endMatch();
      else {
        match.round++;
        startRound();
      }
    }
    return;
  }

  // Timer.
  match.timer -= dt / 1000;
  if (match.timer <= 0) {
    match.timer = 0;
    const winner = p1.health === p2.health ? (Math.random() < 0.5 ? p1 : p2)
      : p1.health > p2.health ? p1 : p2;
    endRound(winner, 'time');
    return;
  }

  // Intents.
  const i1 = match.mode === 'attract' ? cpu1.decide(p1, p2) : readPlayer(1);
  const i2 = match.mode === 'cpu' || match.mode === 'attract' ? cpu2.decide(p2, p1) : readPlayer(2);
  if (match.mode === 'attract') {
    // The attract demo never ends a round: top the fighters up.
    if (p1.health < 30) p1.health = 100;
    if (p2.health < 30) p2.health = 100;
  }
  const r1 = p1.update(i1, p2);
  const r2 = p2.update(i2, p1);
  for (const r of [r1, r2]) {
    if (r && r.spawn) {
      match.projectiles.push(new Projectile(r.owner, r.spawn.x, r.spawn.y, r.direction, r.owner.def.primary, r.owner.def.accent));
      sfxShoot();
    }
  }
  // A jump just left the ground.
  for (const p of [p1, p2]) {
    if (p.state === 'jump' && p.stateFrame === 1) sfxJump();
  }
  separate();

  // Melee hits.
  for (const [att, def] of [[p1, p2], [p2, p1]]) {
    const result = att.tryHit(def);
    if (result) applyHit(att, def, att.attackMove);
  }

  // Projectiles.
  for (const pr of match.projectiles) pr.update();
  if (cancelProjectiles(match.projectiles)) {
    fx.burst(480, 392, '#ffe9a8', 20, 6);
    sfxBurst();
  }
  for (const pr of match.projectiles) {
    if (pr.dead) continue;
    const target = pr.owner === p1 ? p2 : p1;
    const hb = target.hurtbox();
    if (Math.abs(pr.x - target.x) < hb.w + pr.radius && pr.y > hb.y && pr.y < hb.y + hb.h) {
      pr.dead = true;
      if (target.isBlocking) {
        target.takeChip(CHIP_DAMAGE, pr.direction);
        fx.burst(pr.x, pr.y, '#9fd8ff', 10, 4);
        sfxBlock();
      } else {
        target.takeDamage(pr.damage, 3, pr.direction);
        target.gainMeter(0);
        pr.owner.gainMeter(8);
        fx.burst(pr.x, pr.y, pr.owner.def.primary, 16, 6);
        fx.hitstop(80);
        fx.shake(110, 6);
        sfxBurst();
      }
    }
  }
  match.projectiles = match.projectiles.filter((pr) => !pr.dead);

  // A KO ends the round.
  if (p1.health <= 0 || p2.health <= 0) {
    const winner = p1.health > 0 ? p1 : p2;
    endRound(winner, 'ko');
  }
}

function update(dt) {
  stage.update(dt);
  if (match.frozen) return; // a staged screenshot holds its pose
  if (Math.random() < 0.25) fx.ember(60 + Math.random() * 840, GROUND_Y - 10);
  fx.update();

  // Global keys.
  if (keyPressed('KeyM')) toggleMute();
  if (match.screen === 'fight' && keyPressed('KeyP')) match.paused = !match.paused;

  if (match.screen === 'title') {
    const mouse = getMouse();
    let started = false;
    if (mouseClicked()) {
      const hit = titleButtonAt(mouse.x, mouse.y);
      if (hit === 'twoP') { startMatch('2p'); started = true; }
      else if (hit === 'cpu') { startMatch('cpu'); started = true; }
      else if (hit === 'howto') match.screen = 'howto';
    }
    if (!started) {
      if (keyPressed('Digit1') || keyPressed('Enter')) { startMatch('2p'); started = true; }
      else if (keyPressed('Digit2')) { startMatch('cpu'); started = true; }
      else if (keyPressed('Digit3')) match.screen = 'howto';
    }
    // A match just started: return at once. The attract demo below must NOT
    // run over it — it would force mode='attract' (CPU-vs-CPU, no KO).
    if (started) return;
    // The attract fight runs behind the menu.
    match.mode = 'attract';
    match.phase = 'fight';
    updateFight(dt);
    match.timer = ROUND_TIME;
    return;
  }

  if (match.screen === 'howto') {
    const mouse = getMouse();
    if (mouseClicked() || keyPressed('Escape') || keyPressed('Enter')) match.screen = 'title';
    return;
  }

  if (match.screen === 'fight') {
    if (match.paused) {
      // The pause overlay promises Esc for the menu.
      if (keyPressed('Escape')) toTitle();
      return;
    }
    if (fx.inHitstop) return;
    updateFight(dt);
    return;
  }

  if (match.screen === 'over') {
    const mouse = getMouse();
    if (mouseClicked()) {
      const hit = overButtonAt(mouse.x, mouse.y);
      if (hit === 'rematch') startMatch(match.mode);
      else if (hit === 'menu') toTitle();
    }
    if (keyPressed('KeyR')) startMatch(match.mode);
    else if (keyPressed('Escape')) toTitle();
  }
}

function toTitle() {
  match.screen = 'title';
  match.p1.reset(250, 1);
  match.p2.reset(710, -1);
  match.p1.roundsWon = 0;
  match.p2.roundsWon = 0;
  match.projectiles = [];
  match.banner = null;
  match.phase = 'fight';
  match.timer = ROUND_TIME;
  stopDrums();
}

function render(time) {
  ctx.save();
  const off = fx.shakeOffset();
  ctx.translate(off.x, off.y);
  stage.draw(ctx);
  for (const pr of match.projectiles) drawProjectile(ctx, pr);
  drawFighter(ctx, match.p1, time);
  drawFighter(ctx, match.p2, time);
  fx.draw(ctx);
  ctx.restore();

  if (match.screen === 'title') drawTitle(ctx, match, getMouse(), time);
  else if (match.screen === 'howto') drawHowTo(ctx, getMouse());
  else {
    drawHUD(ctx, match);
    drawBanner(ctx, match, time);
    if (match.screen === 'over') drawOver(ctx, match, getMouse());
  }
}

// The loop: fixed 60 Hz steps, so a hit lands the same way on any machine.
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  while (acc >= 1000 / 60) {
    update(1000 / 60);
    endFrame();
    acc -= 1000 / 60;
  }
  render(now);
  requestAnimationFrame(frame);
}

initInput(canvas, () => ensureAudio());

// Debug hook for automated playtests: ?debug=1 exposes the live match state
// (positions, health, mode, phase) so a test can read it instead of
// guessing from pixels. Gameplay is untouched.
if (params.get('debug') === '1') window.__match = match;

// Staged screenshots: ?shot=clash | special | ko | title.
// The shot poses the live match through the game's own state, then the
// renderer draws it as it would any frame.
if (shot === 'clash' || shot === 'special' || shot === 'ko') {
  match.mode = '2p';
  match.frozen = true;
  stageShot(shot, match, fx);
} else {
  match.mode = 'attract';
  match.phase = 'fight';
}
requestAnimationFrame(frame);

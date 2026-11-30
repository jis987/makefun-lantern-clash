// Lantern Clash — projectiles and attack resolution.
// A special throws a bolt of the fighter's own element. Bolts fly straight,
// burst on a body or a block, and cancel each other out when they meet —
// so two specials at once end in a flash instead of a trade.

import { PROJECTILE_SPEED, PROJECTILE_RADIUS, MOVES } from './config.js';

export class Projectile {
  constructor(owner, x, y, direction, color, accent) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = PROJECTILE_SPEED * direction;
    this.direction = direction;
    this.color = color;
    this.accent = accent;
    this.radius = PROJECTILE_RADIUS;
    this.damage = MOVES.special.damage;
    this.dead = false;
    this.age = 0;
  }

  update() {
    this.x += this.vx;
    this.age++;
    if (this.x < -40 || this.x > 1000) this.dead = true;
  }
}

/**
 * One attack swing: does the attacker's active hitbox touch the defender?
 * Returns 'hit', 'block' or null. Blocking only works when the defender is
 * holding block and facing the attacker; a crouching defender is shorter,
 * so a standing punch whiffs over a crouch.
 */
export function resolveAttack(attacker, defender, moveName) {
  const move = MOVES[moveName];
  if (!move || move.range === 0) return null;
  const reach = attacker.x + attacker.facing * (attacker.halfW + move.range);
  const front = defender.x - defender.facing * defender.halfW;
  const inRange =
    attacker.facing === 1 ? reach >= front : reach <= front;
  if (!inRange) return null;
  // A crouching defender ducks under a standing punch.
  if (defender.state === 'crouch' && moveName === 'punch') return null;
  if (defender.state === 'block' || defender.state === 'crouchBlock') return 'block';
  return 'hit';
}

/**
 * Two bolts meeting head-on: both burst. Returns true when a cancel happened.
 */
export function cancelProjectiles(list) {
  let cancelled = false;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.dead || b.dead || a.owner === b.owner) continue;
      if (Math.abs(a.x - b.x) < a.radius + b.radius && Math.abs(a.y - b.y) < 24) {
        a.dead = true;
        b.dead = true;
        cancelled = true;
      }
    }
  }
  return cancelled;
}

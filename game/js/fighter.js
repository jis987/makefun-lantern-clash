// Lantern Clash — the fighter.
// One class holds a fighter's body, health, meter and state machine.
// A fighter is always in exactly one state; attacks, blocks and hits all
// flow through it, so the rules of a fight live here and nowhere else.

import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTER_W, FIGHTER_H, GRAVITY, GROUND_Y,
  JUMP_VELOCITY, MAX_HEALTH, MAX_METER, MOVES, ROUND_TIME, WALK_SPEED,
} from './config.js';
import { resolveAttack } from './moves.js';

const ATTACK_STATES = ['punch', 'kick', 'special', 'jumpKick'];

export class Fighter {
  constructor(def, x, facing, isCPU) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.halfW = FIGHTER_W / 2;
    this.height = FIGHTER_H;
    this.isCPU = !!isCPU;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.attackMove = null;
    this.koPose = 0;
    this.winPose = false;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.setState('idle');
    this.attackHasHit = false;
    this.attackMove = null;
    this.koPose = 0;
    this.winPose = false;
  }

  setState(state) {
    this.state = state;
    this.stateFrame = 0;
    if (ATTACK_STATES.includes(state)) {
      this.attackHasHit = false;
      this.attackMove = state;
    }
  }

  get onGround() {
    return this.y >= GROUND_Y;
  }

  get isAttacking() {
    return ATTACK_STATES.includes(this.state);
  }

  get isBlocking() {
    return this.state === 'block' || this.state === 'crouchBlock';
  }

  get isVulnerable() {
    return !this.isBlocking && this.state !== 'ko';
  }

  /** Current hurtbox: crouching is shorter, lying down is flat. */
  hurtbox() {
    if (this.state === 'ko') return { x: this.x, y: this.y - 26, w: this.halfW + 26, h: 26 };
    if (this.state === 'crouch' || this.state === 'crouchBlock') {
      return { x: this.x, y: this.y - 68, w: this.halfW, h: 68 };
    }
    return { x: this.x, y: this.y - this.height, w: this.halfW, h: this.height };
  }

  gainMeter(amount) {
    this.meter = Math.max(0, Math.min(MAX_METER, this.meter + amount));
  }

  takeDamage(amount, knock, fromDirection) {
    if (this.state === 'ko') return;
    this.health = Math.max(0, this.health - amount);
    this.vx = knock * fromDirection;
    if (this.health <= 0) {
      this.setState('ko');
      this.koPose = 1;
    } else {
      this.setState('hit');
    }
  }

  takeChip(amount, fromDirection) {
    this.health = Math.max(0, this.health - amount);
    this.vx = 0.8 * fromDirection;
    this.gainMeter(6);
    if (this.health <= 0) {
      this.setState('ko');
      this.koPose = 1;
    }
  }

  startAttack(moveName) {
    if (moveName === 'special') {
      if (this.meter < MOVES.special.cost) return false;
      this.meter -= MOVES.special.cost;
    }
    this.setState(moveName);
    return true;
  }

  /** Where a special's bolt is born: the fighter's outstretched hand. */
  specialOrigin() {
    return {
      x: this.x + this.facing * (this.halfW + 18),
      y: this.y - 78,
    };
  }

  /** One frame of the fighter: intent in, physics and state machine out. */
  update(intent, opponent) {
    this.stateFrame++;
    const move = this.isAttacking ? MOVES[this.attackMove] : null;

    // Face the opponent whenever free to turn.
    if (!this.isAttacking && this.state !== 'hit' && this.state !== 'ko' && this.onGround) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === 'ko') {
      this.vx *= 0.8;
      this.x += this.vx;
      this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
      return null;
    }

    if (this.state === 'hit') {
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.stateFrame >= 12) this.setState('idle');
    } else if (this.isAttacking) {
      // Attacks root the fighter, except a jump kick keeps its air motion.
      if (this.state !== 'jumpKick') this.vx = 0;
      const total = move.startup + move.active + move.recover;
      if (this.stateFrame > total) this.setState('idle');
      // A special births its bolt on the active frame.
      if (this.state === 'special' && this.stateFrame === move.startup && !this.attackHasHit) {
        this.attackHasHit = true;
        return { spawn: this.specialOrigin(), direction: this.facing, owner: this };
      }
    } else if (!this.onGround) {
      this.setState('jump');
    } else if (intent.jump && this.onGround) {
      this.vy = -JUMP_VELOCITY;
      // Vertical physics below applies vy this same frame; do not add it twice.
      this.setState('jump');
    } else if (intent.block) {
      this.setState(intent.left || intent.right ? 'crouchBlock' : 'block');
      this.vx = 0;
    } else if (intent.left || intent.right) {
      const dir = intent.left ? -1 : 1;
      // Walking into the opponent pushes, never passes through.
      const gap = Math.abs(opponent.x - this.x);
      const towards = (opponent.x - this.x) * dir > 0;
      if (!(towards && gap < this.halfW + opponent.halfW + 4)) {
        this.x += dir * WALK_SPEED;
      }
      this.setState('walk');
      this.vx = 0;
    } else if (intent.punch) {
      this.startAttack('punch');
    } else if (intent.kick) {
      this.startAttack('kick');
    } else if (intent.special) {
      this.startAttack('special');
    } else {
      this.setState('idle');
    }

    // Air attacks: a kick in the air becomes a jump kick.
    if (!this.onGround && this.state === 'jump' && intent.kick) {
      this.startAttack('jumpKick');
    }

    // Vertical physics.
    if (!this.onGround || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        if (this.state === 'jump' || this.state === 'jumpKick') this.setState('idle');
      }
    }

    // Horizontal drift from knockback is applied in the 'hit' branch above.
    this.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.x));
    return null;
  }

  /**
   * Check this fighter's active attack against the opponent.
   * Returns 'hit' | 'block' | null. Only called on active frames, once.
   */
  tryHit(opponent) {
    if (!this.isAttacking || this.attackHasHit) return null;
    const move = MOVES[this.attackMove];
    if (!move || move.range === 0) return null;
    const inActive =
      this.stateFrame > move.startup &&
      this.stateFrame <= move.startup + move.active;
    if (!inActive) return null;
    const result = resolveAttack(this, opponent, this.attackMove);
    if (result) this.attackHasHit = true;
    return result;
  }
}

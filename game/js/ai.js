// Lantern Clash — the CPU opponent.
// A small brain that reads the fight and picks a move: close the distance,
// strike in range, block when the other fighter winds up, and sometimes
// throw a bolt. A decision cooldown keeps it from reacting every frame,
// which is what makes it feel like a person instead of a wall.

import { MOVES, SPECIAL_COST } from './config.js';

export class CPU {
  constructor() {
    this.cooldown = 0;
    this.plan = 'idle';
    this.planFrames = 0;
    this.aggression = 0.55;
  }

  reset(aggression) {
    this.cooldown = 0;
    this.plan = 'idle';
    this.planFrames = 0;
    this.aggression = aggression == null ? 0.55 : aggression;
  }

  /** Intent for this frame: the same shape readPlayer returns. */
  decide(me, foe) {
    const intent = {
      left: false, right: false, jump: false, block: false,
      punch: false, kick: false, special: false,
    };
    if (me.state === 'ko' || me.state === 'hit' || me.isAttacking) return intent;
    this.cooldown--;
    this.planFrames--;

    const dist = Math.abs(foe.x - me.x);
    const towardMe = foe.x > me.x ? 1 : -1;
    const foeAttacking = foe.isAttacking;
    const foeWindingUp =
      foe.isAttacking && foe.stateFrame <= (MOVES[foe.attackMove] || {}).startup;

    if (this.planFrames <= 0 || this.cooldown <= 0) {
      this.cooldown = 5 + Math.floor(Math.random() * 7);
      const roll = Math.random();
      // A winding-up attack in range: block, most of the time.
      if (foeWindingUp && dist < 130 && roll < 0.6) {
        this.plan = 'block';
        this.planFrames = 10 + Math.floor(Math.random() * 10);
      } else if (dist > 240 && me.meter >= SPECIAL_COST && roll < this.aggression * 0.5) {
        this.plan = 'special';
        this.planFrames = 1;
      } else if (dist > 110) {
        this.plan = 'approach';
        this.planFrames = 12 + Math.floor(Math.random() * 14);
      } else if (dist > 70 && roll < 0.3) {
        this.plan = 'kick';
        this.planFrames = 1;
      } else if (dist <= 70 && roll < this.aggression + 0.2) {
        this.plan = Math.random() < 0.6 ? 'punch' : 'kick';
        this.planFrames = 1;
      } else if (roll < 0.12) {
        this.plan = 'jump';
        this.planFrames = 1;
      } else if (roll < 0.2) {
        this.plan = 'retreat';
        this.planFrames = 10 + Math.floor(Math.random() * 8);
      } else {
        this.plan = 'idle';
        this.planFrames = 8 + Math.floor(Math.random() * 10);
      }
    }

    switch (this.plan) {
      case 'approach':
        if (towardMe === 1) intent.right = true;
        else intent.left = true;
        break;
      case 'retreat':
        if (towardMe === 1) intent.left = true;
        else intent.right = true;
        break;
      case 'block':
        intent.block = true;
        break;
      case 'jump':
        intent.jump = true;
        if (dist < 130) intent.kick = true;
        break;
      case 'punch':
        intent.punch = true;
        break;
      case 'kick':
        intent.kick = true;
        break;
      case 'special':
        intent.special = true;
        break;
      default:
        break;
    }
    return intent;
  }
}

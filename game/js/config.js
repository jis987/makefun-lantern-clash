// Lantern Clash — tuning constants.
// One place for every number the fight is balanced on, so a tweak never
// means hunting through the fighter, the moves and the screens.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 470;

export const FIGHTER_W = 46;
export const FIGHTER_H = 112;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = 12.8;
export const GRAVITY = 0.72;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 890;

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 30;
export const CHIP_DAMAGE = 1;

export const HITSTOP_LIGHT = 70;
export const HITSTOP_HEAVY = 110;
export const KO_SLOWMO_MS = 900;

// Move table: every attack both fighters share, tuned per move.
// startup = frames before the hitbox appears, active = frames it can hit,
// recover = frames before the fighter can act again.
export const MOVES = {
  punch:    { startup: 5,  active: 3,  recover: 8,  range: 58,  damage: 6,  knock: 2.2, hitstop: HITSTOP_LIGHT, meter: 7 },
  kick:     { startup: 9,  active: 4,  recover: 14, range: 84,  damage: 10, knock: 4.2, hitstop: HITSTOP_HEAVY, meter: 10 },
  jumpKick: { startup: 4,  active: 9,  recover: 6,  range: 62,  damage: 8,  knock: 3.2, hitstop: HITSTOP_HEAVY, meter: 8 },
  special:  { startup: 14, active: 1,  recover: 20, range: 0,   damage: 9,  knock: 3.0, hitstop: HITSTOP_HEAVY, meter: 0, cost: SPECIAL_COST },
};

export const PROJECTILE_SPEED = 7.5;
export const PROJECTILE_RADIUS = 16;

// The two fighters: colour, name and the flavour that makes them read
// as different people at a glance, even shrunk to a contact sheet.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'The Rooftop Flame',
    primary: '#e2482a',
    dark: '#8f2413',
    accent: '#ffb03c',
    cloth: '#f2e3c9',
    hair: '#2b1a12',
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'The Night Wind',
    primary: '#1f9d8f',
    dark: '#0f5a52',
    accent: '#7fe8d8',
    cloth: '#e8f2ef',
    hair: '#14201e',
  },
};

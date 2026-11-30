// Lantern Clash — keyboard and mouse input.
// Two players share one keyboard: P1 on the left hand, P2 on the arrows
// (with numpad and punctuation alternates for laptops without one).
// The mouse is for the menus. Every key is read as a held state plus a
// just-pressed edge, so a tap is never lost between frames.

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  punch: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  punch: ['Numpad1', 'Period'],
  kick: ['Numpad2', 'Slash'],
  special: ['Numpad3', 'Comma'],
};

export const MENU_KEYS = {
  start2P: ['Digit1', 'Enter'],
  startCPU: ['Digit2'],
  howTo: ['Digit3'],
  back: ['Escape'],
  rematch: ['KeyR'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};

const held = new Set();
const pressed = new Set();
let mouse = { x: 0, y: 0, clicked: false };
let anyKeyHandler = null;

export function initInput(canvas, onAnyKey) {
  anyKeyHandler = onAnyKey || null;
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    if (anyKeyHandler) anyKeyHandler(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.clicked = true;
    if (anyKeyHandler) anyKeyHandler('MouseClick');
  });
}

/** True while any of the codes is held down. */
export function isHeld(codes) {
  return codes.some((c) => held.has(c));
}

/** True only on the frame the key went down. Consumed by endFrame(). */
export function wasPressed(codes) {
  return codes.some((c) => pressed.has(c));
}

/** True if the named key (a single code string) was just pressed. */
export function keyPressed(code) {
  return pressed.has(code);
}

/** Current mouse position in canvas coordinates, plus click state. */
export function getMouse() {
  return mouse;
}

/** Was the canvas clicked since the last frame? */
export function mouseClicked() {
  return mouse.clicked;
}

/** Call once per frame, after the game has read the edges. */
export function endFrame() {
  pressed.clear();
  mouse.clicked = false;
}

/** Read one player's controls into a plain intent object. */
export function readPlayer(which) {
  const keys = which === 1 ? P1_KEYS : P2_KEYS;
  return {
    left: isHeld(keys.left),
    right: isHeld(keys.right),
    jump: wasPressed(keys.jump),
    block: isHeld(keys.block),
    punch: wasPressed(keys.punch),
    kick: wasPressed(keys.kick),
    special: wasPressed(keys.special),
  };
}

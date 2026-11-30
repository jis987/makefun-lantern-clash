// Lantern Clash — synthesized sound.
// No audio files: every effect is built from oscillators and filtered
// noise at play time, and the drum loop is a tiny scheduler. The context
// is created on the first user gesture, so browsers never block it.

let ctx = null;
let master = null;
let muted = false;
let drumTimer = null;
let drumStep = 0;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol || 0.2, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq, filterType) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType || 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

/** A fist landing: low thump plus a short noise crack. */
export function sfxPunch() {
  tone(140, 0.09, 'sine', 0.5, 55);
  noise(0.06, 0.3, 900);
}

/** A kick: airy whoosh, then a heavier thump. */
export function sfxKick() {
  noise(0.12, 0.22, 2400, 'bandpass');
  tone(110, 0.12, 'sine', 0.5, 45);
}

/** A blocked hit: bright metallic clink. */
export function sfxBlock() {
  tone(1250, 0.06, 'square', 0.12);
  tone(1870, 0.09, 'square', 0.08);
}

/** A special leaving the hand: rising sweep. */
export function sfxShoot() {
  tone(320, 0.22, 'sawtooth', 0.16, 980);
  noise(0.18, 0.12, 3200, 'highpass');
}

/** A projectile bursting: pop plus falling tone. */
export function sfxBurst() {
  noise(0.14, 0.3, 700);
  tone(520, 0.16, 'triangle', 0.22, 140);
}

/** A jump: short soft lift. */
export function sfxJump() {
  tone(280, 0.1, 'sine', 0.08, 520);
}

/** The round bell: two clear chimes. */
export function sfxBell() {
  tone(1180, 0.5, 'sine', 0.22);
  tone(1760, 0.4, 'sine', 0.1);
}

/** The KO sting: a low hit and a falling line. */
export function sfxKO() {
  tone(90, 0.5, 'sine', 0.55, 38);
  tone(440, 0.7, 'sawtooth', 0.1, 110);
  noise(0.3, 0.2, 500);
}

/** A menu click. */
export function sfxClick() {
  tone(660, 0.05, 'square', 0.08);
}

/** Start the quiet taiko pulse under a fight; stop it on the title screen. */
export function startDrums() {
  stopDrums();
  if (!ctx) return;
  drumStep = 0;
  drumTimer = setInterval(() => {
    if (muted || !ctx) return;
    const step = drumStep % 8;
    if (step === 0 || step === 4) tone(70, 0.16, 'sine', 0.4, 40);
    if (step === 2 || step === 6) noise(0.05, 0.1, 5000, 'highpass');
    if (step === 7) tone(55, 0.1, 'sine', 0.25, 35);
    drumStep++;
  }, 210);
}

export function stopDrums() {
  if (drumTimer) {
    clearInterval(drumTimer);
    drumTimer = null;
  }
}

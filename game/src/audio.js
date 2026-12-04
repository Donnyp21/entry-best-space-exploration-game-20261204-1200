// Starlume — synthesised sound: every effect is an oscillator, no audio
// files, no network. Created lazily on the first user gesture so browsers
// allow it.
let ctx = null;
let master = null;
let thrustNodes = null;

function ensure() {
  if (ctx) return true;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
  if (!ensure() || !ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const audio = {
  unlock() {
    ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  },
  click() {
    tone(660, 0.07, 'triangle', 0.35);
  },
  scanStart() {
    tone(520, 0.35, 'sine', 0.3, 880);
  },
  // A little discovery arpeggio that lands when a world is charted.
  discovery() {
    tone(523, 0.22, 'sine', 0.45);
    tone(659, 0.22, 'sine', 0.45, null, 0.1);
    tone(784, 0.3, 'sine', 0.5, null, 0.2);
    tone(1047, 0.42, 'sine', 0.4, null, 0.32);
  },
  probe() {
    tone(880, 0.12, 'triangle', 0.4);
    tone(1175, 0.2, 'triangle', 0.35, null, 0.09);
  },
  bump() {
    tone(140, 0.18, 'sawtooth', 0.5, 60);
  },
  refuel() {
    tone(392, 0.14, 'sine', 0.35);
    tone(523, 0.14, 'sine', 0.35, null, 0.1);
  },
  flare() {
    tone(220, 0.6, 'sawtooth', 0.25, 440);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'sine', 0.4, null, i * 0.13));
  },
  lose() {
    tone(330, 0.5, 'sine', 0.4, 165);
    tone(220, 0.7, 'sine', 0.35, 110, 0.4);
  },
  thrustStart() {
    if (!ensure() || !ctx || thrustNodes) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    gain.gain.value = 0.0;
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    thrustNodes = { osc, gain };
  },
  thrustStop() {
    if (!ctx || !thrustNodes) return;
    const { osc, gain } = thrustNodes;
    thrustNodes = null;
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.12);
    osc.stop(ctx.currentTime + 0.15);
  },
};

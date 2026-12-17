// Sunete proprii, sintetizate cu Web Audio (fără fișiere audio).
let ctx;
export let enabled = true;
export const setEnabled = (v) => { enabled = v; };

function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = ctx.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// Sunete scurte, în stil 8-bit.
const SOUNDS = {
  tap: () => { tone(520, 0, 0.045, 'square', 0.05); tone(260, 0.02, 0.05, 'square', 0.03); },
  check: () => { tone(784, 0, 0.07, 'square', 0.07); tone(1175, 0.06, 0.12, 'square', 0.06); tone(1568, 0.12, 0.14, 'triangle', 0.08); },
  uncheck: () => { tone(392, 0, 0.08, 'square', 0.06); tone(262, 0.07, 0.12, 'square', 0.05); },
  tick: () => tone(880, 0, 0.05, 'triangle', 0.08),
  level: () => {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.14, 'square', 0.07));
    tone(1568, 0.6, 0.6, 'triangle', 0.1);
  },
  complete: () => {
    [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.16, 'square', 0.07));
    [1047, 1319].forEach((f) => tone(f, 0.42, 0.7, 'triangle', 0.09));
    tone(131, 0.42, 0.5, 'square', 0.05);
  },
  bell: () => { tone(528, 0, 1.6, 'sine', 0.2); tone(1056, 0, 1.2, 'sine', 0.06); },
};

const VIBES = { tap: 8, check: 18, uncheck: 10, level: [60, 40, 60, 40, 120], complete: [30, 40, 30, 40, 90], bell: [200, 100, 200] };

export function play(name) {
  if (!enabled || !SOUNDS[name]) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  SOUNDS[name]();
  if (VIBES[name] && navigator.vibrate) navigator.vibrate(VIBES[name]);
}

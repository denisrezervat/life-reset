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

const SOUNDS = {
  check: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.06, 0.18, 'sine', 0.12); },
  uncheck: () => tone(330, 0, 0.12, 'triangle', 0.1),
  tick: () => tone(880, 0, 0.06, 'sine', 0.08),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, 'triangle', 0.15)),
  complete: () => {
    [392, 494, 587, 784].forEach((f, i) => tone(f, i * 0.09, 0.5, 'sine', 0.14));
    tone(1175, 0.42, 0.9, 'sine', 0.1);
  },
  bell: () => { tone(528, 0, 1.6, 'sine', 0.2); tone(1056, 0, 1.2, 'sine', 0.06); },
};

export function play(name) {
  if (!enabled || !SOUNDS[name]) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  SOUNDS[name]();
}

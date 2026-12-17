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

// Sunete SF: bip-uri holografice și „whoosh” de panou.
function sweep(from, to, start, dur, type = 'sine', vol = 0.12) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
function whoosh(start = 0, dur = 0.28, vol = 0.12) {
  const n = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + start;
  src.buffer = n; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3500, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

const SOUNDS = {
  tap: () => { tone(1900, 0, 0.035, 'sine', 0.06); tone(2600, 0.02, 0.03, 'sine', 0.03); },
  open: () => { whoosh(0, 0.25, 0.08); tone(1400, 0.12, 0.08, 'sine', 0.05); tone(2100, 0.17, 0.1, 'sine', 0.04); },
  check: () => { sweep(700, 1500, 0, 0.12, 'sine', 0.1); tone(1760, 0.1, 0.18, 'sine', 0.08); tone(2637, 0.14, 0.2, 'sine', 0.04); },
  uncheck: () => sweep(1200, 400, 0, 0.16, 'sine', 0.08),
  tick: () => tone(1500, 0, 0.05, 'sine', 0.06),
  level: () => {
    whoosh(0, 0.4, 0.1);
    sweep(220, 1760, 0, 0.5, 'sawtooth', 0.04);
    [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.45 + i * 0.07, 0.8, 'sine', 0.07));
  },
  complete: () => {
    whoosh(0, 0.3, 0.08);
    [659, 880, 1109, 1319].forEach((f, i) => tone(f, 0.05 + i * 0.09, 0.5, 'sine', 0.08));
    [1760, 2217].forEach((f) => tone(f, 0.45, 0.9, 'sine', 0.05));
  },
  bell: () => { tone(528, 0, 1.6, 'sine', 0.2); tone(1056, 0, 1.2, 'sine', 0.06); },
};

const VIBES = { tap: 8, open: 12, check: 18, uncheck: 10, level: [60, 40, 60, 40, 120], complete: [30, 40, 30, 40, 90], bell: [200, 100, 200] };

export function play(name) {
  if (!enabled || !SOUNDS[name]) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  SOUNDS[name]();
  if (VIBES[name] && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(VIBES[name]);
}

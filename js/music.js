// Muzică de fundal originală, compusă în cod cu Web Audio (fără fișiere audio).
// Re minor, 72 BPM: pad lent, bas și arpegiu cu ecou, pe progresia Dm – Bb – F – C.
const BPM = 72, BEAT = 60 / BPM, BAR = BEAT * 4;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
// Fiecare acord: tonica (bas) și notele pad-ului; durează 2 măsuri.
const CHORDS = [
  { root: 38, pad: [62, 65, 69] }, // Dm
  { root: 34, pad: [58, 62, 65] }, // Bb
  { root: 41, pad: [60, 65, 69] }, // F
  { root: 36, pad: [60, 64, 67] }, // C
];
const ARP = [0, 1, 2, 1, 2, 3, 2, 1]; // indici în notele acordului + octava

let ctx, master, delay, timer = null, nextBar = 0, barIdx = 0, volume = 0.5, playing = false;

function setup() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (master) return;
  master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  delay = ctx.createDelay(1); delay.delayTime.value = BEAT * 0.75;
  const fb = ctx.createGain(); fb.gain.value = 0.35;
  const wet = ctx.createGain(); wet.gain.value = 0.3;
  delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
}

function pad(freq, t, dur) {
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 0.7;
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.15; lg.gain.value = 300; lfo.connect(lg).connect(f.frequency);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05, t + 1.5);
  g.gain.setValueAtTime(0.05, t + dur - 1.2);
  g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
  f.connect(g).connect(master);
  for (const det of [-7, 0, 7]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det;
    o.connect(f); o.start(t); o.stop(t + dur + 0.7);
  }
  lfo.start(t); lfo.stop(t + dur + 0.7);
}

function note(freq, t, dur, type, vol, toDelay = false) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  if (toDelay) g.connect(delay);
  o.start(t); o.stop(t + dur + 0.05);
}

// Programează două măsuri (un acord) începând de la t.
function scheduleChord(t, i) {
  const c = CHORDS[i % CHORDS.length], dur = BAR * 2;
  c.pad.forEach((n) => pad(midi(n), t, dur));
  for (let b = 0; b < 8; b++) note(midi(c.root), t + b * BEAT, BEAT * 0.9, 'sine', 0.16);
  const tones = [...c.pad, c.pad[0] + 12];
  // Arpegiul intră după primul ciclu de acorduri, ca muzica să crească treptat.
  if (i >= CHORDS.length) for (let s = 0; s < 16; s++) note(midi(tones[ARP[s % 8]] + 12), t + s * BEAT / 2, 0.35, 'triangle', 0.05, true);
}

function tick() {
  while (nextBar < ctx.currentTime + 1.5) { scheduleChord(nextBar, barIdx++); nextBar += BAR * 2; }
}

export function startMusic() {
  setup();
  if (playing) { ctx.resume(); return; }
  playing = true;
  ctx.resume();
  nextBar = ctx.currentTime + 0.1; barIdx = 0;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(volume * 0.6, ctx.currentTime, 1);
  tick(); timer = setInterval(tick, 400);
}

export function stopMusic() {
  if (!playing) return;
  playing = false;
  clearInterval(timer); timer = null;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  setTimeout(() => { if (!playing) ctx.suspend(); }, 1500);
}

export function setMusicVolume(v) {
  volume = v;
  if (playing) master.gain.setTargetAtTime(v * 0.6, ctx.currentTime, 0.2);
}

export const isPlaying = () => playing;
export const isRunning = () => playing && ctx?.state === 'running';

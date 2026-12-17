// Cronometrul de focus și exercițiul de respirație.
import { play } from './sounds.js';

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Starea uneltelor rămâne între schimbările de tab.
const focus = { mode: 'work', left: 25 * 60, timer: null };
const breath = { timer: null, phase: 0, left: 0 };
const PHASES = [['Inspiră', 1], ['Ține', 1], ['Expiră', 0.55], ['Ține', 0.55]];

export function renderTools(root) {
  root.innerHTML = `
    <h1>Unelte</h1>
    <p class="muted">Folosește-le când te blochezi într-un obicei.</p>
    <section class="tool" aria-labelledby="f-h">
      <h2 id="f-h" style="margin-top:0">Focus</h2>
      <div class="muted" id="f-mode"></div>
      <div class="time" id="f-time"></div>
      <div class="row">
        <button class="btn" id="f-start"></button>
        <button class="btn ghost" id="f-reset">Resetează</button>
      </div>
    </section>
    <section class="tool" aria-labelledby="b-h">
      <h2 id="b-h" style="margin-top:0">Respirație</h2>
      <p class="muted" style="margin:0">Respirație în pătrat: 4 secunde pe fiecare fază.</p>
      <div class="breath" id="b-circle"><span id="b-phase">Pregătit</span></div>
      <div class="muted" id="b-left">&nbsp;</div>
      <div class="row" id="b-btns">
        <button class="btn ghost small" data-min="1">1 min</button>
        <button class="btn ghost small" data-min="3">3 min</button>
        <button class="btn ghost small" data-min="5">5 min</button>
        <button class="btn small" id="b-stop" hidden>Oprește</button>
      </div>
    </section>`;

  const $ = (id) => root.querySelector('#' + id);
  const paintFocus = () => {
    if (!$('f-time')) return;
    $('f-time').textContent = fmt(focus.left);
    $('f-mode').textContent = focus.mode === 'work' ? 'Lucru, 25 de minute' : 'Pauză, 5 minute';
    $('f-start').textContent = focus.timer ? 'Pauză' : 'Pornește';
  };
  paintFocus();

  $('f-start').onclick = () => {
    if (focus.timer) { clearInterval(focus.timer); focus.timer = null; return paintFocus(); }
    focus.timer = setInterval(() => {
      focus.left--;
      if (focus.left <= 0) {
        play('bell');
        focus.mode = focus.mode === 'work' ? 'break' : 'work';
        focus.left = (focus.mode === 'work' ? 25 : 5) * 60;
      }
      paintFocus();
    }, 1000);
    paintFocus();
  };
  $('f-reset').onclick = () => {
    clearInterval(focus.timer);
    Object.assign(focus, { mode: 'work', left: 25 * 60, timer: null });
    paintFocus();
  };

  const stopBreath = () => {
    clearInterval(breath.timer); breath.timer = null;
    if (!$('b-circle')) return;
    $('b-circle').style.setProperty('--s', .55);
    $('b-phase').textContent = 'Pregătit';
    $('b-left').innerHTML = '&nbsp;';
    $('b-stop').hidden = true;
  };
  const stepBreath = () => {
    if (!$('b-circle')) return stopBreath();
    const [name, scale] = PHASES[breath.phase % 4];
    $('b-phase').textContent = name;
    $('b-circle').style.setProperty('--s', scale);
    $('b-left').textContent = `Mai rămân ${fmt(breath.left)}`;
    play('tick');
  };
  root.querySelectorAll('[data-min]').forEach((b) => b.onclick = () => {
    stopBreath();
    breath.left = +b.dataset.min * 60; breath.phase = 0;
    $('b-stop').hidden = false;
    stepBreath();
    let sec = 0;
    breath.timer = setInterval(() => {
      breath.left--; sec++;
      if (breath.left <= 0) { play('bell'); return stopBreath(); }
      if (sec % 4 === 0) { breath.phase++; stepBreath(); }
      else if ($('b-left')) $('b-left').textContent = `Mai rămân ${fmt(breath.left)}`;
    }, 1000);
  });
  $('b-stop').onclick = stopBreath;
}

// La ieșirea din tab oprim respirația (are nevoie de ecran); focusul continuă.
export function leaveTools() {
  clearInterval(breath.timer); breath.timer = null;
}

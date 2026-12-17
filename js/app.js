import {
  newState, dayIndex, toggleTask, isDayComplete, processDays, levelInfo,
  suggestTasks, importState, addDays, todayStr, newId, XP,
} from './logic.js';
import { QUOTES, CATEGORIES, QUESTIONS } from './content.js';
import { play, setEnabled } from './sounds.js';
import { renderTools, leaveTools } from './tools.js';

const KEY = 'lifereset.v1';
const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const DIFF = { easy: 'Ușor', medium: 'Mediu', hard: 'Greu' };
const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];

let state = null;
let tab = 'today';
let viewDate = todayStr();

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const niceDate = (d) => { const [, m, day] = d.split('-'); return `${+day} ${MONTHS[+m - 1]}`; };

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try { return processDays(importState(raw), todayStr()); }
  catch { localStorage.setItem(KEY + '.corupt', raw); return null; } // păstrăm datele stricate, nu le suprascriem
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

// Efecte de joc: +XP care urcă, scântei, ecran de nivel nou, tremur.
function burstAt(el, text, color) {
  if (!el) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const t = document.createElement('div');
  t.className = 'fx xp'; t.textContent = text; t.style.left = x + 'px'; t.style.top = (y - 20) + 'px';
  document.body.append(t);
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('div'), a = (i / 10) * Math.PI * 2, d = 26 + Math.random() * 18;
    p.className = 'fx spark'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = color;
    p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px');
    document.body.append(p);
    setTimeout(() => p.remove(), 600);
  }
  setTimeout(() => t.remove(), 1000);
}

function levelUp(n) {
  const o = document.createElement('div');
  o.className = 'levelup';
  o.innerHTML = `<div><b>NIVEL ${n}</b><span>Ai urcat de nivel</span></div>`;
  document.body.append(o);
  setTimeout(() => o.remove(), 1900);
}

function shake() {
  view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake');
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#f2a65a', '#f7c98f', '#8fb3ff', '#7fbf8e', '#e86f6f'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--d', 1.8 + Math.random() * 1.6 + 's');
    p.style.setProperty('--x', (Math.random() - .5) * 200 + 'px');
    p.style.setProperty('--r', Math.random() * 720 + 'deg');
    p.style.animationDelay = Math.random() * .4 + 's';
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4000);
}

// Zi curentă: păstrează seria vizibilă și când ziua de azi e deja completă.
const liveStreak = () => state.streak + (isDayComplete(state, todayStr()) ? 1 : 0);

function refreshDay() {
  const today = todayStr();
  const next = processDays(state, today);
  if (JSON.stringify(next) !== JSON.stringify(state)) { state = next; save(); }
  if (viewDate > today) viewDate = today;
}

function quoteFor(date) {
  const i = Math.max(0, dayIndex(state, date) - 1);
  const cat = CATEGORIES[i % CATEGORIES.length];
  const list = QUOTES[cat];
  return { cat, text: list[Math.floor(i / CATEGORIES.length) % list.length] };
}

function toggle(id, date = viewDate) {
  refreshDay();
  if (date < todayStr()) return render(); // ziua s-a închis între timp (miezul nopții)
  const before = levelInfo(state.xp).level;
  const wasComplete = isDayComplete(state, date);
  const wasDone = state.days[date]?.done.includes(id);
  state = toggleTask(state, date, id);
  save();
  const nowComplete = isDayComplete(state, date);
  const after = levelInfo(state.xp).level;
  const task = state.tasks.find((t) => t.id === id);
  render();
  const el = view.querySelector(`.task[data-id="${id}"]`);
  if (!wasDone) {
    el?.classList.add('pop');
    burstAt(el?.querySelector('.box'), `+${state.days[date].xp[id]} XP`, `var(--${task.difficulty})`);
  }
  if (after > before) { play('level'); levelUp(after); if (nowComplete && !wasComplete) confetti(); }
  else if (nowComplete && !wasComplete) { play('complete'); confetti(); shake(); toast(`Ziua ${dayIndex(state, date)} e completă!`); }
  else play(wasDone ? 'uncheck' : 'check');
}

// ---------- Ecrane ----------

function renderOnboarding(step = 0, answers = {}) {
  tabs.hidden = true;
  if (step === 0) {
    view.innerHTML = `<div class="onb">
      <h1>66 de zile.<br>O versiune nouă a ta.</h1>
      <p class="muted">Răspunde la 5 întrebări și îți propun obiceiurile zilnice. Le poți schimba oricând.</p>
      <button class="btn" id="go">Începe</button></div>`;
    view.querySelector('#go').onclick = () => renderOnboarding(1, answers);
    return;
  }
  if (step <= QUESTIONS.length) {
    const q = QUESTIONS[step - 1];
    view.innerHTML = `<div class="onb">
      <div class="step">Întrebarea ${step} din ${QUESTIONS.length}</div>
      <h1>${q.q}</h1>
      ${q.a.map(([v, l]) => `<button class="choice" data-v="${v}">${l}</button>`).join('')}</div>`;
    view.querySelectorAll('.choice').forEach((b) => b.onclick = () => renderOnboarding(step + 1, { ...answers, [q.key]: b.dataset.v }));
    return;
  }
  const tasks = suggestTasks(answers);
  view.innerHTML = `<div class="onb">
    <h1>Planul tău zilnic</h1>
    <p class="muted">Bifează-le pe toate în fiecare zi ca să-ți crească seria. Le poți edita din Setări.</p>
    <ul class="tasks">${tasks.map((t) => `<li class="task ${t.difficulty}"><span class="box"></span><span class="name">${esc(t.title)}</span><span class="pts">+${XP[t.difficulty]} XP</span></li>`).join('')}</ul>
    <button class="btn" id="start">Pornește ziua 1</button></div>`;
  view.querySelector('#start').onclick = () => {
    state = newState(todayStr(), tasks);
    save();
    play('complete');
    viewDate = todayStr();
    go('today');
  };
}

function renderToday() {
  const today = todayStr();
  const idx = dayIndex(state, viewDate);
  const done = state.days[viewDate]?.done ?? [];
  const p = state.tasks.length ? state.tasks.filter((t) => done.includes(t.id)).length / state.tasks.length : 0;
  const q = quoteFor(viewDate);
  const past = viewDate < today;
  const over = dayIndex(state, today) > state.programLength;
  view.innerHTML = `
    <div class="dayhead">
      <button class="icon-btn" id="prev" aria-label="Ziua anterioară" ${viewDate <= state.startDate ? 'disabled' : ''}>‹</button>
      <div class="title"><h1>Ziua ${idx} din ${state.programLength}</h1>
        <div class="sub">${viewDate === today ? 'Azi' : niceDate(viewDate)} · seria ${liveStreak()} ${liveStreak() === 1 ? 'zi' : 'zile'}</div></div>
      <button class="icon-btn" id="next" aria-label="Ziua următoare" ${viewDate >= today ? 'disabled' : ''}>›</button>
    </div>
    ${over ? `<div class="banner"><p>Ai terminat cele ${state.programLength} de zile. Continui încă 66?</p><button class="btn small" id="extend">Prelungește cu 66 de zile</button></div>` : ''}
    <div class="horizon" style="--p:${p}" role="img" aria-label="Progresul zilei: ${Math.round(p * 100)}%">
      <div class="sun"></div><div class="ground"></div>
      <span class="label">${done.length}/${state.tasks.length} făcute</span>
      <span class="xp">${state.xp} XP · nivel ${levelInfo(state.xp).level}</span>
    </div>
    ${past ? `<p class="muted">Zi trecută: o poți vedea, dar seria s-a calculat deja.</p>` : ''}
    <ul class="tasks">${state.tasks.map((t) => `<li><button class="task ${t.difficulty} ${done.includes(t.id) ? 'done' : ''}" data-id="${t.id}" aria-pressed="${done.includes(t.id)}" ${past ? 'disabled' : ''}>
      <span class="box"></span><span class="name">${esc(t.title)}</span><span class="pts">+${XP[t.difficulty]}</span></button></li>`).join('')}</ul>
    ${state.tasks.length ? '' : '<p class="muted">Nu ai sarcini. Adaugă din Setări.</p>'}
    <h2>Gândul zilei</h2>
    <div class="quote"><div class="cat">${q.cat}</div><p>${q.text}</p></div>`;
  view.querySelector('#prev').onclick = () => { viewDate = addDays(viewDate, -1); render(); };
  view.querySelector('#next').onclick = () => { viewDate = addDays(viewDate, 1); render(); };
  view.querySelector('#extend')?.addEventListener('click', () => { state.programLength += 66; save(); toast('Program prelungit'); render(); });
  view.querySelectorAll('.task[data-id]').forEach((b) => b.onclick = () => toggle(b.dataset.id));
}

function renderJournal() {
  const today = todayStr();
  const entry = state.days[today]?.journal ?? '';
  const older = Object.entries(state.days).filter(([d, v]) => d !== today && v.journal).sort((a, b) => b[0].localeCompare(a[0]));
  view.innerHTML = `
    <h1>Jurnal</h1>
    <p class="muted">Ziua ${dayIndex(state, today)}. Ce a mers bine? Ce faci mai bine mâine?</p>
    <label for="j" class="muted" hidden>Intrarea de azi</label>
    <textarea id="j" placeholder="Scrie liber...">${esc(entry)}</textarea>
    <div class="actions"><button class="btn" id="save">Salvează</button></div>
    ${older.length ? '<h2>Zilele trecute</h2>' : ''}
    <div class="entries">${older.map(([d, v]) => `<div class="entry"><div class="d">Ziua ${dayIndex(state, d)}, ${niceDate(d)}</div><p>${esc(v.journal)}</p></div>`).join('')}</div>`;
  view.querySelector('#save').onclick = () => {
    refreshDay();
    const today = todayStr();
    const text = view.querySelector('#j').value.trim();
    state.days[today] ??= { done: [] };
    state.days[today].journal = text;
    // Salvarea jurnalului bifează sarcina de jurnal, dacă există.
    const jt = state.tasks.find((t) => /jurnal/i.test(t.title));
    if (text && jt && !state.days[today].done.includes(jt.id)) { toggle(jt.id, today); toast('Salvat. Sarcina de jurnal e bifată.'); return; }
    save();
    play('check');
    toast('Salvat');
  };
}

function renderProgress() {
  const today = todayStr();
  const li = levelInfo(state.xp);
  const total = Math.max(state.programLength, dayIndex(state, today));
  const cells = [];
  for (let i = 0; i < total; i++) {
    const d = addDays(state.startDate, i);
    let cls = '';
    if (isDayComplete(state, d)) cls = 'ok';
    else if (state.days[d]?.frozen) cls = 'frozen';
    else if (d < today) cls = 'miss';
    if (d === today) cls += ' today';
    cells.push(`<div class="${cls}" title="Ziua ${i + 1}">${i + 1}</div>`);
  }
  const completeDays = Object.keys(state.days).filter((d) => isDayComplete(state, d)).length;
  view.innerHTML = `
    <h1>Progres</h1>
    <h2>Nivel ${li.level}</h2>
    <div class="bar" role="progressbar" aria-valuenow="${li.intoLevel}" aria-valuemax="${li.needed}"><i style="width:${(li.intoLevel / li.needed) * 100}%"></i></div>
    <div class="muted">${li.intoLevel} / ${li.needed} XP până la nivelul ${li.level + 1}</div>
    <h2>Statistici</h2>
    <div class="stats">
      <div class="stat"><b>${liveStreak()}</b><span>Seria curentă</span></div>
      <div class="stat"><b>${Math.max(state.bestStreak, liveStreak())}</b><span>Cea mai lungă serie</span></div>
      <div class="stat"><b>${state.xp}</b><span>XP total</span></div>
      <div class="stat"><b>${state.freezes}</b><span>Înghețări disponibile</span></div>
      <div class="stat"><b>${completeDays}</b><span>Zile complete</span></div>
      <div class="stat"><b>${Math.min(dayIndex(state, today), state.programLength)}/${state.programLength}</b><span>Zile din program</span></div>
    </div>
    <h2>Cele ${state.programLength} de zile</h2>
    <div class="grid66">${cells.join('')}</div>
    <div class="legend"><span><i style="background:var(--dawn)"></i>Completă</span><span><i style="background:var(--medium)"></i>Salvată cu înghețare</span><span><i style="background:#2a1416"></i>Ratată</span></div>
    <p class="muted">Câștigi o înghețare la fiecare 7 zile la rând. Ea îți salvează seria automat dacă ratezi o zi.</p>`;
}

function renderSettings() {
  view.innerHTML = `
    <h1>Setări</h1>
    <label class="setting"><span>Mod greu<small>O zi ratată fără înghețare: −50 XP și seria de la zero.</small></span>
      <input type="checkbox" class="switch" id="hard" ${state.settings.hardMode ? 'checked' : ''}></label>
    <label class="setting"><span>Sunete</span><input type="checkbox" class="switch" id="snd" ${state.settings.sound ? 'checked' : ''}></label>
    <h2>Sarcinile zilnice</h2>
    <div id="tl">${state.tasks.map((t, i) => `<div class="edit-task" data-i="${i}">
      <input value="${esc(t.title)}" aria-label="Nume sarcină" data-f="title">
      <select data-f="difficulty" aria-label="Dificultate">${Object.entries(DIFF).map(([k, l]) => `<option value="${k}" ${k === t.difficulty ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="icon-btn" data-a="up" aria-label="Mută sus" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="icon-btn" data-a="down" aria-label="Mută jos" ${i === state.tasks.length - 1 ? 'disabled' : ''}>↓</button>
      <button class="icon-btn" data-a="del" aria-label="Șterge">✕</button></div>`).join('')}</div>
    <div class="actions"><button class="btn ghost small" id="add">Adaugă sarcină</button></div>
    <p class="muted">Schimbările nu afectează zilele trecute.</p>
    <h2>Backup</h2>
    <p class="muted">Datele stau doar pe acest telefon. Exportă un fișier din când în când.</p>
    <div class="actions">
      <button class="btn ghost small" id="exp">Exportă datele</button>
      <label class="btn ghost small">Importă datele<input type="file" id="imp" accept="application/json,.json" hidden></label>
    </div>
    <h2>Program</h2>
    <div class="actions"><button class="btn danger small" id="reset">Începe de la zero</button></div>`;

  const $ = (s) => view.querySelector(s);
  $('#hard').onchange = (e) => { state.settings.hardMode = e.target.checked; save(); };
  $('#snd').onchange = (e) => { state.settings.sound = e.target.checked; setEnabled(e.target.checked); save(); play('check'); };
  $('#tl').addEventListener('change', (e) => {
    const row = e.target.closest('.edit-task'); const f = e.target.dataset.f;
    if (!row || !f) return;
    const v = e.target.value.trim();
    if (f === 'title' && !v) { e.target.value = state.tasks[row.dataset.i].title; return; }
    state.tasks[row.dataset.i][f] = v; save();
  });
  $('#tl').addEventListener('click', (e) => {
    const a = e.target.dataset.a; if (!a) return;
    const i = +e.target.closest('.edit-task').dataset.i; const t = state.tasks;
    if (a === 'del') { if (!confirm(`Ștergi „${t[i].title}”?`)) return; t.splice(i, 1); }
    if (a === 'up') [t[i - 1], t[i]] = [t[i], t[i - 1]];
    if (a === 'down') [t[i + 1], t[i]] = [t[i], t[i + 1]];
    save(); renderSettings();
  });
  $('#add').onclick = () => { state.tasks.push({ id: newId(), title: 'Sarcină nouă', difficulty: 'easy' }); save(); renderSettings(); view.querySelector('#tl .edit-task:last-child input').select(); };
  $('#exp').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `life-reset-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $('#imp').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const s = processDays(importState(await f.text()), todayStr());
      if (!confirm('Înlocuiești datele de pe acest telefon cu cele din fișier?')) return;
      state = s; save(); setEnabled(state.settings.sound); refreshDay(); toast('Date importate'); renderSettings();
    } catch { toast('Fișierul nu e un backup Life Reset valid. Nimic nu s-a schimbat.'); }
    e.target.value = '';
  };
  $('#reset').onclick = () => {
    if (!confirm('Ștergi tot progresul și începi de la ziua 1? Nu se poate anula.')) return;
    localStorage.removeItem(KEY); state = null; renderOnboarding();
  };
}

// ---------- Navigare ----------

function render() {
  if (!state) return renderOnboarding();
  tabs.hidden = false;
  tabs.querySelectorAll('button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  ({ today: renderToday, journal: renderJournal, tools: () => renderTools(view), progress: renderProgress, settings: renderSettings })[tab]();
}

function go(t) {
  if (tab === 'tools' && t !== 'tools') leaveTools();
  tab = t;
  if (t === 'today') viewDate = todayStr();
  render();
  window.scrollTo(0, 0);
}

// Orice apăsare: se „afundă” vizual, face clic și vibrează scurt.
const PRESSABLE = 'button, .btn, .choice, .switch, select';
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest(PRESSABLE);
  if (!b || b.disabled) return;
  b.classList.add('pressed');
  if (!b.matches('.task')) play('tap'); // sarcinile au sunetul lor
});
const release = () => document.querySelectorAll('.pressed').forEach((b) => b.classList.remove('pressed'));
['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach((ev) => document.addEventListener(ev, release, true));

const ICONS = {
  today: '<circle cx="12" cy="14" r="5"/><path d="M2 20h20M12 3v3M4.2 7.2l2 2M19.8 7.2l-2 2"/>',
  journal: '<path d="M5 3h12l2 2v16H5zM9 8h6M9 12h6M9 16h4"/>',
  tools: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  progress: '<path d="M3 21h18M6 17v-5M11 17V8M16 17v-8M21 17V4"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><rect x="14" y="4" width="4" height="4"/><rect x="8" y="10" width="4" height="4"/><rect x="16" y="16" width="4" height="4"/>',
};
tabs.querySelectorAll('button').forEach((b) => b.insertAdjacentHTML('afterbegin',
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">${ICONS[b.dataset.tab]}</svg>`));

tabs.addEventListener('click', (e) => { const t = e.target.closest('button')?.dataset.tab; if (t) go(t); });

// Dacă aplicația stă deschisă peste miezul nopții sau revii după câteva zile.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !state) return;
  const before = viewDate;
  refreshDay();
  if (tab === 'today' && before !== todayStr()) viewDate = todayStr();
  if (tab !== 'tools') render();
});

state = load();
if (state) { setEnabled(state.settings.sound); save(); }
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

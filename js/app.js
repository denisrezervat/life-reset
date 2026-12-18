import {
  newState, dayIndex, toggleTask, isDayComplete, processDays, levelInfo, rankFor, attrPoints, ATTRS,
  suggestTasks, importState, addDays, todayStr, newId, XP, HARD_MODE_PENALTY, taskTitle, withDefaultGrowth,
} from './logic.js';
import { QUOTES, CATEGORIES, QUESTIONS } from './content.js';
import { play, setEnabled } from './sounds.js';
import { startMusic, stopMusic, setMusicVolume, isRunning } from './music.js';
import { renderTools, leaveTools } from './tools.js';
import { weeklyQuests, questProgress, claimQuest, questKey, QUEST_XP, ACHIEVEMENTS, unlocked, freePoints, allocatePoint, attrValues, POINTS_PER_LEVEL } from './rpg.js';
import { workoutFor, autoDifficulty, completeWorkout, workoutStats, WORKOUT_XP, REST_SECONDS } from './workout.js';

const KEY = 'lifereset.v1';
const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const DIFF = { easy: 'Ușor', medium: 'Mediu', hard: 'Greu' };
const SHORT = { str: 'FOR', vit: 'VIT', int: 'INT', dis: 'DIS', foc: 'FOC' };
const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];

let state = null;
let tab = 'today';
let viewDate = todayStr();
let greeted = false;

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

// Text care apare literă cu literă, ca un mesaj de sistem.
function typeText(el, text, speed = 22) {
  if (!el) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return; }
  el.textContent = '';
  let i = 0;
  const t = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t); }, speed);
}

// ---------- Efecte de joc ----------

function burstAt(el, text, color) {
  if (!el) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const t = document.createElement('div');
  t.className = 'fx xp'; t.textContent = text; t.style.left = Math.min(x + 70, innerWidth - 70) + 'px'; t.style.top = (y - 18) + 'px';
  document.body.append(t);
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div'), a = (i / 12) * Math.PI * 2, d = 24 + Math.random() * 20;
    p.className = 'fx spark'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = color; p.style.color = color;
    p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px');
    document.body.append(p);
    setTimeout(() => p.remove(), 600);
  }
  setTimeout(() => t.remove(), 1000);
}

function systemPopup(title, big, sub, gold = false) {
  const o = document.createElement('div');
  o.className = 'levelup';
  o.innerHTML = `<div class="panel open"><div class="ptitle">${title}</div><b class="${gold ? 'gold' : ''}">${big}</b><span class="muted">${sub}</span></div>`;
  document.body.append(o);
  setTimeout(() => o.remove(), 2300);
}

function flash() {
  document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash');
  setTimeout(() => document.body.classList.remove('flash'), 400);
}

function shake() {
  view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake');
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#3fa9ff', '#cfe9ff', '#5ee6a8', '#ffcf5a'];
  for (let i = 0; i < 50; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = p.style.color = colors[i % colors.length];
    p.style.setProperty('--d', 1.4 + Math.random() * 1.4 + 's');
    p.style.setProperty('--x', (Math.random() - .5) * 120 + 'px');
    p.style.animationDelay = Math.random() * .4 + 's';
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3500);
}

// ---------- Stare ----------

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
  setTimeout(() => checkAchievements(), 0);
  const after = levelInfo(state.xp).level;
  const task = state.tasks.find((t) => t.id === id);
  render();
  const el = view.querySelector(`.task[data-id="${id}"]`);
  if (!wasDone) {
    el?.classList.add('pop');
    burstAt(el?.querySelector('.box'), `+${state.days[date].xp[id]} XP`, `var(--${task.difficulty})`);
  }
  if (after > before) {
    const newRank = rankFor(after) !== rankFor(before);
    play('level'); flash();
    setTimeout(() => systemPopup(newRank ? 'Rang nou' : 'Nivel crescut', newRank ? `RANG ${rankFor(after)}` : `NIVEL ${after}`,
      newRank ? `Nivelul ${after} · +${POINTS_PER_LEVEL} puncte de atribut` : `+${POINTS_PER_LEVEL} puncte de atribut`, newRank), 150);
    if (nowComplete && !wasComplete) confetti();
  } else if (nowComplete && !wasComplete) {
    play('complete'); confetti(); shake(); flash();
    setTimeout(() => systemPopup('Misiune îndeplinită', `ZIUA ${dayIndex(state, date)}`, `Seria: ${liveStreak()} ${liveStreak() === 1 ? 'zi' : 'zile'}`, true), 150);
  } else play(wasDone ? 'uncheck' : 'check');
}

// ---------- Ecrane ----------

function statusBar() {
  const li = levelInfo(state.xp), r = rankFor(li.level);
  return `<div class="status">
    <div class="rank ${r}" aria-label="Rang ${r}">${r}</div>
    <div class="lv">NIVEL ${li.level}${state.title ? ` <span class="title-tag">${esc(ACHIEVEMENTS.find((a) => a.id === state.title)?.name ?? '')}</span>` : ''}</div><div class="xpn">${li.intoLevel} / ${li.needed} XP</div>
    <div class="xpbar"><i style="width:${(li.intoLevel / li.needed) * 100}%"></i></div></div>`;
}

// Realizări noi → fereastră „TITLU DEBLOCAT”. La prima rulare le marcăm fără popup.
function checkAchievements(silent = false) {
  const now = unlocked(state), seen = state.seen ?? [];
  const fresh = now.filter((id) => !seen.includes(id));
  if (!fresh.length && state.seen) return;
  state.seen = now; save();
  if (silent) return;
  fresh.forEach((id, i) => setTimeout(() => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    play('level'); systemPopup('Titlu deblocat', a.name.toUpperCase(), a.desc, true);
  }, 2400 * (i + 1)));
  updateBadge();
}

function updateBadge() {
  tabs.querySelector('[data-tab="progress"]')?.classList.toggle('badge', !!state && freePoints(state) > 0);
}

function questsPanel() {
  const today = todayStr();
  return `<section class="panel">
    <div class="ptitle">Misiuni secundare</div>
    ${weeklyQuests(today).map((q) => {
      const p = Math.min(q.target, questProgress(state, today, q.id)), claimed = state.claimed?.[questKey(today, q.id)];
      return `<div class="quest">
        <div class="qhead"><b>${q.name}</b><span>${claimed ? 'REVENDICAT' : `+${QUEST_XP} XP`}</span></div>
        <div class="muted">${q.desc}</div>
        <div class="qbar"><span class="xpbar"><i style="width:${(p / q.target) * 100}%"></i></span><span>${p}/${q.target}</span></div>
        ${!claimed && p >= q.target ? `<button class="btn small" data-claim="${q.id}">Revendică</button>` : ''}
      </div>`;
    }).join('')}
    <p class="muted" style="margin:6px 0 0;font-size:.85rem">Misiuni noi în fiecare luni.</p>
  </section>`;
}

function claim(id) {
  const q = weeklyQuests(todayStr()).find((x) => x.id === id);
  const before = levelInfo(state.xp).level;
  state = claimQuest(state, todayStr(), q); save();
  render();
  const after = levelInfo(state.xp).level;
  flash(); confetti();
  if (after > before) { play('level'); systemPopup('Nivel crescut', `NIVEL ${after}`, `+${POINTS_PER_LEVEL} puncte de atribut`); }
  else { play('complete'); systemPopup('Misiune secundară', `+${QUEST_XP} XP`, q.name, true); }
  checkAchievements();
}

function renderOnboarding(step = 0, answers = {}) {
  tabs.hidden = true;
  if (step === 0) {
    view.innerHTML = `<div class="onb"><div class="panel open">
      <div class="ptitle">Notificare</div>
      <p class="sys" id="msg"></p>
      <p class="muted">5 întrebări scurte, apoi primești misiunea zilnică. O poți schimba oricând.</p>
      <div class="actions"><button class="btn" id="go">Accept</button></div></div></div>`;
    typeText(view.querySelector('#msg'), 'Ai fost înscris într-un program de 66 de zile. Vei deveni mai puternic în fiecare zi.');
    play('open');
    view.querySelector('#go').onclick = () => renderOnboarding(1, answers);
    return;
  }
  if (step <= QUESTIONS.length) {
    const q = QUESTIONS[step - 1];
    view.innerHTML = `<div class="onb"><div class="panel open">
      <div class="ptitle">Evaluare ${step}/${QUESTIONS.length}</div>
      <h1 style="font-size:1.5rem;margin-bottom:14px">${q.q}</h1>
      ${q.a.map(([v, l]) => `<button class="choice" data-v="${v}" style="margin-bottom:8px">${l}</button>`).join('')}</div></div>`;
    view.querySelectorAll('.choice').forEach((b) => b.onclick = () => renderOnboarding(step + 1, { ...answers, [q.key]: b.dataset.v }));
    return;
  }
  const tasks = withDefaultGrowth({ tasks: suggestTasks(answers) }).tasks;
  view.innerHTML = `<div class="onb"><div class="panel open">
    <div class="ptitle">Misiune zilnică</div>
    <p class="sys" id="msg"></p>
    <ul class="tasks">${tasks.map((t) => `<li><div class="task ${t.difficulty}"><span class="box"></span><span class="name">${esc(taskTitle(t, 1))}${t.grow ? ' <small class="grow">↑ crește</small>' : ''}</span>
      <span class="meta"><b>+${XP[t.difficulty]} XP</b>+1 ${SHORT[t.attr]}</span></div></li>`).join('')}</ul>
    <div class="actions"><button class="btn" id="start">Începe ziua 1</button></div></div></div>`;
  typeText(view.querySelector('#msg'), 'Misiunea ta a fost generată. Îndeplinește-o în fiecare zi.');
  view.querySelector('#start').onclick = () => {
    state = newState(todayStr(), tasks);
    save();
    play('complete');
    viewDate = todayStr();
    go('today');
  };
}

let leftTimer = null;
// Timp până la miezul nopții (local), hh:mm:ss.
function timeLeft() {
  const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0);
  const t = Math.max(0, Math.floor((m - n) / 1000));
  return [t / 3600, (t % 3600) / 60, t % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
}

// Fișa jucătorului de pe ecranul Azi: nivel mare + rang, titlu, EXP, zi.
function sheet(idx) {
  const li = levelInfo(state.xp), r = rankFor(li.level);
  const title = state.title ? ACHIEVEMENTS.find((a) => a.id === state.title)?.name : null;
  return `<section class="panel sheet">
    <div class="sheet-lv"><span>NIVEL</span><b>${li.level}</b></div>
    <dl class="sheet-grid">
      <dt>RANG</dt><dd class="rank-${r}">${r}</dd>
      <dt>TITLU</dt><dd>${title ? esc(title) : '—'}</dd>
      <dt>EXP</dt><dd>${li.intoLevel} / ${li.needed}</dd>
      <dt>ZIUA</dt><dd>${idx} / ${state.programLength}</dd>
    </dl>
    <div class="xpbar sheet-bar"><i style="width:${(li.intoLevel / li.needed) * 100}%"></i></div>
  </section>`;
}

function renderToday() {
  const today = todayStr();
  const idx = dayIndex(state, viewDate);
  const done = state.days[viewDate]?.done ?? [];
  const past = viewDate < today;
  const complete = isDayComplete(state, viewDate);
  const over = dayIndex(state, today) > state.programLength;
  const q = quoteFor(viewDate);
  const earned = Object.values(state.days[viewDate]?.xp ?? {}).reduce((a, b) => a + b, 0);
  view.innerHTML = `
    ${sheet(idx)}
    <div class="dayhead">
      <button class="icon-btn" id="prev" aria-label="Ziua anterioară" ${viewDate <= state.startDate ? 'disabled' : ''}>‹</button>
      <div class="center sub">${viewDate === today ? 'Azi' : niceDate(viewDate)} · serie ${liveStreak()} · înghețări ${state.freezes}</div>
      <button class="icon-btn" id="next" aria-label="Ziua următoare" ${viewDate >= today ? 'disabled' : ''}>›</button>
    </div>
    ${over ? `<div class="panel"><p style="margin-top:0">Ai terminat cele ${state.programLength} de zile. Continui încă 66?</p><button class="btn small" id="extend">Prelungește</button></div>` : ''}
    <section class="panel notice ${greeted ? '' : 'open'}">
      <div class="notice-tab">! NOTIFICARE</div>
      ${viewDate === today && !greeted ? '' : '<p class="notice-sub">Ai primit o misiune zilnică.</p>'}
      <h2 class="notice-title">Misiune zilnică</h2>
      ${viewDate === today && !greeted ? '<p class="notice-sub" id="msg"></p>' : ''}
      ${past ? '<p class="sys">Zi închisă. O poți doar vedea.</p>' : ''}
      <ul class="tasks">${state.tasks.map((t) => `<li><button class="task ${t.difficulty} ${done.includes(t.id) ? 'done' : ''}" data-id="${t.id}" aria-pressed="${done.includes(t.id)}" ${past ? 'disabled' : ''}>
        <span class="box"></span><span class="name">${esc(taskTitle(t, idx))}</span>
        <span class="meta"><b>+${XP[t.difficulty]} XP</b>+1 ${SHORT[t.attr]}</span></button></li>`).join('')}</ul>
      ${state.tasks.length ? '' : '<p class="muted">Nu ai sarcini. Adaugă din Setări.</p>'}
      <div class="mission-foot"><span>Progres <b>${done.filter((d) => state.tasks.some((t) => t.id === d)).length}/${state.tasks.length}</b>${viewDate === today && !complete ? ` · timp rămas <b id="left">${timeLeft()}</b>` : ''}</span><span>Câștigat azi <b>${earned} XP</b></span></div>
      ${complete ? '<div class="clear">MISIUNE ÎNDEPLINITĂ</div>' : ''}
      ${state.settings.hardMode && !complete && !past ? `<div class="warn"><b>AVERTISMENT</b> · Dacă misiunea nu e îndeplinită până la miezul nopții: −${HARD_MODE_PENALTY} XP și seria se pierde${state.freezes ? ' (ai o înghețare care te protejează)' : ''}.</div>` : ''}
    </section>
    ${viewDate === today ? workoutPanel() + questsPanel() : ''}
    <section class="panel quote"><div class="cat">Mesaj · ${q.cat}</div><p>${q.text}</p></section>`;
  if (viewDate === today && !greeted) { typeText(view.querySelector('#msg'), complete ? 'Misiunea de azi e îndeplinită. Odihnește-te.' : 'Ai primit o misiune zilnică.'); play('open'); greeted = true; }
  clearInterval(leftTimer);
  if (view.querySelector('#left')) leftTimer = setInterval(() => { const el = view.querySelector('#left'); if (el) el.textContent = timeLeft(); else clearInterval(leftTimer); }, 1000);
  view.querySelector('#prev').onclick = () => { viewDate = addDays(viewDate, -1); render(); };
  view.querySelector('#next').onclick = () => { viewDate = addDays(viewDate, 1); render(); };
  view.querySelector('#extend')?.addEventListener('click', () => { state.programLength += 66; save(); toast('Program prelungit cu 66 de zile'); render(); });
  view.querySelectorAll('.task[data-id]').forEach((b) => b.onclick = () => toggle(b.dataset.id));
  view.querySelector('#wstart')?.addEventListener('click', startWorkout);
  view.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(b.dataset.claim));
}

// ---------- Antrenament ----------

const DIFF_WK = { easy: 'Ușor', normal: 'Normal', hard: 'Greu' };
const todaysPlan = () => {
  const lv = levelInfo(state.xp).level, d = state.settings.workoutDiff ?? 'auto';
  return workoutFor(todayStr(), lv, d === 'auto' ? autoDifficulty(lv) : d);
};
const amountText = (it) => it.type === 'time' ? `${it.amount} s` : `× ${it.amount}`;
let wk = null;

function workoutPanel() {
  const plan = todaysPlan(), done = state.workouts?.[todayStr()];
  return `<section class="panel">
    <div class="ptitle">Antrenament zilnic</div>
    <ul class="tasks">${plan.items.map((it) => `<li><div class="task medium ${done ? 'done' : ''}"><span class="box"></span><span class="name">${it.name}</span><span class="meta"><b>${amountText(it)}</b>${plan.rounds} runde</span></div></li>`).join('')}</ul>
    <div class="mission-foot"><span>Dificultate <b>${DIFF_WK[plan.difficulty]}</b> · ~15 min</span><span>Recompensă <b>+${WORKOUT_XP} XP</b></span></div>
    ${done ? '<div class="clear">ANTRENAMENT ÎNCHEIAT</div>' : '<div class="actions"><button class="btn" id="wstart" style="width:100%">Acceptă antrenamentul</button></div>'}
  </section>`;
}

function startWorkout() {
  wk = { plan: todaysPlan(), round: 1, idx: 0, phase: 'work', left: 0, running: false, started: Date.now(), timer: null };
  tab = 'workout';
  tabs.hidden = true;
  play('open');
  renderWorkout(true);
}

function stopTimer() { clearInterval(wk?.timer); if (wk) { wk.timer = null; wk.running = false; } }

function countdown(seconds, onEnd) {
  stopTimer();
  wk.left = seconds; wk.running = true;
  wk.timer = setInterval(() => {
    wk.left--;
    if (wk.left <= 3 && wk.left > 0) play('tick');
    if (wk.left <= 0) { stopTimer(); play('bell'); onEnd(); return; }
    const t = view.querySelector('#wtime'); if (t) t.textContent = wk.left;
  }, 1000);
}

function nextStep() {
  stopTimer();
  const { plan } = wk;
  const last = wk.round === plan.rounds && wk.idx === plan.items.length - 1;
  if (last) return finishWorkout();
  wk.phase = 'rest';
  renderWorkout(true);
  countdown(REST_SECONDS, advance);
}

function advance() {
  stopTimer();
  if (++wk.idx >= wk.plan.items.length) { wk.idx = 0; wk.round++; }
  wk.phase = 'work';
  renderWorkout(true);
}

function finishWorkout() {
  const minutes = Math.max(1, Math.round((Date.now() - wk.started) / 60000));
  const before = levelInfo(state.xp).level;
  refreshDay();
  state = completeWorkout(state, todayStr(), minutes);
  save();
  checkAchievements();
  wk.phase = 'done'; wk.minutes = minutes;
  renderWorkout(true);
  const sport = state.tasks.find((t) => /sport|antrenament/i.test(t.title));
  const after = levelInfo(state.xp).level;
  if (sport && !state.days[todayStr()]?.done.includes(sport.id)) { tab = 'today'; toggle(sport.id, todayStr()); tab = 'workout'; tabs.hidden = true; renderWorkout(); }
  else if (after > before) { play('level'); flash(); systemPopup('Nivel crescut', `NIVEL ${after}`, 'Antrenamentul a dat roade.'); }
  else { play('complete'); confetti(); flash(); }
}

function renderWorkout(anim = false) {
  const { plan, phase } = wk;
  const it = plan.items[wk.idx];
  const head = `<div class="dayhead"><button class="icon-btn" id="wquit" aria-label="Ieși din antrenament">✕</button>
    <div class="center"><div class="sub">RUNDA ${Math.min(wk.round, plan.rounds)}/${plan.rounds} · EXERCIȚIUL ${wk.idx + 1}/${plan.items.length}</div></div><span style="width:44px"></span></div>`;
  let body;
  if (phase === 'work') {
    body = `<section class="panel tool ${anim ? 'open' : ''}">
      <div class="ptitle">${it.name}</div>
      <div class="time" id="wtime">${it.type === 'time' ? (wk.running ? wk.left : it.amount) : amountText(it)}</div>
      <p class="muted">${it.desc}</p>
      <div class="row">${it.type === 'time' && !wk.running ? '<button class="btn" id="wgo">Start</button>' : ''}<button class="btn ${it.type === 'time' && !wk.running ? 'ghost' : ''}" id="wdone">Gata</button></div>
    </section>`;
  } else if (phase === 'rest') {
    const nx = wk.idx + 1 < plan.items.length ? plan.items[wk.idx + 1] : plan.items[0];
    body = `<section class="panel tool ${anim ? 'open' : ''}">
      <div class="ptitle">Pauză</div>
      <div class="time" id="wtime">${wk.left || REST_SECONDS}</div>
      <p class="sys">Urmează: ${nx.name} ${amountText(nx)}</p>
      <div class="row"><button class="btn ghost" id="wskip">Sari peste</button></div>
    </section>`;
  } else {
    const st = workoutStats(state);
    body = `<section class="panel tool ${anim ? 'open' : ''}">
      <div class="ptitle">Antrenament încheiat</div>
      <div class="time">+${WORKOUT_XP} XP</div>
      <p class="sys">Forță +2 · Vitalitate +1 · ${wk.minutes} min</p>
      <p class="muted">Total: ${st.count} antrenamente, ${st.minutes} minute.</p>
      <div class="row"><button class="btn" id="wback">Înapoi</button></div>
    </section>`;
  }
  view.innerHTML = (phase === 'done' ? '' : head) + body;
  const on = (id, fn) => view.querySelector(id)?.addEventListener('click', fn);
  on('#wgo', () => { countdown(it.amount, nextStep); renderWorkout(); });
  on('#wdone', () => { play('check'); nextStep(); });
  on('#wskip', advance);
  on('#wback', () => { wk = null; go('today'); });
  on('#wquit', () => { if (!confirm('Ieși din antrenament? Progresul lui se pierde.')) return; stopTimer(); wk = null; go('today'); });
}

function renderJournal() {
  const today = todayStr();
  const entry = state.days[today]?.journal ?? '';
  const older = Object.entries(state.days).filter(([d, v]) => d !== today && v.journal).sort((a, b) => b[0].localeCompare(a[0]));
  view.innerHTML = `
    <section class="panel open">
      <div class="ptitle">Jurnal · Ziua ${dayIndex(state, today)}</div>
      <p class="sys">Ce a mers bine? Ce faci mai bine mâine?</p>
      <textarea id="j" aria-label="Intrarea de azi" placeholder="Scrie liber...">${esc(entry)}</textarea>
      <div class="actions"><button class="btn" id="save">Salvează</button></div>
    </section>
    ${older.length ? '<h2>Zilele trecute</h2>' : ''}
    <div class="entries">${older.map(([d, v]) => `<div class="panel entry"><div class="d">ZIUA ${dayIndex(state, d)} · ${niceDate(d)}</div><p>${esc(v.journal)}</p></div>`).join('')}</div>`;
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
  const vals = attrValues(state), free = freePoints(state);
  const maxV = Math.max(20, ...Object.values(vals));
  const got = unlocked(state);
  const total = Math.max(state.programLength, dayIndex(state, today));
  const cells = [];
  for (let i = 0; i < total; i++) {
    const d = addDays(state.startDate, i);
    let cls = '';
    if (isDayComplete(state, d)) cls = 'ok';
    else if (state.days[d]?.frozen) cls = 'frozen';
    else if (d < today) cls = 'miss';
    if (d === today) cls += ' today';
    cells.push(`<div class="${cls}" style="--i:${i}" title="Ziua ${i + 1}">${i + 1}</div>`);
  }
  const completeDays = Object.keys(state.days).filter((d) => isDayComplete(state, d)).length;
  view.innerHTML = `
    <section class="panel open">
      <div class="ptitle">Statut</div>
      ${statusBar()}
      <div class="stats">
        <div class="stat"><b>${liveStreak()}</b><span>SERIA CURENTĂ</span></div>
        <div class="stat"><b>${Math.max(state.bestStreak, liveStreak())}</b><span>CEA MAI LUNGĂ SERIE</span></div>
        <div class="stat"><b>${state.xp}</b><span>XP TOTAL</span></div>
        <div class="stat"><b>${state.freezes}</b><span>ÎNGHEȚĂRI</span></div>
        <div class="stat"><b>${completeDays}</b><span>MISIUNI ÎNDEPLINITE</span></div>
        <div class="stat"><b>${Math.min(dayIndex(state, today), state.programLength)}/${state.programLength}</b><span>ZILE DIN PROGRAM</span></div>
        <div class="stat"><b>${workoutStats(state).count}</b><span>ANTRENAMENTE</span></div>
        <div class="stat"><b>${workoutStats(state).minutes}</b><span>MINUTE DE ANTRENAMENT</span></div>
      </div>
    </section>
    <section class="panel">
      <div class="ptitle">Atribute</div>
      ${free ? `<p class="sys" style="color:var(--gold)">Ai ${free} ${free === 1 ? 'punct liber' : 'puncte libere'}. Apasă + ca să le împarți.</p>` : ''}
      <div class="attrs">${Object.entries(ATTRS).map(([k, n]) => `<div class="attr ${free ? 'can' : ''}"><span class="n">${n}</span>
        <span class="bar"><i style="width:${(vals[k] / maxV) * 100}%"></i></span><span class="v">${vals[k]}</span>
        ${free ? `<button class="plus" data-alloc="${k}" aria-label="Adaugă un punct la ${n}">+</button>` : ''}</div>`).join('')}</div>
      <p class="muted" style="margin-bottom:0">Fiecare sarcină bifată crește atributul ei cu 1. La fiecare nivel nou primești ${POINTS_PER_LEVEL} puncte de împărțit.</p>
    </section>
    <section class="panel">
      <div class="ptitle">Titluri ${got.length}/${ACHIEVEMENTS.length}</div>
      <div class="achs">${ACHIEVEMENTS.map((a) => {
        const on = got.includes(a.id), eq = state.title === a.id;
        return `<button class="ach ${on ? 'on' : ''} ${eq ? 'eq' : ''}" data-title="${a.id}" ${on ? '' : 'disabled'}><b>${on ? a.name : '???'}</b><span>${a.desc}</span>${eq ? '<i>PURTAT</i>' : ''}</button>`;
      }).join('')}</div>
      <p class="muted" style="margin-bottom:0">Apasă un titlu deblocat ca să-l porți lângă nivel.</p>
    </section>
    <section class="panel">
      <div class="ptitle">Cele ${state.programLength} de zile</div>
      <div class="grid66 lit">${cells.join('')}</div>
      <div class="legend"><span><i style="background:var(--cyan)"></i>Îndeplinită</span><span><i style="background:rgba(207,233,255,.4)"></i>Salvată cu înghețare</span><span><i style="background:rgba(255,93,108,.4)"></i>Ratată</span></div>
      <p class="muted" style="margin-bottom:0">Câștigi o înghețare la fiecare 7 zile la rând. Ea îți salvează seria automat dacă ratezi o zi.</p>
    </section>`;
  view.querySelectorAll('[data-alloc]').forEach((b) => b.onclick = () => {
    state = allocatePoint(state, b.dataset.alloc); save(); play('check');
    renderProgress(); updateBadge();
    burstAt(view.querySelector(`[data-alloc="${b.dataset.alloc}"]`) ?? view.querySelector('.attrs'), `+1 ${ATTRS[b.dataset.alloc]}`, 'var(--gold)');
  });
  view.querySelectorAll('[data-title]').forEach((b) => b.onclick = () => {
    state.title = state.title === b.dataset.title ? null : b.dataset.title; save(); play('open'); renderProgress();
  });
}

function renderSettings() {
  view.innerHTML = `
    <section class="panel">
      <div class="ptitle">Setări</div>
      <label class="setting"><span>Mod greu<small>Misiune ratată fără înghețare: −${HARD_MODE_PENALTY} XP și seria de la zero.</small></span>
        <input type="checkbox" class="switch" id="hard" ${state.settings.hardMode ? 'checked' : ''}></label>
      <label class="setting"><span>Dificultate antrenament<small>Automat: crește cu rangul tău.</small></span>
        <select id="wdiff" style="background:rgba(2,10,22,.9);border:1px solid var(--cyan-dim);padding:8px">${Object.entries({ auto: 'Automat', ...DIFF_WK }).map(([k, l]) => `<option value="${k}" ${k === (state.settings.workoutDiff ?? 'auto') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="setting"><span>Sunete și vibrații</span><input type="checkbox" class="switch" id="snd" ${state.settings.sound ? 'checked' : ''}></label>
      <label class="setting"><span>Muzică de fundal<small>Compusă în aplicație, se oprește când ieși din ea.</small></span><input type="checkbox" class="switch" id="mus" ${state.settings.music ? 'checked' : ''}></label>
      <label class="setting" style="border:0"><span>Volum muzică</span><input type="range" id="musvol" min="0" max="100" value="${Math.round((state.settings.musicVolume ?? 0.5) * 100)}" style="width:140px;accent-color:var(--cyan)"></label>
    </section>
    <section class="panel">
      <div class="ptitle">Sarcini</div>
      <div id="tl">${state.tasks.map((t, i) => `<div class="edit-task" data-i="${i}">
        <input value="${esc(t.title)}" aria-label="Nume sarcină" data-f="title">
        <select data-f="difficulty" aria-label="Dificultate">${Object.entries(DIFF).map(([k, l]) => `<option value="${k}" ${k === t.difficulty ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-f="attr" aria-label="Atribut">${Object.entries(ATTRS).map(([k, l]) => `<option value="${k}" ${k === t.attr ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="icon-btn" data-a="up" aria-label="Mută sus" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon-btn" data-a="down" aria-label="Mută jos" ${i === state.tasks.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="icon-btn" data-a="del" aria-label="Șterge">✕</button>
        ${/\d/.test(t.title) ? `<label class="grow-row">Crește cu <input type="number" min="0" max="999" inputmode="numeric" data-f="step" value="${t.grow?.step ?? 0}" aria-label="Creștere"> la fiecare <input type="number" min="1" max="66" inputmode="numeric" data-f="every" value="${t.grow?.every ?? 7}" aria-label="Zile între creșteri"> zile</label>` : ''}</div>`).join('')}</div>
      <div class="actions"><button class="btn ghost small" id="add">Adaugă sarcină</button></div>
      <p class="muted" style="margin-bottom:0">Schimbările nu afectează zilele trecute.</p>
    </section>
    <section class="panel">
      <div class="ptitle">Backup</div>
      <p class="muted" style="margin-top:0">Datele stau doar pe acest telefon. Exportă un fișier din când în când.</p>
      <div class="actions" style="margin-top:0">
        <button class="btn ghost small" id="exp">Exportă</button>
        <label class="btn ghost small">Importă<input type="file" id="imp" accept="application/json,.json" hidden></label>
      </div>
    </section>
    <section class="panel">
      <div class="ptitle">Program</div>
      <button class="btn danger small" id="reset">Începe de la zero</button>
    </section>`;

  const $ = (s) => view.querySelector(s);
  $('#wdiff').onchange = (e) => { state.settings.workoutDiff = e.target.value; save(); };
  $('#hard').onchange = (e) => { state.settings.hardMode = e.target.checked; save(); };
  $('#snd').onchange = (e) => { state.settings.sound = e.target.checked; setEnabled(e.target.checked); save(); play('check'); };
  $('#mus').onchange = (e) => { state.settings.music = e.target.checked; save(); e.target.checked ? startMusic() : stopMusic(); };
  $('#musvol').oninput = (e) => { state.settings.musicVolume = e.target.value / 100; setMusicVolume(state.settings.musicVolume); };
  $('#musvol').onchange = () => save();
  $('#tl').addEventListener('change', (e) => {
    const row = e.target.closest('.edit-task'); const f = e.target.dataset.f;
    if (!row || !f) return;
    const v = e.target.value.trim();
    const t = state.tasks[row.dataset.i];
    if (f === 'title' && !v) { e.target.value = t.title; return; }
    if (f === 'step' || f === 'every') {
      const n = Math.max(f === 'every' ? 1 : 0, Math.floor(Number(v)) || 0);
      e.target.value = n;
      const g = { step: 0, every: 7, ...(t.grow ?? {}), [f]: n };
      t.grow = g.step ? g : null; save(); return;
    }
    t[f] = v; save();
  });
  $('#tl').addEventListener('click', (e) => {
    const a = e.target.dataset.a; if (!a) return;
    const i = +e.target.closest('.edit-task').dataset.i; const t = state.tasks;
    if (a === 'del') { if (!confirm(`Ștergi „${t[i].title}”?`)) return; t.splice(i, 1); }
    if (a === 'up') [t[i - 1], t[i]] = [t[i], t[i - 1]];
    if (a === 'down') [t[i + 1], t[i]] = [t[i], t[i + 1]];
    save(); renderSettings();
  });
  $('#add').onclick = () => { state.tasks.push({ id: newId(), title: 'Sarcină nouă', difficulty: 'easy', attr: 'dis' }); save(); renderSettings(); view.querySelector('#tl .edit-task:last-child input').select(); };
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
      state = s; save(); setEnabled(state.settings.sound); toast('Date importate'); renderSettings();
    } catch { toast('Fișierul nu e un backup Life Reset valid. Nimic nu s-a schimbat.'); }
    e.target.value = '';
  };
  $('#reset').onclick = () => {
    if (!confirm('Ștergi tot progresul și începi de la ziua 1? Nu se poate anula.')) return;
    localStorage.removeItem(KEY); state = null; greeted = false; renderOnboarding();
  };
}

// ---------- Navigare ----------

function render() {
  if (!state) return renderOnboarding();
  tabs.hidden = false;
  updateBadge();
  tabs.querySelectorAll('button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (tab === 'workout') { tabs.hidden = true; return wk ? renderWorkout() : go('today'); }
  ({ today: renderToday, journal: renderJournal, tools: () => renderTools(view), progress: renderProgress, settings: renderSettings })[tab]();
}

function go(t) {
  if (tab === 'tools' && t !== 'tools') leaveTools();
  if (t !== 'workout') tabs.hidden = false;
  const changed = tab !== t;
  tab = t;
  if (t === 'today') viewDate = todayStr();
  render();
  if (changed) { view.querySelector('.panel')?.classList.add('open'); play('open'); }
  window.scrollTo(0, 0);
}

// Orice apăsare: se „afundă” vizual, face un bip și vibrează scurt.
const PRESSABLE = 'button, .btn, .choice, .switch, select';
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest(PRESSABLE);
  if (!b || b.disabled) return;
  b.classList.add('pressed');
  if (!b.matches('.task, nav#tabs button')) play('tap'); // sarcinile și taburile au sunetul lor
});
const release = () => document.querySelectorAll('.pressed').forEach((b) => b.classList.remove('pressed'));
['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach((ev) => document.addEventListener(ev, release, true));

const ICONS = {
  today: '<path d="M12 2l3 6 6 1-4.5 4.5 1 6.5L12 17l-5.5 3 1-6.5L3 9l6-1z"/>',
  journal: '<path d="M5 3h12l2 2v16H5zM9 8h6M9 12h6M9 16h4"/>',
  tools: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  progress: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8l4 2.3v4.4L12 17l-4-2.3v-4.4z"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><rect x="14" y="4" width="4" height="4"/><rect x="8" y="10" width="4" height="4"/><rect x="16" y="16" width="4" height="4"/>',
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
if (state) state = withDefaultGrowth(state);
if (state) { setEnabled(state.settings.sound); save(); checkAchievements(!state.seen); }

// Muzica pornește doar după o atingere (regula browserelor) și se oprește când aplicația nu e vizibilă.
setMusicVolume(state?.settings.musicVolume ?? 0.5);
// Pe telefon, doar ridicarea degetului (nu apăsarea) deblochează sunetul, deci ascultăm mai multe gesturi până merge.
const unlock = () => {
  if (!state?.settings.music || document.hidden) return;
  startMusic();
  if (isRunning()) for (const ev of GESTURES) document.removeEventListener(ev, unlock, true);
};
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
for (const ev of GESTURES) document.addEventListener(ev, unlock, true);
document.addEventListener('visibilitychange', () => {
  if (!state?.settings.music) return;
  document.hidden ? stopMusic() : startMusic();
});
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

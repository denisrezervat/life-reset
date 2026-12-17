// Logica pură a aplicației: fără DOM, fără localStorage.
export const XP = { easy: 10, medium: 20, hard: 30 };
export const HARD_MODE_PENALTY = 50;
export const PROGRAM_LENGTH = 66;

const clone = (s) => structuredClone(s);

export function addDays(date, n) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function todayStr(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const diffDays = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);

export function newState(today, tasks) {
  return {
    version: 1,
    startDate: today,
    programLength: PROGRAM_LENGTH,
    tasks: clone(tasks),
    days: {},
    xp: 0,
    streak: 0,
    bestStreak: 0,
    freezes: 0,
    lastProcessed: addDays(today, -1),
    settings: { hardMode: false, sound: true },
  };
}

export const dayIndex = (s, date) => diffDays(s.startDate, date) + 1;

export function toggleTask(s, date, taskId) {
  s = clone(s);
  const task = s.tasks.find((t) => t.id === taskId);
  if (!task) return s;
  const day = (s.days[date] ??= { done: [] });
  const i = day.done.indexOf(taskId);
  if (i >= 0) {
    day.done.splice(i, 1);
    s.xp = Math.max(0, s.xp - XP[task.difficulty]);
  } else {
    day.done.push(taskId);
    s.xp += XP[task.difficulty];
  }
  return s;
}

export function isDayComplete(s, date) {
  const done = s.days[date]?.done ?? [];
  return s.tasks.length > 0 && s.tasks.every((t) => done.includes(t.id));
}

// Închide zilele trecute (până la `today` exclusiv), fiecare o singură dată.
export function processDays(s, today) {
  s = clone(s);
  for (let d = addDays(s.lastProcessed, 1); d < today; d = addDays(d, 1)) {
    if (d < s.startDate) continue;
    if (isDayComplete(s, d)) {
      s.streak += 1;
      if (s.streak % 7 === 0) s.freezes += 1;
    } else if (s.freezes > 0) {
      s.freezes -= 1;
      (s.days[d] ??= { done: [] }).frozen = true;
    } else {
      s.streak = 0;
      if (s.settings.hardMode) s.xp = Math.max(0, s.xp - HARD_MODE_PENALTY);
    }
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.lastProcessed = d;
  }
  return s;
}

export function levelInfo(xp) {
  let level = 1, rest = xp;
  while (rest >= 100 * level) { rest -= 100 * level; level++; }
  return { level, intoLevel: rest, needed: 100 * level };
}

let seq = 0;
export const newId = () => Date.now().toString(36) + (seq++).toString(36);

export function suggestTasks(a) {
  const t = [];
  const add = (title, difficulty) => t.push({ id: 't' + t.length + newId(), title, difficulty });
  add('Bea 2 litri de apă', 'easy');
  add(a.sleep === 'bad' ? 'La somn înainte de 23:00' : 'Trezire la aceeași oră', 'medium');
  add(a.sport === 'none' ? 'Plimbare de 20 de minute' : '30 de minute de sport', a.sport === 'none' ? 'easy' : 'hard');
  add(a.screen === 'high' ? 'Fără telefon prima oră după trezire' : 'Max. 2 ore de social media', 'hard');
  add(a.mind === 'none' ? 'Citește 10 pagini' : '10 minute de meditație', 'medium');
  if (a.goal === 'discipline') add('Duș rece', 'hard');
  else if (a.goal === 'focus') add('O sesiune de focus de 25 de minute', 'medium');
  else add('Scrie în jurnal', 'easy');
  return t;
}

export function importState(json) {
  const s = JSON.parse(json);
  const ok = s && typeof s === 'object' && typeof s.startDate === 'string' && Array.isArray(s.tasks)
    && s.days && typeof s.days === 'object' && Number.isFinite(s.xp) && s.settings;
  if (!ok) throw new Error('Fișier de backup invalid');
  return s;
}

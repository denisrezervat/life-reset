// Logica pură a aplicației: fără DOM, fără localStorage.
export const XP = { easy: 10, medium: 20, hard: 30 };
export const HARD_MODE_PENALTY = 50;
export const PROGRAM_LENGTH = 66;
export const ATTRS = { str: 'Forță', vit: 'Vitalitate', int: 'Inteligență', dis: 'Disciplină', foc: 'Focus' };
const RANKS = [[50, 'S'], [35, 'A'], [20, 'B'], [10, 'C'], [5, 'D'], [1, 'E']];
export const rankFor = (level) => RANKS.find(([min]) => level >= min)[1];

// Puncte pe atribut: câte sarcini din fiecare atribut ai bifat, așa cum erau atunci.
export function attrPoints(s) {
  const p = Object.fromEntries(Object.keys(ATTRS).map((k) => [k, 0]));
  for (const day of Object.values(s.days)) for (const a of Object.values(day.attrs ?? {})) if (a in p) p[a]++;
  return p;
}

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
  const awarded = (day.xp ??= {});
  const i = day.done.indexOf(taskId);
  if (i >= 0) {
    day.done.splice(i, 1);
    s.xp = Math.max(0, s.xp - (awarded[taskId] ?? XP[task.difficulty]));
    delete awarded[taskId];
    if (day.attrs) delete day.attrs[taskId];
  } else {
    day.done.push(taskId);
    awarded[taskId] = XP[task.difficulty];
    (day.attrs ??= {})[taskId] = task.attr ?? 'dis';
    s.xp += awarded[taskId];
  }
  return s;
}

export function isDayComplete(s, date) {
  // Zilele închise păstrează rezultatul de atunci, chiar dacă sarcinile se schimbă.
  if (date <= s.lastProcessed && typeof s.days[date]?.complete === 'boolean') return s.days[date].complete;
  const done = s.days[date]?.done ?? [];
  return s.tasks.length > 0 && s.tasks.every((t) => done.includes(t.id));
}

// Închide zilele trecute (până la `today` exclusiv), fiecare o singură dată.
export function processDays(s, today) {
  s = clone(s);
  for (let d = addDays(s.lastProcessed, 1); d < today; d = addDays(d, 1)) {
    if (d < s.startDate) { s.lastProcessed = d; continue; }
    const complete = isDayComplete(s, d);
    (s.days[d] ??= { done: [] }).complete = complete;
    if (complete) {
      s.streak += 1;
      if (s.streak % 7 === 0) s.freezes += 1;
    } else if (s.freezes > 0) {
      s.freezes -= 1;
      s.days[d].frozen = true;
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
  const add = (title, difficulty, attr) => t.push({ id: 't' + t.length + newId(), title, difficulty, attr });
  add('Bea 2 litri de apă', 'easy', 'vit');
  add(a.sleep === 'bad' ? 'La somn înainte de 23:00' : 'Trezire la aceeași oră', 'medium', 'vit');
  add(a.sport === 'none' ? 'Plimbare de 20 de minute' : '30 de minute de sport', a.sport === 'none' ? 'easy' : 'hard', 'str');
  add(a.screen === 'high' ? 'Fără telefon prima oră după trezire' : 'Max. 2 ore de social media', 'hard', 'foc');
  add(a.mind === 'none' ? 'Citește 10 pagini' : '10 minute de meditație', 'medium', a.mind === 'none' ? 'int' : 'foc');
  if (a.goal === 'discipline') add('Duș rece', 'hard', 'dis');
  else if (a.goal === 'focus') add('O sesiune de focus de 25 de minute', 'medium', 'foc');
  else add('Scrie în jurnal', 'easy', 'int');
  return t;
}

// Sarcini care cresc: primul număr din titlu urcă cu `step` la fiecare `every` zile, până la `max`.
export function taskTitle(t, dayIdx) {
  const g = t.grow;
  if (!g || !g.step) return t.title;
  return t.title.replace(/\d+/, (n) => {
    const v = Number(n) + g.step * Math.floor((Math.max(1, dayIdx) - 1) / g.every);
    return String(g.max ? Math.min(v, g.max) : v);
  });
}

// Creșteri implicite pentru sarcinile propuse la pornire (grow: null = alegerea omului, nu o atingem).
const DEFAULT_GROWTH = {
  'Citește 10 pagini': { step: 5, every: 7, max: 50 },
  '30 de minute de sport': { step: 5, every: 14, max: 60 },
  'Plimbare de 20 de minute': { step: 5, every: 14, max: 45 },
  '10 minute de meditație': { step: 2, every: 7, max: 30 },
};
export function withDefaultGrowth(s) {
  return { ...s, tasks: s.tasks.map((t) => t.grow === undefined && DEFAULT_GROWTH[t.title] ? { ...t, grow: { ...DEFAULT_GROWTH[t.title] } } : t) };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const nat = (n) => Number.isInteger(n) && n >= 0;

export function importState(json) {
  const s = JSON.parse(json);
  const ok = s && typeof s === 'object'
    && DATE.test(s.startDate) && DATE.test(s.lastProcessed)
    && Array.isArray(s.tasks) && s.tasks.every((t) => t && typeof t.id === 'string' && /^[\w-]+$/.test(t.id)
      && typeof t.title === 'string' && Object.hasOwn(XP, t.difficulty) && (t.attr === undefined || Object.hasOwn(ATTRS, t.attr))
      && (t.grow == null || (nat(t.grow.step) && Number.isInteger(t.grow.every) && t.grow.every > 0 && (t.grow.max === undefined || nat(t.grow.max)))))
    && s.days && typeof s.days === 'object'
    && Object.entries(s.days).every(([d, v]) => DATE.test(d) && v && Array.isArray(v.done))
    && [s.xp, s.streak, s.bestStreak, s.freezes].every(nat) && Number.isInteger(s.programLength) && s.programLength > 0
    && s.settings && typeof s.settings === 'object'
    && (s.allocated === undefined || (typeof s.allocated === 'object' && Object.entries(s.allocated).every(([k, v]) => Object.hasOwn(ATTRS, k) && nat(v))))
    && (s.claimed === undefined || typeof s.claimed === 'object')
    && (s.title === undefined || s.title === null || typeof s.title === 'string')
    && (s.seen === undefined || Array.isArray(s.seen))
    && (s.workouts === undefined || (typeof s.workouts === 'object' && Object.entries(s.workouts).every(([d, w]) => DATE.test(d) && nat(w?.minutes))));
  if (!ok) throw new Error('Fișier de backup invalid');
  for (const t of s.tasks) t.attr ??= 'dis'; // date din v1, fără atribute
  return s;
}

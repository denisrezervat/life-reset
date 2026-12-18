// Misiuni secundare săptămânale, realizări/titluri și puncte de atribut.
import { addDays, isDayComplete, levelInfo, rankFor, attrPoints, ATTRS, XP } from './logic.js';
import { workoutStats } from './workout.js';

export const QUEST_XP = 60;
export const POINTS_PER_LEVEL = 3;

export function weekStart(date) {
  const dow = (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7; // luni = 0
  return addDays(date, -dow);
}
const weekDays = (mon) => Array.from({ length: 7 }, (_, i) => addDays(mon, i));

const QUESTS = [
  { id: 'workouts', target: 4, name: 'Războinicul', desc: 'Termină 4 antrenamente săptămâna asta' },
  { id: 'perfect', target: 5, name: 'Fără greșeală', desc: 'Îndeplinește misiunea zilnică în 5 zile' },
  { id: 'journal', target: 4, name: 'Cronicarul', desc: 'Scrie în jurnal în 4 zile' },
  { id: 'hard', target: 8, name: 'Calea grea', desc: 'Bifează 8 sarcini grele' },
  { id: 'tasks', target: 25, name: 'Neobositul', desc: 'Bifează 25 de sarcini' },
];

// 3 misiuni pe săptămână, alese după data de luni (aceleași toată săptămâna).
export function weeklyQuests(date) {
  const mon = weekStart(date);
  const n = Math.round(Date.parse(mon + 'T00:00:00Z') / (7 * 864e5));
  return [0, 1, 2].map((i) => QUESTS[(n + i) % QUESTS.length]);
}

export function questProgress(s, date, id) {
  const days = weekDays(weekStart(date));
  const xpOf = (d) => Object.values(s.days[d]?.xp ?? {});
  switch (id) {
    case 'workouts': return days.filter((d) => s.workouts?.[d]).length;
    case 'perfect': return days.filter((d) => isDayComplete(s, d)).length;
    case 'journal': return days.filter((d) => s.days[d]?.journal).length;
    case 'hard': return days.reduce((a, d) => a + xpOf(d).filter((x) => x === XP.hard).length, 0);
    case 'tasks': return days.reduce((a, d) => a + xpOf(d).length, 0);
    default: return 0;
  }
}

export const questKey = (date, id) => `${weekStart(date)}:${id}`;

export function claimQuest(s, date, q) {
  const key = questKey(date, q.id);
  if (s.claimed?.[key] || questProgress(s, date, q.id) < q.target) return s;
  s = structuredClone(s);
  (s.claimed ??= {})[key] = true;
  s.xp += QUEST_XP;
  return s;
}

// Realizări: fiecare deblocare devine un titlu pe care îl poți purta.
const best = (s) => s.bestStreak;
const level = (s) => levelInfo(s.xp).level;
const totalTasks = (s) => Object.values(s.days).reduce((a, d) => a + Object.keys(d.xp ?? {}).length, 0);
const RANK_ORDER = 'EDCBAS';
const rankAtLeast = (s, r) => RANK_ORDER.indexOf(rankFor(level(s))) >= RANK_ORDER.indexOf(r);

export const ACHIEVEMENTS = [
  { id: 'first-day', name: 'Primul pas', desc: 'Îndeplinește prima misiune zilnică', test: (s) => Object.keys(s.days).some((d) => isDayComplete(s, d)) },
  { id: 'streak-7', name: 'Neclintit', desc: 'O serie de 7 zile', test: (s) => best(s) >= 7 },
  { id: 'streak-21', name: 'Obiceiul s-a format', desc: 'O serie de 21 de zile', test: (s) => best(s) >= 21 },
  { id: 'streak-66', name: 'Renăscut', desc: 'O serie de 66 de zile', test: (s) => best(s) >= 66 },
  { id: 'rank-D', name: 'Rang D', desc: 'Ajunge la nivelul 5', test: (s) => rankAtLeast(s, 'D') },
  { id: 'rank-C', name: 'Rang C', desc: 'Ajunge la nivelul 10', test: (s) => rankAtLeast(s, 'C') },
  { id: 'rank-B', name: 'Rang B', desc: 'Ajunge la nivelul 20', test: (s) => rankAtLeast(s, 'B') },
  { id: 'rank-A', name: 'Rang A', desc: 'Ajunge la nivelul 35', test: (s) => rankAtLeast(s, 'A') },
  { id: 'rank-S', name: 'Rang S', desc: 'Ajunge la nivelul 50', test: (s) => rankAtLeast(s, 'S') },
  { id: 'workout-1', name: 'Prima sudoare', desc: 'Termină primul antrenament', test: (s) => workoutStats(s).count >= 1 },
  { id: 'workout-20', name: 'Corp de oțel', desc: 'Termină 20 de antrenamente', test: (s) => workoutStats(s).count >= 20 },
  { id: 'journal-10', name: 'Scribul', desc: 'Scrie 10 intrări în jurnal', test: (s) => Object.values(s.days).filter((d) => d.journal).length >= 10 },
  { id: 'tasks-100', name: 'O sută de victorii', desc: 'Bifează 100 de sarcini', test: (s) => totalTasks(s) >= 100 },
  { id: 'quest-1', name: 'Vânător de misiuni', desc: 'Revendică o misiune secundară', test: (s) => Object.keys(s.claimed ?? {}).length >= 1 },
];

export const unlocked = (s) => ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id);

// Puncte de atribut: POINTS_PER_LEVEL la fiecare nivel nou, împărțite de tine.
const spent = (s) => Object.values(s.allocated ?? {}).reduce((a, b) => a + b, 0);
export const freePoints = (s) => Math.max(0, (levelInfo(s.xp).level - 1) * POINTS_PER_LEVEL - spent(s));

export function allocatePoint(s, attr) {
  if (!Object.hasOwn(ATTRS, attr) || freePoints(s) < 1) return s;
  s = structuredClone(s);
  (s.allocated ??= {})[attr] = (s.allocated[attr] ?? 0) + 1;
  return s;
}

export function attrValues(s) {
  const p = attrPoints(s);
  return Object.fromEntries(Object.keys(ATTRS).map((k) => [k, 10 + p[k] + (s.allocated?.[k] ?? 0)]));
}

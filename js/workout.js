// Antrenamentul zilnic: exerciții cu corpul propriu, generate din dată.
import { rankFor } from './logic.js';

export const WORKOUT_XP = 40;
export const REST_SECONDS = 30;

// base = repetări (reps) sau secunde (time) la dificultate normală, nivel 1.
export const EXERCISES = [
  { id: 'pushup', name: 'Flotări', type: 'reps', base: 10, desc: 'Palmele sub umeri, corpul drept ca o scândură. Coboară pieptul aproape de podea și împinge înapoi.' },
  { id: 'kneepush', name: 'Flotări pe genunchi', type: 'reps', base: 12, desc: 'Ca flotările, dar cu genunchii pe podea. Păstrează spatele drept.' },
  { id: 'squat', name: 'Genuflexiuni', type: 'reps', base: 15, desc: 'Picioarele la lățimea umerilor. Coboară ca și cum te-ai așeza pe scaun, cu genunchii în direcția vârfurilor.' },
  { id: 'lunge', name: 'Fandări', type: 'reps', base: 12, desc: 'Pas mare în față, coboară până când ambii genunchi fac unghi drept. Alternează picioarele.' },
  { id: 'plank', name: 'Plank', type: 'time', base: 30, desc: 'Sprijin pe antebrațe și vârfuri. Abdomenul strâns, fără să lași șoldurile să cadă.' },
  { id: 'sideplank', name: 'Plank lateral', type: 'time', base: 20, desc: 'Sprijin pe un antebraț, corpul în linie dreaptă pe o parte. Schimbă partea la jumătate.' },
  { id: 'burpee', name: 'Burpees', type: 'reps', base: 8, desc: 'Ghemuit, sari cu picioarele înapoi în plank, revino și sari în sus cu brațele ridicate.' },
  { id: 'crunch', name: 'Abdomene', type: 'reps', base: 15, desc: 'Culcat, genunchii îndoiți. Ridică umerii de pe podea strângând abdomenul, fără să tragi de gât.' },
  { id: 'climber', name: 'Mountain climbers', type: 'time', base: 30, desc: 'Din poziția de flotare, adu genunchii alternativ spre piept, în ritm alert.' },
  { id: 'jacks', name: 'Jumping jacks', type: 'time', base: 40, desc: 'Sari deschizând picioarele și ridicând brațele deasupra capului, apoi revino.' },
  { id: 'bridge', name: 'Pod fesier', type: 'reps', base: 15, desc: 'Culcat pe spate, genunchii îndoiți. Ridică șoldurile strângând fesierii, apoi coboară controlat.' },
  { id: 'superman', name: 'Superman', type: 'reps', base: 12, desc: 'Culcat pe burtă, ridică simultan brațele și picioarele câteva secunde, apoi coboară.' },
  { id: 'dips', name: 'Dips pe scaun', type: 'reps', base: 10, desc: 'Mâinile pe marginea unui scaun stabil, coboară îndoind coatele, apoi împinge în sus.' },
  { id: 'wallsit', name: 'Scăunel la perete', type: 'time', base: 30, desc: 'Spatele lipit de perete, coboară până când genunchii fac unghi drept și menține.' },
  { id: 'knees', name: 'Genunchii sus', type: 'time', base: 30, desc: 'Alergare pe loc ridicând genunchii la nivelul șoldului.' },
  { id: 'calf', name: 'Ridicări pe vârfuri', type: 'reps', base: 20, desc: 'Ridică-te pe vârfuri cât poți de sus, apoi coboară încet.' },
  { id: 'legraise', name: 'Ridicări de picioare', type: 'reps', base: 10, desc: 'Culcat pe spate, picioarele drepte. Ridică-le la vertical și coboară fără să atingi podeaua.' },
  { id: 'squatjump', name: 'Genuflexiuni cu săritură', type: 'reps', base: 10, desc: 'Genuflexiune, apoi sari exploziv în sus. Aterizează moale.' },
];

const DIFF_MULT = { easy: 0.7, normal: 1, hard: 1.4 };

// Generator determinist din dată, ca antrenamentul zilei să nu se schimbe la redeschidere.
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
}

export function autoDifficulty(level) {
  const r = rankFor(level);
  return r === 'E' || r === 'D' ? 'easy' : r === 'C' || r === 'B' ? 'normal' : 'hard';
}

export function workoutFor(date, level, difficulty) {
  const rand = rng(date);
  const pool = [...EXERCISES];
  const picked = [];
  while (picked.length < 5) picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const mult = DIFF_MULT[difficulty] * (1 + Math.min(level, 50) * 0.02);
  return {
    date, difficulty, rounds: 3,
    items: picked.map((e) => ({ ...e, amount: Math.max(1, Math.round((e.base * mult) / (e.type === 'time' ? 5 : 1)) * (e.type === 'time' ? 5 : 1)) })),
  };
}

export function completeWorkout(s, date, minutes) {
  if (s.workouts?.[date]) return s;
  s = structuredClone(s);
  (s.workouts ??= {})[date] = { minutes };
  s.xp += WORKOUT_XP;
  const day = (s.days[date] ??= { done: [] });
  Object.assign((day.attrs ??= {}), { 'w-str1': 'str', 'w-str2': 'str', 'w-vit': 'vit' });
  return s;
}

export function workoutStats(s) {
  const w = Object.values(s.workouts ?? {});
  return { count: w.length, minutes: w.reduce((a, x) => a + x.minutes, 0) };
}

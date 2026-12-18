import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, weeklyQuests, questProgress, claimQuest, QUEST_XP, ACHIEVEMENTS, unlocked,
  freePoints, allocatePoint, attrValues, POINTS_PER_LEVEL } from '../js/rpg.js';
import { newState, toggleTask, addDays, processDays, importState } from '../js/logic.js';
import { completeWorkout } from '../js/workout.js';

const T = [{ id: 'a', title: 'A', difficulty: 'hard', attr: 'str' }, { id: 'b', title: 'B', difficulty: 'easy', attr: 'int' }];
const MON = '2026-12-14'; // luni

test('weekStart returns Monday', () => {
  assert.equal(weekStart('2026-12-14'), MON);
  assert.equal(weekStart('2026-12-18'), MON);
  assert.equal(weekStart('2026-12-20'), MON);
  assert.equal(weekStart('2026-12-21'), '2026-12-21');
});

test('weeklyQuests: 3 distinct quests, stable within a week', () => {
  const q = weeklyQuests(MON);
  assert.equal(q.length, 3);
  assert.equal(new Set(q.map((x) => x.id)).size, 3);
  assert.deepEqual(weeklyQuests('2026-12-17').map((x) => x.id), q.map((x) => x.id));
});

test('questProgress counts only days in that week', () => {
  let s = newState('2026-12-10', T);
  s = toggleTask(s, '2026-12-13', 'a'); // duminica dinainte
  s = toggleTask(s, MON, 'a'); s = toggleTask(s, MON, 'b');
  s = toggleTask(s, '2026-12-15', 'a');
  s = completeWorkout(s, '2026-12-15', 12);
  s.days['2026-12-16'] = { done: [], journal: 'x' };
  s = processDays(s, '2026-12-17');
  const p = (id) => questProgress(s, MON, id);
  assert.equal(p('tasks'), 3);
  assert.equal(p('hard'), 2);
  assert.equal(p('perfect'), 1);
  assert.equal(p('workouts'), 1);
  assert.equal(p('journal'), 1);
});

test('claimQuest only when target reached, only once', () => {
  let s = newState(MON, T);
  const q = { id: 'workouts', target: 1 };
  assert.deepEqual(claimQuest(s, MON, q), s);
  s = completeWorkout(s, MON, 10);
  const xp = s.xp;
  s = claimQuest(s, MON, q);
  assert.equal(s.xp, xp + QUEST_XP);
  assert.deepEqual(claimQuest(s, MON, q), s);
});

test('achievements unlock from state', () => {
  let s = newState(MON, T);
  assert.deepEqual(unlocked(s), []);
  s = toggleTask(s, MON, 'a'); s = toggleTask(s, MON, 'b');
  s = processDays(s, addDays(MON, 1));
  assert.ok(unlocked(s).includes('first-day'));
  assert.ok(ACHIEVEMENTS.length >= 10);
  for (const a of ACHIEVEMENTS) assert.ok(a.id && a.name && a.desc);
});

test('attribute points: 3 per level gained, allocation adds to value, cannot overspend', () => {
  let s = newState(MON, T);
  assert.equal(freePoints(s), 0);
  assert.deepEqual(allocatePoint(s, 'str'), s);
  s = { ...s, xp: 300 }; // nivel 3
  assert.equal(freePoints(s), 2 * POINTS_PER_LEVEL);
  s = allocatePoint(s, 'str');
  assert.equal(freePoints(s), 5);
  assert.equal(attrValues(s).str, 11);
  assert.equal(attrValues(s).vit, 10);
  assert.deepEqual(importState(JSON.stringify(s)), s);
});

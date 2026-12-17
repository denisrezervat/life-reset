import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, workoutFor, autoDifficulty, completeWorkout, workoutStats, WORKOUT_XP } from '../js/workout.js';
import { newState, attrPoints, importState } from '../js/logic.js';

const D = '2026-12-01';

test('at least 16 exercises, each with name, description and valid type', () => {
  assert.ok(EXERCISES.length >= 16);
  for (const e of EXERCISES) assert.ok(e.id && e.name && e.desc && ['reps', 'time'].includes(e.type) && e.base > 0);
});

test('workoutFor is deterministic per date, 5 distinct exercises, 3 rounds, varies between days', () => {
  const a = workoutFor(D, 1, 'normal'), b = workoutFor(D, 1, 'normal'), c = workoutFor('2026-12-02', 1, 'normal');
  assert.deepEqual(a, b);
  assert.equal(a.rounds, 3);
  assert.equal(a.items.length, 5);
  assert.equal(new Set(a.items.map((i) => i.id)).size, 5);
  assert.notDeepEqual(a.items.map((i) => i.id), c.items.map((i) => i.id));
});

test('amount scales with difficulty and level', () => {
  const e = workoutFor(D, 1, 'easy').items[0].amount;
  const n = workoutFor(D, 1, 'normal').items[0].amount;
  const h = workoutFor(D, 1, 'hard').items[0].amount;
  assert.ok(e < n && n < h);
  assert.ok(workoutFor(D, 40, 'normal').items[0].amount > n);
});

test('autoDifficulty by rank', () => {
  assert.deepEqual([1, 5, 10, 20, 35, 50].map(autoDifficulty), ['easy', 'easy', 'normal', 'normal', 'hard', 'hard']);
});

test('completeWorkout gives 40 XP, +2 FOR +1 VIT once per day, and counts stats', () => {
  let s = newState(D, []);
  s = completeWorkout(s, D, 14);
  assert.equal(s.xp, WORKOUT_XP);
  assert.equal(WORKOUT_XP, 40);
  assert.deepEqual(attrPoints(s), { str: 2, vit: 1, int: 0, dis: 0, foc: 0 });
  const again = completeWorkout(s, D, 14);
  assert.deepEqual(again, s);
  s = completeWorkout(s, '2026-12-02', 16);
  assert.deepEqual(workoutStats(s), { count: 2, minutes: 30 });
  assert.deepEqual(importState(JSON.stringify(s)), s);
});

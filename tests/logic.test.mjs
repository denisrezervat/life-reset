import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newState, dayIndex, toggleTask, isDayComplete, processDays,
  levelInfo, suggestTasks, importState, addDays, rankFor, attrPoints, ATTRS, taskTitle, withDefaultGrowth,
} from '../js/logic.js';

const T = [
  { id: 'a', title: 'A', difficulty: 'easy' },
  { id: 'b', title: 'B', difficulty: 'medium' },
  { id: 'c', title: 'C', difficulty: 'hard' },
];
const D0 = '2026-12-01';

function completeDay(s, date) {
  for (const t of s.tasks) if (!s.days[date]?.done.includes(t.id)) s = toggleTask(s, date, t.id);
  return s;
}

test('toggleTask gives 10/20/30 XP and removes it on uncheck', () => {
  let s = newState(D0, T);
  s = toggleTask(s, D0, 'a'); assert.equal(s.xp, 10);
  s = toggleTask(s, D0, 'b'); assert.equal(s.xp, 30);
  s = toggleTask(s, D0, 'c'); assert.equal(s.xp, 60);
  assert.ok(isDayComplete(s, D0));
  s = toggleTask(s, D0, 'c'); assert.equal(s.xp, 30);
  assert.ok(!isDayComplete(s, D0));
});

test('xp never goes negative when unchecking', () => {
  let s = newState(D0, T);
  s = toggleTask(s, D0, 'c');
  s = { ...s, xp: 5 };
  s = toggleTask(s, D0, 'c');
  assert.equal(s.xp, 0);
});

test('levelInfo thresholds', () => {
  assert.deepEqual(levelInfo(0), { level: 1, intoLevel: 0, needed: 100 });
  assert.equal(levelInfo(99).level, 1);
  assert.equal(levelInfo(100).level, 2);
  assert.deepEqual(levelInfo(150), { level: 2, intoLevel: 50, needed: 200 });
  assert.equal(levelInfo(300).level, 3);
});

test('7 complete days → streak 7 and one freeze', () => {
  let s = newState(D0, T);
  for (let i = 0; i < 7; i++) s = completeDay(s, addDays(D0, i));
  s = processDays(s, addDays(D0, 7));
  assert.equal(s.streak, 7);
  assert.equal(s.bestStreak, 7);
  assert.equal(s.freezes, 1);
});

test('missed day with freeze keeps streak', () => {
  let s = newState(D0, T);
  for (let i = 0; i < 7; i++) s = completeDay(s, addDays(D0, i));
  s = processDays(s, addDays(D0, 8)); // day 8 (index 7) missed
  assert.equal(s.streak, 7);
  assert.equal(s.freezes, 0);
});

test('missed day without freeze in hard mode: xp -50 floored, streak 0', () => {
  let s = newState(D0, T);
  s.settings.hardMode = true;
  s = toggleTask(s, D0, 'c'); // xp 30, day incomplete
  s = processDays(s, addDays(D0, 1));
  assert.equal(s.xp, 0);
  assert.equal(s.streak, 0);
});

test('missed day without freeze, normal mode: keeps xp, streak 0', () => {
  let s = newState(D0, T);
  s = completeDay(s, D0);
  s = processDays(s, addDays(D0, 2));
  assert.equal(s.xp, 60);
  assert.equal(s.streak, 0);
  assert.equal(s.bestStreak, 1);
});

test('processDays is idempotent and handles multi-day gaps once', () => {
  let s = newState(D0, T);
  s.settings.hardMode = true;
  s = { ...s, xp: 500 };
  s = processDays(s, addDays(D0, 4)); // 4 missed days
  assert.equal(s.xp, 300);
  const again = processDays(s, addDays(D0, 4));
  assert.deepEqual(again, s);
});

test('deleting a task keeps day history', () => {
  let s = newState(D0, T);
  s = completeDay(s, D0);
  s = { ...s, tasks: s.tasks.filter(t => t.id !== 'a') };
  assert.deepEqual(s.days[D0].done.sort(), ['a', 'b', 'c']);
});

test('dayIndex is 1-based and continues past 66', () => {
  const s = newState(D0, T);
  assert.equal(dayIndex(s, D0), 1);
  assert.equal(dayIndex(s, addDays(D0, 66)), 67);
});

test('importState rejects invalid input and accepts valid state', () => {
  assert.throws(() => importState('{'));
  assert.throws(() => importState('{"a":1}'));
  const s = newState(D0, T.map((t) => ({ ...t, attr: 'str' })));
  assert.deepEqual(importState(JSON.stringify(s)), s);
});

test('suggestTasks returns 4-6 tasks with valid difficulty', () => {
  const t = suggestTasks({ sleep: 'bad', sport: 'none', screen: 'high', mind: 'none', goal: 'discipline' });
  assert.ok(t.length >= 4 && t.length <= 6);
  for (const x of t) assert.ok(['easy', 'medium', 'hard'].includes(x.difficulty) && x.id && x.title);
});

test('review: import rejects missing lastProcessed, bad dates, bad tasks', () => {
  const s = newState(D0, T);
  const bad = (patch) => JSON.stringify({ ...s, ...patch });
  assert.throws(() => importState(bad({ lastProcessed: undefined })));
  assert.throws(() => importState(bad({ startDate: 'ieri' })));
  assert.throws(() => importState(bad({ tasks: [{ id: 'x', title: 'X', difficulty: '<b>' }] })));
  assert.throws(() => importState(bad({ programLength: '66"><script>' })));
  assert.throws(() => importState(bad({ streak: null })));
});

test('review: editing tasks does not rewrite closed days', () => {
  let s = newState(D0, T);
  s = completeDay(s, D0);
  s = processDays(s, addDays(D0, 1));
  s = { ...s, tasks: [...s.tasks, { id: 'd', title: 'D', difficulty: 'easy' }] };
  assert.ok(isDayComplete(s, D0));
});

test('review: xp removed on uncheck equals xp awarded, even if difficulty changed', () => {
  let s = newState(D0, T);
  s = toggleTask(s, D0, 'c'); // +30
  s.tasks.find(t => t.id === 'c').difficulty = 'easy';
  s = toggleTask(s, D0, 'c');
  assert.equal(s.xp, 0);
});

test('rankFor thresholds E..S', () => {
  const r = (l) => rankFor(l);
  assert.deepEqual([1, 4, 5, 9, 10, 19, 20, 34, 35, 49, 50, 80].map(r),
    ['E', 'E', 'D', 'D', 'C', 'C', 'B', 'B', 'A', 'A', 'S', 'S']);
});

test('attributes: check adds a point to the task attribute, uncheck removes it', () => {
  let s = newState(D0, [{ id: 'a', title: 'A', difficulty: 'easy', attr: 'str' }, { id: 'b', title: 'B', difficulty: 'easy', attr: 'int' }]);
  s = toggleTask(s, D0, 'a'); s = toggleTask(s, D0, 'b');
  s = toggleTask(s, addDays(D0, 1), 'a');
  assert.deepEqual(attrPoints(s), { str: 2, vit: 0, int: 1, dis: 0, foc: 0 });
  s.tasks[0].attr = 'vit'; // schimbarea ulterioară nu rescrie trecutul
  s = toggleTask(s, D0, 'a');
  assert.deepEqual(attrPoints(s), { str: 1, vit: 0, int: 1, dis: 0, foc: 0 });
});

test('suggestTasks gives every task a valid attribute; import accepts tasks without attr', () => {
  const t = suggestTasks({ sleep: 'bad', sport: 'none', screen: 'high', mind: 'none', goal: 'focus' });
  for (const x of t) assert.ok(Object.keys(ATTRS).includes(x.attr));
  const s = newState(D0, T);
  assert.equal(importState(JSON.stringify(s)).tasks[0].attr, 'dis');
  assert.throws(() => importState(JSON.stringify({ ...s, tasks: [{ id: 'x', title: 'X', difficulty: 'easy', attr: 'zzz' }] })));
});

test('taskTitle grows the first number over time and caps at max', () => {
  const t = { title: 'Citește 10 pagini', grow: { step: 5, every: 7, max: 30 } };
  assert.equal(taskTitle(t, 1), 'Citește 10 pagini');
  assert.equal(taskTitle(t, 7), 'Citește 10 pagini');
  assert.equal(taskTitle(t, 8), 'Citește 15 pagini');
  assert.equal(taskTitle(t, 15), 'Citește 20 pagini');
  assert.equal(taskTitle(t, 66), 'Citește 30 pagini');
  assert.equal(taskTitle({ title: 'Duș rece' }, 40), 'Duș rece');
  assert.equal(taskTitle({ title: 'Duș rece', grow: { step: 5, every: 7 } }, 40), 'Duș rece');
  assert.equal(taskTitle({ title: 'Bea 2 litri', grow: { step: 0, every: 7 } }, 40), 'Bea 2 litri');
});

test('withDefaultGrowth adds growth to known default tasks only, once', () => {
  const s = { tasks: [{ id: 'a', title: 'Citește 10 pagini' }, { id: 'b', title: 'Duș rece' }, { id: 'c', title: 'Citește 10 pagini', grow: null }] };
  const out = withDefaultGrowth(s);
  assert.deepEqual(out.tasks[0].grow, { step: 5, every: 7, max: 50 });
  assert.equal(out.tasks[1].grow, undefined);
  assert.equal(out.tasks[2].grow, null);
});

test('importState accepts tasks with grow and rejects bad grow', () => {
  const s = newState('2026-01-01', [{ id: 'a', title: 'Citește 10 pagini', difficulty: 'easy', attr: 'int', grow: { step: 5, every: 7, max: 50 } }]);
  assert.ok(importState(JSON.stringify(s)));
  s.tasks[0].grow = { step: -1, every: 0 };
  assert.throws(() => importState(JSON.stringify(s)));
});

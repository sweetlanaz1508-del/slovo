import test from 'node:test';
import assert from 'node:assert/strict';
import { validateWork, validateSubmission, resolveConfig, ValidationError, evaluateSubmission } from '../src/index.js';
import { work1, catalog, sub1, clone } from './helpers.js';

test('пример работы валиден, предупреждений об утечке порядка нет', () => {
  const r = validateWork(work1, { catalog });
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.equal(r.warnings.length, 0);
});

test('некорректные входные данные: не объект, без заданий, повтор id, неизвестный тип/навык', () => {
  assert.equal(validateWork(null).valid, false);
  assert.equal(validateWork({ id: 'a', title: 'b', teacherId: 'c', tasks: [] }).valid, false);
  const w = clone(work1);
  w.tasks[1].id = w.tasks[0].id;
  w.tasks[2].type = 'magic';
  w.tasks[3].skillId = 'нет_такого';
  const codes = validateWork(w, { catalog }).errors.map((e) => e.code);
  assert.ok(codes.includes('duplicate_id'));
  assert.ok(codes.includes('bad_type'));
  assert.ok(codes.includes('unknown_skill'));
});

test('валидация per-type: правильный ответ вне options, сложность, перестановка, критерии', () => {
  const w = clone(work1);
  w.tasks[0].correct = 'zzz';                       // single_choice
  w.tasks[1].difficulty = 5;
  w.tasks[8].correctOrder = ['s1', 's1', 's2', 's3']; // sequence
  w.tasks[10].criteria = [];                        // explanation
  w.tasks[5].correct = NaN;                         // numeric
  w.tasks[6].correct = { l1: 'r3' };                // matching неполный
  const paths = validateWork(w, { catalog }).errors.map((e) => e.path).join('|');
  for (const p of ['tasks[0].correct', 'tasks[1].difficulty', 'tasks[8].correctOrder', 'tasks[10].criteria', 'tasks[5].correct', 'tasks[6].correct']) assert.ok(paths.includes(p), p);
});

test('ссылка на неизвестное заблуждение отклоняется; заблуждение нельзя привязать к правильному варианту', () => {
  const w = clone(work1);
  w.tasks[0].distractorMisconceptions = { b: 'нет' };
  assert.ok(validateWork(w, { catalog }).errors.some((e) => e.code === 'unknown_misconception'));
  const w2 = clone(work1);
  w2.tasks[0].distractorMisconceptions = { a: 'm_by_ear' };
  assert.ok(validateWork(w2, { catalog }).errors.some((e) => e.path.includes('distractorMisconceptions.a')));
});

test('предупреждение, если порядок sequence совпадает с правильным', () => {
  const w = clone(work1);
  w.tasks[8].items = [...w.tasks[8].items].sort((a, b) => a.id.localeCompare(b.id));
  assert.ok(validateWork(w, { catalog }).warnings.some((x) => x.code === 'order_leak'));
});

test('validateSubmission: неизвестное задание, плохая дата, нет answers', () => {
  assert.equal(validateSubmission(work1, sub1).valid, true);
  const s = clone(sub1); s.answers.zz = 'x'; s.submittedAt = 'вчера';
  const codes = validateSubmission(work1, s).errors.map((e) => e.code);
  assert.ok(codes.includes('unknown_task') && codes.includes('bad_value'));
  assert.equal(validateSubmission(work1, { studentId: 'a', sessionId: 'b', submittedAt: '2026-01-01' }).valid, false);
});

test('evaluateSubmission выбрасывает ValidationError с перечнем проблем', () => {
  const w = clone(work1); w.tasks[0].correct = 'zzz';
  assert.throws(() => evaluateSubmission(w, sub1), (e) => e instanceof ValidationError && e.issues.length > 0);
});

test('конфигурация: неизвестный ключ и несогласованные пороги отклоняются', () => {
  assert.throws(() => resolveConfig({ foo: 1 }), ValidationError);
  assert.throws(() => resolveConfig({ partialThreshold: 0.9, masteredThreshold: 0.8 }), ValidationError);
  assert.throws(() => resolveConfig({ minTasksForLevel: 0 }), ValidationError);
  assert.equal(resolveConfig({ minTasksForLevel: 5 }).minTasksForLevel, 5);
});

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.SLOVO_DB = join(mkdtempSync(join(tmpdir(), 'slovo-tg-')), 't.db');
const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const { personalVariant, safeAuto, variantFor } = await import('../src/taskGenerator.js');
const { createAssignment, getAssignment } = await import('../src/assignments.js');

const t = () => new Date().toISOString();
let tid;
before(() => {
  openDb(); repo.ensureTeacher?.();
  tid = getDb().prepare('SELECT id FROM teachers LIMIT 1').get().id;
  getDb().prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES ('g5', ?, 'Проверка Заданий', 5, ?, ?)").run(tid, t(), t());
  getDb().prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES ('g0', ?, 'Без Класса', 0, ?, ?)").run(tid, t(), t());
});

test('safeAuto: берём только то, что автопроверка не ошибётся засчитать', () => {
  assert.equal(safeAuto('ж_знь', 'жизнь'), true);
  assert.equal(safeAuto('стореть / стареть', 'стареть'), true);
  assert.equal(safeAuto('Верно ли? Язык — средство общения.', 'да'), true);
  assert.equal(safeAuto('в_сна', 'весна (вёсны)'), false, 'ключ с пояснением');
  assert.equal(safeAuto('зел_ный', 'зелёный'), false, 'буква ё');
  assert.equal(safeAuto('звонит', 'звонИт'), false, 'ударение: регистр важен');
  assert.equal(safeAuto('се_мя', 'сеьмя'), true, 'структурно допустимо — такую ошибку ловит только просмотр ключа');
  assert.equal(safeAuto('в_да', 'лес'), false, 'ключ не совпадает с заданием по началу и концу');
  assert.equal(safeAuto('пал_цы', 'ь'), true, 'ответ — одна буква');
  assert.equal(safeAuto('в_да', ''), false);
});

test('персональный подбор: уровень, ключ, автопроверка и тело задания', () => {
  const r = personalVariant('g5', { topicName: 'безударные гласные', n: 6, seed: 7 });
  assert.ok(r.count >= 3 && r.count <= 6);
  assert.equal(r.items.length, r.count);
  assert.equal(r.key.length, r.count);
  assert.ok(r.items.every((x, i) => x.num === i + 1 && r.key[i].num === i + 1));
  assert.ok(['weak', 'mid', 'strong'].includes(r.profile.key));
  assert.equal(r.assignment.questions.length, r.count);
  assert.ok(r.assignment.questions.every((q) => q.answerKey && safeAuto(q.prompt.split('\n').at(-1), q.answerKey)));
  assert.ok(r.caveats.some((c) => c.includes('Просмотрите ключ')), 'просьба просмотреть ключ есть');
  const again = personalVariant('g5', { topicName: 'безударные гласные', n: 6, seed: 7 });
  assert.equal(again.count, r.count);
  assert.deepEqual(again.assignment.questions.map((q) => q.prompt), r.assignment.questions.map((q) => q.prompt), 'тот же seed — тот же набор');
});

test('созданное из подбора задание — черновик с автопроверяемыми вопросами и без повторов при следующем подборе', () => {
  const r = personalVariant('g5', { topicName: 'безударные гласные', n: 6, seed: 11 });
  const a = createAssignment(tid, r.assignment);
  assert.equal(a.status, 'draft', 'ученик не видит, пока вы не опубликуете');
  assert.equal(getAssignment(tid, a.id).questions.length, r.count);
  const next = personalVariant('g5', { topicName: 'безударные гласные', n: 6, seed: 11 });
  const gave = new Set(r.assignment.questions.map((q) => q.prompt.split('\n').at(-1)));
  assert.ok(next.assignment.questions.every((q) => !gave.has(q.prompt.split('\n').at(-1))), 'уже выданное не повторяется');
  assert.ok(next.caveats.some((c) => c.includes('уже получал')), 'сказано, что повторы исключены');
});

test('честные отказы: нет класса, нет темы', () => {
  assert.throws(() => personalVariant('g0', { topicName: 'безударные' }), /класс/);
  assert.throws(() => personalVariant('g5', { topicName: 'ъъъ щщщ ццц' }), /тем/);
  assert.throws(() => personalVariant('нет-такого', {}), /не найден/);
});

test('без studentId остаётся прежний общий вариант', () => {
  const v = variantFor({ grade: 5, topic: 6, n: 5, seed: 1 });
  assert.equal(v.grade, 5);
  assert.ok(v.items.length >= 3);
  assert.equal(v.assignment, undefined);
});

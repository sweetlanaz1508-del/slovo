import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from '../src/index.js';
import { isEmptyAnswer } from '../src/assessment.js';
import { work1, work2, miscs, clone } from './helpers.js';

const ctx = { miscs };
const T = (id) => [...work1.tasks, ...work2.tasks].find((t) => t.id === id);
const check = (id, ans, mut) => { const t = clone(T(id)); if (mut) mut(t); return checkAnswer(t, ans, ctx); };

test('single_choice: верный / неверный с заблуждением / неверный без / неизвестный вариант', () => {
  assert.equal(check('t1', 'a').correct, true);
  const w = check('t1', 'b');
  assert.equal(w.correct, false);
  assert.equal(w.errorTags[0].misconceptionId, 'm_by_ear');
  assert.equal(w.errorTags[0].kind, 'rule_misapplied');
  assert.equal(check('t1', 'c').errorTags[0].kind, 'unclassified');
  assert.equal(check('t1', 'zzz').valid, false);
  assert.equal(check('t1', 42).errorTags[0].kind, 'invalid_format');
});

test('пустые ответы: все типы дают omission, а не ошибку', () => {
  for (const [id, empty] of [['t1', ''], ['t3', []], ['t4', '   '], ['t6', null], ['t7', {}], ['t7', { l1: '', l2: null }], ['t9', undefined], ['t11', '\n']]) {
    const r = check(id, empty);
    assert.equal(r.answered, false, id);
    assert.equal(r.score, 0);
    assert.equal(r.errorTags[0].kind, 'omission');
  }
  assert.equal(isEmptyAnswer(0), false); // число 0 — это ответ
});

test('multi_choice: полный, частичный, штраф за лишнее, нижняя граница 0', () => {
  assert.equal(check('t3', ['a', 'b', 'd', 'e']).correct, true);
  const part = check('t3', ['a', 'b']);
  assert.equal(part.score, 0.5); assert.equal(part.correct, false);
  const extra = check('t3', ['a', 'b', 'd', 'e', 'c']);
  assert.equal(extra.correct, false); assert.equal(extra.score, 0.75);
  assert.equal(check('t3', ['c']).score, 0);
  assert.equal(check('t3', ['a', 'a', 'b', 'd', 'e']).correct, true); // дубликаты не мешают
  assert.equal(check('t3', 'a').valid, false);
});

test('short_text: нормализация (регистр, ё/е, пунктуация, пробелы)', () => {
  assert.equal(check('t4', '  ВОДЫ! ').correct, true);
  assert.equal(check('t10', 'с водой').correct, true);
  assert.equal(check('t10', 'С ВОДОЙ.').correct, true);
  const yo = check('u3', 'Зелёная'); assert.equal(yo.correct, true);
  assert.equal(check('u3', 'зеленая').correct, true); // ё = е
});

test('short_text: известное заблуждение, неоднозначный ответ с неверным словом, описка по slipDistance', () => {
  assert.equal(check('t4', 'вода').errorTags[0].misconceptionId, 'm_same_word');
  assert.equal(check('t10', 'С вадой').errorTags[0].misconceptionId, 'm_by_ear');
  // в режиме contains верное слово + заблуждение вместе — не засчитывается
  assert.equal(check('t10', 'вадой или водой').correct, false);
  // slip: u4 допускает расстояние 1 → «лесса» близко к «леса», но не засчитывается
  const slip = check('u4', 'лесса');
  assert.equal(slip.correct, false);
  assert.equal(slip.errorTags[0].kind, 'slip'); assert.equal(slip.errorTags[0].hypothesis, true);
  assert.equal(slip.errorTags[0].misconceptionId, undefined);
  // без slipDistance та же близость — просто неклассифицированная ошибка
  assert.equal(check('t4', 'водыы').errorTags[0].kind, 'unclassified');
  assert.equal(check('t4', 7).valid, false);
});

test('numeric: запятая, пробелы, строка-мусор, граница допуска (abs и rel)', () => {
  assert.equal(check('t6', '2').correct, true);
  assert.equal(check('t6', 2).correct, true);
  assert.equal(check('t6', ' 2,0 ').correct, true);
  assert.equal(check('t6', '3').correct, false);
  assert.equal(check('t6', 'два').valid, false);
  assert.equal(check('t6', NaN).valid, false);
  assert.equal(check('t6', Infinity).valid, false);
  const abs = (a) => check('t6', a, (t) => { t.correct = 10; t.tolerance = 0.5; });
  assert.equal(abs(10.5).correct, true);   // ровно на границе
  assert.equal(abs(9.5).correct, true);
  assert.equal(abs(10.51).correct, false);
  const rel = (a) => check('t6', a, (t) => { t.correct = 200; t.tolerance = 0.05; t.toleranceType = 'rel'; });
  assert.equal(rel(210).correct, true);
  assert.equal(rel(210.1).correct, false);
  const frac = check('t6', 0.3, (t) => { t.correct = 0.1 + 0.2; });  // плавающая точка
  assert.equal(frac.correct, true);
  const kw = check('t6', 5, (t) => { t.knownWrong = [{ value: 5, misconceptionId: 'm_by_ear' }]; });
  assert.equal(kw.errorTags[0].misconceptionId, 'm_by_ear');
});

test('matching: полное, частичное, неизвестный id', () => {
  assert.equal(check('t7', { l1: 'r3', l2: 'r2', l3: 'r1' }).correct, true);
  const p = check('t7', { l1: 'r3', l2: 'r4', l3: 'r1' });
  assert.equal(p.score, 0.667); assert.equal(p.correct, false);
  assert.equal(check('t7', { l1: 'r3' }).completeness, 0.333);
  assert.equal(check('t7', { l9: 'r1' }).valid, false);
  assert.equal(check('t7', { l1: 'r99' }).valid, false);
});

test('classification и sequence', () => {
  assert.equal(check('t8', { i1: 'c1', i2: 'c2', i3: 'c1', i4: 'c2' }).correct, true);
  assert.equal(check('t8', { i1: 'c2', i2: 'c2', i3: 'c1', i4: 'c2' }).score, 0.75);
  assert.equal(check('t9', ['s1', 's2', 's3', 's4']).correct, true);
  assert.equal(check('t9', ['s1', 's3', 's2', 's4']).score, 0.5);
  assert.equal(check('t9', ['s1', 's2']).completeness, 0.5);
  assert.equal(check('t9', ['s1', 's1']).valid, false);
  assert.equal(check('t9', ['s1', 'zz']).valid, false);
});

test('explanation: полное совпадение — не provisional; частичное и нулевое — на проверку (перифраз)', () => {
  const full = check('t11', 'Есть слово травы, там ударная гласная');
  assert.equal(full.correct, true); assert.equal(full.provisional, false);
  const part = check('t11', 'Потому что ударение падает на другой слог');   // нет проверочного слова
  assert.equal(part.provisional, true); assert.equal(part.score, 0.5);
  assert.deepEqual(part.criteriaMissed, ['c1']);
  const zero = check('t11', 'Так принято в правилах');
  assert.equal(zero.provisional, true); assert.equal(zero.score, 0);
  assert.deepEqual(zero.errorTags, []); // без классификации ошибок для неподтверждённых
});

test('extended: всегда provisional, даже при полном совпадении', () => {
  const r = check('t12', 'Нахожу безударную гласную, подбираю проверочное слово, где она под ударением.');
  assert.equal(r.score, 1); assert.equal(r.provisional, true);
});

test('вход не изменяется проверкой (чистота функции)', () => {
  const t = clone(T('t3')); const snap = JSON.stringify(t);
  const a = ['a', 'b']; const asnap = JSON.stringify(a);
  checkAnswer(t, a, ctx);
  assert.equal(JSON.stringify(t), snap); assert.equal(JSON.stringify(a), asnap);
});

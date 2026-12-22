import test from 'node:test';
import assert from 'node:assert/strict';
import { smallTalk } from '../src/dialog.js';

const task = { topic: 'Безударные гласные', text: 'пр_красный день', instr: 'Вставь пропущенную букву.' };

test('учитель не повторяет только что сказанную реплику', () => {
  const first = smallTalk('это сложно', { task }).reply;
  const second = smallTalk('это сложно', { task, recent: [first] }).reply;
  assert.notEqual(first, second);
});
test('новые реакции отвечают вопросом по теме и не раскрывают ответ', () => {
  for (const say of ['можно подсказку', 'это сложно', 'ой', 'не поняла вопрос', 'я не хочу']) {
    const r = smallTalk(say, { task });
    assert.ok(r, say);
    assert.match(r.reply, /\?/);
    assert.ok(!/пр[еи]красн|\{ВОПРОС\}/.test(r.reply.replace(/пр_красный/g, '')), say);
  }
});
test('ответ, написанный в чат, направляет в строку ответа', () => {
  assert.match(smallTalk('я вставил е', { task }).reply, /строк/);
});

import { nextQuestion, questionFor } from '../src/socratic.js';
import { families } from '../src/socratic.js';
import { lintText } from '../src/scripts.js';

test('лестница наводящих вопросов: каждая ступень вопрос, ответ не раскрыт', () => {
  const withLadder = families().filter((f) => f.ladder);
  assert.ok(withLadder.length >= 16);
  for (const f of withLadder) {
    assert.ok(f.ladder.length >= 4, f.id);
    for (const st of f.ladder) { assert.match(st, /\?/, `${f.id}: ${st}`); assert.deepEqual(lintText(st), [], `${f.id}: ${st}`); }
  }
});
test('в разговоре учитель идёт по ступеням и не задаёт одну и ту же дважды', () => {
  const ctx = { instr: 'Вставь пропущенную безударную гласную.', topic: 'Безударные гласные' };
  const a = nextQuestion(ctx, []);
  const b = nextQuestion(ctx, [a]);
  const c = nextQuestion(ctx, [a, b]);
  assert.equal(new Set([a, b, c]).size, 3);
});
test('после ошибки: сначала «что видишь», на второй попытке способ проверки', () => {
  const ctx = { instr: 'Вставь пропущенную безударную гласную.', topic: 'Безударные гласные' };
  const q0 = questionFor('letter', 0, '', ctx); const q1 = questionFor('letter', 1, '', ctx);
  assert.notEqual(q0, q1); assert.match(q1, /родственное|ударени/);
});

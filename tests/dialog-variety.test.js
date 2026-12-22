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

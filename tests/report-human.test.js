import test from 'node:test';
import assert from 'node:assert/strict';
import { humanMessage } from '../src/reports.js';

test('письмо родителю: человеческим языком, без цифр и процентов', () => {
  const t = humanMessage({ name: 'Маша', topics: ['Безударные гласные'], strong: ['Корень слова'], shaky: ['-тся и -ться'], focus: ['Падежные окончания'] });
  assert.match(t, /Что уже получается уверенно: Корень слова/);
  assert.match(t, /плавает/);
  assert.match(t, /-тся и -ться/);
  assert.ok(!/\d/.test(t) && !t.includes('%'));
});
test('нет данных: пустой текст, ничего не выдумываем', () => {
  assert.equal(humanMessage({ name: 'Маша' }), '');
});

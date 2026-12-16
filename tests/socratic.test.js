import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, questionFor, ERROR_KINDS } from '../src/socratic.js';
test('вид ошибки определяется по ответу', () => {
  assert.equal(diagnose('здоровье', ''), 'empty');
  assert.equal(diagnose('Здоровье.', 'здоровье'), 'form');
  assert.equal(diagnose('по-моему', 'по моему'), 'spacing');
  assert.equal(diagnose('вода', 'вада'), 'letter');
  assert.equal(diagnose('в лесу пели птицы', 'пели птицы'), 'count');
  assert.equal(diagnose('вода', 'огонь'), 'other');
});
test('вопрос никогда не содержит ответа', () => {
  for (const k of ERROR_KINDS) for (const l of [0, 1, 2, 5]) {
    const q = questionFor(k, l); assert.ok(q.endsWith('?') || q.endsWith('.'));
    assert.ok(!/правильн|ответ:|надо писать|нужно писать/i.test(q));
  }
  assert.notEqual(questionFor('letter', 0), questionFor('letter', 1));
});

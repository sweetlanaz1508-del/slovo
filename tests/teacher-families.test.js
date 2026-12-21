import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/socratic.js';

test('основные семьи вопросов не вытесняются запасными', () => {
  assert.equal(classify({ kind: 'Расставь знаки препинания', instr: '', tags: '', topic: '' }).id, 'znaki');
  assert.equal(classify({ kind: 'Верно или неверно', instr: '', tags: 'тся ться', topic: '' }).id, 'tsya');
});
test('запасные семьи подходят там, где основных нет', () => {
  assert.equal(classify({ kind: 'Алфавит', instr: '', tags: '', topic: '' }).id, 'alfavit');
  assert.equal(classify({ kind: 'Устный ответ', instr: '', tags: '', topic: '' }).id, 'obshchenie');
});

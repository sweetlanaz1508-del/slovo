import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewDraft } from '../src/reviewHelper.js';

const ans = (key, answer, ok, pts = 1) => ({ answerKey: key, answer, autoCorrect: ok, points: ok ? pts : 0, maxPoints: pts, prompt: 'x' });

test('нет ключей: черновика нет, проверяет преподаватель', () => {
  const d = reviewDraft({ answers: [{ answerKey: '', answer: 'текст', autoCorrect: null }], maxScore: 5 });
  assert.equal(d.hasDraft, false);
});
test('часть ответов неверна: оценка, номера и вопросы без ключей', () => {
  const d = reviewDraft({ maxScore: 10, answers: [ans('семья', 'семья', true), ans('подъезд', 'подезд', false), ans('объявление', 'объявление', true), ans('ёлка', 'елка', false)] });
  assert.equal(d.hasDraft, true);
  assert.equal(d.right, 2); assert.equal(d.total, 4); assert.equal(d.score, 5);
  assert.match(d.comment, /2 из 4/); assert.match(d.comment, /2, 4/);
  assert.ok(!d.comment.includes('подъезд') && !d.comment.includes('ёлка'));
  assert.equal(d.items.find((x) => x.n === 4).maybeRight, true);
  assert.equal(d.items.find((x) => x.n === 2).kind, 'letter');
});
test('всё верно: похвала, оценка максимальная', () => {
  const d = reviewDraft({ maxScore: 5, answers: [ans('а', 'а', true), ans('б', 'б', true)] });
  assert.equal(d.score, 5); assert.match(d.comment, /Все 2/);
});
test('текстовая часть: помощник предупреждает', () => {
  const d = reviewDraft({ text: 'сочинение', answers: [ans('да', 'да', true)] });
  assert.match(d.note, /сама/);
});

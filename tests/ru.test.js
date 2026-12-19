import test from 'node:test';
import assert from 'node:assert/strict';
import { stem, concept, sameStem } from '../src/ru.js';
import { assessExplanation } from '../src/explain.js';

test('основа слова: формы одного слова сходятся', () => {
  for (const g of [['приближение', 'приближения', 'приближением'], ['действие', 'действия', 'действием'], ['безударная', 'безударной', 'безударную'], ['проверяет', 'проверять', 'проверяю']]) {
    assert.equal(new Set(g.map(stem)).size, 1, g.join());
  }
  assert.notEqual(stem('корень'), stem('окончание'));
});
test('допуск одной опечатки и школьные понятия', () => {
  assert.ok(sameStem(stem('приставка'), stem('присавка')) || sameStem('приставк', 'присавк'));
  assert.equal(concept('родственное'), concept('проверочное'));
  assert.equal(concept('вместе'), concept('слитно'));
  assert.notEqual(concept('слитно'), concept('раздельно'));
});
test('ребёнок говорит по-своему: понятия засчитываются', () => {
  const rules = [{ title: 'Проверка безударной гласной', text: 'Безударную гласную в корне проверяют ударением: подбирают проверочное однокоренное слово.' }];
  const r = assessExplanation('Надо подобрать родственное слово чтобы гласная была под ударением', rules);
  assert.ok(['good', 'partial'].includes(r.level), r.level); assert.ok(r.matched.length >= 2, r.matched.join());
  assert.equal(assessExplanation('Надо подобрать родственное слово и найти безударную гласную в карне', rules).matched.length >= 2, true);
});

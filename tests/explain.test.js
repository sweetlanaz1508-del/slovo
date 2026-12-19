import test from 'node:test';
import assert from 'node:assert/strict';
import { assessExplanation } from '../src/explain.js';
import { lintText } from '../src/scripts.js';

const rules = [{ title: 'Приставки пре- и при-', text: 'Приставка при- обозначает приближение, присоединение, неполноту действия (приехать, пришить, приоткрыть). Приставка пре- близка по значению к «очень» или к приставке пере-.' }];
test('понятия правила в словах ребёнка: хорошо, частично, мимо, коротко', () => {
  const good = assessExplanation('Приставка при- значит приближение или неполноту действия', rules);
  assert.equal(good.level, 'good'); assert.match(good.reply, /Хорошее объяснение/);
  const part = assessExplanation('Тут надо смотреть на приближение', rules);
  assert.equal(part.level, 'partial'); assert.match(part.reply, /приближение/);
  assert.equal(assessExplanation('Я просто так выбрал, не знаю почему', rules).level, 'off');
  assert.equal(assessExplanation('не знаю', rules).level, 'short');
});
test('ответы не раскрывают правило и проходят проверку текстов', () => {
  for (const t of ['Приставка при- значит приближение или неполноту действия', 'Тут надо смотреть на приближение', 'Я просто так выбрал, не знаю почему', 'да']) {
    const r = assessExplanation(t, rules).reply; assert.deepEqual(lintText(r), [], r);
    assert.doesNotMatch(r, /неполнот|присоединени/.test(t) ? /^$/ : /неполнот|присоединени/);
  }
});
test('без правил в базе: нейтральный ответ', () => {
  assert.equal(assessExplanation('Выбор зависит от значения слова', []).level, 'unknown');
});

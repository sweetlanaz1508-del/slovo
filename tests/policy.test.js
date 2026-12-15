import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAY_REVEAL_BEFORE_ANSWER, STYLES, chooseStyle, recordOutcome, contextKey, questionLevel, fatigueSignal, MIN_TRIALS_BEFORE_EXPLOIT } from '../src/policy.js';

test('сначала пробуются все стили, потом выбирается лучший по данным', () => {
  let stats = {}; const key = contextKey(6, 'rule_forgotten');
  const seen = new Set();
  for (let i = 0; i < STYLES.length * MIN_TRIALS_BEFORE_EXPLOIT; i += 1) {
    const s = chooseStyle(stats, key); seen.add(s);
    stats = recordOutcome(stats, key, s, s === 'contrast' ? i % 5 !== 0 : i % 5 === 0); // contrast работает лучше
  }
  assert.equal(seen.size, STYLES.length);
  assert.equal(chooseStyle(stats, key), 'contrast');
});

test('выбор только из одобренных стилей; чужое значение игнорируется', () => {
  assert.equal(chooseStyle({}, 'x', ['steps']), 'steps');
  assert.equal(chooseStyle({}, 'x', ['магия']), STYLES[0]);
  const st = recordOutcome({}, 'x', 'магия', true);
  assert.deepEqual(st, {});
});

test('контекст не содержит личных данных: только возрастная группа и тип ошибки', () => {
  assert.equal(contextKey(10, 'inattention'), '9-11:inattention');
  assert.equal(contextKey(3), '3-4:unclassified');
});

test('лестница вопросов ограничена 0..2, подсказок нет', () => {
  assert.deepEqual([0, 1, 2, 3, 7, -1].map(questionLevel), [0, 1, 2, 2, 2, 0]);
});

test('до ответа ребёнка ничего не раскрывается', () => { assert.equal(MAY_REVEAL_BEFORE_ANSWER, false); });

test('усталость: заметное ухудшение после хорошей серии', () => {
  const good = Array.from({ length: 4 }, () => ({ correct: true, seconds: 10 }));
  const bad = Array.from({ length: 4 }, () => ({ correct: false, seconds: 25 }));
  assert.equal(fatigueSignal([...bad, ...good]), true);
  assert.equal(fatigueSignal([...good, ...good]), false);
  assert.equal(fatigueSignal(good), false);
});

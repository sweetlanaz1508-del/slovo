import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, chooseStyle, recordOutcome, contextKey, helpLevel, fatigueSignal, MIN_TRIALS_BEFORE_EXPLOIT } from '../src/policy.js';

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

test('лестница помощи ограничена 0..3', () => {
  assert.deepEqual([0, 1, 2, 3, 7, -1].map(helpLevel), [0, 1, 2, 3, 3, 0]);
});

test('усталость: заметное ухудшение после хорошей серии', () => {
  const good = Array.from({ length: 4 }, () => ({ correct: true, seconds: 10 }));
  const bad = Array.from({ length: 4 }, () => ({ correct: false, seconds: 25 }));
  assert.equal(fatigueSignal([...bad, ...good]), true);
  assert.equal(fatigueSignal([...good, ...good]), false);
  assert.equal(fatigueSignal(good), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autoScore, areaStatus, inputKind, maxOf, STATUS, partsOf, statementsOf } from '../lib/score.js';
const bank = JSON.parse(readFileSync(new URL('../content/ru-4-5.json', import.meta.url), 'utf8'));
const by = id => bank.items.find(i => i.id === id);

test('в базовой части нет заданий без автопроверки', () => { assert.ok(bank.items.filter(i => i.tier === 'base').every(i => i.autoCheck)); assert.ok(bank.spec.every(s => s.auto >= 3), 'в каждой области не меньше 3 автозаданий'); });
test('требования школ ссылаются на существующие задания', () => { const reg = JSON.parse(readFileSync(new URL('../content/schools.json', import.meta.url), 'utf8')); for (const sc of reg.schools) for (const q of sc.requirements) for (const id of q.items) assert.ok(bank.items.some(i => i.id === id), id); });
test('верные ответы дают максимум по всем автоматическим заданиям', () => {
  for (const i of bank.items.filter(x => x.autoCheck)) {
    const k = i.key; const kind = inputKind(i);
    const ans = { v: kind === 'line' ? k : k };
    const r = autoScore(i, ans);
    assert.equal(r.score, r.max, i.id);
  }
});
test('неверный и пустой ответ', () => {
  assert.equal(autoScore(by('RU45-A-01'), { v: 'А' }).score, 0);
  assert.equal(autoScore(by('RU45-A-01'), null).score, 0);
  assert.equal(autoScore(by('RU45-A-01'), { skip: true }).skipped, true);
});
test('частичный зачёт: порядок и пропуски', () => {
  assert.deepEqual(autoScore(by('RU45-A-02'), { v: ['3', '4', '2', '1'] }), { score: 2, max: 4 });
  assert.deepEqual(autoScore(by('RU45-C-01'), { v: ['е', 'а', 'и', 'о'] }), { score: 3, max: 4 });
});
test('multi штрафует за лишнее', () => {
  assert.equal(autoScore(by('RU45-C-03'), { v: ['А', 'В', 'Г'] }).score, 3);
  assert.equal(autoScore(by('RU45-C-03'), { v: ['А', 'Б', 'В', 'Г'] }).score, 2);
});
test('регистр и ё не важны, предложение с запятыми', () => {
  assert.equal(autoScore(by('RU45-E-04'), { v: 'в корзине лежали яблоки,груши и сливы' }).score, 1);
  assert.equal(autoScore(by('RU45-E-04'), { v: 'В корзине лежали яблоки груши и сливы.' }).score, 0);
});
test('разбор частей и утверждений', () => {
  assert.equal(partsOf(by('RU45-C-02')).length, 4);
  assert.equal(partsOf(by('RU45-E-02')).length, 3);
  assert.equal(statementsOf(by('RU45-E-05')).length, 4);
  assert.equal(maxOf(by('RU45-F-03')), 7);
});
test('статусы области', () => {
  const r = (s, m, h) => ({ score: s, max: m, help: h });
  assert.equal(areaStatus([r(1,1,'С'), r(1,1,'С'), r(1,1,'У')]), STATUS.indep);
  assert.equal(areaStatus([r(1,1,'С'), r(1,1,'П'), r(1,1,'С')]), STATUS.support);
  assert.equal(areaStatus([r(1,1,'С'), r(0,1,'С'), r(1,1,'С')]), STATUS.unstable);
  const nine = Array.from({ length: 10 }, (_, i) => r(i < 2 ? 0 : 1, 1, 'С'));
  assert.equal(areaStatus(nine), STATUS.unstable, 'высокая доля, но два пробела');
  assert.equal(areaStatus(Array.from({ length: 10 }, (_, i) => r(i < 1 ? 0 : 1, 1, 'С'))), STATUS.indep);
  assert.equal(areaStatus([r(0,1,'Н'), r(0,1,'С'), r(1,1,'С')]), STATUS.notShown);
  assert.equal(areaStatus([r(1,1,'С'), r(1,1,'С'), r(1,1,'?')]), STATUS.noData);
  assert.equal(areaStatus([r(0,1,'?'), r(0,1,'?')]), STATUS.notChecked);
});

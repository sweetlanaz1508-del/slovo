import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE11_POETRY_MODULE, REQUIRED_FIELDS, validateGrade11PoetryModule } from '../src/grade11PoetryModule.js';

test('модуль содержит все 20 методических полей', () => {
  const result = validateGrade11PoetryModule();
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.requiredFieldCount, 20);
  assert.equal(REQUIRED_FIELDS.length, 20);
});

test('диагностика различает распознавание, применение и перенос', () => {
  const stages = new Set(GRADE11_POETRY_MODULE.fields.entryDiagnostics.map(x => x.stage));
  assert.ok(stages.has('recognition'));
  assert.ok(stages.has('application'));
  assert.ok(stages.has('transfer'));
});

test('модуль не превращает авторские критерии в норматив ФРП', () => {
  assert.ok(GRADE11_POETRY_MODULE.fields.independentUse.includes('не норматив ФРП'));
  assert.deepEqual(GRADE11_POETRY_MODULE.normativeBasis.resultCodes, ['8','9','11','12']);
});

test('новый ID остаётся предложенным до сверки общего реестра', () => {
  assert.match(GRADE11_POETRY_MODULE.id, /^PROPOSED\./);
  assert.equal(GRADE11_POETRY_MODULE.status, 'DRAFT_IN_REVIEW');
});

test('валидатор обнаруживает неполный модуль', () => {
  const broken = structuredClone(GRADE11_POETRY_MODULE);
  broken.fields.transfer = '';
  const result = validateGrade11PoetryModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes('transfer')));
});

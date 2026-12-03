import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade10OrthographyModule as module,
  validateGrade10OrthographyModule
} from '../src/grade10OrthographyModule.js';

const validation = validateGrade10OrthographyModule();

test('module targets grade 10 basic-level Russian language and remains a draft', () => {
  assert.equal(module.manifest.grade, 10);
  assert.equal(module.manifest.subject, 'russian_language');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  assert.match(module.manifest.moduleId, /^PROPOSED\./);
});

test('all 20 methodological fields are present exactly once', () => {
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((x) => x.number), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(module.module.fields.every((x) => x.name.trim() && x.content.trim()));
});

test('the eight thematic planning items preserve the 14-hour total', () => {
  assert.deepEqual(module.manifest.thematicPlanCodes, ['7.1','7.2','7.3','7.4','7.5','7.6','7.7','7.8']);
  assert.equal(module.normativeBasis.thematicPlanning.length, 8);
  assert.equal(module.normativeBasis.thematicPlanning.reduce((s, x) => s + x.hours, 0), 14);
  assert.equal(validation.planHours, 14);
});

test('subject-result codes remain distinct from thematic and content codes', () => {
  assert.deepEqual(module.manifest.subjectResultCodes, ['2.6.1','2.6.2','2.6.3']);
  assert.equal(module.normativeBasis.subjectResults.length, 3);
  assert.equal(module.normativeBasis.contentElements.length, 11);
  assert.deepEqual(module.manifest.contentElementCodes, Array.from({ length: 11 }, (_, i) => `2.6.${i + 1}`));
  assert.match(module.normativeBasis.boundary, /separate official layers/);
});

test('every diagnostic has its own evidence and explicit normative traceability', () => {
  assert.equal(module.diagnostics.length, 6);
  assert.ok(module.diagnostics.every((x) => x.id && x.action && x.evidence && x.resultCodes.length && x.contentCodes.length));
});

test('orthography diagnostics cover all content elements', () => {
  const mapped = new Set(module.diagnostics.flatMap((x) => x.contentCodes));
  for (const code of module.manifest.contentElementCodes) assert.ok(mapped.has(code), `missing ${code}`);
});

test('diagnostics cover dictionary use and editing of an unfamiliar text', () => {
  const d6 = module.diagnostics.find((x) => x.id.endsWith('.06'));
  assert.ok(d6.action.includes('словар'));
  assert.ok(d6.evidence.includes('Версия до/после'));
  assert.equal(d6.resultCodes.includes('2.6.3'), true);
});

test('dictionary protocol points to AcademOS and does not replace rule analysis', () => {
  assert.equal(module.dictionaryProtocol.resource.url, 'https://orfo.ruslang.ru/');
  assert.ok(module.dictionaryProtocol.resource.use.includes('не заменяет правило'));
  assert.ok(module.dictionaryProtocol.rules.length >= 4);
});

test('six assessment dimensions are reported independently', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  assert.match(module.assessment.threshold, /No normative percentage/);
});

test('no full literary or proprietary reference text is embedded', () => {
  assert.match(module.manifest.copyrightPolicy, /No copyrighted textbook passages/);
  assert.equal(module.dictionaryProtocol.resource.url, 'https://orfo.ruslang.ru/');
});

test('validator accepts the complete module', () => {
  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.equal(validation.fieldCount, 20);
  assert.equal(validation.diagnosticCount, 6);
});

test('validator rejects a wrong annual hour total', () => {
  const bad = structuredClone(module);
  bad.manifest.hours = 13;
  assert.equal(validateGrade10OrthographyModule(bad).valid, false);
});

test('validator rejects collapsed or missing code layers', () => {
  const bad = structuredClone(module);
  bad.normativeBasis.subjectResults.pop();
  assert.equal(validateGrade10OrthographyModule(bad).valid, false);
});

test('validator rejects premature completion status', () => {
  const bad = structuredClone(module);
  bad.manifest.status = 'VERIFIED';
  assert.equal(validateGrade10OrthographyModule(bad).valid, false);
});

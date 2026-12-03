import test from 'node:test';
import assert from 'node:assert/strict';
import module, { GRADE11_PROSE_MODULE, validateGrade11ProseModule } from '../src/grade11ProseModule.js';

test('exports the Grade 11 prose module with stable proposed ID', () => {
  assert.equal(module, GRADE11_PROSE_MODULE);
  assert.equal(module.id, 'PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS');
  assert.equal(module.grade, 11);
  assert.equal(module.subject, 'literature');
});

test('contains all twenty required methodological sections in order', () => {
  assert.equal(module.sections.length, 20);
  assert.deepEqual(module.sections.map((section) => section.number), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(module.sections.every((section) => section.title && section.content));
});

test('contains five differentiated diagnostic actions', () => {
  assert.equal(module.diagnostics.length, 5);
  assert.equal(new Set(module.diagnostics.map((item) => item.id)).size, 5);
  assert.ok(module.diagnostics.every((item) => item.evidence.length > 0));
});

test('does not invent normative codes or hours', () => {
  assert.equal(module.normativeTraceability, 'PENDING_LINE_BY_LINE_VERIFICATION');
  assert.equal(module.normativeSource.exactResultCodes, null);
  assert.equal(module.normativeSource.exactContentCodes, null);
  assert.equal(module.hours, null);
});

test('keeps task length and evidence thresholds explicitly authorial', () => {
  assert.equal(module.authorialDesign.diagnosticWordCount, '220–300 слов');
  assert.equal(module.authorialDesign.minimumTextEvidence, 3);
  assert.match(module.sections[5].content, /авторская настройка SLOVO/);
});

test('validator accepts the authored module', () => {
  assert.deepEqual(validateGrade11ProseModule(), { valid: true, errors: [] });
});

test('validator rejects unverified normative-code claims', () => {
  const invalid = { ...module, normativeSource: { ...module.normativeSource, exactResultCodes: ['11.1'] } };
  assert.equal(validateGrade11ProseModule(invalid).valid, false);
});

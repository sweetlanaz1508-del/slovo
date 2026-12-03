import test from 'node:test';
import assert from 'node:assert/strict';
import module, { GRADE11_DRAMA_MODULE, validateGrade11DramaModule } from '../src/grade11DramaModule.js';

test('exports Grade 11 basic-level drama module with proposed ID', () => {
  assert.equal(module, GRADE11_DRAMA_MODULE);
  assert.equal(module.id, 'PROPOSED.LIT11.DRAMA.INTERPRETATION');
  assert.equal(module.grade, 11);
  assert.equal(module.level, 'basic');
});

test('contains all twenty required methodological sections', () => {
  assert.equal(module.sections.length, 20);
  assert.deepEqual(module.sections.map(x => x.number), Array.from({length:20},(_,i)=>i+1));
  assert.ok(module.sections.every(x => x.title && x.content));
});

test('contains five differentiated diagnostic actions', () => {
  assert.equal(module.diagnostics.length, 5);
  assert.equal(new Set(module.diagnostics.map(x=>x.id)).size, 5);
  assert.ok(module.diagnostics.every(x=>x.evidence.length >= 3));
});

test('tracks the correct normative content element, hour allocation and lesson', () => {
  assert.equal(module.normativeSource.contentElement.code, '3.3');
  assert.equal(module.normativeSource.thematicPlan.hours, 1);
  assert.equal(module.normativeSource.thematicPlan.lesson, 91);
  assert.equal(module.plannedHours, 1);
});

test('uses choice-based authorship rather than making example plays mandatory', () => {
  assert.match(module.normativeSource.note, /Произведение выбирается/);
  assert.equal(module.normativeSource.exampleAuthorsAndWorks.length, 2);
});

test('distinguishes authorial diagnostics from normative requirements', () => {
  assert.equal(module.authorialDesign.diagnosticWordCount, '160–220 слов');
  assert.match(module.authorialDesign.note, /не норматив/);
});

test('validator accepts the authored module', () => {
  assert.deepEqual(validateGrade11DramaModule(), { valid: true, errors: [] });
});

test('validator rejects incorrect hours and content code', () => {
  const invalid = { ...module, plannedHours: 2, normativeSource: { ...module.normativeSource, contentElement: { ...module.normativeSource.contentElement, code: '3.2' } } };
  assert.equal(validateGrade11DramaModule(invalid).valid, false);
});

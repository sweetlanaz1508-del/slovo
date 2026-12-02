import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11FadeyevYoungGuardModule as module,
  validateGrade11FadeyevYoungGuardModule,
  REQUIRED_FADEEV_METHODIC_FIELDS
} from '../src/grade11FadeyevYoungGuardModule.js';

const validation = validateGrade11FadeyevYoungGuardModule();

test('module contains all 20 mandatory methodic fields', () => {
  assert.equal(REQUIRED_FADEEV_METHODIC_FIELDS.length, 20);
  assert.equal(validation.checks.filledMethodicFields, 20);
  assert.deepEqual(validation.missingFields, []);
});

test('module is bound to grade 11 and normative content element 2.14', () => {
  assert.equal(module.grade, 11);
  assert.equal(module.contentElementCode, '2.14');
  assert.equal(module.normative.contentElement.code, '2.14');
  assert.equal(module.normative.thematicPlanning.code, '2.14');
});

test('module respects the two-hour federal thematic plan', () => {
  assert.equal(module.normative.thematicPlanning.hours, 2);
  assert.deepEqual(module.normative.thematicPlanning.lessonNumbers, [62, 63]);
  assert.equal(module.normative.plannedLessonRoute.length, 2);
});

test('module includes the five required focus areas from the thematic plan', () => {
  const required = module.normative.thematicPlanning.requiredFocus.join(' ');
  for (const phrase of ['история создания', 'Жизненная правда', 'Система образов', 'Героизм и мужество']) {
    assert.match(required, new RegExp(phrase, 'i'));
  }
});

test('entry diagnostics include at least five independently observable actions', () => {
  assert.ok(module.fields.entryDiagnostics.length >= 5);
  assert.ok(module.fields.entryDiagnostics.every((item) => item.id && item.action && item.evidence));
});

test('source dossier records 1946 and revised 1951 editions', () => {
  assert.ok(module.sourceDossier.firstEditionRecords.some((item) => item.year === 1946));
  assert.equal(module.sourceDossier.revisedEdition.year, 1951);
  assert.match(module.sourceDossier.revisedEdition.description, /дополненное и переработанное/i);
});

test('module does not infer exact textual changes from catalogue metadata', () => {
  assert.ok(module.sourceDossier.comparisonGuardrails.some((item) => item.includes('Не перечислять точные отличия')));
  assert.match(module.fields.teacherNotes.join(' '), /не описывают конкретную разницу текста/i);
});

test('archive letter metadata is treated as a source with provenance and limitations', () => {
  assert.equal(module.sourceDossier.archivalDocument.date, '1947-01-19');
  assert.match(module.sourceDossier.archivalDocument.archive, /РГАСПИ/);
  assert.match(module.sourceDossier.archivalDocument.limitation, /не подтверждают каждое утверждение/);
});

test('optional edition comparison is not treated as a mandatory federal requirement', () => {
  assert.match(module.fields.teacherNotes.join(' '), /не требование ФРП/i);
  assert.match(module.normative.normativeBoundary, /авторские решения SLOVO/);
});

test('the 250-word requirement is not incorrectly applied to short entry diagnostics', () => {
  assert.equal(module.normative.result12WritingMinimumWords, 250);
  assert.equal(module.normative.writingMinimumAppliesToShortEntryDiagnostics, false);
});

test('new skills remain proposed and existing universal skill IDs are preserved', () => {
  assert.ok(module.fields.skills.includes('LIT.COMPREHENSION.RETRIEVE'));
  assert.ok(module.fields.skills.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.fields.skills.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.fields.skills.includes('META.SOURCE.CORROBORATE'));
  assert.ok(module.fields.skills.some((id) => id.startsWith('PROPOSED.')));
});

test('validator accepts current draft', () => {
  assert.equal(validation.valid, true, validation.errors.join('; '));
});

test('validator rejects unsupported claims that the module is final', () => {
  const invalid = structuredClone(module);
  invalid.status = 'COMPLETE';
  assert.equal(validateGrade11FadeyevYoungGuardModule(invalid).valid, false);
});

test('validator rejects a changed hour count or content code', () => {
  const wrongHours = structuredClone(module);
  wrongHours.normative.thematicPlanning.hours = 3;
  assert.equal(validateGrade11FadeyevYoungGuardModule(wrongHours).valid, false);
  const wrongCode = structuredClone(module);
  wrongCode.contentElementCode = '2.13';
  assert.equal(validateGrade11FadeyevYoungGuardModule(wrongCode).valid, false);
});

test('validator rejects missing source boundaries for the 1951 edition', () => {
  const invalid = structuredClone(module);
  invalid.sourceDossier.comparisonGuardrails = [];
  assert.equal(validateGrade11FadeyevYoungGuardModule(invalid).valid, false);
});

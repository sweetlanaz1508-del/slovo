import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11BogomolovMomentOfTruthModule as module,
  REQUIRED_BOGOMOLOV_METHODIC_FIELDS,
  validateGrade11BogomolovMomentOfTruthModule
} from '../src/grade11BogomolovMomentOfTruthModule.js';

const validation = validateGrade11BogomolovMomentOfTruthModule();

test('module passes structural validation', () => {
  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.deepEqual(validation.missingFields, []);
});

test('all 20 mandatory SLOVO methodic fields are present', () => {
  assert.equal(REQUIRED_BOGOMOLOV_METHODIC_FIELDS.length, 20);
  assert.equal(validation.checks.filledMethodicFields, 20);
  for (const field of REQUIRED_BOGOMOLOV_METHODIC_FIELDS) assert.ok(module.fields[field]);
});

test('module is scoped to grade 11 and remains a draft under review', () => {
  assert.equal(module.grade, 11);
  assert.equal(module.status, 'DRAFT_IN_REVIEW');
  assert.match(module.id, /^PROPOSED\./);
});

test('content element 2.15 is kept distinct from adjacent elements', () => {
  assert.equal(module.contentElementCode, '2.15');
  assert.equal(module.normative.contentElement.code, '2.15');
  assert.equal(module.normative.thematicPlanning.code, '2.15');
});

test('the federal thematic plan allocates exactly one hour', () => {
  assert.equal(module.normative.thematicPlanning.hours, 1);
  assert.deepEqual(module.normative.thematicPlanning.lessonNumbers, [64]);
});

test('the authored lesson route totals 45 minutes', () => {
  const route = module.normative.thematicPlanning.plannedLessonRoute;
  assert.equal(route.length, 6);
  assert.equal(route.reduce((sum, stage) => sum + stage.minutes, 0), 45);
});

test('entry diagnostics cover task, evidence, document form and source limits', () => {
  assert.equal(module.fields.entryDiagnostics.length, 6);
  const ids = module.fields.entryDiagnostics.map((item) => item.id);
  assert.ok(ids.includes('D1_DOCUMENT_STATUS'));
  assert.ok(ids.includes('D4_DOCUMENT_FUNCTION'));
  assert.ok(ids.includes('D6_SOURCE_LIMIT'));
});

test('embedded operational papers are not treated as independently authenticated archives', () => {
  assert.ok(module.sourceDossier.sourceRules.some((rule) => rule.includes('часть художественной композиции')));
  assert.ok(module.sourceDossier.sourceRules.some((rule) => rule.includes('Не выводить подлинность конкретного документа')));
  assert.ok(module.fields.teacherNotes.some((note) => note.includes('не является автоматически внешним историческим источником')));
});

test('the novel remains identified as a work of fiction using documentary forms', () => {
  assert.match(module.sourceDossier.firstPublication.limitation, /не удостоверяет подлинность каждого документа/);
  assert.ok(module.sourceDossier.sourceRules.some((rule) => rule.includes('художественное произведение')));
});

test('publication history records the 1974 journal publication carefully', () => {
  assert.equal(module.sourceDossier.firstPublication.year, 1974);
  assert.deepEqual(module.sourceDossier.firstPublication.issues, [10, 11, 12]);
  assert.equal(module.sourceDossier.firstPublication.certainty, 'SECONDARY_RESEARCH_DESCRIPTION');
});

test('RSL record points to the verified 1975 second-edition catalogue entry', () => {
  assert.equal(module.sourceDossier.editionRecord.year, 1975);
  assert.equal(module.sourceDossier.editionRecord.publisher, 'Молодая гвардия');
  assert.equal(module.sourceDossier.editionRecord.url, 'https://search.rsl.ru/ru/record/01006910559');
  assert.equal(module.sourceDossier.editionRecord.certainty, 'BIBLIOGRAPHIC_RECORD');
});

test('the curated author-archive publication is identified with provenance limitations', () => {
  assert.equal(module.sourceDossier.authorArchive.certainty, 'POSTHUMOUSLY_CURATED_AUTHOR_ARCHIVE_PUBLICATION');
  assert.match(module.sourceDossier.authorArchive.limitation, /архивному делу/);
  assert.match(module.sourceDossier.authorArchive.description, /Р\. Глушко/);
});

test('the 250-word subject-result requirement is not applied to short entry diagnostics', () => {
  assert.equal(module.normative.result12WritingMinimumWords, 250);
  assert.equal(module.normative.writingMinimumAppliesToShortEntryDiagnostics, false);
});

test('teacher guidance preserves the one-hour limit and intellectual-property boundary', () => {
  assert.ok(module.fields.teacherNotes.some((note) => note.includes('один час')));
  assert.ok(module.fields.teacherNotes.some((note) => note.includes('большие фрагменты романа')));
});

test('module provides differentiated source-check and document-form algorithms', () => {
  assert.ok(module.fields.actionAlgorithm.documentForm.length >= 4);
  assert.ok(module.fields.actionAlgorithm.sourceCheck.length >= 4);
  assert.ok(module.fields.individualRoute.support);
  assert.ok(module.fields.individualRoute.advanced);
});

test('validator rejects a second normative hour', () => {
  const invalid = structuredClone(module);
  invalid.normative.thematicPlanning.hours = 2;
  assert.equal(validateGrade11BogomolovMomentOfTruthModule(invalid).valid, false);
});

test('validator rejects a lesson route exceeding one lesson', () => {
  const invalid = structuredClone(module);
  invalid.normative.thematicPlanning.plannedLessonRoute[0].minutes = 10;
  assert.equal(validateGrade11BogomolovMomentOfTruthModule(invalid).valid, false);
});

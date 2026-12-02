import test from 'node:test';
import assert from 'node:assert/strict';
import module, { GRADE11_GORKY_NORMATIVE_TRACE, GRADE11_GORKY_MODULE_ID, validateGrade11GorkyStoryDramaModule } from '../src/grade11GorkyStoryDramaModule.js';

test('exports grade 11 basic-level Gorky module with a proposed ID', () => {
  assert.equal(module.id, GRADE11_GORKY_MODULE_ID);
  assert.ok(module.id.startsWith('PROPOSED.'));
  assert.equal(module.grade, 11);
  assert.equal(module.subject, 'literature');
});

test('traces thematic-plan and codifier element 1.3 separately', () => {
  assert.equal(GRADE11_GORKY_NORMATIVE_TRACE.thematicPlan.code, '1.3');
  assert.equal(GRADE11_GORKY_NORMATIVE_TRACE.thematicPlan.hours, 5);
  assert.equal(GRADE11_GORKY_NORMATIVE_TRACE.contentElement.code, '1.3');
  assert.equal(GRADE11_GORKY_NORMATIVE_TRACE.contentElement.printedPage, 123);
  assert.equal(GRADE11_GORKY_NORMATIVE_TRACE.thematicPlan.printedPage, 56);
});

test('preserves one-story choice and mandatory play without making examples compulsory', () => {
  assert.equal(module.selectedStory.selectionRequired, true);
  assert.equal(module.selectedStory.examplesAreClosedList, false);
  assert.equal(module.selectedStory.examples.length, 3);
  assert.equal(module.requiredPlay.title, '«На дне»');
});

test('contains all twenty methodic fields in order', () => {
  assert.equal(module.fields.length, 20);
  assert.deepEqual(module.fields.map((field) => field.number), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(module.fields.every((field) => field.name && field.content));
});

test('contains five differentiated diagnostics with unique IDs and evidence', () => {
  assert.equal(module.diagnostics.length, 5);
  assert.equal(new Set(module.diagnostics.map((item) => item.id)).size, 5);
  assert.ok(module.diagnostics.every((item) => item.evidence.length >= 3));
});

test('five thematic hours are not inflated by speech-development and reserve lesson entries', () => {
  assert.equal(module.lessonPlan.coreLessons.length, 5);
  assert.equal(module.lessonPlan.coreLessons.reduce((sum, item) => sum + item.hoursCountedInThematicPlan, 0), 5);
  assert.equal(module.lessonPlan.linkedCrossSectionLessons.length, 2);
  assert.equal(module.lessonPlan.linkedCrossSectionLessons.reduce((sum, item) => sum + item.hoursCountedInThematicPlan, 0), 0);
});

test('preserves Gorky lesson-plan numbers 5 to 11 and distinguishes linked blocks', () => {
  assert.deepEqual(GRADE11_GORKY_NORMATIVE_TRACE.lessonPlan.listedLessons, [5, 6, 7, 8, 9, 10, 11]);
  assert.equal(module.lessonPlan.linkedCrossSectionLessons[0].block, 'Развитие речи');
  assert.equal(module.lessonPlan.linkedCrossSectionLessons[1].block, 'Резерв');
});

test('three-truths diagnostic requires evidence and permits alternative interpretations', () => {
  const item = module.diagnostics.find((diagnostic) => diagnostic.stage === 'three_truths');
  assert.ok(item.evidence.includes('alternative_reading'));
  assert.match(item.prompt, /альтернативную трактовку/);
});

test('does not embed protected source texts', () => {
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete protected/);
  assert.equal(module.requiredPlay.fullText, undefined);
});

test('validator accepts the module', () => {
  assert.deepEqual(validateGrade11GorkyStoryDramaModule(), { valid: true, errors: [] });
});

test('validator rejects a false hour count', () => {
  const invalid = { ...module, manifest: { ...module.manifest, durationHours: 6 } };
  assert.equal(validateGrade11GorkyStoryDramaModule(invalid).valid, false);
});

test('validator rejects making example stories compulsory', () => {
  const invalid = { ...module, selectedStory: { ...module.selectedStory, examplesAreClosedList: true } };
  assert.equal(validateGrade11GorkyStoryDramaModule(invalid).valid, false);
});

test('validator rejects counting cross-section lessons as extra thematic hours', () => {
  const invalid = structuredClone(module);
  invalid.lessonPlan.linkedCrossSectionLessons[0].hoursCountedInThematicPlan = 1;
  assert.equal(validateGrade11GorkyStoryDramaModule(invalid).valid, false);
});

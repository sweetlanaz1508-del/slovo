import test from 'node:test';
import assert from 'node:assert/strict';
import patch from '../data/registration-patch.json' with { type: 'json' };
import { validateWartimeProseRegistrationPatch as validate } from '../src/validateRegistrationPatch.js';

test('registration patch validates base, dependencies, module and totals', () => {
  const result = validate(patch);
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('2.13 is registered after 2.10, 2.11 and 2.12 deltas in order', () => {
  assert.deepEqual(patch.requiredPriorPatches.map((x) => x.contentCode), ['2.10', '2.11', '2.12']);
});

test('thematic-plan minimum of three writers is preserved despite the two-writer codifier', () => {
  assert.equal(patch.module.sourceConflict.thematicPlanMinimumWriters, 3);
  assert.equal(patch.module.sourceConflict.codifierMinimumWriters, 2);
  assert.equal(patch.module.minimumDistinctWriters, 3);
});

test('pilot includes three different writers and remains an open route', () => {
  assert.equal(new Set(patch.module.pilotWorks.map((x) => x.author)).size, 3);
  assert.equal(patch.module.examplesAreClosedList, false);
});

test('lessons 59–61 make exactly three thematic hours', () => {
  assert.deepEqual(patch.module.coreLessonNumbers, [59, 60, 61]);
  assert.equal(patch.module.coreDurationMinutes, 180);
});

test('full reading is expected before lessons and excerpts do not replace it', () => {
  assert.equal(patch.module.completePriorReadingExpected, true);
  assert.equal(patch.module.classroomExcerptsReplaceFullReading, false);
});

test('patch does not invent page/excerpt minimums or universalize lieutenant prose', () => {
  assert.equal(patch.module.numericPageOrExcerptMinimum, null);
  assert.equal(patch.module.lieutenantProseIsUniversalLabel, false);
});

test('post-patch counts reconcile to 19 drafts, zero completed and 15 unregistered', () => {
  assert.equal(patch.expectedTotalsAfterPatchSequence.registeredDraftContentSpecificModules, 19);
  assert.equal(patch.expectedTotalsAfterPatchSequence.completedContentSpecificModules, 0);
  assert.equal(patch.expectedTotalsAfterPatchSequence.unregisteredContentSpecificModules, 15);
  assert.equal(patch.expectedTotalsAfterPatchSequence.annualHours, 102);
});

test('delta cannot promote the module to verified, approved or integrated', () => {
  for (const status of ['VERIFIED', 'APPROVED', 'INTEGRATED']) {
    const invalid = structuredClone(patch);
    invalid.approvalStatus = status;
    assert.equal(validate(invalid).valid, false);
  }
});

test('validator rejects a two-author implementation even though the codifier says two', () => {
  const invalid = structuredClone(patch);
  invalid.module.minimumDistinctWriters = 2;
  assert.equal(validate(invalid).valid, false);
});

test('validator rejects cross-section hour inflation', () => {
  const invalid = structuredClone(patch);
  invalid.module.coreLessonNumbers.push(62);
  assert.equal(validate(invalid).valid, false);
});

test('all Dropbox provenance fields are present', () => {
  assert.match(patch.module.fileId, /^id:/);
  assert.match(patch.module.dropboxContentHash, /^[a-f0-9]{64}$/);
  assert.ok(patch.module.size > 0);
});

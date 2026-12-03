import test from 'node:test';
import assert from 'node:assert/strict';
import patch from '../data/registration-patch.json' with { type: 'json' };
import { validateTvardovskyRegistrationPatch } from '../src/validateRegistrationPatch.js';

test('registration patch validates its base, prior deltas, module and annual totals', () => {
  const result = validateTvardovskyRegistrationPatch(patch);
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('Tvardovsky is the eighteenth registered draft; none are complete', () => {
  assert.equal(patch.expectedTotalsAfterPatchSequence.registeredDraftContentSpecificModules, 18);
  assert.equal(patch.expectedTotalsAfterPatchSequence.completedContentSpecificModules, 0);
  assert.equal(patch.expectedTotalsAfterPatchSequence.unregisteredContentSpecificModules, 16);
});

test('normative minimum is at least three poems and examples are open', () => {
  assert.equal(patch.module.minimumPoems, 3);
  assert.equal(patch.module.selectionRule, 'AT_LEAST_THREE_POEMS');
  assert.equal(patch.module.examplesAreClosedList, false);
  assert.ok(patch.module.poemOptions.some((title) => /другие стихотворения/.test(title)));
});

test('all selected poems are not required to be memorized', () => {
  assert.equal(patch.module.allPoemsMustBeMemorized, false);
});

test('lessons 56–58 make up exactly three hours', () => {
  assert.deepEqual(patch.module.coreLessonNumbers, [56,57,58]);
  assert.equal(patch.module.coreDurationMinutes, 180);
  assert.equal(patch.module.hours, 3);
});

test('the cycle «Памяти матери» is not automatically counted as four independent poems', () => {
  assert.match(patch.module.cycleCountingRule, /text-by-text verification/);
});

test('Bulgakov and Platonov deltas must precede Tvardovsky', () => {
  assert.deepEqual(patch.requiredPriorPatches.map((item) => item.contentCode), ['2.10','2.11']);
});

test('patch remains a delta and does not promote approval status', () => {
  assert.equal(patch.patchKind, 'REGISTRATION_DELTA_NOT_FULL_INDEX_REBUILD');
  assert.equal(patch.approvalStatus, 'NOT_VERIFIED_NOT_APPROVED_NOT_INTEGRATED');
});

test('validator rejects a fictional requirement to memorize every selected poem', () => {
  const invalid = structuredClone(patch);
  invalid.module.allPoemsMustBeMemorized = true;
  assert.equal(validateTvardovskyRegistrationPatch(invalid).valid, false);
});

test('validator rejects a closed example list or an exact-three requirement', () => {
  const closed = structuredClone(patch);
  closed.module.examplesAreClosedList = true;
  assert.equal(validateTvardovskyRegistrationPatch(closed).valid, false);
  const exact = structuredClone(patch);
  exact.module.selectionRule = 'EXACTLY_THREE_POEMS';
  assert.equal(validateTvardovskyRegistrationPatch(exact).valid, false);
});

test('validator rejects an incorrect hour balance or lesson list', () => {
  const badHours = structuredClone(patch);
  badHours.module.hours = 4;
  assert.equal(validateTvardovskyRegistrationPatch(badHours).valid, false);
  const badLessons = structuredClone(patch);
  badLessons.module.coreLessonNumbers = [56,57];
  assert.equal(validateTvardovskyRegistrationPatch(badLessons).valid, false);
});

test('validator rejects false approval or integration', () => {
  const invalid = structuredClone(patch);
  invalid.approvalStatus = 'APPROVED';
  assert.equal(validateTvardovskyRegistrationPatch(invalid).valid, false);
});

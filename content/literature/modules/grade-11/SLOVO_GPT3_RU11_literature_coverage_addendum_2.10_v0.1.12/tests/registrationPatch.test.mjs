import test from 'node:test';
import assert from 'node:assert/strict';
import patch from '../data/registration-patch.json' with { type: 'json' };
import { validateBulgakovRegistrationPatch } from '../src/validateRegistrationPatch.js';

test('registration patch validates its base, module and annual totals', () => {
  const result = validateBulgakovRegistrationPatch(patch);
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('Bulgakov module is the 16th registered draft, with zero completed modules', () => {
  assert.equal(patch.expectedTotalsAfterPatch.registeredDraftContentSpecificModules, 16);
  assert.equal(patch.expectedTotalsAfterPatch.completedContentSpecificModules, 0);
  assert.equal(patch.expectedTotalsAfterPatch.unregisteredContentSpecificModules, 18);
});

test('the selection is one novel only', () => {
  assert.equal(patch.module.selectionRule, 'ONE_NOVEL_ONLY');
  assert.equal(patch.module.bothNovelsRequired, false);
  assert.equal(patch.module.novelOptions.length, 2);
});

test('lesson 53 is excluded from four thematic hours', () => {
  assert.deepEqual(patch.module.coreLessonNumbers, [49, 50, 51, 52]);
  assert.equal(patch.module.relatedSpeechLesson.lesson, 53);
  assert.equal(patch.module.relatedSpeechLesson.countedInThematicHours, false);
});

test('patch cannot promote the module to approved or integrated', () => {
  const invalid = structuredClone(patch);
  invalid.approvalStatus = 'APPROVED';
  assert.equal(validateBulgakovRegistrationPatch(invalid).valid, false);
});

test('patch rejects a fictional requirement to study both novels', () => {
  const invalid = structuredClone(patch);
  invalid.module.bothNovelsRequired = true;
  assert.equal(validateBulgakovRegistrationPatch(invalid).valid, false);
});

test('patch rejects lesson 53 being counted as an extra thematic hour', () => {
  const invalid = structuredClone(patch);
  invalid.module.relatedSpeechLesson.countedInThematicHours = true;
  assert.equal(validateBulgakovRegistrationPatch(invalid).valid, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import patch from '../data/registration-patch.json' with { type: 'json' };
import { validatePlatonovRegistrationPatch } from '../src/validateRegistrationPatch.js';

test('registration patch validates base index, predecessor patch, module and totals', () => {
  const result = validatePlatonovRegistrationPatch(patch);
  assert.equal(result.valid, true, result.errors.join('; '));
});

test('Platonov is the 17th registered draft and no package is complete', () => {
  assert.equal(patch.expectedTotalsAfterPatch.registeredDraftContentSpecificModules, 17);
  assert.equal(patch.expectedTotalsAfterPatch.completedContentSpecificModules, 0);
  assert.equal(patch.expectedTotalsAfterPatch.unregisteredContentSpecificModules, 17);
});

test('one work only is required and options remain open', () => {
  assert.equal(patch.module.selectionRule, 'ONE_WORK_ONLY');
  assert.equal(patch.module.requiredWorkCount, 1);
  assert.equal(patch.module.bothNamedWorksRequired, false);
  assert.equal(patch.module.examplesAreClosedList, false);
  assert.ok(patch.module.workOptions.length >= 3);
});

test('no fictional page or chapter minimum is added', () => {
  assert.equal(patch.module.numericPageOrChapterMinimum, null);
});

test('lessons 54–55 are the two core hours', () => {
  assert.deepEqual(patch.module.coreLessonNumbers, [54, 55]);
  assert.equal(patch.module.coreMinutes, 120);
  assert.equal(patch.module.hours, 2);
});

test('the addendum follows the Bulgakov 2.10 patch and preserves annual totals', () => {
  assert.equal(patch.requiresPriorPatch.patchId, 'GPT3.LIT11.COVERAGE.2.10.BULGAKOV');
  assert.equal(patch.expectedTotalsAfterPatch.contentElements, 34);
  assert.equal(patch.expectedTotalsAfterPatch.annualHours, 102);
  assert.equal(patch.expectedTotalsAfterPatch.plannedContentHours + patch.expectedTotalsAfterPatch.crossSectionHours, 102);
});

test('registration delta cannot promote the package to approved or integrated', () => {
  const invalid = structuredClone(patch);
  invalid.approvalStatus = 'APPROVED';
  assert.equal(validatePlatonovRegistrationPatch(invalid).valid, false);
});

test('patch rejects a requirement to study all three example works', () => {
  const invalid = structuredClone(patch);
  invalid.module.requiredWorkCount = 3;
  assert.equal(validatePlatonovRegistrationPatch(invalid).valid, false);
});

test('patch rejects a closed list of Platonov works', () => {
  const invalid = structuredClone(patch);
  invalid.module.examplesAreClosedList = true;
  assert.equal(validatePlatonovRegistrationPatch(invalid).valid, false);
});

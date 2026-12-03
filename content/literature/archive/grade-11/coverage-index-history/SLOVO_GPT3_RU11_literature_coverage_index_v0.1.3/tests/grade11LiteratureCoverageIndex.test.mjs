import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGrade11LiteratureCoverageReport,
  validateGrade11LiteratureCoverageReport,
  grade11SkillModuleRegistry
} from '../src/grade11LiteratureCoverageIndex.js';

const report = buildGrade11LiteratureCoverageReport();

test('integrated coverage report passes both source-module validators', () => {
  assert.equal(report.validation.valid, true);
  assert.equal(validateGrade11LiteratureCoverageReport(report).valid, true);
});

test('retains all 34 normative content elements once', () => {
  assert.equal(report.content.length, 34);
  assert.equal(new Set(report.content.map((row) => row.contentCode)).size, 34);
});

test('keeps annual planning at 102 hours and content section hours at 83', () => {
  assert.equal(report.totals.plannedContentHours, 83);
  assert.equal(report.totals.crossSectionHours, 19);
  assert.equal(report.totals.annualHours, 102);
});

test('does not mark a draft or generic skill module complete', () => {
  assert.ok(report.totals.genericSkillSupportedElements > 0);
  assert.equal(report.totals.registeredDraftContentSpecificModules, 2);
  assert.equal(report.totals.completedContentSpecificModules, 0);
  assert.equal(report.totals.unregisteredContentSpecificModules, 32);
  assert.equal(report.totals.requiredContentSpecificModules, 34);
  assert.equal(report.content.filter((row) => row.contentSpecificModule.status === 'REGISTERED_DRAFT_IN_REVIEW').length, 2);
});

test('links modern prose, poetry and drama to their generic skill modules only', () => {
  for (const code of ['3.1', '3.2', '3.3']) {
    const row = report.content.find((item) => item.contentCode === code);
    assert.ok(row.availableGenericSkillModules.length > 0);
    assert.equal(row.contentSpecificModule.status, 'REQUIRED_NOT_YET_REGISTERED');
  }
});

test('links the peoples-literature and foreign-literature skill routes', () => {
  const people = report.content.find((row) => row.contentCode === '4');
  assert.ok(people.availableGenericSkillModules.includes(grade11SkillModuleRegistry.peoplesLiterature.id));
  for (const code of ['5.1', '5.2', '5.3']) {
    const row = report.content.find((item) => item.contentCode === code);
    assert.ok(row.availableGenericSkillModules.includes(grade11SkillModuleRegistry.foreignLiterature.id));
  }
});

test('links the implemented historical-memory module without claiming content-specific coverage', () => {
  const war = report.content.find((row) => row.contentCode === '2.13');
  assert.ok(war.availableGenericSkillModules.includes(grade11SkillModuleRegistry.historicalMemory.id));
  assert.equal(grade11SkillModuleRegistry.historicalMemory.status, 'AVAILABLE_GENERIC_SKILL');
  assert.equal(war.contentSpecificModule.status, 'REQUIRED_NOT_YET_REGISTERED');
  assert.equal(report.validation.historicalMemoryModuleValid, true);
});

test('preserves the source conflict for World War II prose', () => {
  const war = report.content.find((row) => row.contentCode === '2.13');
  assert.match(war.sourceConflict, /тематический план/);
  assert.match(war.sourceConflict, /содержание обучения/);
  assert.match(war.sourceConflict, /тематический план/);
  assert.match(war.sourceConflict, /кодификатор/);
});

test('tracks cumulative expressive reading separately from writing length', () => {
  assert.equal(report.independentRequirements.expressiveReading.minimumWorksOrFragments, 10);
  assert.equal(report.independentRequirements.writtenComposition.minimumWords, 250);
  assert.equal(report.independentRequirements.writtenComposition.appliesToShortEntryDiagnostics, false);
});

test('rejects an invalid annual hour total', () => {
  const invalid = structuredClone(report);
  invalid.totals.annualHours = 100;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});

test('rejects duplicate normative content codes', () => {
  const invalid = structuredClone(report);
  invalid.content[1].contentCode = invalid.content[0].contentCode;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});


test('registers the Fadeyev Young Guard subject module as draft for element 2.14 only', () => {
  const row = report.content.find((item) => item.contentCode === '2.14');
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.id, 'PROPOSED.LIT11.FADEEV.YOUNG_GUARD');
  assert.equal(row.contentSpecificModule.sourcePackage, 'SLOVO_GPT3_RU11_fadeyev_young_guard_module_v0.1.0.zip');
  assert.equal(report.validation.fadeyevYoungGuardModuleValid, true);
});

test('does not mark the draft Fadeyev module complete', () => {
  const invalid = structuredClone(report);
  invalid.content.find((item) => item.contentCode === '2.14').contentSpecificModule.status = 'COMPLETE';
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});


test('registers Bogomolov moment-of-truth module as draft for content element 2.15', () => {
  const row = report.content.find((item) => item.contentCode === '2.15');
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.id, 'PROPOSED.LIT11.BOGOMOLOV.MOMENT_OF_TRUTH');
  assert.equal(row.contentSpecificModule.sourcePackage, 'SLOVO_GPT3_RU11_bogomolov_moment_of_truth_module_v0.1.0.zip');
  assert.equal(report.validation.bogomolovMomentOfTruthModuleValid, true);
});

test('does not mark the Bogomolov draft module complete', () => {
  const invalid = structuredClone(report);
  invalid.content.find((row) => row.contentCode === '2.15').contentSpecificModule.status = 'COMPLETE';
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});

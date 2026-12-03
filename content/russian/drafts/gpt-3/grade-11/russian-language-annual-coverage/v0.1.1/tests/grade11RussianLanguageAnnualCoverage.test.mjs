import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11RussianLanguageAnnualCoverage as audit,
  buildGrade11RussianLanguageAnnualCoverage,
  validateGrade11RussianLanguageAnnualCoverage
} from '../src/grade11RussianLanguageAnnualCoverage.js';

const report = buildGrade11RussianLanguageAnnualCoverage();

test('annual plan balances exactly to 68 hours', () => {
  assert.equal(report.plannedHours, 68);
  assert.equal(report.annualHours, 68);
  assert.equal(report.hourBalanceValid, true);
  assert.equal(validateGrade11RussianLanguageAnnualCoverage().valid, true);
});

test('keeps six annual areas distinct', () => {
  assert.equal(report.areaCount, 6);
  assert.equal(new Set(audit.annualAreas.map((area) => area.key)).size, 6);
});

test('identifies four draft modules without claiming integration', () => {
  assert.deepEqual(report.registeredDraftAreas, ['languageEcology', 'syntax', 'punctuation', 'functionalStylistics']);
  assert.equal(report.packagedDraftHours, 57);
  assert.equal(report.unpackagedHours, 11);
  assert.deepEqual(report.missingPackages.map((area) => area.key), ['revision', 'finalControl']);
  const ecology = audit.annualAreas.find((area) => area.key === 'languageEcology');
  assert.deepEqual(ecology.thematicPlanCodes, ['1.1']);
  assert.deepEqual(ecology.subjectResultCodes, ['1.1', '1.2']);
  assert.deepEqual(ecology.contentElementCodes, ['1.1', '1.2']);
});

test('keeps subject results and content elements in separate layers', () => {
  assert.deepEqual(audit.codeLayers.subjectResults.syntax, ['2.1.1', '2.1.2', '2.1.3', '2.1.4']);
  assert.equal(audit.codeLayers.contentElements.syntax.length, 10);
  assert.notEqual(audit.codeLayers.subjectResults, audit.codeLayers.contentElements);
});

test('keeps annual mastery pending human review', () => {
  assert.equal(report.courseMastery, 'PENDING_HUMAN_REVIEW_AND_CLASSROOM_PILOT');
});

test('rejects an annual hour mismatch', () => {
  const invalid = structuredClone(audit);
  invalid.annualAreas[0].hours = 3;
  assert.equal(validateGrade11RussianLanguageAnnualCoverage(invalid).valid, false);
});

test('rejects false package claims for missing annual areas', () => {
  const invalid = structuredClone(audit);
  invalid.annualAreas.find((area) => area.key === 'finalControl').package = 'not-created.zip';
  assert.equal(validateGrade11RussianLanguageAnnualCoverage(invalid).valid, false);
});

test('rejects premature approval status', () => {
  const invalid = structuredClone(audit);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validateGrade11RussianLanguageAnnualCoverage(invalid).valid, false);
});

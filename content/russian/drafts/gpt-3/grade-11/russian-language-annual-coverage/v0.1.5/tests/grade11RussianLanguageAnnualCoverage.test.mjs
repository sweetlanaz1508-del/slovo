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

test('identifies six draft modules without claiming integration', () => {
  assert.deepEqual(report.registeredDraftAreas, ['languageEcology', 'syntax', 'punctuation', 'functionalStylistics', 'revision', 'finalControl']);
  assert.equal(report.packagedDraftHours, 68);
  assert.equal(report.unpackagedHours, 0);
  assert.deepEqual(report.missingPackages.map((area) => area.key), []);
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

test('rejects registered modules without a package artifact', () => {
  const invalid = structuredClone(audit);
  invalid.annualAreas.find((area) => area.key === 'finalControl').package = null;
  assert.equal(validateGrade11RussianLanguageAnnualCoverage(invalid).valid, false);
});

test('rejects premature approval status', () => {
  const invalid = structuredClone(audit);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validateGrade11RussianLanguageAnnualCoverage(invalid).valid, false);
});

test('synchronizes package, manifest and runtime registry versions', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const root = path.resolve('');
  const packageJson = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const manifestJson = JSON.parse(await fs.readFile(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(packageJson.version, '0.1.5');
  assert.equal(manifestJson.version, packageJson.version);
  assert.equal(audit.manifest.version, packageJson.version);
});

test('all six areas have draft package artifacts and no stale missing-package notes', () => {
  assert.equal(audit.annualAreas.length, 6);
  for (const area of audit.annualAreas) {
    assert.equal(area.packageStatus, 'REGISTERED_DRAFT_IN_REVIEW');
    assert.match(area.package, /^SLOVO_GPT3_RU11_.*\.zip$/);
    assert.doesNotMatch(area.evidenceNote, /Нужен отдельный компактный модуль|Нужна спецификация комплексной итоговой работы/);
  }
});

test('final-control area carries the full annual content-element coverage separately from result codes', () => {
  const finalControl = audit.annualAreas.find((area) => area.key === 'finalControl');
  const expected = [
    '1.1', '1.2',
    ...Array.from({ length: 10 }, (_, i) => `2.1.${i + 1}`),
    ...Array.from({ length: 12 }, (_, i) => `2.2.${i + 1}`),
    ...Array.from({ length: 7 }, (_, i) => `3.${i + 1}`)
  ];
  assert.deepEqual(finalControl.contentElementCodes, expected);
  assert.deepEqual(finalControl.subjectResultCodes, [
    '1.1', '1.2', '2.1.1', '2.1.2', '2.1.3', '2.1.4',
    '2.2.1', '2.2.2', '2.2.3', '3.1', '3.2', '3.3', '3.4'
  ]);
});

test('publishes all three code layers and checksums for all six package artifacts', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const root = path.resolve('');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, '0.1.5');
  assert.equal(manifest.areas.length, 6);
  for (const area of manifest.areas) {
    assert.ok(Array.isArray(area.thematicPlanCodes));
    assert.ok(Array.isArray(area.subjectResultCodes));
    assert.ok(Array.isArray(area.contentElementCodes));
    assert.ok(area.artifactIntegrity.sizeBytes > 0);
    assert.match(area.artifactIntegrity.sha256, /^[a-f0-9]{64}$/);
  }
});


test('annual ledger points to the drafted parallel-form final-control package v0.1.1', () => {
  const finalControl = audit.annualAreas.find((area) => area.key === 'finalControl');
  assert.equal(finalControl.package, 'SLOVO_GPT3_RU11_final_control_module_v0.1.1.zip');
  assert.match(finalControl.evidenceNote, /полные тексты параллельных форм A\/B/u);
  assert.match(finalControl.evidenceNote, /экспертиз/u);
});

test('annual artifact manifest records final-control v0.1.1 and refreshed checksum', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const root = path.resolve('');
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.version, '0.1.5');
  const area = manifest.areas.find((x) => x.key === 'finalControl');
  assert.equal(area.package, 'SLOVO_GPT3_RU11_final_control_module_v0.1.1.zip');
  assert.ok(area.artifactIntegrity.sizeBytes > 0);
  assert.match(area.artifactIntegrity.sha256, /^[a-f0-9]{64}$/);
});

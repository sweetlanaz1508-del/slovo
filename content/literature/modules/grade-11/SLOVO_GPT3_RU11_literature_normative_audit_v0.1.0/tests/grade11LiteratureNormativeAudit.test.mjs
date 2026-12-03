import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11LiteratureNormativeAudit as audit,
  validateGrade11LiteratureNormativeAudit as validate
} from '../src/grade11LiteratureNormativeAudit.js';

test('all 34 11th-grade content elements are represented exactly once', () => {
  const result = validate(audit);
  assert.equal(result.checks.elementCount, 34);
  assert.deepEqual(result.checks.duplicates, []);
  assert.deepEqual(result.checks.missingCodes, []);
  assert.deepEqual(result.checks.unexpectedCodes, []);
});

test('section hours match the individual thematic elements', () => {
  const result = validate(audit);
  assert.equal(result.checks.itemHoursBySection, true);
  assert.equal(result.checks.itemHours, 83);
});

test('all additional planning blocks sum with content sections to 102 hours', () => {
  const result = validate(audit);
  assert.equal(result.checks.supplementaryHours, 19);
  assert.equal(result.checks.totalValid, true);
});

test('all 13 subject-result codes are present in order', () => {
  assert.equal(validate(audit).checks.resultsComplete, true);
});

test('official discrepancy for the minimum writers in war prose is preserved', () => {
  const item = audit.contentElements.find((row) => row.code === '2.13');
  assert.equal(item.choice.status, 'CONFLICT_IN_OFFICIAL_FRP');
  assert.match(item.choice.thematicPlan, /трёх писателей/);
  assert.match(item.choice.codifier, /двух писателей/);
});

test('thematic-plan codes and codifier codes remain separate', () => {
  assert.deepEqual(audit.contentElements.filter((x) => x.code.startsWith('5.')).map((x) => x.code), ['5.1', '5.2', '5.3']);
  assert.deepEqual(audit.plannedHours.contentSections.find((x) => x.section === '7').elements, ['5.1', '5.2', '5.3']);
});

test('poetry and translation-specific federal boundaries are represented', () => {
  const foreignPoetry = audit.contentElements.find((x) => x.code === '5.2');
  const silverAge = audit.contentElements.find((x) => x.code === '1.4');
  assert.match(foreignPoetry.choice, /двух стихотворений одного поэта/);
  assert.match(silverAge.choice, /двух стихотворений одного поэта/);
  assert.ok(audit.subjectResults.find((x) => x.code === 9).summary.includes('художественный перевод'));
});

test('validator catches a missing item', () => {
  const copy = structuredClone(audit);
  copy.contentElements = copy.contentElements.filter((x) => x.code !== '2.13');
  assert.equal(validate(copy).valid, false);
});


test('thematic-plan numbering is explicitly distinct from codifier numbering', () => {
  const byCode = Object.fromEntries(audit.contentElements.map((row) => [row.code, row.planCode]));
  assert.equal(byCode['3.2'], '4.1');
  assert.equal(byCode['3.3'], '5.1');
  assert.equal(byCode['4'], '6.1');
  assert.equal(byCode['5.1'], '7.1');
  assert.equal(byCode['5.2'], '7.2');
  assert.equal(byCode['5.3'], '7.3');
});

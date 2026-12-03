import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11HistoricalMemoryModule,
  REQUIRED_METHODIC_FIELDS,
  validateGrade11HistoricalMemoryModule
} from '../src/grade11HistoricalMemoryModule.js';

const validation = validateGrade11HistoricalMemoryModule();

test('contains all twenty mandatory methodic fields', () => {
  assert.equal(REQUIRED_METHODIC_FIELDS.length, 20);
  assert.equal(validation.checks.requiredFieldCount, 20);
  assert.deepEqual(validation.missing, []);
});

test('covers only the five intended thematic elements 2.13–2.17', () => {
  assert.deepEqual(grade11HistoricalMemoryModule.normative.thematicPlanning.elements.map((x) => x.code), ['2.13', '2.14', '2.15', '2.16', '2.17']);
  assert.equal(validation.checks.contentElementCount, 5);
  assert.equal(validation.checks.codeCoverage, true);
});

test('does not add hours beyond the nine hours in the thematic plan', () => {
  assert.equal(validation.checks.planHours, 9);
  assert.equal(validation.checks.hoursValid, true);
});

test('preserves the official three-versus-two-author discrepancy for 2.13', () => {
  const issue = grade11HistoricalMemoryModule.normative.discrepancies[0];
  assert.equal(issue.status, 'CONFLICT_ACROSS_OFFICIAL_FRP_SECTIONS');
  assert.equal(issue.contentLearningMinimumAuthors, 2);
  assert.equal(issue.thematicPlanMinimumAuthors, 3);
  assert.equal(issue.codifierMinimumAuthors, 2);
  assert.equal(issue.sources.length, 3);
  assert.equal(validation.checks.learningContentMinimumAuthors, 2);
  assert.equal(validation.checks.discrepancyValid, true);
});

test('retains the two-poet minimum for wartime poetry', () => {
  const planItem = grade11HistoricalMemoryModule.normative.thematicPlanning.elements.find((x) => x.code === '2.16');
  assert.equal(planItem.minimumAuthors, 2);
  assert.match(planItem.selection, /двух поэтов/);
});

test('provides six diagnostic actions with observable evidence', () => {
  assert.equal(grade11HistoricalMemoryModule.fields.entryDiagnostics.length, 6);
  assert.equal(validation.checks.diagnosticsValid, true);
});

test('keeps prose, poetry and drama algorithms distinct', () => {
  assert.equal(validation.checks.genreRoutesValid, true);
  const { prose, poetry, drama } = grade11HistoricalMemoryModule.fields.actionAlgorithm;
  assert.notDeepEqual(prose, poetry);
  assert.notDeepEqual(poetry, drama);
});

test('does not require students to disclose personal or family war experiences', () => {
  const notes = grade11HistoricalMemoryModule.fields.teacherNotes.join(' ');
  const correction = grade11HistoricalMemoryModule.fields.correction.join(' ');
  assert.match(notes, /Не требовать от учеников семейных историй/);
  assert.match(correction, /личного или семейного рассказа/);
});

test('validator rejects an altered hour total', () => {
  const altered = structuredClone(grade11HistoricalMemoryModule);
  altered.normative.thematicPlanning.elements[0].hours = 4;
  assert.equal(validateGrade11HistoricalMemoryModule(altered).valid, false);
});

test('validator rejects a removed normative element', () => {
  const altered = structuredClone(grade11HistoricalMemoryModule);
  altered.normative.codifier.elements = altered.normative.codifier.elements.filter((x) => x.code !== '2.17');
  assert.equal(validateGrade11HistoricalMemoryModule(altered).valid, false);
});

test('validator rejects hiding the discrepancy in 2.13', () => {
  const altered = structuredClone(grade11HistoricalMemoryModule);
  altered.normative.discrepancies[0].codifierMinimumAuthors = 3;
  assert.equal(validateGrade11HistoricalMemoryModule(altered).valid, false);
});

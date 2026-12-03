import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11RevisionModule as m, validateGrade11RevisionModule } from '../src/grade11RevisionModule.js';

test('targets grade 11 basic-level Russian language and remains draft', () => {
  assert.equal(m.grade, 11);
  assert.equal(m.level, 'basic');
  assert.equal(m.status, 'DRAFT / IN_REVIEW');
});

test('contains 20 complete methodical fields', () => {
  assert.equal(Object.keys(m.fields).length, 20);
  assert.equal(validateGrade11RevisionModule().valid, true);
});

test('balances six revision hours', () => {
  const v = validateGrade11RevisionModule();
  assert.equal(v.totalHours, 6);
  assert.equal(v.beginningHours, 2);
  assert.equal(v.endHours, 4);
});

test('keeps revision separate from five-hour final control', () => {
  assert.equal(m.boundaries.isSummativeFinalControl, false);
  assert.equal(m.boundaries.separateFinalControlHours, 5);
});

test('contains six diagnostic actions for the two stages', () => {
  assert.equal(m.diagnostics.length, 6);
  assert.deepEqual([...new Set(m.diagnostics.map(d => d.phase))].sort(), ['beginningOfYear', 'endOfYear']);
});

test('uses existing linked package names without inventing result/content codes', () => {
  assert.equal(m.linkedPackages.length, 5);
  assert.equal(m.normative.subjectResultCodes, undefined);
  assert.equal(m.normative.contentElementCodes, undefined);
});

test('validator rejects wrong hour allocation', () => {
  const bad = structuredClone(m);
  bad.sessions[0].hours = 2;
  assert.equal(validateGrade11RevisionModule(bad).valid, false);
});

test('validator rejects mixing revision with final control', () => {
  const bad = structuredClone(m);
  bad.boundaries.isSummativeFinalControl = true;
  assert.equal(validateGrade11RevisionModule(bad).valid, false);
});

test('validator rejects missing methodical field', () => {
  const bad = structuredClone(m);
  delete bad.fields['15'];
  assert.equal(validateGrade11RevisionModule(bad).valid, false);
});

test('validator rejects premature approval', () => {
  const bad = structuredClone(m);
  bad.status = 'APPROVED';
  assert.equal(validateGrade11RevisionModule(bad).valid, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11FinalControlModule as m, validateGrade11FinalControlModule } from '../src/grade11FinalControlModule.js';

test('targets grade 11 basic-level Russian language and remains draft', () => {
  assert.equal(m.grade, 11);
  assert.equal(m.level, 'basic');
  assert.equal(m.status, 'DRAFT / IN_REVIEW');
});

test('contains 20 complete methodical fields', () => {
  assert.equal(Object.keys(m.fields).length, 20);
  assert.equal(validateGrade11FinalControlModule().valid, true);
});

test('balances five distinct one-hour assessment sessions', () => {
  assert.equal(m.sessions.length, 5);
  assert.equal(m.sessions.reduce((s, x) => s + x.hours, 0), 5);
});

test('maps every school subject result to one or more evidence tasks', () => {
  assert.equal(m.resultBlueprint.length, 13);
  assert.ok(m.resultBlueprint.every(x => x.evidence.length > 0));
});

test('keeps school codifier results distinct from content elements', () => {
  assert.deepEqual(m.normative.subjectResultCodes.slice(0, 2), ['1.1', '1.2']);
  assert.equal(new Set(m.normative.contentElementCodes).size, m.normative.contentElementCodes.length);
  assert.ok(!m.normative.subjectResultCodes.includes('2.1.10'));
});

test('includes the 150-word requirement only for the relevant essay/genre task', () => {
  assert.match(m.evidenceTasks.find(x => x.id === 'E5').expectedEvidence, /150 слов/);
  assert.equal(m.hours, 5);
});

test('keeps parallel forms at blueprint-only status', () => {
  assert.equal(m.forms.A.status, 'BLUEPRINT_ONLY');
  assert.equal(m.forms.B.status, 'BLUEPRINT_ONLY');
});

test('does not invent a federal cut score or scoring scale', () => {
  assert.equal(m.boundaries.cutScoreInvented, false);
  assert.equal(m.boundaries.federalScoringScaleInvented, false);
});

test('keeps final control distinct from six-hour revision', () => {
  assert.equal(m.boundaries.distinctFromRevisionHours, 6);
  assert.equal(m.boundaries.finalControlHours, 5);
});

test('validator rejects a four-hour plan', () => {
  const bad = structuredClone(m);
  bad.sessions[0].hours = 0;
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});

test('validator rejects a missing result-evidence link', () => {
  const bad = structuredClone(m);
  bad.resultBlueprint[0].evidence = [];
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});

test('validator rejects premature approval', () => {
  const bad = structuredClone(m);
  bad.status = 'APPROVED';
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});

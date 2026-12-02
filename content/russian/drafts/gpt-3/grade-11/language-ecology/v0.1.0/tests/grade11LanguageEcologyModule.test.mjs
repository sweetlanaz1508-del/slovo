import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11LanguageEcologyModule as m, validateGrade11LanguageEcologyModule } from '../src/grade11LanguageEcologyModule.js';

test('matches grade 11 basic FWP ecology and speech-culture module', () => {
  assert.equal(m.grade, 11);
  assert.equal(m.level, 'basic');
  assert.equal(m.hours, 2);
  assert.equal(m.normative.thematicPlan[0].code, '1.1');
});

test('separates thematic code, subject-result codes and content-element codes', () => {
  assert.deepEqual(m.normative.thematicPlan.map(x => x.code), ['1.1']);
  assert.deepEqual(m.normative.subjectResultCodes, ['1.1', '1.2']);
  assert.deepEqual(m.normative.contentElementCodes, ['1.1', '1.2']);
});

test('contains 20 complete methodical fields', () => {
  assert.equal(Object.keys(m.fields).length, 20);
  assert.equal(validateGrade11LanguageEcologyModule().valid, true);
});

test('has six diagnostics mapped only to applicable normative layers', () => {
  assert.equal(m.diagnostics.length, 6);
  assert.ok(m.diagnostics.every(d => d.resultCodes.length && d.contentElementCodes.length));
});

test('contains six independent rubric dimensions', () => {
  assert.equal(m.rubric.length, 6);
  assert.equal(new Set(m.rubric.map(x => x.dimension)).size, 6);
});

test('two sessions account for exactly two academic hours', () => {
  assert.equal(m.lessonPlan.reduce((s, x) => s + x.minutes, 0), 90);
  assert.equal(validateGrade11LanguageEcologyModule().valid, true);
});

test('avoids language shaming and blanket bans on loans/dialects', () => {
  assert.equal(m.safeguards.noSpeakerShaming, true);
  assert.equal(m.safeguards.noBlanketForeignWordBan, true);
  assert.equal(m.safeguards.noDialectStigma, true);
  assert.equal(m.safeguards.personalSpeechSamplesRequired, false);
});

test('validator rejects mistaken thematic-plan code 1.2', () => {
  const bad = structuredClone(m);
  bad.normative.thematicPlan[0].code = '1.2';
  assert.equal(validateGrade11LanguageEcologyModule(bad).valid, false);
});

test('validator rejects a shortened methodical field set', () => {
  const bad = structuredClone(m);
  delete bad.fields['20'];
  assert.equal(validateGrade11LanguageEcologyModule(bad).valid, false);
});

test('validator rejects premature VERIFIED/APPROVED status', () => {
  const bad = structuredClone(m);
  bad.status = 'VERIFIED';
  assert.equal(validateGrade11LanguageEcologyModule(bad).valid, false);
});

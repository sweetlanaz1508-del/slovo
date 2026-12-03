import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11PeoplesLiteratureModule as m, validateGrade11PeoplesLiteratureModule as validate } from '../src/grade11PeoplesLiteratureModule.js';

test('module has complete 20-field methodic structure', () => assert.equal(validate(m).valid, true));
test('keeps two-hour normative scope', () => assert.equal(m.normative.annualHours, 2));
test('does not turn examples into a closed required list', () => assert.match(m.normative.selection, /не являются закрытым обязательным списком/));
test('diagnostics contain five distinct actions', () => assert.equal(m.fields.entryDiagnostics.length, 5));
test('separates evidence, context and hypothesis', () => assert.match(m.fields.interpretation, /контекстного комментария/));
test('avoids ethnic stereotyping in teacher guidance', () => assert.match(m.fields.teacherNotes, /Не просить ученика выступать представителем культуры/));
test('validator detects missing required content', () => {
  const copy = structuredClone(m); copy.fields.transfer = '';
  assert.equal(validate(copy).valid, false);
  assert.ok(validate(copy).missing.includes('transfer'));
});

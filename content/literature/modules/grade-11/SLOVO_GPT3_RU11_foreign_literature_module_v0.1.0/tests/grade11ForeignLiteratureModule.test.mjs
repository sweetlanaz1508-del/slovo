import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11ForeignLiteratureModule as m,
  REQUIRED_METHODIC_FIELDS,
  validateGrade11ForeignLiteratureModule as validate
} from '../src/grade11ForeignLiteratureModule.js';

test('has all 20 required methodic fields', () => {
  assert.equal(REQUIRED_METHODIC_FIELDS.length, 20);
  assert.equal(validate(m).valid, true);
});

test('keeps the exact 4-hour structure: prose 2, poetry 1, drama 1', () => {
  assert.deepEqual([m.genreRoutes.prose.hours, m.genreRoutes.poetry.hours, m.genreRoutes.drama.hours], [2, 1, 1]);
  assert.equal(m.normative.thematicPlanning.totalHours, 4);
});

test('separates thematic-plan codes from content-codifier codes', () => {
  assert.deepEqual(m.normative.thematicPlanning.lessonElements.map((x) => x.code), ['7.1', '7.2', '7.3']);
  assert.deepEqual(m.normative.contentElements.map((x) => x.code), ['5.1', '5.2', '5.3']);
});

test('retains the federal poetry requirement of at least two poems by one poet', () => {
  assert.match(m.genreRoutes.poetry.focus.join(' '), /не менее двух стихотворений одного поэта/);
  assert.match(m.fields.independentApplication, /не менее двух стихотворений одного поэта/);
});

test('does not convert illustrative authors and works into a closed list', () => {
  assert.match(m.normative.selectionCaveat, /не являются закрытым обязательным списком/);
});

test('translation awareness is explicit in outcomes and instruction', () => {
  assert.match(m.fields.plannedOutcomes.join(' '), /переводной литературы/);
  assert.match(m.normative.translationRequirement, /переводческие решения/);
});

test('does not mistake short diagnostic answers for the 250-word essay requirement', () => {
  assert.match(m.normative.writingRequirement, /не менее 250 слов/);
  assert.match(m.normative.writingRequirement, /не обязаны иметь этот объём/);
});

test('diagnostic contains five independent evidence actions', () => {
  assert.equal(m.fields.entryDiagnostics.length, 5);
  assert.equal(new Set(m.fields.entryDiagnostics.map((x) => x.id)).size, 5);
});

test('validator detects missing methodic sections', () => {
  const copy = structuredClone(m);
  copy.fields.transfer = '';
  const result = validate(copy);
  assert.equal(result.valid, false);
  assert.ok(result.missing.includes('transfer'));
});

test('validator rejects a changed hour allocation', () => {
  const copy = structuredClone(m);
  copy.genreRoutes.poetry.hours = 2;
  assert.equal(validate(copy).checks.hoursValid, false);
  assert.equal(validate(copy).valid, false);
});

test('does not require a performance or original-language text when unavailable', () => {
  assert.match(m.fields.teacherNotes.join(' '), /если оригинал.*недоступны|если оригинал/i);
  assert.match(m.fields.individualRoute.advanced, /только если доступны проверяемые материалы/);
});

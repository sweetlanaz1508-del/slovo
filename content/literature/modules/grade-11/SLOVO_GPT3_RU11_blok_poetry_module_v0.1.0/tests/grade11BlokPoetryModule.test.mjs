import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11BlokPoetryModule, validateGrade11BlokPoetryModule } from '../src/grade11BlokPoetryModule.js';
import trace from '../data/normative-traceability.json' with { type: 'json' };

const m = grade11BlokPoetryModule;

test('module validates and contains all 20 methodic fields', () => {
  const r = validateGrade11BlokPoetryModule();
  assert.equal(r.valid, true, r.errors.join('; '));
  assert.equal(m.module.fields.length, 20);
});

test('normative element 2.2 has four thematic hours', () => {
  assert.equal(m.manifest.normativeElement, '2.2');
  assert.equal(m.manifest.planningElement, '2.2');
  assert.equal(m.manifest.durationHours, 4);
  assert.equal(m.normativeBasis.thematicPlan.hours, 4);
});

test('at least three poems and the separate required poem Twelve are preserved', () => {
  assert.equal(m.manifest.normativeMinimum.selectedPoems, 3);
  assert.equal(m.manifest.normativeMinimum.requiredLongWork, 'Поэма «Двенадцать»');
  assert.equal(m.manifest.normativeMinimum.examplesAreClosedList, false);
});

test('recommended poem selection remains an SLOVO example, not a federal requirement', () => {
  assert.equal(m.manifest.recommendedSLOVOSelection.status, 'TEACHER_CHOICE_EXAMPLE_NOT_NORMATIVE_LIST');
  assert.equal(m.manifest.recommendedSLOVOSelection.poems.length, 3);
  assert.match(m.module.fields[17].content, /Не выдавать рекомендованный комплект/);
});

test('four core lessons map one-to-one to official lessons 18–21', () => {
  assert.deepEqual(m.lessons.map(x => x.officialLesson), [18,19,20,21]);
  assert.ok(m.lessons.every(x => x.phases.reduce((s,p)=>s+p.minutes,0) === 60));
});

test('cross-section development-of-speech lesson 31 is not added to four thematic hours', () => {
  assert.match(m.normativeBasis.lessonPlanBoundary, /не включать его в четыре часа/);
  assert.equal(trace.boundaries.lesson31DevelopmentOfSpeech.includes('do not add it to the four thematic hours'), true);
});

test('official subject/content result codes remain separated from content element 2.2', () => {
  assert.deepEqual(trace.normativeElement, {
    thematicPlanCode:'2.2', thematicPlanPrintedPage:61, hours:4,
    contentElementCode:'2.2', contentCodifierPrintedPage:123,
    minimumSelectedPoems:3, requiredLongWork:'Поэма «Двенадцать»'
  });
  assert.ok(m.normativeBasis.resultLinks.codes.includes('9'));
});

test('six diagnostics cover lyric and poem analysis separately', () => {
  assert.equal(m.diagnostics.length, 6);
  assert.ok(m.diagnostics.some(d => d.id.endsWith('.04') && d.skillId.includes('MULTIPLANE')));
  assert.ok(m.diagnostics.some(d => d.id.endsWith('.05') && d.skillId.includes('COMPOSITION_AND_FINAL')));
});

test('alternative readings of the poem final are not rejected automatically', () => {
  assert.match(m.assessment.rule, /Alternative readings are acceptable/);
  assert.match(m.module.fields[12].content, /единственно допустимого толкования финала/);
});

test('250-word essay minimum is not applied to short diagnostics', () => {
  assert.match(m.module.fields[10].content, /250 слов/);
  assert.match(m.module.fields[10].content, /не к каждому диагностическому ответу/);
});

test('all new skill IDs remain proposed', () => {
  assert.ok(m.manifest.skillIds.filter(x => x.startsWith('PROPOSED.')).length >= 7);
  assert.equal(m.manifest.status, 'DRAFT / IN_REVIEW');
});

test('no full poems or long quotations are embedded', () => {
  assert.match(m.manifest.copyrightPolicy, /Do not embed full poems/);
  assert.match(m.rightsAndSources.policy, /No complete poems or long quotations/);
});

test('validator rejects changed hours', () => {
  const bad = structuredClone(m);
  bad.manifest.durationHours = 5;
  assert.equal(validateGrade11BlokPoetryModule(bad).valid, false);
});

test('validator rejects missing mandatory poem', () => {
  const bad = structuredClone(m);
  bad.manifest.normativeMinimum.requiredLongWork = '';
  assert.equal(validateGrade11BlokPoetryModule(bad).valid, false);
});

test('validator rejects unmarked new skill IDs', () => {
  const bad = structuredClone(m);
  bad.manifest.skillIds[0] = 'LIT11.BLOCK.NEW_SKILL';
  // The general check covers the PROPOSED prefix invariant on new skill families.
  assert.equal(validateGrade11BlokPoetryModule(bad).valid, false);
});

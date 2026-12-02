import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11MayakovskyModule as module, validateGrade11MayakovskyModule } from '../src/grade11MayakovskyModule.js';

const validation = validateGrade11MayakovskyModule();

test('module validates its complete methodic contract', () => {
  assert.equal(validation.valid, true, validation.errors.join('\n'));
});

test('normative element 2.3 and thematic plan remain separate', () => {
  assert.equal(module.manifest.normativeElement, '2.3');
  assert.equal(module.manifest.planningElement, '2.3');
  assert.equal(module.normativeBasis.thematicPlanning.code, '2.3');
  assert.equal(module.normativeBasis.contentCodifier.code, '2.3');
});

test('four thematic hours are preserved', () => {
  assert.equal(module.manifest.durationHours, 4);
  assert.equal(module.normativeBasis.thematicPlanning.hours, 4);
});

test('minimum of three selected poems and Cloud in Trousers remain normative', () => {
  assert.equal(module.manifest.normativeMinimum.selectedPoems, 3);
  assert.equal(module.manifest.normativeMinimum.requiredLongWork, 'Поэма «Облако в штанах»');
});

test('FWP poem examples remain an open list', () => {
  assert.equal(module.manifest.normativeMinimum.examplesAreClosedList, false);
  assert.equal(module.normativeBasis.contentCodifier.examplesAreClosedList, false);
  assert.ok(module.manifest.examplePoems.length >= 7);
});

test('recommended SLOVO selection is explicitly non-normative', () => {
  assert.equal(module.manifest.recommendedSLOVOSelection.status, 'TEACHER_CHOICE_EXAMPLE_NOT_NORMATIVE_LIST');
  assert.ok(module.manifest.recommendedSLOVOSelection.poems.length >= 3);
});

test('all four official lesson numbers 24–27 are represented', () => {
  assert.deepEqual(module.lessons.map((x) => x.officialLesson), [24, 25, 26, 27]);
});

test('each core lesson accounts for exactly 60 minutes', () => {
  for (const lesson of module.lessons) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, p) => sum + p.minutes, 0), 60);
  }
});

test('joint lesson 31 is cross-section and is not counted in four thematic hours', () => {
  assert.match(module.normativeBasis.lessonPlanBoundary, /Урок 31/);
  assert.match(module.normativeBasis.lessonPlanBoundary, /not included in the four thematic hours/);
  assert.equal(module.lessons.length, module.manifest.durationHours);
});

test('twenty methodic fields are present exactly once', () => {
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((x) => x.number), Array.from({ length: 20 }, (_, i) => i + 1));
});

test('six diagnostic actions are present with evidence and scoring', () => {
  assert.equal(module.diagnostics.length, 6);
  for (const d of module.diagnostics) {
    assert.ok(d.id && d.skillId && d.prompt && d.evidence);
    assert.ok(d.scoring.length >= 3);
  }
});

test('new subject skill IDs remain proposed and shared stable skills are reused', () => {
  assert.ok(module.manifest.skillIds.some((x) => x.startsWith('PROPOSED.')));
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
});

test('rubric has six dimensions and descriptors from 0 to 3', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  for (const level of ['0', '1', '2', '3']) assert.ok(module.assessment.rubric.levels[level]);
});

test('alternative readings of poem subtitle and four-part authorial comment remain open', () => {
  assert.match(module.sourceReview.interpretationPolicy, /not treat.*as the only possible interpretation/);
  assert.match(module.rightsAndSources.secondarySources[1].use, /multiple readings/);
});

test('two external source records are documented with their distinct roles', () => {
  assert.equal(module.rightsAndSources.secondarySources.length, 2);
  assert.equal(module.rightsAndSources.secondarySources[0].type, 'editorial_research_essay');
  assert.equal(module.rightsAndSources.secondarySources[1].type, 'peer_reviewed_literary_study');
});

test('copyright-safe policy excludes full poems and long quotations', () => {
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete protected poems or long quotations/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11BrodskyPoetryModule as module,
  validateGrade11BrodskyPoetryModule
} from '../src/grade11BrodskyPoetryModule.js';

const validation = validateGrade11BrodskyPoetryModule();

test('module validates and retains draft review status', () => {
  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  assert.equal(module.module.status, 'DRAFT / IN_REVIEW');
});

test('targets grade 11 basic literature and normative element 2.23', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.23');
  assert.equal(module.normativeBasis.codifier.code, '2.23');
});

test('keeps thematic planning and codifier references separate', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 90);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('preserves three hours and three selected poems as normative minimum', () => {
  assert.equal(module.manifest.durationHours, 3);
  assert.equal(module.normativeBasis.planning.hours, 3);
  assert.equal(module.manifest.normativeMinimum.poems, 3);
  assert.equal(module.manifest.recommendedPilotSelection.length, 3);
});

test('does not convert examples in the federal programme into a closed list', () => {
  assert.ok(module.normativeBasis.planning.examples.length >= 7);
  assert.match(module.manifest.normativeMinimum.selection, /не является закрытым списком|по выбору/iu);
});

test('maps lessons to official lesson numbers 82–84', () => {
  assert.deepEqual(module.lessons.map((lesson) => lesson.normativeLesson), [82, 83, 84]);
});

test('contains exactly twenty complete methodic fields', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(numbers.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains three 45-minute lesson plans with complete phase timing', () => {
  assert.equal(module.lessons.length, 3);
  for (const lesson of module.lessons) {
    assert.equal(lesson.durationMinutes, 45);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 45);
    assert.ok(lesson.phases.every((phase) => phase.title && phase.action));
  }
});

test('contains six unique diagnostic actions with evidence and scoring', () => {
  assert.equal(module.diagnostics.length, 6);
  assert.equal(new Set(module.diagnostics.map((item) => item.id)).size, 6);
  assert.ok(module.diagnostics.every((item) => item.prompt && item.evidence && item.scoring.length > 0));
});

test('uses proposed identifiers for new Brodsky-specific skills', () => {
  const proposed = module.manifest.skillIds.filter((id) => id.includes('BRODSKY'));
  assert.ok(proposed.length >= 5);
  assert.ok(proposed.every((id) => id.startsWith('PROPOSED.')));
});

test('keeps exact subject-result mapping provisional', () => {
  assert.match(module.normativeBasis.subjectResultsMapping.status, /PROVISIONAL/);
});

test('explicitly maps federal learning activities', () => {
  const activities = module.normativeBasis.planning.learningActivities;
  assert.ok(activities.some((item) => /выразительно читать/iu.test(item)));
  assert.ok(activities.some((item) => /источниками/iu.test(item)));
  assert.ok(activities.some((item) => /дискуссии/iu.test(item)));
  assert.ok(activities.some((item) => /редактировать/iu.test(item)));
  assert.ok(activities.some((item) => /проект/iu.test(item)));
});

test('distinguishes literary speaker from biographical author in its source rules', () => {
  assert.ok(module.sourceDossier.sourceRules.some((item) => /лирического субъекта/iu.test(item)));
  assert.ok(module.module.fields.some((field) => /не трактовать стихотворение как прямой автобиографический документ/iu.test(field.content)));
});

test('does not embed complete poems or long quotations', () => {
  assert.equal(module.rightsAndSources.noPoemTextEmbedded, true);
  assert.match(module.rightsAndSources.policy, /Do not embed complete protected poems/);
});

test('does not apply the 250-word course composition requirement to short diagnostics', () => {
  assert.match(module.normativeBasis.normativeBoundary, /не переносится на короткие входные диагностики/iu);
  assert.ok(module.module.fields.some((field) => /250 слов/iu.test(field.content)));
});

test('separates source accuracy from analysis of poetic form', () => {
  assert.ok(module.assessment.dimensions.includes('source_accuracy'));
  assert.ok(module.assessment.dimensions.includes('poetic_form_function'));
});

test('validator rejects fewer than three poems', () => {
  const invalid = structuredClone(module);
  invalid.manifest.normativeMinimum.poems = 2;
  assert.equal(validateGrade11BrodskyPoetryModule(invalid).valid, false);
});

test('validator rejects an incorrect lesson allocation', () => {
  const invalid = structuredClone(module);
  invalid.lessons[1].phases[0].minutes = 4;
  assert.equal(validateGrade11BrodskyPoetryModule(invalid).valid, false);
});

test('validator rejects duplicated methodic field numbers', () => {
  const invalid = structuredClone(module);
  invalid.module.fields[1].number = 1;
  assert.equal(validateGrade11BrodskyPoetryModule(invalid).valid, false);
});

test('validator rejects an attempt to promote the unreviewed module to approved', () => {
  const invalid = structuredClone(module);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validateGrade11BrodskyPoetryModule(invalid).valid, false);
});

test('validator requires lesson-to-programme traceability', () => {
  const invalid = structuredClone(module);
  invalid.lessons[2].normativeLesson = 85;
  assert.equal(validateGrade11BrodskyPoetryModule(invalid).valid, false);
});


test('documents source provenance separately for all three recommended pilot poems', () => {
  const poems = module.sourceDossier.selectedPoems;
  assert.equal(poems.length, 3);
  assert.deepEqual(poems.map((item) => item.title), [
    '«Пилигримы»', '«На смерть Жукова»', '«Я входил вместо дикого зверя в клетку…»'
  ]);
  assert.ok(poems.every((item) => item.metadataUrl));
});

test('keeps the Zhukov poem interpretatively open and cites peer-reviewed scholarship', () => {
  const item = module.sourceDossier.selectedPoems.find((poem) => poem.title === '«На смерть Жукова»');
  assert.ok(item.scholarlyUrl.includes('litzhur.ru'));
  assert.match(item.claimLimit, /не единственно допустимый ответ/);
  assert.match(item.teachingCaution, /Не задавать заранее однозначную/);
});

test('records date metadata without overstating first-publication status', () => {
  const pilgrims = module.sourceDossier.selectedPoems.find((poem) => poem.title === '«Пилигримы»');
  assert.equal(pilgrims.date, '1958');
  assert.match(pilgrims.metadataLimit, /первая публикация этим не устанавливается/);
});


test('declares the exact subject-results matrix as provisional traceability, not annual achievement', () => {
  assert.match(module.normativeBasis.subjectResultsMapping.status, /PROVISIONAL_TRACEABILITY_MATRIX/);
  assert.equal(module.normativeBasis.subjectResultsMapping.matrixFile, 'data/subject-results-matrix.json');
});

test('subject-results matrix covers codes 1–13 exactly once and keeps broader requirements out of scope', async () => {
  const fs = await import('node:fs/promises');
  const matrix = JSON.parse(await fs.readFile(new URL('../data/subject-results-matrix.json', import.meta.url), 'utf8'));
  assert.deepEqual(matrix.results.map((item) => item.code), Array.from({ length: 13 }, (_, i) => String(i + 1)));
  assert.equal(matrix.results.find((item) => item.code === '10').contribution, 'OUT_OF_SCOPE_FOR_THIS_MODULE');
  assert.equal(matrix.results.find((item) => item.code === '8').contribution, 'CUMULATIVE_TRACKER_SUPPORT_ONLY');
  assert.equal(matrix.results.find((item) => item.code === '12').contribution, 'PARTIAL_SUPPORT_BELOW_COURSE_MINIMUM');
  assert.ok(matrix.statusRules.length >= 4);
});

test('source-verification diagnostic requires two source types rather than a single unsupported assertion', () => {
  const sourceCheck = module.diagnostics.find((item) => item.id === 'DIAG.LIT11.BRODSKY.04');
  assert.match(sourceCheck.prompt, /двум источникам разных типов/);
  assert.match(sourceCheck.evidence, /двух источников/);
});

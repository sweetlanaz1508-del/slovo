import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11TvardovskyPoetryModule as module,
  validateGrade11TvardovskyPoetryModule as validate
} from '../src/grade11TvardovskyPoetryModule.js';
import normative from '../data/normative-traceability.json' with { type: 'json' };
import sources from '../data/source-audit.json' with { type: 'json' };

const errors = (value) => validate(value).errors;

test('module validates and contains all twenty complete methodic fields', () => {
  assert.equal(validate(module).valid, true, errors(module).join('; '));
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((field) => field.number), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('module targets grade 11 literature and normative element 2.12', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.normativeElement, '2.12');
  assert.equal(module.manifest.planningElement, '2.12');
  assert.equal(module.module.id, module.manifest.moduleId);
});

test('normative duration is exactly three hours', () => {
  assert.equal(module.manifest.durationHours, 3);
  assert.equal(module.normativeBasis.planning.hours, 3);
  assert.equal(normative.thematicPlan.hours, 3);
  assert.equal(normative.lessonPlan.totalMinutes, 180);
});

test('thematic plan and codifier retain separate page references and exact requirement', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 77);
  assert.equal(module.normativeBasis.codifier.printedPage, 124);
  assert.equal(normative.thematicPlan.printedPage, 77);
  assert.equal(normative.normativeElement.printedPage, 124);
  assert.match(module.normativeBasis.planning.exactRequirement, /не менее трех по выбору/);
  assert.match(module.normativeBasis.codifier.exactRequirement, /не менее трех по выбору/);
});

test('selection means at least three poems, not exactly three', () => {
  assert.equal(module.manifest.selectionRule, 'AT_LEAST_THREE_POEMS');
  assert.equal(module.manifest.minimumPoems, 3);
  assert.equal(module.manifest.normativeMinimum.atLeastNotExactly, true);
  assert.equal(module.manifest.normativeMinimum.allExamplesRequired, false);
  assert.equal(module.normativeBasis.planning.examplesAreClosedList, false);
});

test('the example poem list stays open and includes the main illustrative routes', () => {
  const text = module.manifest.poemOptions.join(' ');
  assert.match(text, /Вся суть/);
  assert.match(text, /Памяти матери/);
  assert.match(text, /никакой моей вины/);
  assert.match(text, /цоколь монумента/);
  assert.match(text, /другие стихотворения/);
  assert.equal(module.manifest.examplesAreClosedList, false);
});

test('the module does not require every selected poem to be memorized', () => {
  assert.equal(module.manifest.normativeMinimum.allPoemsMustBeMemorized, false);
  assert.match(module.manifest.normativeMinimum.selection, /at least three/);
  assert.match(module.normativeBasis.planning.readingNote, /does not require that every selected poem be memorized/);
});

test('lessons 56–58 are three complete sixty-minute lessons', () => {
  const lessons = module.normativeBasis.lessonPlan;
  assert.deepEqual(lessons.map((lesson) => lesson.number), [56, 57, 58]);
  for (const lesson of lessons) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
  }
});

test('three lessons account for 180 minutes with no invented extra thematic lesson', () => {
  const total = module.normativeBasis.lessonPlan.reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
  assert.equal(total, 180);
  assert.equal(normative.lessonPlan.additionalCrossSectionLesson, null);
});

test('the cycle-memory route requires exact selected poem/part locators', () => {
  const route = module.poemStudyRoutes.memoryOfMother;
  assert.ok(route.cautions.some((line) => /конкретное стихотворение\/часть/.test(line)));
  assert.ok(route.cautions.some((line) => /не считать цикл автоматически четырьмя независимыми позициями/.test(line)));
  assert.match(route.title, /Памяти матери/);
});

test('the poem about guilt does not force one biographical or moral reading', () => {
  const route = module.poemStudyRoutes.noMyGuilt;
  assert.ok(route.cautions.some((line) => /однозначное самооправдание|однозначное признание/.test(line)));
  assert.ok(route.questions.length >= 2);
});

test('the monument poem route does not assert an unverified historical referent', () => {
  const route = module.poemStudyRoutes.brokenMonument;
  assert.ok(route.cautions.some((line) => /конкретный исторический референт/.test(line)));
  assert.ok(route.questions.length >= 2);
});

test('all six diagnostic actions have prompts, evidence and scoring criteria', () => {
  assert.equal(module.diagnostics.length, 6);
  for (const item of module.diagnostics) {
    assert.ok(item.id);
    assert.ok(item.skillId);
    assert.ok(item.prompt.trim());
    assert.ok(item.evidence.trim());
    assert.ok(Array.isArray(item.scoring) && item.scoring.length >= 3);
  }
});

test('diagnostic 3 is comparative while diagnostic 6 integrates at least three poems', () => {
  assert.match(module.diagnostics.find((item) => item.id.endsWith('.03')).prompt, /минимум в двух/);
  assert.match(module.diagnostics.find((item) => item.id.endsWith('.06')).prompt, /не менее чем трем/);
});

test('assessment retains six distinct dimensions and an analytic zero-to-three scale', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  assert.equal(module.assessment.scale.min, 0);
  assert.equal(module.assessment.scale.max, 3);
  assert.equal(Object.keys(module.assessment.scale.descriptors).length, 4);
  assert.match(module.assessment.weighting, /No federal percentage weights/);
});

test('short analytical response length is explicitly an SLOVO setting, not a federal minimum', () => {
  const field = module.module.fields.find((item) => item.number === 11);
  assert.match(field.content, /не федеральный минимум/);
  assert.match(field.content, /180–220/);
});

test('candidate skill IDs remain provisional and are not presented as registered', () => {
  assert.ok(module.manifest.skillIds.some((id) => id.startsWith('PROPOSED.')));
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  assert.equal(module.module.status, 'DRAFT / IN_REVIEW');
});

test('source dossier distinguishes official curriculum from research interpretations', () => {
  assert.equal(sources.status, 'PRELIMINARY_SOURCE_DOSSIER');
  assert.ok(sources.sources.some((source) => source.type === 'official_federal_working_programme'));
  assert.ok(sources.sources.some((source) => source.type === 'peer_reviewed_academic_article'));
  assert.match(sources.researchUseRule, /not answer keys|not as answer keys/i);
});

test('copyright policy excludes complete poems and extended quotations', () => {
  assert.match(module.rightsAndSources.policy, /No full poems/);
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete copyrighted poems/);
});

test('validator rejects a fictional requirement to memorize all selected poems', () => {
  const invalid = structuredClone(module);
  invalid.manifest.normativeMinimum.allPoemsMustBeMemorized = true;
  assert.equal(validate(invalid).valid, false);
});

test('validator rejects a closed list or an exact-three selection rule', () => {
  const closed = structuredClone(module);
  closed.manifest.examplesAreClosedList = true;
  assert.equal(validate(closed).valid, false);
  const exact = structuredClone(module);
  exact.manifest.selectionRule = 'EXACTLY_THREE_POEMS';
  assert.equal(validate(exact).valid, false);
});

test('validator rejects a lesson phase total that no longer equals sixty minutes', () => {
  const invalid = structuredClone(module);
  invalid.normativeBasis.lessonPlan[1].phases[0].minutes += 1;
  assert.equal(validate(invalid).valid, false);
});

test('validator rejects false promotion to approved or integrated', () => {
  const invalid = structuredClone(module);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validate(invalid).valid, false);
});

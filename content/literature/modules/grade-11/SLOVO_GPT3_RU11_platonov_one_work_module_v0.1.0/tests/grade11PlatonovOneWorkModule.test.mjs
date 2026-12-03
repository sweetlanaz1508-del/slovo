import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11PlatonovOneWorkModule as module, validateGrade11PlatonovOneWorkModule } from '../src/grade11PlatonovOneWorkModule.js';
import normative from '../data/normative-traceability.json' with { type: 'json' };
import sources from '../data/source-audit.json' with { type: 'json' };

const result = validateGrade11PlatonovOneWorkModule();

test('module validates with all required methodic fields', () => {
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((x) => x.number), Array.from({ length: 20 }, (_, i) => i + 1));
});

test('normative identity is grade 11 literature element 2.11', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.normativeElement, '2.11');
  assert.equal(module.manifest.planningElement, '2.11');
  assert.equal(normative.normativeElement.code, '2.11');
  assert.equal(normative.thematicPlan.code, '2.11');
});

test('the federal allocation is exactly two hours and 120 minutes', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.normativeBasis.planning.hours, 2);
  assert.equal(normative.lessonPlan.totalMinutes, 120);
});

test('the plan and codifier printed pages are stored separately', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 75);
  assert.equal(module.normativeBasis.codifier.printedPage, 124);
  assert.equal(normative.thematicPlan.printedPage, 75);
  assert.equal(normative.normativeElement.printedPage, 124);
});

test('only one work is required; no invented page or chapter minimum', () => {
  assert.equal(module.manifest.selectionRule, 'ONE_WORK_ONLY');
  assert.equal(module.manifest.normativeMinimum.works, 1);
  assert.equal(module.manifest.normativeMinimum.bothWorksRequired, false);
  assert.equal(module.manifest.normativeMinimum.numericPageOrChapterMinimum, null);
  assert.equal(normative.normativeElement.numericMinimum, null);
});

test('Platonov examples remain open, not a closed canonical list', () => {
  assert.equal(module.normativeBasis.planning.examplesAreClosedList, false);
  assert.ok(module.manifest.workOptions.length >= 3);
  assert.match(module.manifest.workOptions.at(-1), /другое произведение/);
});

test('lesson 54 and lesson 55 each allocate exactly 60 minutes', () => {
  assert.deepEqual(module.normativeBasis.lessonPlan.map((x) => x.number), [54, 55]);
  for (const lesson of module.normativeBasis.lessonPlan) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
  }
});

test('the three official example routes are distinct and selectable one at a time', () => {
  assert.equal(module.workBranches.beautifulAndFuriousWorld.selectionKey, 'BEAUTIFUL_AND_FURIOUS_WORLD');
  assert.equal(module.workBranches.foundationPit.selectionKey, 'FOUNDATION_PIT');
  assert.equal(module.workBranches.return.selectionKey, 'RETURN');
  assert.equal(new Set(Object.values(module.workBranches).map((x) => x.selectionKey)).size, 3);
});

test('the railway story route does not force a utopia label', () => {
  const branch = module.workBranches.beautifulAndFuriousWorld;
  assert.ok(branch.cautions.some((x) => /не является ведущим|не.*утоп/i.test(x)) || branch.focus.some((x) => /возможной сатирической критики/.test(x)));
  const task = module.diagnostics.find((x) => x.id.endsWith('.02'));
  assert.match(task.prompt, /если нет|если он есть/);
});

test('The Foundation Pit route preserves interpretive plurality', () => {
  const branch = module.workBranches.foundationPit;
  assert.ok(branch.interpretiveQuestions.some((x) => /утопией или антиутопией/.test(x)));
  assert.ok(branch.cautions.some((x) => /единственной политической формуле/.test(x)));
});

test('The Return route flags edition-sensitive textual history', () => {
  const branch = module.workBranches.return;
  assert.ok(branch.focus.some((x) => /«Семья Иванова»/.test(x)));
  assert.ok(branch.cautions.some((x) => /одной редакции/.test(x)));
  assert.ok(sources.sources.some((x) => x.id === 'MIKHEEV-2015-RETURN'));
});

test('all six diagnostic actions include evidence and scoring', () => {
  assert.equal(module.diagnostics.length, 6);
  for (const item of module.diagnostics) {
    assert.ok(item.id && item.skillId && item.prompt && item.evidence);
    assert.ok(Array.isArray(item.scoring) && item.scoring.length >= 3);
  }
});

test('diagnostic actions do not require identical interpretation or an unsupported label', () => {
  assert.ok(module.diagnostics.some((x) => /не является ведущим|не.*если нет/i.test(x.prompt)));
  assert.match(module.assessment.rule, /Do not require identical interpretations/);
  assert.match(module.assessment.rule, /Do not force an utopian or satirical label/);
});

test('rubric has six independent dimensions on a 0–3 scale', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  assert.equal(module.assessment.scale.min, 0);
  assert.equal(module.assessment.scale.max, 3);
  for (const n of [0, 1, 2, 3]) assert.ok(module.assessment.scale.descriptors[n]);
});

test('short analytic response is an SLOVO diagnostic setting, not an FWP minimum', () => {
  const item = module.module.fields.find((x) => x.number === 11);
  assert.match(item.content, /авторский формат диагностики/);
  assert.match(item.content, /не федеральный минимум/);
});

test('candidate skill IDs remain proposed and use the shared prose analysis candidate', () => {
  assert.ok(module.manifest.skillIds.includes('PROPOSED.LIT11.PROSE.NARRATIVE_ANALYSIS'));
  for (const id of module.manifest.skillIds.filter((x) => x.startsWith('PROPOSED.'))) assert.match(id, /^PROPOSED\./);
});

test('full works and extended quotations are excluded from the package', () => {
  assert.match(module.rightsAndSources.policy, /No full novels\/stories/);
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete copyrighted prose works/);
});

test('module remains draft and validator rejects false approval', () => {
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  const invalid = structuredClone(module);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validateGrade11PlatonovOneWorkModule(invalid).valid, false);
});

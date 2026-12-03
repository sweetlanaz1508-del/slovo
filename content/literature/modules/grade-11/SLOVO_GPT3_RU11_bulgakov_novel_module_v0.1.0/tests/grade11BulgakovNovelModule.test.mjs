import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11BulgakovNovelModule as module, validateGrade11BulgakovNovelModule } from '../src/grade11BulgakovNovelModule.js';
import traceability from '../data/normative-traceability.json' with { type: 'json' };
import sourceAudit from '../data/source-audit.json' with { type: 'json' };

const result = validateGrade11BulgakovNovelModule(module);

test('module validates and keeps all 20 methodic fields', () => {
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((x) => x.number), Array.from({ length: 20 }, (_, i) => i + 1));
});

test('normative element 2.10 retains exactly four thematic hours', () => {
  assert.equal(module.manifest.normativeElement, '2.10');
  assert.equal(module.manifest.planningElement, '2.10');
  assert.equal(module.manifest.durationHours, 4);
  assert.equal(traceability.thematicPlan.hours, 4);
});

test('the learner studies exactly one novel, not both', () => {
  assert.equal(module.manifest.selectionRule, 'ONE_NOVEL_ONLY');
  assert.deepEqual(module.manifest.novelOptions, ['«Белая гвардия»', '«Мастер и Маргарита»']);
  assert.equal(module.manifest.normativeMinimum.novels, 1);
  assert.equal(module.manifest.normativeMinimum.bothNovelsRequired, false);
  assert.equal(traceability.thematicPlan.selection.bothRequired, false);
});

test('both novel branches provide distinct content and questions', () => {
  assert.ok(module.novelBranches.whiteGuard.focus.length >= 5);
  assert.ok(module.novelBranches.whiteGuard.interpretiveQuestions.length >= 3);
  assert.ok(module.novelBranches.masterAndMargarita.focus.length >= 5);
  assert.ok(module.novelBranches.masterAndMargarita.interpretiveQuestions.length >= 3);
  assert.notDeepEqual(module.novelBranches.whiteGuard.focus, module.novelBranches.masterAndMargarita.focus);
});

test('core lesson plan consists of four 60-minute lessons 49–52', () => {
  assert.deepEqual(module.normativeBasis.lessonPlan.map((x) => x.number), [49, 50, 51, 52]);
  assert.ok(module.normativeBasis.lessonPlan.every((x) => x.durationMinutes === 60));
  assert.ok(module.normativeBasis.lessonPlan.every((x) => x.phases.reduce((sum, phase) => sum + phase.minutes, 0) === 60));
});

test('lesson 53 is cross-section development of speech and not a fifth thematic hour', () => {
  assert.equal(module.normativeBasis.relatedSpeechLesson.number, 53);
  assert.equal(module.normativeBasis.relatedSpeechLesson.countedInThematicHours, false);
  assert.equal(traceability.lessonPlan.relatedSpeechLesson.countedInThematicHours, false);
});

test('official content requirements are all represented in the package', () => {
  const expected = ['основные этапы жизни и творчества М.А. Булгакова', 'история создания произведения', 'своеобразие жанра и композиции произведения', 'многомерность исторического пространства', 'система образов', 'эпическая широта', 'смысл финала'];
  for (const item of expected) assert.ok(module.normativeBasis.planning.contentFocus.some((x) => x.includes(item)));
});

test('six diagnostics cover context, sources, composition, space, choice and finale', () => {
  assert.equal(module.diagnostics.length, 6);
  const stages = module.diagnostics.map((x) => x.stage);
  for (const stage of ['orientation_and_bibliographic_control','creation_history_and_source_criticism','genre_and_composition','historical_space_and_image_system','moral_and_civic_choice','finale_and_transfer']) assert.ok(stages.includes(stage));
});

test('diagnostic prompts and evidence are complete', () => {
  for (const item of module.diagnostics) {
    assert.ok(item.id.startsWith('DIAG.LIT11.BULGAKOV.'));
    assert.ok(item.skillId.startsWith('PROPOSED.') || item.skillId.startsWith('LIT.') || item.skillId.startsWith('META.'));
    assert.ok(item.prompt.length > 40);
    assert.ok(item.evidence.length > 20);
    assert.ok(item.scoring.length >= 3);
  }
});

test('rubric has six separate dimensions with a transparent 0–3 scale', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  assert.equal(module.assessment.scale.min, 0);
  assert.equal(module.assessment.scale.max, 3);
  assert.equal(Object.keys(module.assessment.scale.descriptors).length, 4);
});

test('no invented numeric page or chapter minimum is introduced', () => {
  assert.equal(module.manifest.normativeMinimum.numericChapterOrPageMinimum, null);
  assert.equal(module.normativeBasis.planning.options.length, 2);
});

test('the copyright policy excludes full novels and long quotations', () => {
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete copyrighted novels/);
  assert.match(module.rightsAndSources.policy, /No full novels/);
});

test('source audit includes the official FWP, museum and peer-reviewed research', () => {
  const types = new Set(sourceAudit.sources.map((x) => x.type));
  assert.ok(types.has('official_federal_working_programme'));
  assert.ok(types.has('official_museum_research_resource'));
  assert.ok(types.has('peer_reviewed_academic_article'));
  assert.ok(sourceAudit.sources.length >= 5);
});

test('research sources are framed as perspectives, not mandatory interpretation keys', () => {
  assert.ok(sourceAudit.sources.filter((x) => x.type === 'peer_reviewed_academic_article').every((x) => x.limits?.length > 20));
  assert.match(module.assessment.rule, /multiple evidenced readings/);
});

test('candidate IDs remain provisional and no approval is implied', () => {
  assert.ok(module.manifest.moduleId.startsWith('PROPOSED.'));
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  assert.equal(module.module.status, 'DRAFT / IN_REVIEW');
});

test('validator rejects a package that requires both novels', () => {
  const invalid = structuredClone(module);
  invalid.manifest.normativeMinimum.bothNovelsRequired = true;
  assert.equal(validateGrade11BulgakovNovelModule(invalid).valid, false);
});

test('validator rejects lesson 53 being counted as a fifth content hour', () => {
  const invalid = structuredClone(module);
  invalid.normativeBasis.relatedSpeechLesson.countedInThematicHours = true;
  assert.equal(validateGrade11BulgakovNovelModule(invalid).valid, false);
});

test('validator rejects incorrect lesson duration or missing diagnostic', () => {
  const invalidDuration = structuredClone(module);
  invalidDuration.normativeBasis.lessonPlan[0].durationMinutes = 50;
  assert.equal(validateGrade11BulgakovNovelModule(invalidDuration).valid, false);
  const invalidDiagnostic = structuredClone(module);
  invalidDiagnostic.diagnostics.pop();
  assert.equal(validateGrade11BulgakovNovelModule(invalidDiagnostic).valid, false);
});

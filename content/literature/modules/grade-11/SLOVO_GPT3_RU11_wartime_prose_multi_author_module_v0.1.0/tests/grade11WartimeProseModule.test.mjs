import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../manifest.json' with { type: 'json' };
import normative from '../data/normative-traceability.json' with { type: 'json' };
import sources from '../data/source-audit.json' with { type: 'json' };
import {
  grade11WartimeProseModule as module,
  validateGrade11WartimeProseModule as validate
} from '../src/grade11WartimeProseModule.js';

const errors = (value) => validate(value).errors;

test('module validates and contains twenty complete numbered methodical fields', () => {
  assert.equal(validate(module).valid, true, errors(module).join('; '));
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((x) => x.number), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.ok(module.module.fields.every((x) => x.name.trim() && x.content.trim()));
});

test('module targets grade 11 basic literature and normative element 2.13', () => {
  assert.equal(manifest.grade, 11);
  assert.equal(manifest.subject, 'literature');
  assert.equal(manifest.level, 'basic');
  assert.equal(manifest.normativeElement, '2.13');
  assert.equal(manifest.planningElement, '2.13');
  assert.equal(module.module.id, manifest.moduleId);
});

test('thematic planning requires three authors and three hours', () => {
  assert.equal(normative.thematicPlan.code, '2.13');
  assert.equal(normative.thematicPlan.hours, 3);
  assert.equal(normative.thematicPlan.minimumDistinctWriters, 3);
  assert.equal(manifest.minimumDistinctWriters, 3);
  assert.equal(manifest.durationHours, 3);
});

test('the official codifier discrepancy is preserved as two authors, not silently overwritten', () => {
  assert.equal(normative.normativeElement.minimumDistinctWriters, 2);
  assert.equal(normative.officialConflict.status, 'CONFLICT_IN_OFFICIAL_FWP');
  assert.equal(normative.officialConflict.thematicPlanMinimumWriters, 3);
  assert.equal(normative.officialConflict.codifierMinimumWriters, 2);
  assert.equal(manifest.sourceConflict.implementationUntilClarification, 3);
});

test('pilot route uses three different FWP-listed writers, one work per writer', () => {
  const authors = module.pilotWorks.map((x) => x.author);
  assert.equal(new Set(authors).size, 3);
  assert.deepEqual(authors, ['Ю.В. Бондарев', 'В.В. Быков', 'Б.Л. Васильев']);
  assert.deepEqual(module.pilotWorks.map((x) => x.work), ['«Горячий снег»', '«Сотников»', '«А зори здесь тихие…»']);
  for (const work of module.pilotWorks) {
    assert.ok(normative.normativeElement.examples.some((e) => e.includes(work.author)));
  }
});

test('pilot selection is open and substitutions retain the three-writer floor', () => {
  assert.equal(manifest.examplesAreClosedList, false);
  assert.equal(normative.thematicPlan.examplesAreClosedList, false);
  assert.equal(module.implementationRules.selection.includes('at least three'), true);
  const invalid = structuredClone(module);
  invalid.pilotWorks[2].author = invalid.pilotWorks[1].author;
  assert.equal(validate(invalid).valid, false);
});

test('three lessons 59–61 each total sixty minutes and equal 180 minutes', () => {
  assert.deepEqual(module.normativeBasis.lessonPlan.map((x) => x.number), [59, 60, 61]);
  for (const lesson of module.normativeBasis.lessonPlan) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, x) => sum + x.minutes, 0), 60);
  }
  assert.equal(module.normativeBasis.lessonPlan.reduce((sum, x) => sum + x.durationMinutes, 0), 180);
  assert.equal(normative.lessonPlan.totalMinutes, 180);
});

test('full prior reading is distinguished from in-class excerpt analysis', () => {
  assert.match(module.implementationRules.priorReading, /Complete reading/);
  assert.match(module.module.fields.find((x) => x.number === 2).content, /полных произведения читаются предварительно/);
});

test('no federal excerpt/page minimum is invented', () => {
  assert.equal(normative.selectionPolicy.numericPageOrExcerptMinimum, null);
  assert.match(module.module.fields.find((x) => x.number === 19).content, /Не хранить полные произведения/);
});

test('historical documents are not treated as proof that a fictional episode occurred exactly as narrated', () => {
  assert.match(module.implementationRules.historicalTruth, /do not prove/);
  const invalid = structuredClone(module);
  invalid.implementationRules.historicalTruth = 'Archives prove each narrated event';
  assert.equal(validate(invalid).valid, false);
});

test('lieutenant prose is treated as a historical-literary category with limits', () => {
  assert.match(module.implementationRules.lieutenantProse, /do not label/);
  assert.ok(module.pilotWorks.every((x) => x.cautions.length >= 2));
});

test('Bondarev branch includes sensory imagery and narrative scale without reducing sound to decoration', () => {
  const work = module.pilotWorks.find((x) => x.author === 'Ю.В. Бондарев');
  assert.ok(work.focus.some((x) => /сенсорн/.test(x)));
  assert.ok(work.questions.some((x) => /звук/.test(x)));
});

test('Bykov branch preserves multiple interpretations of heroic and tragic conflict', () => {
  const work = module.pilotWorks.find((x) => x.author === 'В.В. Быков');
  assert.ok(work.questions.some((x) => /героическ/.test(x) && /трагическ/.test(x)));
  assert.ok(work.cautions.some((x) => /одну исследовательскую трактовку/.test(x)));
});

test('Vasiliev branch includes women soldiers, silence and non-heroic private experience', () => {
  const work = module.pilotWorks.find((x) => x.author === 'Б.Л. Васильев');
  assert.ok(work.focus.some((x) => /Женск/.test(x)));
  assert.ok(work.focus.some((x) => /тишин/i.test(x)));
  assert.ok(work.cautions.some((x) => /не требовать от ученика личных/i.test(x)));
});

test('six diagnostics each have a prompt, evidence and at least three scoring criteria', () => {
  assert.equal(module.diagnostics.length, 6);
  for (const item of module.diagnostics) {
    assert.ok(item.id);
    assert.ok(item.skillId.startsWith('PROPOSED.'));
    assert.ok(item.prompt.trim());
    assert.ok(item.evidence.trim());
    assert.ok(item.scoring.length >= 3);
  }
});

test('final diagnostic explicitly synthesizes evidence from three distinct authors', () => {
  const d = module.diagnostics.find((x) => x.id.endsWith('.06'));
  assert.match(d.prompt, /трёх разных писателей/);
  assert.match(d.evidence, /три разные фамилии/);
});

test('assessment uses six analytic dimensions and a 0–3 scale', () => {
  assert.equal(module.assessment.dimensions.length, 6);
  assert.equal(module.assessment.scale.min, 0);
  assert.equal(module.assessment.scale.max, 3);
  assert.equal(Object.keys(module.assessment.scale.descriptors).length, 4);
  assert.match(module.assessment.weighting, /No federal percentage weights/);
});

test('no invented federal grading weights or pass thresholds', () => {
  assert.match(module.assessment.weighting, /No federal percentage weights/);
  assert.match(module.module.fields.find((x) => x.number === 16).content, /не устанавливаются/);
});

test('the module explicitly protects pupils from forced trauma disclosure and combat simulation', () => {
  assert.match(module.implementationRules.emotionalSafety, /No forced/);
  assert.match(module.module.fields.find((x) => x.number === 19).content, /Не требовать семейных сведений/);
});

test('source audit includes official programme, scholarship and primary-source portals', () => {
  assert.ok(sources.sources.some((x) => x.type === 'official_federal_working_programme'));
  assert.ok(sources.sources.some((x) => x.id === 'SRC.ANTONENKO.BONDAREV.2020'));
  assert.ok(sources.sources.some((x) => x.id === 'SRC.MAXIMOV.BYKOV.2013'));
  assert.ok(sources.sources.some((x) => x.id === 'SRC.SALAKHOVA.LICARI.VASILIEV.2020'));
  assert.ok(sources.sources.filter((x) => x.type === 'primary_source_archive_portal').length >= 2);
});

test('the validator rejects a two-author selection even though the codifier says two', () => {
  const invalid = structuredClone(module);
  invalid.pilotWorks.pop();
  assert.equal(validate(invalid).valid, false);
});

test('the validator rejects a fourth hour or an added unlisted lesson', () => {
  const invalid = structuredClone(module);
  invalid.normativeBasis.lessonPlan.push({ number: 62, durationMinutes: 60, phases: [{ minutes: 60 }] });
  assert.equal(validate(invalid).valid, false);
});

test('the validator rejects automatic approval or integrated status', () => {
  const invalid = structuredClone(module);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validate(invalid).valid, false);
});

test('all candidate skill IDs remain provisional, not centrally registered', () => {
  assert.ok(module.pilotWorks.length === 3);
  assert.ok(module.diagnostics.every((x) => x.skillId.startsWith('PROPOSED.')));
  assert.equal(manifest.status, 'DRAFT / IN_REVIEW');
});

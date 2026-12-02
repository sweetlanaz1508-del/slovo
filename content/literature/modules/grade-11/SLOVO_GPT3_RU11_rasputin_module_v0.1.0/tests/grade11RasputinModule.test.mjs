import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11RasputinModule as module, validateGrade11RasputinModule } from '../src/grade11RasputinModule.js';

test('targets grade 11 basic literature and normative element 2.21', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.normativeBasis.planning.code, '2.21');
  assert.equal(module.normativeBasis.codifier.code, '2.21');
});

test('preserves the two-hour normative block and source pages', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.normativeBasis.planning.hours, 2);
  assert.equal(module.normativeBasis.planning.printedPage, 87);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
});

test('requires one work by choice and keeps example titles non-mandatory', () => {
  assert.equal(module.manifest.minimumWorkCount, 1);
  assert.match(module.normativeBasis.planning.exactRequirement, /не менее одного произведения по выбору/);
  assert.deepEqual(module.manifest.exampleWorks, ['Живи и помни', 'Прощание с Матерой']);
  assert.equal(module.manifest.normativeWorks.length, 1);
});

test('separates planning and codifier data', () => {
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
  assert.equal(module.normativeBasis.codifier.code, '2.21');
});

test('contains all twenty methodic fields exactly once', () => {
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map(x => x.number), Array.from({length:20}, (_,i)=>i+1));
  assert.ok(module.module.fields.every(x => x.name.trim() && x.content.trim()));
});

test('contains two complete 60-minute lesson plans', () => {
  assert.equal(module.lessons.length, 2);
  for (const lesson of module.lessons) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
  }
});

test('diagnostics cover space, memory, moral/ecological conflict, character, source and transfer', () => {
  assert.equal(module.diagnostics.length, 6);
  const ids = module.diagnostics.map(x => x.skillId);
  assert.ok(ids.includes('PROPOSED.LIT11.RASPUTIN.VILLAGE_SPACE'));
  assert.ok(ids.includes('PROPOSED.LIT11.RASPUTIN.MEMORY_AND_GENERATIONS'));
  assert.ok(ids.includes('PROPOSED.LIT11.RASPUTIN.MORAL_AND_ECOLOGICAL_CONFLICT'));
  assert.ok(ids.includes('PROPOSED.LIT11.RASPUTIN.NARRATIVE_AND_CHARACTER'));
  assert.ok(ids.includes('PROPOSED.LIT11.RASPUTIN.HISTORICAL_CULTURAL_CONTEXT'));
  assert.ok(ids.includes('LIT.INFERENCE.JUSTIFY'));
});

test('does not impose ecological connection where the selected fragment does not support it', () => {
  const field = module.module.fields.find(x => x.number === 9);
  assert.match(field.content, /текстово обоснованное отсутствие/);
  assert.match(module.assessment.rule, /appropriately limit the claim/);
});

test('diagnostic prompts and evidence are complete', () => {
  assert.ok(module.diagnostics.every(x => x.prompt && x.evidence && x.scoring.length >= 2));
});

test('prevents idealization and moral simplification', () => {
  const field = module.module.fields.find(x => x.number === 13);
  assert.match(field.content, /романтизировать патриархальную деревню/);
  assert.ok(module.learnerSafety.do.includes('avoid assuming that all learners share the same family or place-based experience'));
});

test('reuses stable evidence IDs and keeps new IDs proposed', () => {
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.manifest.skillIds.filter(x => x.startsWith('PROPOSED.')).length >= 4);
});

test('contains copyright and learner-safety safeguards', () => {
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete protected works/);
  assert.ok(module.learnerSafety.doNotRequire.some(x => x.includes('personal or family stories')));
});

test('validator accepts canonical package', () => {
  assert.deepEqual(validateGrade11RasputinModule(), { valid: true, errors: [] });
});

test('validator catches hour, work count, fields and codifier errors', () => {
  const bad = structuredClone(module);
  bad.manifest.durationHours = 1;
  bad.manifest.minimumWorkCount = 2;
  bad.module.fields.pop();
  bad.normativeBasis.codifier.code = '2.20';
  const result = validateGrade11RasputinModule(bad);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes('duration')));
  assert.ok(result.errors.some(x => x.includes('minimum work count')));
  assert.ok(result.errors.some(x => x.includes('20 methodic fields')));
  assert.ok(result.errors.some(x => x.includes('codifier element')));
});

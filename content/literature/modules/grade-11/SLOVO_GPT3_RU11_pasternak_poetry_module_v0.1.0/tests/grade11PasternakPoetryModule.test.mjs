import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11PasternakPoetryModule as module, validateGrade11PasternakPoetryModule } from '../src/grade11PasternakPoetryModule.js';

test('targets grade 11 basic literature and element 2.18', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.18');
  assert.equal(module.normativeBasis.codifier.code, '2.18');
});

test('preserves 3-hour minimum and at least three selected poems', () => {
  assert.equal(module.manifest.durationHours, 3);
  assert.equal(module.manifest.normativeMinimum.poems, 3);
});

test('keeps thematic plan and codifier as separate references', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 82);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('lists programme examples without turning them into a mandatory closed list', () => {
  assert.ok(module.normativeBasis.planning.examples.length >= 9);
  assert.match(module.manifest.normativeMinimum.selection, /selected within the Federal Working Programme/);
});

test('contains all twenty methodic fields exactly once', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains three complete 60-minute lesson plans', () => {
  assert.equal(module.lessons.length, 3);
  assert.deepEqual(module.lessons.map((lesson) => lesson.durationMinutes), [60, 60, 60]);
  for (const lesson of module.lessons) {
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
    assert.ok(lesson.phases.every((phase) => phase.title && phase.action));
  }
});

test('diagnostics cover lyric world, form, thematic line, source, expressive reading and transfer', () => {
  assert.equal(module.diagnostics.length, 6);
  const ids = module.diagnostics.map((item) => item.skillId);
  for (const id of [
    'PROPOSED.LIT11.PASTERNAK.LYRIC_WORLD',
    'PROPOSED.LIT11.PASTERNAK.POETIC_FORM',
    'PROPOSED.LIT11.PASTERNAK.POET_AND_POETRY',
    'META.SOURCE.CORROBORATE',
    'PROPOSED.LIT11.PASTERNAK.EXPRESSIVE_READING',
    'LIT.EVIDENCE.EXPLAIN'
  ]) assert.ok(ids.includes(id), `missing diagnostic skill ${id}`);
});

test('diagnostic prompts and evidence are complete', () => {
  for (const item of module.diagnostics) {
    assert.ok(item.id);
    assert.ok(item.prompt.length > 30);
    assert.ok(item.evidence.length > 10);
    assert.ok(item.scoring.length >= 2);
  }
});

test('does not force a thematic label where it is not supported by the poem', () => {
  const prompt = module.diagnostics.find((item) => item.id.endsWith('.03')).prompt;
  assert.match(prompt, /Если эта линия не является ведущей/);
});

test('keeps 250-word essay requirement separate from short diagnostics', () => {
  const content = module.module.fields.map((field) => field.content).join(' ');
  assert.match(content, /не менее 250 слов/);
  assert.match(content, /короткие диагностические ответы не должны искусственно подгоняться/);
});

test('includes copyright safeguards and keeps new IDs proposed', () => {
  assert.match(module.rightsAndSources.policy, /Do not include complete protected poems/);
  assert.ok(module.manifest.skillIds.some((id) => id.startsWith('PROPOSED.')));
});

test('module validator accepts canonical package', () => {
  assert.deepEqual(validateGrade11PasternakPoetryModule(), { valid: true, errors: [] });
});

test('validator catches wrong hour count, missing field and wrong codifier', () => {
  const broken = structuredClone(module);
  broken.manifest.durationHours = 2;
  broken.module.fields = broken.module.fields.filter((field) => field.number !== 20);
  broken.normativeBasis.codifier.code = '2.17';
  const result = validateGrade11PasternakPoetryModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('duration')));
  assert.ok(result.errors.some((error) => error.includes('20 methodic fields')));
  assert.ok(result.errors.some((error) => error.includes('codifier')));
});

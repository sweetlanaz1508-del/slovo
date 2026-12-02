import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11RubtsovPoetryModule as module, validateGrade11RubtsovPoetryModule } from '../src/grade11RubtsovPoetryModule.js';

test('targets grade 11 basic literature and normative element 2.22', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.22');
  assert.equal(module.normativeBasis.codifier.code, '2.22');
});

test('preserves two-hour duration and three-poem minimum', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.manifest.normativeMinimum.poems, 3);
});

test('keeps planning and codifier references distinct and page-specific', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 88);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('retains programme examples without turning them into a closed list', () => {
  assert.ok(module.manifest.examplePoems.length >= 6);
  assert.match(module.normativeBasis.planning.exactRequirement, /не менее трех по выбору/);
  assert.match(module.normativeBasis.normativeBoundary, /not a closed mandatory list/);
});

test('contains all twenty required methodic fields exactly once', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains two complete 60-minute lesson plans', () => {
  assert.equal(module.lessons.length, 2);
  assert.deepEqual(module.lessons.map((lesson) => lesson.durationMinutes), [60, 60]);
  for (const lesson of module.lessons) {
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
    assert.ok(lesson.phases.every((phase) => phase.title && phase.action));
  }
});

test('diagnostics cover lyric situation, homeland image, detail, musicality, source and expressive reading', () => {
  assert.equal(module.diagnostics.length, 6);
  const ids = module.diagnostics.map((item) => item.skillId);
  for (const id of [
    'PROPOSED.LIT11.RUBTSOV.LYRIC_SITUATION',
    'PROPOSED.LIT11.RUBTSOV.HOMELAND_IMAGE',
    'PROPOSED.LIT11.RUBTSOV.SPACE_AND_MEMORY',
    'PROPOSED.LIT11.RUBTSOV.POETIC_MUSICALITY',
    'META.SOURCE.CORROBORATE',
    'PROPOSED.LIT11.RUBTSOV.EXPRESSIVE_READING'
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

test('does not force a single homeland interpretation or unsupported symbolism', () => {
  const text = module.module.fields.map((field) => field.content).join(' ') + module.diagnostics.map((item) => item.prompt).join(' ');
  assert.match(text, /если такая связь поддерживается самим стихотворением/);
  assert.match(text, /не подменяя анализ декларацией/);
});

test('keeps general 250-word literary essay requirement separate from short diagnostics', () => {
  const text = module.module.fields.map((field) => field.content).join(' ');
  assert.match(text, /не менее 250 слов/);
  assert.match(text, /короткие диагностические ответы не должны подгоняться под него/);
});

test('does not require private or family disclosures', () => {
  const text = module.module.fields.map((field) => field.content).join(' ') + module.rightsAndSources.privacy;
  assert.match(text, /не требовать от ученика семейных историй/i);
  assert.match(text, /Do not require students to disclose family histories/);
});

test('keeps copyright safeguards and new IDs proposed', () => {
  assert.match(module.rightsAndSources.policy, /Do not include complete protected poems/);
  assert.ok(module.manifest.skillIds.some((id) => id.startsWith('PROPOSED.')));
});

test('module validator accepts canonical package', () => {
  assert.deepEqual(validateGrade11RubtsovPoetryModule(), { valid: true, errors: [] });
});

test('validator catches incorrect duration, field count, and codifier code', () => {
  const broken = structuredClone(module);
  broken.manifest.durationHours = 3;
  broken.module.fields = broken.module.fields.filter((field) => field.number !== 20);
  broken.normativeBasis.codifier.code = '2.23';
  const result = validateGrade11RubtsovPoetryModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('duration')));
  assert.ok(result.errors.some((error) => error.includes('20 methodic fields')));
  assert.ok(result.errors.some((error) => error.includes('codifier')));
});

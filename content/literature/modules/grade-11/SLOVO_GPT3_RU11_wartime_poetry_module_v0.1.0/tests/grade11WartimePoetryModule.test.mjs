import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11WartimePoetryModule as module, validateGrade11WartimePoetryModule } from '../src/grade11WartimePoetryModule.js';

test('targets grade 11 basic literature and normative element 2.16', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.16');
  assert.equal(module.normativeBasis.codifier.code, '2.16');
});

test('preserves two-hour minimum and at least two poets with one poem each', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.manifest.normativeMinimum.poets, 2);
  assert.equal(module.manifest.normativeMinimum.poemsPerPoet, 1);
  assert.equal(module.manifest.normativeMinimum.totalPoemsMinimum, 2);
});

test('keeps thematic planning and codifier references separate', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 81);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('lists only example poets from the federal programme', () => {
  const allowed = ['Ю.В. Друнина', 'М.В. Исаковский', 'Ю.Д. Левитанский', 'С.С. Орлов', 'Д.С. Самойлов', 'К.М. Симонов', 'Б.А. Слуцкий'];
  assert.deepEqual(module.normativeBasis.planning.examples, allowed);
});

test('contains all twenty methodic fields exactly once', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains two complete 60-minute lesson plans', () => {
  assert.equal(module.lessons.length, 2);
  assert.deepEqual(module.lessons.map((lesson) => lesson.durationMinutes), [60, 60]);
  for (const lesson of module.lessons) {
    const allocated = lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0);
    assert.equal(allocated, 60);
    assert.ok(lesson.phases.every((phase) => phase.title && phase.action));
  }
});

test('diagnostics include lyric situation, form, source verification, comparison, reading and transfer', () => {
  const skills = module.diagnostics.map((item) => item.skillId);
  assert.equal(module.diagnostics.length, 6);
  for (const skill of [
    'PROPOSED.LIT11.WAR_POETRY.LYRIC_SITUATION',
    'PROPOSED.LIT11.WAR_POETRY.POETIC_FORM',
    'META.SOURCE.CORROBORATE',
    'PROPOSED.LIT11.WAR_POETRY.COMPARE_POEMS',
    'PROPOSED.LIT11.WAR_POETRY.EXPRESSIVE_READING',
    'LIT.EVIDENCE.EXPLAIN'
  ]) assert.ok(skills.includes(skill), `missing diagnostic skill ${skill}`);
});

test('diagnostic prompts and evidence are complete', () => {
  for (const item of module.diagnostics) {
    assert.ok(item.id);
    assert.ok(item.prompt.length > 30);
    assert.ok(item.evidence.length > 10);
    assert.ok(item.scoring.length >= 2);
  }
});

test('includes historical-memory focus and avoids a single imposed interpretation', () => {
  const content = module.module.fields.map((field) => field.content).join(' ').toLowerCase();
  assert.match(content, /историческ/);
  assert.match(content, /разные интерпретации|отличающиеся интерпретации/);
  assert.match(content, /лирическ/);
});

test('contains rights and learner-safety safeguards', () => {
  assert.match(module.rightsAndSources.policy, /Do not include complete poems/);
  assert.ok(module.teacherSafety.doNotRequire.some((item) => item.includes('family stories')));
  assert.ok(module.teacherSafety.do.length >= 3);
});

test('all new skill identifiers remain proposed while stable shared identifiers are reused', () => {
  const proposed = module.manifest.skillIds.filter((id) => id.startsWith('PROPOSED.'));
  assert.ok(proposed.length >= 5);
  assert.ok(module.manifest.skillIds.includes('META.SOURCE.CORROBORATE'));
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
});

test('module validator accepts the canonical package', () => {
  assert.deepEqual(validateGrade11WartimePoetryModule(), { valid: true, errors: [] });
});

test('module validator detects missing normative and methodic fields', () => {
  const broken = structuredClone(module);
  broken.manifest.durationHours = 3;
  broken.module.fields = broken.module.fields.filter((field) => field.number !== 20);
  broken.normativeBasis.codifier.code = '5.2';
  const result = validateGrade11WartimePoetryModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('duration')));
  assert.ok(result.errors.some((error) => error.includes('20 methodic fields')));
  assert.ok(result.errors.some((error) => error.includes('codifier')));
});

test('coverage patch separates planning and codifier and does not overstate integration', async () => {
  const { readFile } = await import('node:fs/promises');
  const { fileURLToPath } = await import('node:url');
  const { dirname, resolve } = await import('node:path');
  const here = dirname(fileURLToPath(import.meta.url));
  const patch = JSON.parse(await readFile(resolve(here, '../data/coverage-patch.json'), 'utf8'));
  assert.equal(patch.normativeElement.planningCode, '2.16');
  assert.equal(patch.normativeElement.codifierCode, '2.16');
  assert.equal(patch.normativeElement.planningPrintedPage, 81);
  assert.equal(patch.normativeElement.codifierPrintedPage, 125);
  assert.equal(patch.module.status, 'DRAFT / IN_REVIEW');
  assert.equal(patch.module.integrationStatus, 'NOT_INTEGRATED');
});

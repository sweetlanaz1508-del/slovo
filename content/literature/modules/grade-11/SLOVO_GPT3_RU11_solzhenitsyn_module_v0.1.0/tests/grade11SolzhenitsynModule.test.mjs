import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11SolzhenitsynModule as module, validateGrade11SolzhenitsynModule } from '../src/grade11SolzhenitsynModule.js';

test('targets grade 11 basic literature and normative element 2.19', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.19');
  assert.equal(module.normativeBasis.codifier.code, '2.19');
});

test('preserves the two-hour normative block', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.normativeBasis.planning.hours, 2);
});

test('keeps planning and codifier as separate entries', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 83);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('represents both named works and selected fragments without inventing a quota', () => {
  assert.deepEqual(module.manifest.normativeWorks, [
    'А.И. Солженицын «Один день Ивана Денисовича»',
    'А.И. Солженицын «Архипелаг ГУЛАГ» (фрагменты книги по выбору)'
  ]);
  assert.match(module.normativeBasis.distinction, /does not set a fixed numeric minimum/);
});

test('contains all twenty methodic fields exactly once', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains two complete 60-minute lesson plans', () => {
  assert.equal(module.lessons.length, 2);
  for (const lesson of module.lessons) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
    assert.ok(lesson.phases.every((phase) => phase.title && phase.action));
  }
});

test('diagnostics cover author-narrator-hero, detail, camp theme, source, comparison and transfer', () => {
  assert.equal(module.diagnostics.length, 6);
  const ids = module.diagnostics.map((item) => item.skillId);
  for (const id of [
    'PROPOSED.LIT11.SOLZHENITSYN.AUTOBIOGRAPHICAL_NARRATIVE',
    'PROPOSED.LIT11.SOLZHENITSYN.CAMP_THEME',
    'META.SOURCE.CORROBORATE',
    'PROPOSED.LIT11.SOLZHENITSYN.TESTIMONY_AND_ART',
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

test('does not reduce the two works to a single interchangeable option', () => {
  const content = module.module.fields.map((field) => field.content).join(' ');
  assert.match(content, /«Один день Ивана Денисовича»/);
  assert.match(content, /«Архипелага ГУЛАГ»/);
  assert.match(content, /не придумывать неустановленное количество фрагментов/);
});

test('separates literary text, testimony and external historical documentation', () => {
  const content = module.module.fields.map((field) => field.content).join(' ').toLowerCase();
  assert.match(content, /художественн/);
  assert.match(content, /историческ/);
  assert.match(content, /источник/);
  assert.match(content, /повествователь/);
});

test('includes learner-safety and copyright safeguards', () => {
  assert.match(module.rightsAndSources.policy, /Do not embed complete protected works/);
  assert.ok(module.learnerSafety.doNotRequire.some((item) => item.includes('family testimony')));
  assert.ok(module.learnerSafety.do.length >= 3);
});

test('keeps new skill IDs proposed and reuses stable evidence IDs', () => {
  assert.ok(module.manifest.skillIds.some((id) => id.startsWith('PROPOSED.')));
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.manifest.skillIds.includes('META.SOURCE.CORROBORATE'));
});

test('validator accepts canonical package', () => {
  assert.deepEqual(validateGrade11SolzhenitsynModule(), { valid: true, errors: [] });
});

test('validator catches hour, fields and codifier errors', () => {
  const broken = structuredClone(module);
  broken.manifest.durationHours = 3;
  broken.module.fields = broken.module.fields.filter((field) => field.number !== 20);
  broken.normativeBasis.codifier.code = '2.18';
  const result = validateGrade11SolzhenitsynModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('duration')));
  assert.ok(result.errors.some((error) => error.includes('20 methodic fields')));
  assert.ok(result.errors.some((error) => error.includes('codifier')));
});

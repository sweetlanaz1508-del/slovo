import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11WartimeDramaModule as module, validateGrade11WartimeDramaModule } from '../src/grade11WartimeDramaModule.js';

test('targets grade 11 basic literature and normative element 2.17', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.normativeBasis.planning.code, '2.17');
  assert.equal(module.normativeBasis.codifier.code, '2.17');
});

test('preserves the one-hour minimum and one play of choice', () => {
  assert.equal(module.manifest.durationHours, 1);
  assert.equal(module.manifest.normativeMinimum.plays, 1);
  assert.match(module.normativeBasis.planning.exactRequirement, /одно произведение по выбору/);
});

test('keeps thematic plan and codifier as separate references', () => {
  assert.equal(module.normativeBasis.planning.printedPage, 81);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
});

test('uses Rozov as an example, not the sole required title', () => {
  assert.equal(module.normativeBasis.planning.example, 'В.С. Розов «Вечно живые»');
  assert.match(module.manifest.normativeMinimum.selection, /choice/);
});

test('contains all twenty methodic fields exactly once', () => {
  const numbers = module.module.fields.map((field) => field.number);
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(numbers, Array.from({ length: 20 }, (_, index) => index + 1));
  assert.ok(module.module.fields.every((field) => field.name.trim() && field.content.trim()));
});

test('contains one complete 60-minute lesson plan', () => {
  assert.equal(module.lesson.durationMinutes, 60);
  assert.equal(module.lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
  assert.ok(module.lesson.phases.every((phase) => phase.title && phase.action));
});

test('diagnostics cover situation, conflict, dialogue, remarks and source verification', () => {
  assert.equal(module.diagnostics.length, 5);
  const ids = module.diagnostics.map((item) => item.skillId);
  for (const id of [
    'PROPOSED.LIT11.WAR_DRAMA.CONFLICT_ACTION',
    'PROPOSED.LIT11.WAR_DRAMA.DIALOGUE_SUBTEXT',
    'PROPOSED.LIT11.WAR_DRAMA.REMARK_STAGE_SPACE',
    'META.SOURCE.CORROBORATE'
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

test('separates dramatic text from stage production and historical fact', () => {
  const text = module.module.fields.map((field) => field.content).join(' ').toLowerCase();
  assert.match(text, /сценическ/);
  assert.match(text, /историческ/);
  assert.match(text, /ремарк/);
  assert.match(text, /подтекст/);
});

test('includes learner-safety and copyright safeguards', () => {
  assert.match(module.rightsAndSources.policy, /Do not embed the full play/);
  assert.ok(module.teacherSafety.doNotRequire.some((item) => item.includes('family stories')));
  assert.ok(module.teacherSafety.do.length >= 3);
});

test('keeps new IDs proposed and reuses stable evidence IDs', () => {
  assert.ok(module.manifest.skillIds.some((id) => id.startsWith('PROPOSED.')));
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.manifest.skillIds.includes('META.SOURCE.CORROBORATE'));
});

test('module validator accepts the canonical package', () => {
  assert.deepEqual(validateGrade11WartimeDramaModule(), { valid: true, errors: [] });
});

test('validator catches duration, field and codifier errors', () => {
  const broken = structuredClone(module);
  broken.manifest.durationHours = 2;
  broken.module.fields = broken.module.fields.filter((field) => field.number !== 20);
  broken.normativeBasis.codifier.code = '3.3';
  const result = validateGrade11WartimeDramaModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('duration')));
  assert.ok(result.errors.some((error) => error.includes('20 methodic fields')));
  assert.ok(result.errors.some((error) => error.includes('codifier')));
});

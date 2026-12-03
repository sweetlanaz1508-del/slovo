import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11ShukshinStoriesModule as module, validateGrade11ShukshinStoriesModule } from '../src/grade11ShukshinStoriesModule.js';

test('targets grade 11 basic literature and normative element 2.20', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.normativeBasis.planning.code, '2.20');
  assert.equal(module.normativeBasis.codifier.code, '2.20');
});

test('preserves the two-hour normative block', () => {
  assert.equal(module.manifest.durationHours, 2);
  assert.equal(module.normativeBasis.planning.hours, 2);
  assert.equal(module.normativeBasis.planning.printedPage, 85);
  assert.equal(module.normativeBasis.codifier.printedPage, 125);
});

test('requires at least two stories but does not impose a fixed pair', () => {
  assert.equal(module.manifest.minimumWorkCount, 2);
  assert.equal(module.normativeBasis.planning.exactRequirement, 'В.М. Шукшин. Рассказы (не менее двух по выбору).');
  assert.ok(module.normativeBasis.planning.exampleWorks.includes('Срезал'));
  assert.ok(module.normativeBasis.planning.exampleWorks.includes('Микроскоп'));
  assert.equal(module.manifest.normativeWorks.length, 1);
});

test('separates planning and codifier data', () => {
  assert.notEqual(module.normativeBasis.planning, module.normativeBasis.codifier);
  assert.equal(module.normativeBasis.codifier.exactRequirement, 'В.М. Шукшин. Рассказы (не менее двух по выбору).');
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

test('diagnostics cover narrative speech, conflict, comic, eccentricity, comparison and transfer', () => {
  assert.equal(module.diagnostics.length, 6);
  const skills = module.diagnostics.map(x => x.skillId);
  assert.ok(skills.includes('PROPOSED.LIT11.SHUKSHIN.NARRATIVE_VOICE_AND_SPEECH'));
  assert.ok(skills.includes('PROPOSED.LIT11.SHUKSHIN.MORAL_CHOICE'));
  assert.ok(skills.includes('PROPOSED.LIT11.SHUKSHIN.COMIC_AND_IRONY'));
  assert.ok(skills.includes('PROPOSED.LIT11.SHUKSHIN.CHARACTER_AND_ECCENTRICITY'));
  assert.ok(skills.includes('PROPOSED.LIT11.SHUKSHIN.STORY_COMPARISON'));
  assert.ok(skills.includes('LIT.EVIDENCE.EXPLAIN'));
});

test('diagnostic prompts and evidence are complete', () => {
  assert.ok(module.diagnostics.every(x => x.prompt && x.evidence && x.scoring.length >= 2));
});

test('does not reduce the eccentric character to a label or diagnosis', () => {
  const field = module.module.fields.find(x => x.number === 10);
  assert.match(field.content, /не как диагноз/);
  assert.ok(module.learnerSafety.do.includes('discuss character behaviour in situation and context, without stereotyping'));
});

test('keeps нравственная интерпретация open to evidence-based alternatives', () => {
  const field = module.module.fields.find(x => x.number === 15);
  assert.match(field.content, /текстовых свидетельств/);
  assert.match(module.assessment.rule, /not agreement with a preset moral verdict/);
});

test('reuses stable evidence IDs and keeps new IDs proposed', () => {
  assert.ok(module.manifest.skillIds.includes('LIT.INFERENCE.JUSTIFY'));
  assert.ok(module.manifest.skillIds.includes('LIT.EVIDENCE.EXPLAIN'));
  assert.ok(module.manifest.skillIds.filter(x => x.startsWith('PROPOSED.')).length >= 4);
});

test('contains copyright and learner-safety safeguards', () => {
  assert.match(module.manifest.copyrightPolicy, /Do not embed complete protected stories/);
  assert.ok(module.learnerSafety.doNotRequire.some(x => x.includes('personal disclosure')));
});

test('validator accepts canonical package', () => {
  assert.deepEqual(validateGrade11ShukshinStoriesModule(), { valid: true, errors: [] });
});

test('validator catches hour, minimum-story, fields and codifier errors', () => {
  const bad = structuredClone(module);
  bad.manifest.durationHours = 3;
  bad.manifest.minimumWorkCount = 1;
  bad.module.fields.pop();
  bad.normativeBasis.codifier.code = '2.21';
  const result = validateGrade11ShukshinStoriesModule(bad);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes('duration')));
  assert.ok(result.errors.some(x => x.includes('minimum story count')));
  assert.ok(result.errors.some(x => x.includes('20 methodic fields')));
  assert.ok(result.errors.some(x => x.includes('codifier element')));
});

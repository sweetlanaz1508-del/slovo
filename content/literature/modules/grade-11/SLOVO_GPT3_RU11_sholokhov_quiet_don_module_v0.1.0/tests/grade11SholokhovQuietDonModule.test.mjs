import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADE11_SHOLOKHOV_QUIET_DON_MODULE as module,
  REQUIRED_FIELDS,
  validateGrade11SholokhovQuietDonModule
} from '../src/grade11SholokhovQuietDonModule.js';
import normative from '../data/normative-traceability.json' with { type: 'json' };
import sources from '../data/source-audit.json' with { type: 'json' };

test('module contains all 20 required methodic fields', () => {
  const result = validateGrade11SholokhovQuietDonModule();
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.requiredFieldCount, 20);
  assert.equal(REQUIRED_FIELDS.length, 20);
});

test('module remains Grade 11 basic-level literature and draft', () => {
  assert.equal(module.grade, 11);
  assert.equal(module.subject, 'literature');
  assert.equal(module.level, 'basic');
  assert.equal(module.status, 'DRAFT / IN_REVIEW');
  assert.match(module.id, /^PROPOSED\./);
});

test('normative element 2.9 is mapped to exactly four hours', () => {
  assert.equal(normative.normativeElement.planningCode, '2.9');
  assert.equal(normative.normativeElement.codifierCode, '2.9');
  assert.equal(normative.normativeElement.hours, 4);
  assert.equal(module.normativeTraceability.normativeElement.hours, 4);
});

test('selected-chapters wording is preserved without inventing chapter minimum', () => {
  assert.equal(normative.normativeElement.requiredWork, 'М.А. Шолохов. Роман-эпопея «Тихий Дон» (избранные главы)');
  assert.equal(normative.normativeElement.minimumChapterCount, null);
  assert.equal(module.normativeTraceability.normativeElement.minimumChapterCount, null);
  assert.equal(normative.normativeElement.teacherChoice.includes('does not set a numeric chapter minimum'), true);
});

test('module does not claim that the whole novel is required within this element', () => {
  assert.equal(normative.normativeElement.wholeNovelRequiredByThisElement, false);
  assert.equal(normative.normativeElement.wholeNovelRequiredByThisElement, false);
  assert.equal(module.normativeTraceability.normativeElement.wholeNovelRequiredByThisElement, false);
});

test('four core lesson numbers are exactly 44 through 47', () => {
  assert.deepEqual(module.lessons.map((lesson) => lesson.number), [44, 45, 46, 47]);
  assert.deepEqual(normative.lessonPlan.filter((x) => x.countedInThematicHours).map((x) => x.lesson), [44, 45, 46, 47]);
});

test('each core lesson sums to 60 minutes and is counted once', () => {
  for (const lesson of module.lessons) {
    assert.equal(lesson.durationMinutes, 60);
    assert.equal(lesson.countedInThematicHours, true);
    assert.equal(lesson.phases.reduce((sum, phase) => sum + phase.minutes, 0), 60);
  }
});

test('lesson 48 is development of speech and not a fifth thematic hour', () => {
  const lesson = normative.lessonPlan.find((x) => x.lesson === 48);
  assert.ok(lesson);
  assert.equal(lesson.countedInThematicHours, false);
  assert.equal(lesson.classification, 'DEVELOPMENT_OF_SPEECH');
});

test('lesson 53 cross-topic essay preparation is not counted in element 2.9 hours', () => {
  const lesson = normative.lessonPlan.find((x) => x.lesson === 53);
  assert.ok(lesson);
  assert.equal(lesson.countedInThematicHours, false);
});

test('all ten normative content foci are retained', () => {
  assert.equal(normative.contentFocus.length, 10);
  for (const text of ['семьи', 'казачества', 'трагедия', 'гуманизм', 'женские судьбы', 'пейзажа', 'Толстого']) {
    assert.ok(normative.contentFocus.some((item) => item.includes(text)), `missing ${text}`);
  }
});

test('six diagnostics cover orientation, character system, context, humanism, landscape and transfer', () => {
  assert.equal(module.fields.entryDiagnostics.length, 6);
  const ids = module.fields.entryDiagnostics.map((x) => x.id);
  assert.deepEqual(ids, ['SHOLOKHOV-D1','SHOLOKHOV-D2','SHOLOKHOV-D3','SHOLOKHOV-D4','SHOLOKHOV-D5','SHOLOKHOV-D6']);
  assert.ok(module.fields.entryDiagnostics.some((x) => x.stage === 'transfer'));
});

test('rubric has six dimensions, each with explicit descriptors 0–3', () => {
  assert.equal(module.rubric.dimensions.length, 6);
  for (const dimension of module.rubric.dimensions) {
    assert.deepEqual(Object.keys(dimension.levels).sort(), ['0','1','2','3']);
  }
});

test('no federal numeric score or mastery threshold is invented', () => {
  assert.ok(module.rubric.scale.includes('не заданы'));
  assert.ok(module.fields.mastery.includes('не федеральная шкала'));
});

test('source dossier contains four distinct source types and evidence limits', () => {
  assert.equal(sources.sources.length, 5);
  const types = new Set(sources.sources.map((source) => source.type));
  assert.equal(types.size, 4);
  assert.ok(sources.sources.every((source) => source.url && source.supports.length > 0 && source.limits));
});

test('module distinguishes source types and their evidentiary limits', () => {
  assert.ok(module.fields.teacherNotes.includes('Каталог не доказывает автограф'));
  assert.ok(module.fields.normativeAndSourceBasis.includes('пределы доказательности'));
});

test('student privacy and non-disclosure safeguards are explicit', () => {
  assert.ok(module.fields.teacherNotes.includes('Не требовать личных семейных свидетельств'));
});

test('copyright-safe policy excludes complete chapters and long quotations', () => {
  assert.ok(module.rightsAndSources.policy.includes('Do not embed complete copyrighted chapters'));
  assert.equal(module.rightsAndSources.rightsStatus, 'edition_dependent_review_required');
});

test('validator rejects an invented numeric chapter minimum', () => {
  const broken = structuredClone(module);
  broken.normativeTraceability.normativeElement.minimumChapterCount = 5;
  const result = validateGrade11SholokhovQuietDonModule(broken);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('numeric minimum chapter count')));
});

test('validator rejects lesson 48 being counted among thematic hours', () => {
  const broken = structuredClone(module);
  broken.normativeTraceability.lessonPlan.find((x) => x.lesson === 48).countedInThematicHours = true;
  const result = validateGrade11SholokhovQuietDonModule(broken);
  assert.equal(result.valid, false);
});

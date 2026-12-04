import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCurriculumGrade,
  getCurriculumIndex,
  validateCurriculumFrame,
} from '../src/curriculumCatalog.js';

test('каталог разделяет программы РФ и Молдовы', () => {
  const result = getCurriculumIndex();
  const rf = result.programmes.find((item) => item.id === 'ru-rf');
  const md = result.programmes.find((item) => item.id === 'md-ru');

  assert.ok(rf);
  assert.deepEqual(rf.availableGrades.map((item) => item.grade), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(rf.availability, 'content_available_review_required');

  assert.ok(md);
  assert.equal(md.availability, 'not_loaded');
  assert.deepEqual(md.availableGrades, []);
});

test('фильтр программы возвращает только выбранную программу', () => {
  const result = getCurriculumIndex({ programme: 'md-ru' });
  assert.deepEqual(result.programmes.map((item) => item.id), ['md-ru']);
  assert.deepEqual(result.programmes[0].availableGrades, []);
});

test('учебный план 1 класса сохраняет исходное содержание и нормативную ссылку', () => {
  const result = getCurriculumGrade(1);
  assert.equal(result.programme.id, 'ru-rf');
  assert.equal(result.curriculum.grade, 1);
  assert.equal(result.curriculum.topics[0].title, 'Речь и общение');
  assert.ok(result.curriculum.topics[0].know.length > 0);
  assert.match(result.curriculum.normative.url, /^https:\/\/edsoo\.ru\//);
  assert.equal(result.metadata.topicRepresentation, 'text_fields');
  assert.equal(result.metadata.sourceMappings.declaredCount, 1);
  assert.equal(result.metadata.sourceMappings.availableCount, 1);
  assert.deepEqual(result.metadata.sourceMappings.missing, []);
});

test('детализированные units 5 и 6 классов не теряются', () => {
  const grade5 = getCurriculumGrade(5);
  const grade6 = getCurriculumGrade(6);

  assert.equal(grade5.curriculum.units.length, 90);
  assert.equal(grade6.curriculum.units.length, 40);
  assert.equal(grade5.metadata.topicsCount, 13);
});

test('списочная форма компетенций 7 класса сохраняется отдельно от текстовой формы', () => {
  const result = getCurriculumGrade(7);
  assert.equal(result.metadata.topicRepresentation, 'list_fields');
  assert.ok(Array.isArray(result.curriculum.topics[0].knowList));
  assert.ok(Array.isArray(result.curriculum.topics[0].canList));
  assert.ok(result.metadata.qualityWarnings.some((item) => item.code === 'TOPIC_EDITORIAL_REVIEW'));
  assert.equal(result.curriculum.topics[17].canList.length, 4);
  assert.equal(result.curriculum.topics[17].editorialReview.unclassifiedEntries.length, 21);
});

test('для 10 и 11 классов явно сообщается об отсутствии прямой ссылки на норматив', () => {
  for (const grade of [10, 11]) {
    const result = getCurriculumGrade(grade);
    assert.equal(result.metadata.normativeReferenceStatus, 'url_missing');
    assert.ok(result.metadata.qualityWarnings.some((item) => item.code === 'NORMATIVE_URL_MISSING'));
  }
});

test('неизвестный класс и неподдерживаемая программа отклоняются', () => {
  assert.throws(() => getCurriculumGrade(0), /от 1 до 11/);
  assert.throws(() => getCurriculumGrade(12), /от 1 до 11/);
  assert.throws(() => getCurriculumIndex({ programme: 'unknown' }), /Неизвестная учебная программа/);
  assert.throws(() => getCurriculumGrade(1, { programme: 'md-ru' }), /ещё не загружен/);
});

test('валидатор отклоняет дублирующиеся номера тем', () => {
  const frame = {
    grade: 1,
    title: 'Тестовый план',
    normative: { title: 'ФРП тест' },
    topics: [
      { n: 1, title: 'Тема 1', know: 'Знание', can: 'Умение' },
      { n: 1, title: 'Тема 2', know: 'Знание', can: 'Умение' },
    ],
  };
  assert.throws(() => validateCurriculumFrame(frame, 1), /не должны повторяться/);
});

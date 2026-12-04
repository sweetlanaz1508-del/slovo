import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCurriculumGrade,
  getCurriculumIndex,
  validateCurriculumFrame,
} from '../src/curriculumCatalog.js';

test('каталог разделяет программу РФ и две подпрограммы Молдовы', () => {
  const result = getCurriculumIndex();
  const rf = result.programmes.find((item) => item.id === 'ru-rf');
  const md = result.programmes.find((item) => item.id === 'md-ru');

  assert.ok(rf);
  assert.deepEqual(rf.availableGrades.map((item) => item.grade), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(rf.availability, 'repository_content_present_review_required');

  assert.ok(md);
  assert.equal(md.availability, 'tracks_identified_content_not_ingested');
  assert.deepEqual(md.availableGrades, []);
  assert.deepEqual(md.tracks.map((item) => item.id), ['md-ru-native', 'md-ru-national']);
});

test('подпрограмма для русскоязычных учреждений охватывает I–XII и не помечена утверждённой без подтверждения', () => {
  const result = getCurriculumIndex({ programme: 'md-ru-native' });
  const track = result.programmes[0];

  assert.equal(track.id, 'md-ru-native');
  assert.deepEqual(track.gradeRange, [1, 12]);
  assert.equal(track.approvalStatus, '2026_project_published_approval_not_confirmed');
  assert.equal(track.primarySource.edition, 'Chișinău, 2026');
  assert.equal(track.availableGrades.length, 0);
  assert.equal(track.missingGrades.length, 12);
});

test('подпрограмма русского как предмета в национальных школах ограничена V–IX', () => {
  const result = getCurriculumIndex({ programme: 'md-ru-national' });
  const track = result.programmes[0];

  assert.equal(track.id, 'md-ru-national');
  assert.deepEqual(track.gradeRange, [5, 9]);
  assert.equal(track.approvalStatus, 'cnc_approved_2026-12-04_final_signed_edition_to_be_verified');
  assert.match(track.approvalEvidence.url, /^https:\/\/edu\.gov\.md\//);
  assert.equal(track.availableGrades.length, 0);
  assert.deepEqual(track.missingGrades, [5, 6, 7, 8, 9]);
});

test('каталог РФ возвращает только выбранную программу', () => {
  const result = getCurriculumIndex({ programme: 'ru-rf' });
  assert.deepEqual(result.programmes.map((item) => item.id), ['ru-rf']);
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

test('для 12 класса РФ и неизвестной программы запросы отклоняются', () => {
  assert.throws(() => getCurriculumGrade(0), /1–11/);
  assert.throws(() => getCurriculumGrade(12), /1–11/);
  assert.throws(() => getCurriculumIndex({ programme: 'unknown' }), /Неизвестная учебная программа/);
});

test('Молдову нельзя запросить без выбора конкретной подпрограммы', () => {
  assert.throws(() => getCurriculumGrade(1, { programme: 'md-ru' }), /выберите конкретную подпрограмму/);
});

test('запросы по подпрограммам Молдовы проверяют диапазон, но не выдают черновик за импортированный план', () => {
  assert.throws(() => getCurriculumGrade(0, { programme: 'md-ru-native' }), /1–12/);
  assert.throws(() => getCurriculumGrade(13, { programme: 'md-ru-native' }), /1–12/);
  assert.throws(() => getCurriculumGrade(12, { programme: 'md-ru-native' }), /ещё не импортированы/);
  assert.throws(() => getCurriculumGrade(4, { programme: 'md-ru-national' }), /5–9/);
  assert.throws(() => getCurriculumGrade(5, { programme: 'md-ru-national' }), /ещё не импортированы/);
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

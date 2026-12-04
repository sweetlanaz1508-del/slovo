import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCurriculumGrade,
  getCurriculumIndex,
  validateCurriculumFrame,
} from '../src/curriculumCatalog.js';

test('каталог содержит одну федеральную программу РФ с московским региональным профилем', () => {
  const result = getCurriculumIndex();
  assert.equal(result.programmes.length, 1);
  const programme = result.programmes[0];

  assert.equal(programme.id, 'ru-rf');
  assert.deepEqual(programme.gradeRange, [1, 11]);
  assert.equal(programme.cityProfile.id, 'moscow');
  assert.equal(programme.cityProfile.status, 'regional_context_not_separate_federal_subject_programme');
  assert.deepEqual(programme.availableGrades.map((item) => item.grade), [1,2,3,4,5,6,7,8,9,10,11]);
  assert.deepEqual(programme.missingGrades, []);
});

test('реестр содержит три федеральные рабочие программы по уровням образования', () => {
  const programme = getCurriculumIndex().programmes[0];
  assert.deepEqual(
    programme.federalWorkingProgrammes.map((item) => [item.id, item.grades]),
    [
      ['frp-noo-ru', [1,4]],
      ['frp-ooo-ru', [5,9]],
      ['frp-soo-ru', [10,11]],
    ],
  );
  assert.ok(programme.federalWorkingProgrammes.every((item) => /^https:\/\/edsoo\.ru\//.test(item.url)));
});

test('каталог принимает только идентификатор российской программы', () => {
  const result = getCurriculumIndex({ programme: 'ru-rf' });
  assert.equal(result.programmes.length, 1);
  assert.throws(() => getCurriculumIndex({ programme: 'md-ru' }), /российской федеральной программе/);
  assert.throws(() => getCurriculumIndex({ programme: 'unknown' }), /российской федеральной программе/);
});

test('учебный план 1 класса сохраняет содержание, нормативную ссылку и source map', () => {
  const result = getCurriculumGrade(1);
  assert.equal(result.programme.id, 'ru-rf');
  assert.equal(result.metadata.region, 'moscow');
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

test('списочная форма содержания 7 класса сохраняется отдельно от текстовой формы', () => {
  const result = getCurriculumGrade(7);
  assert.equal(result.metadata.topicRepresentation, 'list_fields');
  assert.ok(Array.isArray(result.curriculum.topics[0].knowList));
  assert.ok(Array.isArray(result.curriculum.topics[0].canList));
  assert.ok(result.metadata.qualityWarnings.some((item) => item.code === 'TOPIC_EDITORIAL_REVIEW'));
  assert.equal(result.curriculum.topics[17].canList.length, 4);
  assert.equal(result.curriculum.topics[17].editorialReview.unclassifiedEntries.length, 21);
});

test('для 10 и 11 классов добавлена официальная ссылка на ФРП СОО', () => {
  const expectedUrl = 'https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_russkij-yazyk_10_11.pdf';
  for (const grade of [10,11]) {
    const result = getCurriculumGrade(grade);
    assert.equal(result.metadata.normativeReferenceStatus, 'url_present_not_independently_verified');
    assert.equal(result.curriculum.normative.url, expectedUrl);
    assert.ok(!result.metadata.qualityWarnings.some((item) => item.code === 'NORMATIVE_URL_MISSING'));
  }
});

test('все 11 классов имеют федеральную нормативную ссылку и сохраняют собственную структуру', () => {
  for (let grade=1; grade<=11; grade++) {
    const result = getCurriculumGrade(grade);
    assert.ok(result.curriculum.normative.url, 'Нет URL у ' + grade + ' класса');
    assert.ok(result.metadata.topicsCount > 0);
  }
});

test('неизвестный класс или не-RF программа отклоняются', () => {
  assert.throws(() => getCurriculumGrade(0), /от 1 до 11/);
  assert.throws(() => getCurriculumGrade(12), /от 1 до 11/);
  assert.throws(() => getCurriculumGrade(5, { programme: 'md-ru' }), /российской федеральной программе/);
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADE11_SUBJECT_RESULT_10_SCHEMA,
  validateSubjectResult10Record,
  summarizeSubjectResult10Evidence,
  validateSubjectResult10Ledger
} from '../src/grade11SubjectResult10Ledger.js';

const validRecord = {
  recordId: 'rec-001',
  taskInstanceId: 'task-platonov-bradbury-01',
  learnerRef: 'learner-A17X',
  date: '2026-11-23',
  subjectResultCode: '10',
  status: 'TEACHER_VERIFIED',
  literaryWorks: [
    { workId: 'ru-platonov-foundation-pit', culture: 'RUSSIAN', title: 'Котлован', author: 'А.П. Платонов', edition: 'Учитель укажет использованное издание' },
    { workId: 'foreign-bradbury-fahrenheit', culture: 'FOREIGN', title: '451 градус по Фаренгейту', author: 'Рэй Брэдбери', edition: 'Учитель укажет перевод и издание' }
  ],
  artInterpretations: [
    { artId: 'film-truffaut-f451', title: 'Fahrenheit 451', creator: 'François Truffaut', year: 1966, medium: 'FILM', linkedWorkId: 'foreign-bradbury-fahrenheit', source: 'BnF catalogue authority record; authorized film edition/timecode to be added by teacher' }
  ],
  studentComparison: {
    question: 'Как различаются художественные модели общественного проекта и контроля над знанием?',
    similarities: ['Оба произведения ставят вопрос о соотношении человека и общественного устройства.'],
    differences: ['Различаются исторические условия, жанровая модель и способы организации повествования.'],
    textEvidence: [
      { workId: 'ru-platonov-foundation-pit', locator: 'Учитель укажет главу/страницу', observation: 'Ученик фиксирует конкретную деталь и объясняет её функцию.' },
      { workId: 'foreign-bradbury-fahrenheit', locator: 'Учитель укажет главу/страницу', observation: 'Ученик фиксирует конкретную деталь и объясняет её функцию.' }
    ],
    artEvidence: [
      { artId: 'film-truffaut-f451', locator: 'Указать версию и таймкод', observation: 'Ученик объясняет функцию кадра/цвета или монтажа.' }
    ],
    synthesis: 'Ученик формулирует вывод и указывает границы сравнения.'
  },
  teacherReview: {
    reviewerRef: 'teacher-R4Q',
    reviewedOn: '2026-11-23',
    rubric: {
      independentComparisonQuestion: 3,
      literaryEvidence: 2,
      contextAndDifferences: 2,
      artFormAnalysis: 2,
      sourceAccuracy: 2,
      synthesis: 3
    }
  }
};

test('schema targets course-level result 10 without a numeric FPR threshold', () => {
  assert.equal(GRADE11_SUBJECT_RESULT_10_SCHEMA.resultScope, 'COURSE_LEVEL');
  assert.match(GRADE11_SUBJECT_RESULT_10_SCHEMA.recommendedAdditionalEvidence, /does not prescribe a numeric threshold/);
});

test('validates a complete evidence record with Russian and foreign literature plus film', () => {
  const result = validateSubjectResult10Record(validRecord);
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.counts.literaryWorks, 2);
  assert.equal(result.counts.artInterpretations, 1);
});

test('rejects a record missing a foreign literary work', () => {
  const invalid = structuredClone(validRecord);
  invalid.literaryWorks[1].culture = 'RUSSIAN';
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('rejects a record missing an artistic interpretation in another medium', () => {
  const invalid = structuredClone(validRecord);
  invalid.artInterpretations = [];
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('rejects an art interpretation not linked to a compared work', () => {
  const invalid = structuredClone(validRecord);
  invalid.artInterpretations[0].linkedWorkId = 'unrelated-work';
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('requires text evidence for both literary works', () => {
  const invalid = structuredClone(validRecord);
  invalid.studentComparison.textEvidence = invalid.studentComparison.textEvidence.slice(0, 1);
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('requires student to state both similarities and differences', () => {
  const invalid = structuredClone(validRecord);
  invalid.studentComparison.differences = [];
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('teacher-verified record needs six rubric scores and a review date', () => {
  const invalid = structuredClone(validRecord);
  delete invalid.teacherReview.rubric.sourceAccuracy;
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('rubric values must stay within 0–3', () => {
  const invalid = structuredClone(validRecord);
  invalid.teacherReview.rubric.artFormAnalysis = 4;
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('summary distinguishes one and repeated demonstrations but never awards mastery', () => {
  const one = summarizeSubjectResult10Evidence([validRecord]);
  assert.equal(one.evidenceStatus, 'ONE_VERIFIED_DEMONSTRATION');
  assert.equal(one.courseResultDecision, 'PENDING_HUMAN_COURSE_REVIEW');
  const second = structuredClone(validRecord);
  second.recordId = 'rec-002';
  second.taskInstanceId = 'task-another-pair-02';
  second.date = '2026-12-04';
  const two = summarizeSubjectResult10Evidence([validRecord, second]);
  assert.equal(two.evidenceStatus, 'REPEATED_VERIFIED_DEMONSTRATIONS');
  assert.equal(two.courseResultDecision, 'PENDING_HUMAN_COURSE_REVIEW');
});

test('draft or invalid records do not count as verified evidence', () => {
  const draft = structuredClone(validRecord);
  draft.status = 'DRAFT';
  const invalid = structuredClone(validRecord);
  invalid.recordId = 'rec-bad';
  invalid.studentComparison.textEvidence = [];
  const summary = summarizeSubjectResult10Evidence([draft, invalid]);
  assert.equal(summary.evidenceStatus, 'NO_VERIFIED_EVIDENCE');
  assert.equal(summary.verifiedRecords, 0);
});

test('rejects direct personal data in the record', () => {
  const invalid = structuredClone(validRecord);
  invalid.studentName = 'Иванов Иван';
  assert.equal(validateSubjectResult10Record(invalid).valid, false);
});

test('ledger rejects duplicate record IDs', () => {
  const ledger = { schemaVersion: '1.0.0', grade: 11, subjectResultCode: '10', records: [validRecord, structuredClone(validRecord)] };
  assert.equal(validateSubjectResult10Ledger(ledger).valid, false);
});

test('ledger validates an empty initial register', () => {
  const ledger = { schemaVersion: '1.0.0', grade: 11, subjectResultCode: '10', records: [] };
  assert.equal(validateSubjectResult10Ledger(ledger).valid, true);
});

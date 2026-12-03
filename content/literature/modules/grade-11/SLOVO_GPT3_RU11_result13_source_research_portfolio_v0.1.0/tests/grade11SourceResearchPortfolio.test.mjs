import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADE11_SOURCE_RESEARCH_REQUIREMENT,
  REQUIRED_PORTFOLIO_MODULE_FIELDS,
  grade11SourceResearchPortfolio,
  validateGrade11SourceResearchPortfolio,
  validateGrade11SourceEvidence,
  validateGrade11SourcePortfolio,
  summarizeGrade11SourcePortfolio
} from '../src/grade11SourceResearchPortfolio.js';

const good = {
  evidenceId: 'SRC13-001', learnerRef: 'learner-opaque-001', inquiryId: 'INQ-01',
  inquiryQuestion: 'Какая редакция произведения использована в учебном экземпляре?',
  useInStudy: 'Уточнить библиографическую основу анализа истории текста.',
  sourceType: 'library_catalogue', creatorOrInstitution: 'Российская государственная библиотека',
  title: 'Каталожная запись издания', publicationOrUpdateDate: '2024', accessedOn: '2026-11-23',
  bibliographicRecord: { catalogueId: '010000000', publisher: 'Издательство', year: '2024', pages: '320' },
  claimChecked: 'Существование конкретного издания и его выходные данные.',
  whatSourceSupports: 'Каталог подтверждает библиографическое описание указанного издания.',
  sourceLimitations: 'Запись не доказывает содержание конкретных глав и не заменяет сверку экземпляра.',
  learnerAction: ['found', 'selected', 'evaluated', 'cited'],
  teacherReview: { status: 'pending', reviewerRef: 'teacher-opaque-001', reviewedAt: null, notes: '' },
  url: 'https://example.org/catalogue/record'
};

test('normative result 13 is qualitative and has no numeric minimum invented by SLOVO', () => {
  assert.equal(GRADE11_SOURCE_RESEARCH_REQUIREMENT.subjectResultCode, '13');
  assert.equal(GRADE11_SOURCE_RESEARCH_REQUIREMENT.numericThreshold, null);
  assert.match(GRADE11_SOURCE_RESEARCH_REQUIREMENT.wordingSummary, /информационными источниками/);
});

test('portfolio module includes all 20 required methodic fields', () => {
  assert.equal(REQUIRED_PORTFOLIO_MODULE_FIELDS.length, 20);
  assert.equal(validateGrade11SourceResearchPortfolio().valid, true);
  assert.equal(validateGrade11SourceResearchPortfolio().checks.filledFields, 20);
});

test('valid library catalogue evidence needs a catalogue identifier and explicit limitations', () => {
  assert.equal(validateGrade11SourceEvidence(good).valid, true);
});

test('rejects library catalogue evidence without a catalogue number or call number', () => {
  const invalid = structuredClone(good);
  delete invalid.bibliographicRecord.catalogueId;
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('rejects a source record without source limitations', () => {
  const invalid = structuredClone(good);
  invalid.sourceLimitations = '';
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('rejects direct personal data fields', () => {
  const invalid = structuredClone(good);
  invalid.fullName = 'Ученик';
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('rejects unsupported learner actions', () => {
  const invalid = structuredClone(good);
  invalid.learnerAction = ['searched_google'];
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('rejects unsupported teacher review states', () => {
  const invalid = structuredClone(good);
  invalid.teacherReview.status = 'automatic_pass';
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('requires source provenance and bibliographic metadata', () => {
  const invalid = structuredClone(good);
  invalid.creatorOrInstitution = '';
  assert.equal(validateGrade11SourceEvidence(invalid).valid, false);
});

test('rejects duplicate evidence identifiers in one learner portfolio', () => {
  const second = { ...structuredClone(good), learnerRef: 'learner-opaque-001' };
  const result = validateGrade11SourcePortfolio([good, second]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('unique')));
});

test('portfolio summary records evidence but never infers mastery', () => {
  const summary = summarizeGrade11SourcePortfolio([good]);
  assert.equal(summary.evidenceState, 'EVIDENCE_AWAITING_TEACHER_REVIEW');
  assert.equal(summary.courseDecision, 'PENDING_HUMAN_COURSE_REVIEW');
  assert.equal(summary.masteryClaimAllowed, false);
  assert.equal(summary.normativeNumericThreshold, null);
});

test('teacher acceptance changes evidence state but not automatic mastery decision', () => {
  const accepted = structuredClone(good);
  accepted.teacherReview.status = 'accepted';
  accepted.teacherReview.reviewedAt = '2026-11-23';
  const summary = summarizeGrade11SourcePortfolio([accepted]);
  assert.equal(summary.evidenceState, 'VERIFIED_EVIDENCE_PRESENT');
  assert.equal(summary.courseDecision, 'PENDING_HUMAN_COURSE_REVIEW');
  assert.equal(summary.masteryClaimAllowed, false);
});

test('portfolio validation rejects malformed evidence while retaining human decision', () => {
  const invalid = structuredClone(good);
  invalid.accessedOn = '23.11.2026';
  const result = validateGrade11SourcePortfolio([invalid]);
  assert.equal(result.valid, false);
  assert.equal(result.summary.courseDecision, 'PENDING_HUMAN_COURSE_REVIEW');
});

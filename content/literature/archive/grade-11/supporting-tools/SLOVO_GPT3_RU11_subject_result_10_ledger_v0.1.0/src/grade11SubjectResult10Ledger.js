/**
 * Course-level evidence ledger for FPR literature subject result 10 (grade 11).
 * This is an evidence organizer, not an automatic judgement of student mastery.
 * Personal names, contact details, literary full texts and media files are not stored.
 */

const REQUIRED_RUBRIC_DIMENSIONS = [
  'independentComparisonQuestion',
  'literaryEvidence',
  'contextAndDifferences',
  'artFormAnalysis',
  'sourceAccuracy',
  'synthesis'
];

const FORBIDDEN_PERSONAL_FIELDS = new Set([
  'studentName', 'fullName', 'firstName', 'lastName', 'email', 'phone',
  'birthDate', 'address', 'passport', 'snils', 'personalData'
]);

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function collectForbiddenKeys(value, path = '$', found = []) {
  if (!value || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectForbiddenKeys(item, `${path}[${index}]`, found));
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_PERSONAL_FIELDS.has(key)) found.push(`${path}.${key}`);
    collectForbiddenKeys(child, `${path}.${key}`, found);
  }
  return found;
}

export const GRADE11_SUBJECT_RESULT_10_SCHEMA = Object.freeze({
  schemaVersion: '1.0.0',
  grade: 11,
  subject: 'literature',
  subjectResultCode: '10',
  resultScope: 'COURSE_LEVEL',
  requiredComponents: [
    'at least one Russian literary work',
    'at least one foreign literary work',
    'at least one artistic interpretation in another art form linked to a selected literary work',
    'independent comparison with evidence from both literary works and the artistic interpretation'
  ],
  recommendedAdditionalEvidence: 'Further independent demonstrations across other units and artistic media strengthen the course-level judgement; the programme does not prescribe a numeric threshold for ledger records.',
  personalDataPolicy: 'Use an opaque learnerRef. Do not store full names, contact details, birth dates, student audio/video, full literary texts, or long quotations.'
});

export function validateSubjectResult10Record(record) {
  const errors = [];
  if (!record || typeof record !== 'object') return { valid: false, errors: ['Record must be an object.'] };
  if (!isNonEmptyString(record.recordId)) errors.push('recordId is required.');
  if (!isNonEmptyString(record.taskInstanceId)) errors.push('taskInstanceId is required.');
  if (!isNonEmptyString(record.learnerRef) || !/^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$/.test(record.learnerRef)) errors.push('learnerRef must be an opaque 3–64 character reference.');
  if (!isDate(record.date)) errors.push('date must use YYYY-MM-DD.');
  if (record.subjectResultCode !== '10') errors.push('subjectResultCode must be 10.');
  if (record.status !== 'DRAFT' && record.status !== 'TEACHER_VERIFIED') errors.push('status must be DRAFT or TEACHER_VERIFIED.');

  const works = Array.isArray(record.literaryWorks) ? record.literaryWorks : [];
  if (works.length < 2) errors.push('At least two literary works are required.');
  const workIds = works.map((work) => work?.workId).filter(isNonEmptyString);
  if (new Set(workIds).size !== works.length) errors.push('Literary work IDs must be unique and present.');
  if (!works.some((work) => work?.culture === 'RUSSIAN')) errors.push('At least one Russian literary work is required.');
  if (!works.some((work) => work?.culture === 'FOREIGN')) errors.push('At least one foreign literary work is required.');
  for (const work of works) {
    if (!isNonEmptyString(work?.title) || !isNonEmptyString(work?.author) || !isNonEmptyString(work?.edition)) errors.push('Every literary work needs title, author and edition.');
    if (!['RUSSIAN', 'FOREIGN'].includes(work?.culture)) errors.push('Each literary work culture must be RUSSIAN or FOREIGN.');
  }

  const art = Array.isArray(record.artInterpretations) ? record.artInterpretations : [];
  if (art.length < 1) errors.push('At least one artistic interpretation in another art form is required.');
  for (const item of art) {
    if (!isNonEmptyString(item?.artId) || !isNonEmptyString(item?.title) || !isNonEmptyString(item?.creator) || !isNonEmptyString(item?.medium) || !isNonEmptyString(item?.source)) errors.push('Each art interpretation needs identity, medium and source.');
    if (!workIds.includes(item?.linkedWorkId)) errors.push('Each art interpretation must link to one of the listed literary works.');
    if (item?.medium === 'LITERATURE') errors.push('Art interpretation must use a different art form from literature.');
  }

  const comparison = record.studentComparison ?? {};
  if (!isNonEmptyString(comparison.question)) errors.push('Student comparison question is required.');
  if (!Array.isArray(comparison.similarities) || comparison.similarities.length < 1) errors.push('At least one supported similarity is required.');
  if (!Array.isArray(comparison.differences) || comparison.differences.length < 1) errors.push('At least one supported difference is required.');
  const textEvidence = Array.isArray(comparison.textEvidence) ? comparison.textEvidence : [];
  if (!workIds.every((id) => textEvidence.some((item) => item?.workId === id && isNonEmptyString(item?.locator) && isNonEmptyString(item?.observation)))) errors.push('Text evidence is required for every compared literary work.');
  if (!Array.isArray(comparison.artEvidence) || !comparison.artEvidence.some((item) => isNonEmptyString(item?.artId) && isNonEmptyString(item?.observation))) errors.push('Evidence from the artistic interpretation is required.');
  if (!isNonEmptyString(comparison.synthesis)) errors.push('A student synthesis is required.');

  if (record.status === 'TEACHER_VERIFIED') {
    const review = record.teacherReview ?? {};
    if (!isNonEmptyString(review.reviewerRef) || !isDate(review.reviewedOn)) errors.push('Teacher verification requires reviewerRef and reviewedOn.');
    if (!REQUIRED_RUBRIC_DIMENSIONS.every((key) => Number.isInteger(review.rubric?.[key]) && review.rubric[key] >= 0 && review.rubric[key] <= 3)) errors.push('Teacher verification requires all six rubric dimensions scored 0–3.');
  }

  const personalFieldPaths = collectForbiddenKeys(record);
  if (personalFieldPaths.length) errors.push(`Forbidden direct personal-data fields: ${personalFieldPaths.join(', ')}.`);

  return { valid: errors.length === 0, errors, counts: { literaryWorks: works.length, artInterpretations: art.length, textEvidence: textEvidence.length } };
}

export function summarizeSubjectResult10Evidence(records = []) {
  const safeRecords = Array.isArray(records) ? records : [];
  const validations = safeRecords.map((record) => ({ record, validation: validateSubjectResult10Record(record) }));
  const verified = validations.filter(({ record, validation }) => validation.valid && record.status === 'TEACHER_VERIFIED');
  const distinctTasks = new Set(verified.map(({ record }) => record.taskInstanceId));
  const uniqueRecordIds = new Set(verified.map(({ record }) => record.recordId));
  const duplicateRecordIds = verified.length !== uniqueRecordIds.size;
  let evidenceStatus = 'NO_VERIFIED_EVIDENCE';
  if (verified.length === 1 && !duplicateRecordIds) evidenceStatus = 'ONE_VERIFIED_DEMONSTRATION';
  if (verified.length >= 2 && distinctTasks.size >= 2 && !duplicateRecordIds) evidenceStatus = 'REPEATED_VERIFIED_DEMONSTRATIONS';

  return {
    subjectResultCode: '10',
    evidenceStatus,
    totalRecords: safeRecords.length,
    validRecords: validations.filter(({ validation }) => validation.valid).length,
    verifiedRecords: verified.length,
    distinctTaskInstances: distinctTasks.size,
    invalidRecordIds: validations.filter(({ validation }) => !validation.valid).map(({ record }) => record?.recordId ?? null),
    courseResultDecision: 'PENDING_HUMAN_COURSE_REVIEW',
    note: 'The ledger organizes evidence only. It never automatically marks the course-level FPR result as achieved.'
  };
}

export function validateSubjectResult10Ledger(ledger) {
  const errors = [];
  if (ledger?.schemaVersion !== '1.0.0') errors.push('schemaVersion must be 1.0.0.');
  if (ledger?.grade !== 11 || ledger?.subjectResultCode !== '10') errors.push('Ledger must target grade 11 subject result 10.');
  if (!Array.isArray(ledger?.records)) errors.push('records must be an array.');
  const records = Array.isArray(ledger?.records) ? ledger.records : [];
  const recordIds = records.map((item) => item?.recordId).filter(isNonEmptyString);
  if (new Set(recordIds).size !== recordIds.length) errors.push('recordId values must be unique.');
  records.forEach((record, index) => {
    const result = validateSubjectResult10Record(record);
    if (!result.valid) errors.push(`records[${index}]: ${result.errors.join('; ')}`);
  });
  return { valid: errors.length === 0, errors, recordCount: records.length };
}

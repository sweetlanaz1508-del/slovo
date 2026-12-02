/**
 * SLOVO grade 11 cumulative expressive-reading ledger.
 * It stores bibliographic metadata and assessment evidence only; it does not
 * store complete poems, protected passages, audio, or direct learner identifiers.
 */

export const GRADE11_EXPRESSIVE_READING_REQUIREMENT = Object.freeze({
  grade: 11,
  subject: 'literature',
  subjectResultCode: '8',
  source: 'ФРП СОО «Литература», базовый уровень, 10–11 классы, 2025',
  printedPage: 122,
  minimumDistinctWorksOrFragments: 10,
  wordingSummary: 'Выразительно читать, в том числе наизусть, не менее 10 произведений и (или) фрагментов.',
  normativeBoundary: 'Не требуется читать наизусть все десять позиций: чтение наизусть является возможным способом исполнения. Учитывается выразительное чтение произведений и/или самостоятельных фрагментов.',
  countingRule: 'Одна и та же позиция считается один раз. Повторное чтение того же произведения/фрагмента не увеличивает счётчик. Разные фрагменты одного произведения могут учитываться отдельно, если у каждого есть свой точный локатор и самостоятельная учительская верификация.',
  status: 'DRAFT / IN_REVIEW'
});

const REQUIRED_ITEM_FIELDS = [
  'itemId', 'countingKey', 'itemType', 'title', 'author', 'readingDate',
  'edition', 'performance', 'teacherVerification', 'rubric'
];

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateItem(item, index, errors) {
  const prefix = `items[${index}]`;
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    errors.push(`${prefix} must be an object`);
    return;
  }
  for (const field of REQUIRED_ITEM_FIELDS) {
    if (item[field] === undefined || item[field] === null) errors.push(`${prefix}.${field} is required`);
  }
  if (!isNonEmpty(item.itemId)) errors.push(`${prefix}.itemId must be a non-empty string`);
  if (!isNonEmpty(item.countingKey)) errors.push(`${prefix}.countingKey must be a non-empty string`);
  if (!['work', 'fragment'].includes(item.itemType)) errors.push(`${prefix}.itemType must be work or fragment`);
  if (!isNonEmpty(item.title)) errors.push(`${prefix}.title is required`);
  if (!isNonEmpty(item.author)) errors.push(`${prefix}.author is required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.readingDate ?? '')) errors.push(`${prefix}.readingDate must use YYYY-MM-DD`);
  if (!item.edition || !isNonEmpty(item.edition.publisher) || !Number.isInteger(item.edition.year)) {
    errors.push(`${prefix}.edition must include publisher and integer year`);
  }
  if (item.itemType === 'fragment' && !isNonEmpty(item.fragmentLocator)) {
    errors.push(`${prefix}.fragmentLocator is required for a separately counted fragment`);
  }
  if (item.itemType === 'work' && item.fragmentLocator) {
    errors.push(`${prefix}.fragmentLocator must be empty for a whole-work entry`);
  }
  if (!item.performance || item.performance.readAloud !== true) {
    errors.push(`${prefix}.performance.readAloud must be true to count expressive reading`);
  }
  if (item.performance && typeof item.performance.memorized !== 'boolean') {
    errors.push(`${prefix}.performance.memorized must be boolean`);
  }
  if (!['teacher_observed', 'audio_recording', 'video_recording'].includes(item.performance?.evidenceType)) {
    errors.push(`${prefix}.performance.evidenceType is invalid`);
  }
  if (!item.teacherVerification || item.teacherVerification.verified !== true || !/^\d{4}-\d{2}-\d{2}$/.test(item.teacherVerification.verifiedAt ?? '')) {
    errors.push(`${prefix}.teacherVerification must be verified and dated to count`);
  }
  if (item.status !== 'VERIFIED') errors.push(`${prefix}.status must be VERIFIED to count`);
  if (item.rubric) {
    for (const key of ['intonation', 'pace', 'logicalStress', 'pauses', 'diction', 'understanding']) {
      const value = item.rubric[key];
      if (!Number.isInteger(value) || value < 0 || value > 3) errors.push(`${prefix}.rubric.${key} must be an integer from 0 to 3`);
    }
  }
  if (item.fullTextStored === true || item.mediaStored === true) {
    errors.push(`${prefix} must not store full copyrighted text or raw media; keep external evidence references only`);
  }
}

export function validateGrade11ExpressiveReadingLedger(ledger) {
  const errors = [];
  if (ledger?.grade !== 11) errors.push('ledger.grade must be 11');
  if (ledger?.subject !== 'literature') errors.push('ledger.subject must be literature');
  if (ledger?.requirementCode !== '8') errors.push('ledger.requirementCode must be subject-result code 8');
  if (!isNonEmpty(ledger?.learnerRef)) errors.push('ledger.learnerRef must be a non-identifying reference');
  if (!Array.isArray(ledger?.items)) errors.push('ledger.items must be an array');
  const items = Array.isArray(ledger?.items) ? ledger.items : [];
  const itemIds = items.map((item) => item?.itemId).filter(isNonEmpty);
  const countingKeys = items.map((item) => item?.countingKey).filter(isNonEmpty);
  if (new Set(itemIds).size !== itemIds.length) errors.push('duplicate itemId values are not allowed');
  if (new Set(countingKeys).size !== countingKeys.length) errors.push('duplicate countingKey values are not allowed; repeat performances must not inflate the annual count');
  items.forEach((item, index) => validateItem(item, index, errors));
  if (ledger?.status !== 'DRAFT / IN_REVIEW') errors.push('ledger.status must remain DRAFT / IN_REVIEW');
  return { valid: errors.length === 0, errors, itemCount: items.length };
}

export function evaluateGrade11ExpressiveReadingLedger(ledger) {
  const validation = validateGrade11ExpressiveReadingLedger(ledger);
  const items = Array.isArray(ledger?.items) ? ledger.items : [];
  const verifiedKeys = new Set();
  for (const item of items) {
    const countable = item?.status === 'VERIFIED'
      && item?.performance?.readAloud === true
      && item?.teacherVerification?.verified === true
      && isNonEmpty(item?.countingKey);
    if (countable) verifiedKeys.add(item.countingKey);
  }
  const completed = verifiedKeys.size;
  const target = GRADE11_EXPRESSIVE_READING_REQUIREMENT.minimumDistinctWorksOrFragments;
  return {
    validLedger: validation.valid,
    errors: validation.errors,
    target,
    completed,
    remaining: Math.max(0, target - completed),
    thresholdReached: validation.valid && completed >= target,
    countIsProvisionalUntilTeacherReview: true,
    status: 'DRAFT / IN_REVIEW'
  };
}

export function createEmptyGrade11ExpressiveReadingLedger(learnerRef) {
  return {
    schemaVersion: '1.0.0',
    grade: 11,
    subject: 'literature',
    requirementCode: '8',
    learnerRef,
    targetDistinctItems: 10,
    status: 'DRAFT / IN_REVIEW',
    items: []
  };
}

export default {
  GRADE11_EXPRESSIVE_READING_REQUIREMENT,
  createEmptyGrade11ExpressiveReadingLedger,
  validateGrade11ExpressiveReadingLedger,
  evaluateGrade11ExpressiveReadingLedger
};




SLOVO_GPT3_RU11_expressive_reading_tracker_v0.1.1/.gitignore
node_modules/
.DS_Store
*.log

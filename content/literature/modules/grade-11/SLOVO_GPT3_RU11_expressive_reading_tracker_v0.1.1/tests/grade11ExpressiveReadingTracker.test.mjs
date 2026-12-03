import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADE11_EXPRESSIVE_READING_REQUIREMENT,
  createEmptyGrade11ExpressiveReadingLedger,
  validateGrade11ExpressiveReadingLedger,
  evaluateGrade11ExpressiveReadingLedger
} from '../src/grade11ExpressiveReadingTracker.js';

function makeItem(i, overrides = {}) {
  return {
    itemId: `read-${i}`,
    countingKey: `work-${i}`,
    itemType: 'work',
    title: `Произведение ${i}`,
    author: `Автор ${i}`,
    readingDate: '2026-09-01',
    edition: { publisher: 'Учебное издание', year: 2025, page: 10 + i },
    performance: { readAloud: true, memorized: i % 2 === 0, evidenceType: 'teacher_observed' },
    teacherVerification: { verified: true, verifiedAt: '2026-09-02' },
    rubric: { intonation: 2, pace: 2, logicalStress: 2, pauses: 2, diction: 2, understanding: 2 },
    status: 'VERIFIED',
    ...overrides
  };
}

test('defines the grade 11 requirement as ten expressive readings or fragments', () => {
  assert.equal(GRADE11_EXPRESSIVE_READING_REQUIREMENT.subjectResultCode, '8');
  assert.equal(GRADE11_EXPRESSIVE_READING_REQUIREMENT.minimumDistinctWorksOrFragments, 10);
});

test('creates a valid empty annual ledger without any direct learner identifier', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('learner-ref-opaque-01');
  assert.equal(validateGrade11ExpressiveReadingLedger(ledger).valid, true);
  assert.equal(evaluateGrade11ExpressiveReadingLedger(ledger).completed, 0);
  assert.equal(evaluateGrade11ExpressiveReadingLedger(ledger).remaining, 10);
});

test('counts only distinct teacher-verified oral performances', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = Array.from({ length: 10 }, (_, i) => makeItem(i + 1));
  const result = evaluateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.validLedger, true);
  assert.equal(result.completed, 10);
  assert.equal(result.thresholdReached, true);
});

test('repeated performance of the same work cannot inflate the count', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1), makeItem(2, { countingKey: 'work-1' })];
  const result = evaluateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.completed, 1);
  assert.equal(result.validLedger, false);
  assert.ok(result.errors.some((error) => error.includes('duplicate countingKey')));
});

test('separately counted fragments require a distinct, precise fragment locator', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [
    makeItem(1, { itemType: 'fragment', fragmentLocator: 'глава 2, абзацы 4–7', countingKey: 'novel-a#ch2-par4-7' }),
    makeItem(2, { itemType: 'fragment', fragmentLocator: 'глава 5, абзацы 1–3', countingKey: 'novel-a#ch5-par1-3', title: 'Один роман' })
  ];
  assert.equal(validateGrade11ExpressiveReadingLedger(ledger).valid, true);
  assert.equal(evaluateGrade11ExpressiveReadingLedger(ledger).completed, 2);
});

test('a pending or unverified performance does not count', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1, { status: 'PENDING' }), makeItem(2, { teacherVerification: { verified: false } })];
  const result = evaluateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.completed, 0);
  assert.equal(result.thresholdReached, false);
});

test('by-heart reading is optional for the ten-item threshold but must be oral', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1, { performance: { readAloud: true, memorized: false, evidenceType: 'teacher_observed' } })];
  assert.equal(validateGrade11ExpressiveReadingLedger(ledger).valid, true);
  ledger.items[0].performance.readAloud = false;
  assert.equal(validateGrade11ExpressiveReadingLedger(ledger).valid, false);
});

test('rejects missing edition metadata and invalid rubric scale', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1, { edition: { publisher: '', year: '2025' }, rubric: { intonation: 4 } })];
  const result = validateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('edition')));
  assert.ok(result.errors.some((error) => error.includes('rubric.intonation')));
});

test('does not accept storage of full copyrighted text or raw media', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1, { fullTextStored: true })];
  const result = validateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('must not store full copyrighted text')));
});


test('ten counted items do not reach the threshold if any record fails validation', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = Array.from({ length: 10 }, (_, i) => makeItem(i + 1));
  ledger.items[0].rubric = { intonation: 2 };
  const result = evaluateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.completed, 10);
  assert.equal(result.validLedger, false);
  assert.equal(result.thresholdReached, false);
});

test('requires a complete reading rubric and a valid teacher verification date', () => {
  const ledger = createEmptyGrade11ExpressiveReadingLedger('opaque-ref');
  ledger.items = [makeItem(1, { teacherVerification: { verified: true, verifiedAt: 'not-a-date' } })];
  const result = validateGrade11ExpressiveReadingLedger(ledger);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('teacherVerification')));
});

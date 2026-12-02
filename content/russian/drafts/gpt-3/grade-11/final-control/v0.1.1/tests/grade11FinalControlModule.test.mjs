import test from 'node:test';
import assert from 'node:assert/strict';
import { grade11FinalControlModule as m, validateGrade11FinalControlModule } from '../src/grade11FinalControlModule.js';
import { grade11FinalControlForms as parallelForms, validateGrade11FinalControlForms } from '../src/grade11FinalControlForms.js';

test('targets grade 11 basic-level Russian language and remains draft', () => {
  assert.equal(m.grade, 11);
  assert.equal(m.level, 'basic');
  assert.equal(m.status, 'DRAFT / IN_REVIEW');
});

test('contains 20 complete methodical fields', () => {
  assert.equal(Object.keys(m.fields).length, 20);
  assert.equal(validateGrade11FinalControlModule().valid, true);
});

test('balances five distinct one-hour assessment sessions', () => {
  assert.equal(m.sessions.length, 5);
  assert.equal(m.sessions.reduce((s, x) => s + x.hours, 0), 5);
});

test('maps every school subject result to one or more evidence tasks', () => {
  assert.equal(m.resultBlueprint.length, 13);
  assert.ok(m.resultBlueprint.every(x => x.evidence.length > 0));
});

test('keeps school codifier results distinct from content elements', () => {
  assert.deepEqual(m.normative.subjectResultCodes.slice(0, 2), ['1.1', '1.2']);
  assert.equal(new Set(m.normative.contentElementCodes).size, m.normative.contentElementCodes.length);
  assert.ok(!m.normative.subjectResultCodes.includes('2.1.10'));
});

test('includes the 150-word requirement only for the relevant essay/genre task', () => {
  assert.match(m.evidenceTasks.find(x => x.id === 'E5').expectedEvidence, /150 слов/);
  assert.equal(m.hours, 5);
});

test('keeps complete parallel forms as drafts awaiting independent expert review', () => {
  assert.equal(m.forms.A.status, 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW');
  assert.equal(m.forms.B.status, 'DRAFT_TEXTS_AWAITING_EXPERT_REVIEW');
  assert.equal(m.boundaries.parallelFormsExpertValidated, false);
  assert.equal(validateGrade11FinalControlForms().valid, true);
});

test('does not invent a federal cut score or scoring scale', () => {
  assert.equal(m.boundaries.cutScoreInvented, false);
  assert.equal(m.boundaries.federalScoringScaleInvented, false);
});

test('keeps final control distinct from six-hour revision', () => {
  assert.equal(m.boundaries.distinctFromRevisionHours, 6);
  assert.equal(m.boundaries.finalControlHours, 5);
});

test('validator rejects a four-hour plan', () => {
  const bad = structuredClone(m);
  bad.sessions[0].hours = 0;
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});

test('validator rejects a missing result-evidence link', () => {
  const bad = structuredClone(m);
  bad.resultBlueprint[0].evidence = [];
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});

test('validator rejects premature approval', () => {
  const bad = structuredClone(m);
  bad.status = 'APPROVED';
  assert.equal(validateGrade11FinalControlModule(bad).valid, false);
});


test('contains complete E1-E5 task texts, instructions and answer guidance in both forms', () => {
  for (const key of ['A', 'B']) {
    const sessions = parallelForms.forms[key].sessions;
    assert.equal(sessions.length, 5);
    assert.deepEqual(sessions.map((x) => x.evidenceTask), ['E1', 'E2', 'E3', 'E4', 'E5']);
    assert.ok(sessions.every((x) => x.instructions.length >= 3 && x.answerGuidance));
  }
});

test('parallel forms have identical duration and result-code architecture', () => {
  const a = parallelForms.forms.A.sessions;
  const b = parallelForms.forms.B.sessions;
  for (let i = 0; i < 5; i += 1) {
    assert.equal(a[i].minutes, 45);
    assert.equal(b[i].minutes, 45);
    assert.deepEqual(a[i].resultCodes, b[i].resultCodes);
    assert.equal(a[i].session, b[i].session);
  }
  assert.equal(validateGrade11FinalControlForms().valid, true);
});

test('parallel source texts are broadly comparable in length for E1-E4', () => {
  const words = (value) => value.trim().split(/\s+/u).length;
  for (let i = 0; i < 4; i += 1) {
    const wa = words(parallelForms.forms.A.sessions[i].sourceText);
    const wb = words(parallelForms.forms.B.sessions[i].sourceText);
    const ratio = Math.max(wa, wb) / Math.min(wa, wb);
    assert.ok(ratio <= 1.35, `E${i + 1} text length ratio ${ratio.toFixed(2)} exceeds 1.35`);
  }
});

test('both essay forms require at least 150 words and disclose fictional sample limitations', () => {
  for (const key of ['A', 'B']) {
    const e5 = parallelForms.forms[key].sessions[4];
    assert.match(e5.prompt, /не менее 150 слов/u);
    assert.match(e5.dataPacket.label, /вымышлен/u);
    assert.ok(e5.dataPacket.limitation.length > 20);
    assert.match(e5.answerGuidance.wordCount, /Не менее 150 слов/u);
  }
});

test('form validation rejects missing task material and missing result coverage', () => {
  const bad = structuredClone(parallelForms);
  bad.forms.A.sessions[0].sourceText = '';
  bad.forms.B.sessions[1].resultCodes = [];
  assert.equal(validateGrade11FinalControlForms(bad).valid, false);
});


test('E4 samples publicistic, scientific, conversational, artistic and official-business varieties', () => {
  for (const key of ['A', 'B']) {
    const e4 = parallelForms.forms[key].sessions[3];
    assert.ok(e4.sourceText.length > 0);
    assert.ok(e4.comparisonText.length > 0);
    assert.equal(e4.microExamples.length, 2);
    assert.match(e4.answerGuidance.classification, /научно-популяр/u);
    assert.match(e4.answerGuidance.classification, /разговорн/u);
    assert.match(e4.answerGuidance.classification, /художествен/u);
  }
});

test('the shared analytical rubric has six dimensions and anchored descriptors for scores 0-3', () => {
  assert.equal(m.rubric.length, 6);
  for (const dimension of m.rubric) {
    assert.deepEqual(Object.keys(dimension.anchors).sort(), ['0', '1', '2', '3']);
    for (const score of ['0', '1', '2', '3']) assert.ok(dimension.anchors[score].length > 15);
  }
});

test('human-readable JSON form artifact matches runtime task forms', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const jsonForms = JSON.parse(await fs.readFile(path.resolve('data/parallel-forms.json'), 'utf8'));
  assert.deepEqual(jsonForms, parallelForms);
});

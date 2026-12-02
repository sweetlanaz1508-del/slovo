import test from 'node:test';
import assert from 'node:assert/strict';
import module, { grade11AkhmatovaRequiemModule, validateGrade11AkhmatovaRequiemModule } from '../src/grade11AkhmatovaRequiemModule.js';
import traceability from '../data/normative-traceability.json' with { type: 'json' };

 test('exports the intended Grade 11 basic literature module', () => {
  assert.equal(module, grade11AkhmatovaRequiemModule);
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.manifest.subject, 'literature');
  assert.equal(module.manifest.level, 'basic');
  assert.equal(module.module.id, 'PROPOSED.LIT11.AKHMATOVA.LYRIC_WORLD_AND_REQUIEM');
});

test('has exactly twenty complete methodical fields numbered 1–20', () => {
  const fields = module.module.fields;
  assert.equal(fields.length, 20);
  assert.deepEqual(fields.map(x => x.number), Array.from({length: 20}, (_, i) => i + 1));
  assert.ok(fields.every(x => x.name.trim() && x.content.trim()));
});

test('normative minimum is at least three poems plus Requiem', () => {
  assert.equal(module.manifest.normativeMinimum.selectedPoems, 3);
  assert.equal(module.manifest.normativeMinimum.requiredLongWork, 'Поэма «Реквием»');
  assert.equal(module.manifest.normativeMinimum.examplesAreClosedList, false);
});

test('keeps thematic plan and content codifier as separate code layers', () => {
  assert.equal(module.normativeBasis.thematicPlanning.code, '2.7');
  assert.equal(module.normativeBasis.contentCodifier.code, '2.7');
  assert.equal(module.normativeBasis.thematicPlanning.printedPage, 69);
  assert.equal(module.normativeBasis.contentCodifier.printedPage, 123);
  assert.equal(module.normativeBasis.thematicPlanning.hours, 4);
});

test('core lessons match official sequence 36–39 and each account for 60 minutes', () => {
  assert.deepEqual(module.lessons.map(x => x.officialLesson), [36, 37, 38, 39]);
  assert.ok(module.lessons.every(x => x.durationMinutes === 60));
  assert.ok(module.lessons.every(x => x.phases.reduce((sum, phase) => sum + phase.minutes, 0) === 60));
});

test('does not add lessons 40–41 to Akhmatova thematic hours', () => {
  assert.match(module.normativeBasis.lessonPlanBoundary, /40–41/);
  assert.match(module.normativeBasis.lessonPlanBoundary, /не дополнительные тематические часы/);
  assert.deepEqual(traceability.boundary.excludedOfficialLessons, [40, 41]);
  assert.equal(traceability.boundary.addedHours, 0);
});

test('contains six differentiated diagnostics with evidence and scoring', () => {
  assert.equal(module.diagnostics.length, 6);
  assert.equal(new Set(module.diagnostics.map(x => x.id)).size, 6);
  assert.ok(module.diagnostics.every(x => x.prompt && x.evidence && x.scoring.length >= 3));
});

test('source review distinguishes archival and library metadata from textual proof', () => {
  const sources = module.sourceReview.sources;
  assert.ok(sources.length >= 4);
  assert.ok(sources.some(x => x.type === 'archive_catalogue'));
  assert.ok(sources.some(x => x.type === 'national_library_catalogue'));
  assert.ok(sources.some(x => x.type === 'peer_reviewed_academic_article'));
  assert.match(sources.find(x => x.type === 'archive_catalogue').use, /does not substitute for inspecting/);
});

test('does not reduce Requiem to biography or one fixed interpretation', () => {
  assert.match(module.sourceReview.interpretationPolicy, /Do not reduce Requiem to a biographical document/);
  assert.match(module.sourceReview.interpretationPolicy, /alternative genre and compositional readings/);
});

test('does not request personal trauma disclosure and avoids embedding protected texts', () => {
  assert.match(module.sourceReview.interpretationPolicy, /Do not ask students to simulate or disclose family trauma/);
  assert.match(module.rightsAndSources.policy, /Do not embed complete poems/);
  assert.equal(traceability.copyrightAndSafety.fullTextsIncluded, false);
  assert.equal(traceability.copyrightAndSafety.personalTraumaDisclosureRequired, false);
});

test('keeps course-level result 8 cumulative and separate', () => {
  assert.match(module.normativeBasis.resultLinks.note, /Result 8 is assessed cumulatively/);
  assert.match(module.normativeBasis.resultLinks.note, /separate course expressive-reading tracker/);
});

test('does not invent federal weighting or a passing threshold', () => {
  assert.match(module.assessment.rubric.scale, /не федеральная шкала/);
  assert.match(module.assessment.weighting, /No federal numerical weighting/);
});

test('all new skills remain proposed pending registry reconciliation', () => {
  const proposed = module.manifest.skillIds.filter(x => x.startsWith('PROPOSED.'));
  assert.ok(proposed.length >= 8);
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
});

test('traceability JSON matches module identity and normative boundaries', () => {
  assert.equal(traceability.normativeElement.planningCode, '2.7');
  assert.equal(traceability.normativeElement.codifierContentCode, '2.7');
  assert.equal(traceability.normativeElement.hours, 4);
  assert.equal(traceability.lessonSequence.length, 4);
  assert.equal(traceability.exampleListPolicy.startsWith('Illustrative open list'), true);
});

test('validator accepts the authored module', () => {
  assert.deepEqual(validateGrade11AkhmatovaRequiemModule(), { valid: true, errors: [] });
});

test('validator rejects wrong normative hours and lesson sequence', () => {
  const badHours = structuredClone(module);
  badHours.manifest.durationHours = 5;
  assert.equal(validateGrade11AkhmatovaRequiemModule(badHours).valid, false);
  const badLessons = structuredClone(module);
  badLessons.lessons[3].officialLesson = 41;
  assert.equal(validateGrade11AkhmatovaRequiemModule(badLessons).valid, false);
});

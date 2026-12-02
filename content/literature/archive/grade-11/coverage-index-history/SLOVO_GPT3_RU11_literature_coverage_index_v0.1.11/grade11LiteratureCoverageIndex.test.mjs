import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGrade11LiteratureCoverageReport, validateGrade11LiteratureCoverageReport } from '../src/grade11LiteratureCoverageIndex.js';
import registry from '../data/package-registry.json' with { type: 'json' };

const report = buildGrade11LiteratureCoverageReport();

test('normative report validates and retains all 34 unique elements', () => {
  assert.equal(validateGrade11LiteratureCoverageReport(report).valid, true, validateGrade11LiteratureCoverageReport(report).errors.join('; '));
  assert.equal(report.content.length, 34);
  assert.equal(new Set(report.content.map((x) => x.code)).size, 34);
});

test('all annual hours reconcile to 102: 83 content + 19 cross-section', () => {
  assert.equal(report.totals.plannedContentHours, 83);
  assert.equal(report.totals.crossSectionHours, 19);
  assert.equal(report.totals.annualHours, 102);
});

test('fifteen author/work-specific modules are registered as drafts, never complete', () => {
  assert.equal(report.totals.registeredDraftContentSpecificModules, 15);
  assert.equal(report.totals.completedContentSpecificModules, 0);
  assert.equal(report.totals.unregisteredContentSpecificModules, 19);
  for (const code of ['1.3','2.2','2.3','2.7','2.9','2.14','2.15','2.16','2.17','2.18','2.19','2.20','2.21','2.22','2.23']) {
    const row = report.content.find((x) => x.code === code);
    assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
    assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
  }
});


test('registers Gorky for content element 1.3 with exactly five thematic-plan hours', () => {
  const row = report.content.find((x) => x.code === '1.3');
  assert.equal(row.hours, 5);
  assert.equal(row.contentSpecificModule.id, 'PROPOSED.LIT11.GORKY.STORY_AND_DRAMA.POETIC_WORLD');
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
  assert.equal(row.contentSpecificModule.hours, 5);
  assert.match(row.contentSpecificModule.note, /резервный урок/);
});

test('registers Blok for content element 2.2 with four hours, three poems and the required poem Twelve', () => {
  const row = report.content.find((x) => x.code === '2.2');
  const pkg = registry.contentSpecificModules['2.2'];
  assert.equal(row.hours, 4);
  assert.equal(pkg.id, 'PROPOSED.LIT11.BLOCK.POETIC_WORLD_AND_TWELVE');
  assert.equal(pkg.minimumPoems, 3);
  assert.equal(pkg.requiredLongWork, '«Двенадцать»');
  assert.equal(pkg.examplesAreClosedList, false);
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
});

test('Blok speech-development lesson 31 is cross-section and not counted in the four thematic hours', () => {
  const pkg = registry.contentSpecificModules['2.2'];
  assert.deepEqual(pkg.coreLessonNumbers, [18, 19, 20, 21]);
  assert.equal(pkg.relatedSpeechLesson.lesson, 31);
  assert.equal(pkg.relatedSpeechLesson.countedInThematicHours, false);
  assert.equal(pkg.relatedSpeechLesson.classification, 'CROSS_SECTION_DEVELOPMENT_OF_SPEECH');
  assert.equal(pkg.hours, report.content.find((x) => x.code === '2.2').hours);
});


test('registers Mayakovsky for content element 2.3 with four hours, three poems and the required poem Cloud in Trousers', () => {
  const row = report.content.find((x) => x.code === '2.3');
  const pkg = registry.contentSpecificModules['2.3'];
  assert.equal(row.hours, 4);
  assert.equal(pkg.id, 'PROPOSED.LIT11.MAYAKOVSKY.POETIC_INNOVATION_AND_CLOUD');
  assert.equal(pkg.minimumPoems, 3);
  assert.equal(pkg.requiredLongWork, '«Облако в штанах»');
  assert.equal(pkg.examplesAreClosedList, false);
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
});

test('Mayakovsky speech-development lesson 31 is cross-section and not counted in the four thematic hours', () => {
  const pkg = registry.contentSpecificModules['2.3'];
  assert.deepEqual(pkg.coreLessonNumbers, [24,25,26,27]);
  assert.equal(pkg.relatedSpeechLesson.lesson, 31);
  assert.equal(pkg.relatedSpeechLesson.countedInThematicHours, false);
  assert.equal(pkg.relatedSpeechLesson.classification, 'CROSS_SECTION_DEVELOPMENT_OF_SPEECH');
  assert.equal(pkg.hours, report.content.find((x) => x.code === '2.3').hours);
});

test('registers Akhmatova for content element 2.7 with four hours, three poems and the required poem Requiem', () => {
  const row = report.content.find((x) => x.code === '2.7');
  const pkg = registry.contentSpecificModules['2.7'];
  assert.equal(row.hours, 4);
  assert.equal(pkg.id, 'PROPOSED.LIT11.AKHMATOVA.LYRIC_WORLD_AND_REQUIEM');
  assert.equal(pkg.minimumPoems, 3);
  assert.equal(pkg.requiredLongWork, '«Реквием»');
  assert.equal(pkg.examplesAreClosedList, false);
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
});

test('Akhmatova core lessons 36–39 account for four hours and lessons 40–41 remain cross-section assessment', () => {
  const pkg = registry.contentSpecificModules['2.7'];
  assert.deepEqual(pkg.coreLessonNumbers, [36,37,38,39]);
  assert.deepEqual(pkg.relatedAssessmentBlock.lessons, [40,41]);
  assert.equal(pkg.relatedAssessmentBlock.countedInThematicHours, false);
  assert.equal(pkg.hours, report.content.find((x) => x.code === '2.7').hours);
});

test('validator rejects Akhmatova course-control lessons being counted as thematic hours', () => {
  const invalid = structuredClone(report);
  invalid.registries.contentSpecificModules['2.7'].relatedAssessmentBlock.countedInThematicHours = true;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});

test('registers Sholokhov for content element 2.9 as selected chapters with four hours and no numeric chapter minimum', () => {
  const row = report.content.find((x) => x.code === '2.9');
  const pkg = registry.contentSpecificModules['2.9'];
  assert.equal(row.hours, 4);
  assert.equal(pkg.id, 'PROPOSED.LIT11.SHOLOKHOV.QUIET_DON.EPIC_AND_HUMANISM');
  assert.equal(pkg.readingRequirement, 'SELECTED_CHAPTERS');
  assert.equal(pkg.minimumChapterCount, null);
  assert.equal(pkg.wholeNovelRequiredByThisElement, false);
  assert.equal(pkg.editionMapRequired, true);
  assert.equal(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
});

test('Sholokhov core lessons 44–47 account for four hours; lessons 48 and 53 remain cross-section', () => {
  const pkg = registry.contentSpecificModules['2.9'];
  assert.deepEqual(pkg.coreLessonNumbers, [44,45,46,47]);
  assert.equal(pkg.relatedSpeechLesson.lesson, 48);
  assert.equal(pkg.relatedSpeechLesson.countedInThematicHours, false);
  assert.equal(pkg.relatedEssayLesson.lesson, 53);
  assert.equal(pkg.relatedEssayLesson.countedInThematicHours, false);
  assert.equal(pkg.hours, report.content.find((x) => x.code === '2.9').hours);
});

test('validator rejects a numeric chapter minimum or cross-section lessons counted for Sholokhov', () => {
  const invalidMinimum = structuredClone(report);
  invalidMinimum.registries.contentSpecificModules['2.9'].minimumChapterCount = 4;
  assert.equal(validateGrade11LiteratureCoverageReport(invalidMinimum).valid, false);
  const invalidSpeech = structuredClone(report);
  invalidSpeech.registries.contentSpecificModules['2.9'].relatedSpeechLesson.countedInThematicHours = true;
  assert.equal(validateGrade11LiteratureCoverageReport(invalidSpeech).valid, false);
  const invalidEssay = structuredClone(report);
  invalidEssay.registries.contentSpecificModules['2.9'].relatedEssayLesson.countedInThematicHours = true;
  assert.equal(validateGrade11LiteratureCoverageReport(invalidEssay).valid, false);
});

test('specific module duration exactly matches the corresponding normative element', () => {
  for (const [code, pkg] of Object.entries(registry.contentSpecificModules)) {
    assert.equal(report.content.find((x) => x.code === code).hours, pkg.hours);
  }
});

test('generic skills never complete a content element; author-specific drafts remain explicitly incomplete', () => {
  for (const row of report.content.filter((x) => x.availableGenericSkillModules.length)) {
    if (row.contentSpecificModule.status === 'REGISTERED_DRAFT_IN_REVIEW') {
      assert.equal(row.contentSpecificModule.completion, 'NOT_COMPLETE_AWAITING_EXPERT_REVIEW');
    } else {
      assert.notEqual(row.contentSpecificModule.status, 'COMPLETE');
    }
  }
});

test('people and foreign literature modules are registered as routes, not work-specific completion', () => {
  for (const code of ['4','5.1','5.2','5.3']) {
    const row = report.content.find((x) => x.code === code);
    assert.ok(row.availableContentRouteModules.length > 0);
    assert.notEqual(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  }
});

test('historical memory is cross-cutting support, not a substitute for content-specific modules', () => {
  for (const code of ['2.13','2.14','2.15','2.16','2.17']) {
    const row = report.content.find((x) => x.code === code);
    assert.ok(row.availableCrossCuttingModules.some((m) => m.id === registry.crossCuttingModules.historicalMemory.id));
  }
  assert.equal(report.content.find((x) => x.code === '2.13').contentSpecificModule.status, 'CROSS_CUTTING_SUPPORT_ONLY_SPECIFIC_MODULE_REQUIRED');
});

test('result 10 cross-topic package is attached to 2.11 and 5.1 without completing either element', () => {
  for (const code of ['2.11','5.1']) {
    const row = report.content.find((x) => x.code === code);
    assert.ok(row.availableCrossCuttingModules.some((m) => m.subjectResultCode === '10'));
    assert.notEqual(row.contentSpecificModule.status, 'REGISTERED_DRAFT_IN_REVIEW');
  }
});

test('course-level result 8 and result 10 evidence are kept separate from content modules', () => {
  assert.equal(report.resultCoverage.independentRequirements.result8.minimumDistinctWorksOrFragments, 10);
  assert.equal(report.resultCoverage.independentRequirements.result10.subjectResultCode, '10');
  assert.match(report.resultCoverage.independentRequirements.result8.status, /REGISTERED_DRAFT/);
  assert.match(report.resultCoverage.independentRequirements.result10.status, /REGISTERED_DRAFT/);
});

test('250-word essay rule is not applied to short diagnostics', () => {
  assert.equal(report.resultCoverage.independentRequirements.result12.minimumEssayWords, 250);
  assert.equal(report.resultCoverage.independentRequirements.result12.appliesToShortEntryDiagnostics, false);
});

test('official conflict on content element 2.13 is preserved', () => {
  const war = report.content.find((x) => x.code === '2.13');
  assert.equal(war.sourceConflict.status, 'CONFLICT_IN_OFFICIAL_FRP');
  assert.equal(war.sourceConflict.thematicPlanMinimumAuthors, 3);
  assert.equal(war.sourceConflict.codifierMinimumAuthors, 2);
});

test('thematic plan and codifier codes remain separate where numbering differs', () => {
  assert.equal(report.content.find((x) => x.code === '3.2').planCode, '4.1');
  assert.equal(report.content.find((x) => x.code === '3.3').planCode, '5.1');
  assert.equal(report.content.find((x) => x.code === '5.1').planCode, '7.1');
});

test('every linked package has Dropbox provenance and a content hash', () => {
  const all = [
    ...Object.values(registry.genericSkillModules),
    ...Object.values(registry.contentRouteModules),
    ...Object.values(registry.crossCuttingModules),
    ...Object.values(registry.courseEvidenceModules),
    ...Object.values(registry.contentSpecificModules)
  ];
  assert.ok(all.length >= 20);
  for (const pkg of all) {
    assert.ok(pkg.sourcePackage);
    assert.ok(pkg.path);
    assert.ok(pkg.fileId?.startsWith('id:'));
    assert.ok(pkg.size > 0);
    assert.match(pkg.dropboxContentHash, /^[a-f0-9]{64}$/);
  }
});

test('validator rejects false completion of a draft module', () => {
  const invalid = structuredClone(report);
  invalid.content.find((x) => x.code === '2.23').contentSpecificModule.status = 'COMPLETE';
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});

test('validator rejects removal of an existing work-specific mapping', () => {
  const invalid = structuredClone(report);
  invalid.totals.registeredDraftContentSpecificModules = 2;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});

test('validator rejects broken annual hour total', () => {
  const invalid = structuredClone(report);
  invalid.totals.annualHours = 99;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});


test('registers a separate course-level source research portfolio for result 13', () => {
  const item = report.resultCoverage.independentRequirements.result13;
  assert.equal(item.subjectResultCode, '13');
  assert.equal(item.id, registry.courseEvidenceModules.sourceResearchResult13.id);
  assert.equal(item.status, 'REGISTERED_DRAFT_COURSE_EVIDENCE_IN_REVIEW');
  assert.equal(item.automaticMastery, false);
  assert.equal(item.mastery, 'PENDING_REAL_LEARNER_EVIDENCE_AND_TEACHER_VERIFICATION');
});

test('result 13 does not impose a fictional minimum source count', () => {
  assert.equal(report.resultCoverage.independentRequirements.result13.normativeNumericThreshold, null);
});

test('source research portfolio has Dropbox provenance and a draft-only status', () => {
  const item = registry.courseEvidenceModules.sourceResearchResult13;
  assert.ok(item.fileId.startsWith('id:'));
  assert.ok(item.size > 0);
  assert.match(item.dropboxContentHash, /^[a-f0-9]{64}$/);
  assert.equal(item.status, 'REGISTERED_DRAFT_COURSE_EVIDENCE_IN_REVIEW');
});

test('validator rejects automatic mastery for result 13', () => {
  const invalid = structuredClone(report);
  invalid.resultCoverage.independentRequirements.result13.automaticMastery = true;
  assert.equal(validateGrade11LiteratureCoverageReport(invalid).valid, false);
});


test('result 13 portfolio Dropbox content hash matches the verified Dropbox metadata', () => {
  assert.equal(registry.courseEvidenceModules.sourceResearchResult13.dropboxContentHash, 'bfd911d36e1bbdb51032e49b1c20cc1b391d5879028aa525ae689a9f50a0ce44');
});

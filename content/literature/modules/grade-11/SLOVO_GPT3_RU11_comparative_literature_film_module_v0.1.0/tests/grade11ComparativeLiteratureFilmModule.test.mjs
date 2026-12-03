import test from 'node:test';
import assert from 'node:assert/strict';
import {
  grade11ComparativeLiteratureFilmModule as module,
  validateGrade11ComparativeLiteratureFilmModule
} from '../src/grade11ComparativeLiteratureFilmModule.js';

const valid = validateGrade11ComparativeLiteratureFilmModule();

test('module targets class 11 literature subject result 10', () => {
  assert.equal(module.manifest.grade, 11);
  assert.equal(module.normativeBasis.subjectResult.code, '10');
  assert.equal(module.normativeBasis.subjectResult.printedPage, 122);
  assert.equal(valid.valid, true, valid.errors.join('; '));
});

test('retains two distinct FPR content elements and their printed pages', () => {
  const byCode = Object.fromEntries(module.normativeBasis.contentElements.map((item) => [item.code, item]));
  assert.equal(byCode['2.11'].printedPage, 124);
  assert.equal(byCode['5.1'].printedPage, 126);
  assert.deepEqual(byCode['2.11'].lessonAnchors, [54, 55]);
  assert.deepEqual(byCode['5.1'].lessonAnchors, [96, 97]);
});

test('does not falsely imply that the FPR prescribes the selected pair or film', () => {
  assert.ok(module.normativeBasis.boundaries.some((item) => item.includes('SLOVO pilot choice')));
  assert.ok(module.normativeBasis.boundaries.some((item) => item.includes('not of Platonov')));
});

test('does not add hours to the 102-hour FPR course', () => {
  assert.equal(module.manifest.additionalFederalHours, 0);
  const invalid = structuredClone(module);
  invalid.manifest.additionalFederalHours = 1;
  assert.equal(validateGrade11ComparativeLiteratureFilmModule(invalid).valid, false);
});

test('contains all twenty methodic fields exactly once', () => {
  assert.equal(module.module.fields.length, 20);
  assert.deepEqual(module.module.fields.map((item) => item.number), Array.from({ length: 20 }, (_, i) => i + 1));
});

test('contains six unique diagnostics including two texts, film analysis and transfer', () => {
  assert.equal(module.diagnostics.length, 6);
  assert.equal(new Set(module.diagnostics.map((item) => item.id)).size, 6);
  assert.ok(module.diagnostics.some((item) => item.id.endsWith('.04')));
  assert.ok(module.diagnostics.some((item) => item.id.endsWith('.05')));
  assert.ok(module.diagnostics.some((item) => item.id.endsWith('.06')));
});

test('requires film-language evidence, not just a plot summary', () => {
  assert.ok(module.filmAnalysisGuide.dimensions.some((item) => item.id === 'FRAMING'));
  assert.ok(module.filmAnalysisGuide.dimensions.some((item) => item.id === 'EDITING'));
  assert.ok(module.filmAnalysisGuide.dimensions.some((item) => item.id === 'SOUND_MUSIC'));
  assert.match(module.diagnostics[4].evidence, /таймкод/);
});

test('keeps adaptation boundaries explicit', () => {
  assert.match(module.normativeBasis.boundaries[2], /not of Platonov/);
  assert.ok(module.sourceDossier.sourceRules.some((item) => item.includes('not present')) === false);
  assert.ok(module.sourceDossier.sourceRules.some((item) => item.includes('Do not collapse')));
});

test('uses independent scholarly and catalogue sources for the film dossier', () => {
  assert.match(module.sourceDossier.film.authoritativeCatalogue.url, /bnf\.fr/);
  assert.match(module.sourceDossier.film.scholarlyChapter.url, /academic\.oup\.com/);
  assert.equal(module.sourceDossier.film.year, 1966);
  assert.equal(module.sourceDossier.film.adaptedFrom, 'Ray Bradbury, Fahrenheit 451');
});

test('keeps module and skill IDs proposed and status in review', () => {
  assert.match(module.manifest.moduleId, /^PROPOSED\./);
  assert.equal(module.manifest.status, 'DRAFT / IN_REVIEW');
  const invalid = structuredClone(module);
  invalid.manifest.status = 'APPROVED';
  assert.equal(validateGrade11ComparativeLiteratureFilmModule(invalid).valid, false);
});

test('requires both literary works as evidence for full comparison', () => {
  assert.ok(module.expectedEvidence.some((item) => item.includes('each novel')));
  assert.ok(module.rubric.dimensions.some((item) => item.id === 'LITERARY_EVIDENCE'));
});

test('does not embed protected literary texts or film media', () => {
  assert.match(module.manifest.copyrightPolicy, /No complete novels/);
  assert.ok(!JSON.stringify(module).includes('data:video'));
});

test('rejects duplicated diagnostic IDs', () => {
  const invalid = structuredClone(module);
  invalid.diagnostics[1].id = invalid.diagnostics[0].id;
  assert.equal(validateGrade11ComparativeLiteratureFilmModule(invalid).valid, false);
});

test('rejects duplicated methodic field numbers', () => {
  const invalid = structuredClone(module);
  invalid.module.fields[1].number = invalid.module.fields[0].number;
  assert.equal(validateGrade11ComparativeLiteratureFilmModule(invalid).valid, false);
});

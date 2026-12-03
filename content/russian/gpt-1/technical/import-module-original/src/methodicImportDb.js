/** SQLite adapter that connects the package-import workflow to methodicSources.js. */
import { getDb } from './db.js';
import { teacherId } from './repo.js';
import {
  ensureMethodicSourcesSchema,
  createMethodicSource,
  createMethodicFragment,
  getMethodicSource,
  listMethodicSources,
} from './methodicSources.js';
import {
  importMethodicSourcePackage,
  methodicSourceFingerprint,
  previewMethodicSourcePackage,
  validateMethodicSourcePackage,
} from './methodicImport.js';

function databaseImportDependencies() {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const tid = teacherId();
  return {
    createSource: createMethodicSource,
    getSource: getMethodicSource,
    findSourceByFingerprint: (fingerprint) => listMethodicSources({ status: 'all' })
      .find((source) => methodicSourceFingerprint(source) === fingerprint) ?? null,
    listFragments: (sourceId) => {
      // Ownership is checked by the existing service before the teacher-scoped query.
      getMethodicSource(sourceId);
      return db.prepare(`
        SELECT fragment_type AS kind, subject, grade_min AS gradeMin, grade_max AS gradeMax,
               content, paragraph_ref AS paragraphRef, exercise_ref AS exerciseRef,
               page_start AS pageStart, page_end AS pageEnd
        FROM methodic_fragments
        WHERE source_id = ? AND teacher_id = ? AND review_status <> 'archived'
      `).all(sourceId, tid);
    },
    createFragment: createMethodicFragment,
    transaction: (callback) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = callback();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch { /* preserve the original failure */ }
        throw error;
      }
    },
  };
}

/** Preview against current teacher's SQLite records without writing anything. */
export function previewMethodicSourcePackageInDb(payload, options = {}) {
  const normalized = validateMethodicSourcePackage(payload);
  const dependencies = databaseImportDependencies();
  const matchingSource = dependencies.findSourceByFingerprint(methodicSourceFingerprint(normalized.source));
  const selectedSource = options.sourceId ? getMethodicSource(options.sourceId) : matchingSource;
  const existingFragments = selectedSource ? dependencies.listFragments(selectedSource.id) : [];
  return previewMethodicSourcePackage(payload, { existingSource: selectedSource, existingFragments });
}

/** Import into the current teacher's SQLite library in a single transaction. */
export function importMethodicSourcePackageToDb(payload, options = {}) {
  return importMethodicSourcePackage(payload, databaseImportDependencies(), options);
}

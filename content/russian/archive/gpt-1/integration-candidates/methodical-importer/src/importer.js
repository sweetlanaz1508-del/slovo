'use strict';
const V = require('./validator');

class MethodicalImporter {
  constructor(adapter, options = {}) {
    if (!adapter) throw new Error('Требуется адаптер БД.');
    this.adapter = adapter;
    this.options = options;
  }
  _assertTeacherId(teacherId) {
    if (!teacherId || typeof teacherId !== 'string' || !teacherId.trim()) {
      throw new Error('Не указан идентификатор преподавателя.');
    }
    return teacherId.trim();
  }
  preview(teacherId, rawPackage) {
    const ownerId = this._assertTeacherId(teacherId);
    const val = V.validateAndNormalizePackage(rawPackage, this.options);
    const report = {
      canImport: false,
      isDuplicatePackage: false,
      packageSha256: val.packageSha256,
      summary: {
        sourcesToCreate: 0,
        existingSourcesToReuse: 0,
        fragmentsToCreate: 0,
        duplicateFragmentsSkipped: 0,
        errorsCount: val.errors.length,
        warningsCount: val.warnings.length,
        missingInfoCount: val.missingInfo.length
      },
      sourcesToAdd: [],
      existingSources: [],
      fragmentsToImport: [],
      duplicates: {
        inPackageSources: val.duplicateSourcesInPackage,
        inPackageFragments: [],
        alreadyInDatabase: []
      },
      missingInfo: val.missingInfo,
      warnings: val.warnings,
      errors: val.errors
    };
    if (!val.valid) return report;

    const pkg = val.normalizedPackage;
    const batch = this.adapter.findImportBatch(ownerId, pkg.packageSha256);
    if (batch) {
      report.isDuplicatePackage = true;
      report.warnings.push({
        code: 'PACKAGE_ALREADY_IMPORTED',
        path: '$',
        message: 'Идентичный пакет уже импортирован: ' + batch.imported_at
      });
    }
    for (const src of pkg.sources) {
      if (src.duplicateFragmentsInSource.length > 0) {
        report.duplicates.inPackageFragments.push(
          ...src.duplicateFragmentsInSource.map(d => ({
            sourceTitle: src.title, ...d
          }))
        );
      }
      const dbSrc = this.adapter.findSourceByFingerprint(
        ownerId, src.sourceFingerprint
      );
      if (dbSrc) {
        report.existingSources.push({
          existingSourceId: dbSrc.id,
          title: dbSrc.title,
          authors: JSON.parse(dbSrc.authors_json),
          publicationYear: dbSrc.publication_year,
          verificationStatus: dbSrc.verification_status,
          approvalStatus: dbSrc.approval_status
        });
        report.summary.existingSourcesToReuse += 1;
      } else {
        report.sourcesToAdd.push({
          title: src.title,
          authors: src.authors,
          publisher: src.publisher,
          publicationYear: src.publicationYear,
          edition: src.edition,
          subject: src.subject,
          gradeRange: src.gradeMin + '-' + src.gradeMax,
          initialVerificationStatus: 'unverified',
          initialApprovalStatus: 'pending'
        });
        report.summary.sourcesToCreate += 1;
      }
      for (const frag of src.fragments) {
        const dbFrag = dbSrc
          ? this.adapter.findFragmentByFingerprint(
              ownerId, dbSrc.id, frag.fragmentFingerprint
            )
          : null;
        if (dbFrag) {
          report.duplicates.alreadyInDatabase.push({
            sourceTitle: src.title,
            existingFragmentId: dbFrag.id,
            pageStart: frag.pageStart,
            paragraph: frag.paragraph,
            exerciseNumber: frag.exerciseNumber
          });
          report.summary.duplicateFragmentsSkipped += 1;
        } else {
          report.fragmentsToImport.push({
            sourceTitle: src.title,
            targetSourceId: dbSrc ? dbSrc.id : null,
            pageStart: frag.pageStart,
            pageEnd: frag.pageEnd,
            paragraph: frag.paragraph,
            exerciseNumber: frag.exerciseNumber,
            fragmentKind: frag.fragmentKind,
            textLength: frag.rawText.length,
            hasTeacherNotes: Boolean(frag.teacherNotes),
            initialVerificationStatus: 'unverified',
            initialApprovalStatus: 'pending'
          });
          report.summary.fragmentsToCreate += 1;
        }
      }
    }
    report.summary.warningsCount = report.warnings.length;
    report.canImport = val.valid && report.summary.fragmentsToCreate > 0;
    return report;
  }
  importPackage(teacherId, rawPackage, importOptions = {}) {
    const ownerId = this._assertTeacherId(teacherId);
    const val = V.validateAndNormalizePackage(rawPackage, this.options);
    if (!val.valid) {
      return {
        success: false, rolledBack: false,
        reason: 'VALIDATION_FAILED', errors: val.errors,
        warnings: val.warnings, missingInfo: val.missingInfo
      };
    }
    const pkg = val.normalizedPackage;
    const batch = this.adapter.findImportBatch(ownerId, pkg.packageSha256);
    if (batch && !importOptions.allowReimportWithNewFragments) {
      return {
        success: false, rolledBack: false,
        reason: 'DUPLICATE_PACKAGE_DETECTED',
        message: 'Пакет уже загружен: ' + batch.imported_at,
        existingBatch: batch, warnings: val.warnings
      };
    }
    const stats = {
      sourcesCreated: 0, sourcesReused: 0,
      fragmentsCreated: 0, fragmentsSkippedDuplicate: 0,
      createdSourceIds: [], createdFragmentIds: []
    };
    try {
      this.adapter.runInTransaction(() => {
        for (const src of pkg.sources) {
          let dbSrc = this.adapter.findSourceByFingerprint(
            ownerId, src.sourceFingerprint
          );
          if (!dbSrc) {
            dbSrc = this.adapter.insertSource(ownerId, src);
            stats.sourcesCreated += 1;
            stats.createdSourceIds.push(dbSrc.id);
          } else {
            stats.sourcesReused += 1;
          }
          for (const frag of src.fragments) {
            if (typeof importOptions._onBeforeFragmentInsert === 'function') {
              importOptions._onBeforeFragmentInsert(frag, stats);
            }
            const exFrag = this.adapter.findFragmentByFingerprint(
              ownerId, dbSrc.id, frag.fragmentFingerprint
            );
            if (exFrag) {
              stats.fragmentsSkippedDuplicate += 1;
              continue;
            }
            const ins = this.adapter.insertFragment(ownerId, dbSrc.id, frag);
            stats.fragmentsCreated += 1;
            stats.createdFragmentIds.push(ins.id);
          }
        }
        if (!batch) {
          this.adapter.recordImportBatch(ownerId, {
            packageSha256: pkg.packageSha256,
            packageLabel: pkg.packageLabel,
            sourcesCreated: stats.sourcesCreated,
            sourcesReused: stats.sourcesReused,
            fragmentsCreated: stats.fragmentsCreated,
            fragmentsSkippedDuplicate: stats.fragmentsSkippedDuplicate
          });
        }
      });
      return {
        success: true, rolledBack: false,
        packageSha256: pkg.packageSha256, stats,
        warnings: val.warnings, missingInfo: val.missingInfo
      };
    } catch (err) {
      return {
        success: false, rolledBack: true,
        reason: 'TRANSACTION_ROLLED_BACK',
        message: 'Откат транзакции: ' + err.message,
        errors: [{ code: 'IMPORT_TRANSACTION_ERROR', path: '$', message: err.message }],
        warnings: val.warnings
      };
    }
  }
  verifySource(teacherId, sourceId, verifierId, usageBasisOverride) {
    const ownerId = this._assertTeacherId(teacherId);
    if (!verifierId || !String(verifierId).trim()) throw new Error('Нет verifierId.');
    return this.adapter.verifySourceBiblio(
      ownerId, sourceId, verifierId.trim(), usageBasisOverride
    );
  }
  approveSource(teacherId, sourceId, approverId) {
    const ownerId = this._assertTeacherId(teacherId);
    if (!approverId || !String(approverId).trim()) throw new Error('Нет approverId.');
    return this.adapter.approveSource(ownerId, sourceId, approverId.trim());
  }
  updateSourceBibliography(teacherId, sourceId, updatedBiblio) {
    const ownerId = this._assertTeacherId(teacherId);
    const ex = this.adapter.getSourceById(ownerId, sourceId);
    if (!ex) throw new Error('Источник не найден.');
    const merged = {
      authors: updatedBiblio.authors || JSON.parse(ex.authors_json),
      title: updatedBiblio.title ?? ex.title,
      publisher: updatedBiblio.publisher ?? ex.publisher,
      publicationYear: updatedBiblio.publicationYear ?? ex.publication_year,
      edition: updatedBiblio.edition ?? ex.edition,
      subject: updatedBiblio.subject ?? ex.subject,
      gradeMin: updatedBiblio.gradeMin ?? ex.grade_min,
      gradeMax: updatedBiblio.gradeMax ?? ex.grade_max,
      isbn: updatedBiblio.isbn !== undefined ? updatedBiblio.isbn : ex.isbn,
      usageBasis: updatedBiblio.usageBasis !== undefined
        ? updatedBiblio.usageBasis : ex.usage_basis,
      copyrightStatus: updatedBiblio.copyrightStatus ?? ex.copyright_status
    };
    return this.adapter.updateSourceBiblio(ownerId, sourceId, merged, {
      biblioSha256: V.computeBiblioHash(merged),
      sourceFingerprint: V.computeSourceFingerprint(merged)
    });
  }
  verifyFragment(teacherId, fragmentId, verifierId) {
    const ownerId = this._assertTeacherId(teacherId);
    if (!verifierId || !String(verifierId).trim()) throw new Error('Нет verifierId.');
    return this.adapter.verifyFragmentText(ownerId, fragmentId, verifierId.trim());
  }
  approveFragment(teacherId, fragmentId, approverId) {
    const ownerId = this._assertTeacherId(teacherId);
    if (!approverId || !String(approverId).trim()) throw new Error('Нет approverId.');
    return this.adapter.approveFragment(ownerId, fragmentId, approverId.trim());
  }
  updateFragmentRawText(teacherId, fragmentId, newRawText) {
    const ownerId = this._assertTeacherId(teacherId);
    if (typeof newRawText !== 'string' || !newRawText.trim()) {
      throw new Error('Текст не может быть пустым.');
    }
    const ex = this.adapter.getFragmentById(ownerId, fragmentId);
    if (!ex) throw new Error('Фрагмент не найден.');
    const newSha = V.sha256(newRawText);
    const newFp = V.computeFragmentFingerprint({
      pageStart: ex.page_start, pageEnd: ex.page_end,
      paragraph: ex.paragraph, exerciseNumber: ex.exercise_number,
      rawText: newRawText
    });
    return this.adapter.updateFragmentText(ownerId, fragmentId, newRawText, newSha, newFp);
  }
}
module.exports = { MethodicalImporter };


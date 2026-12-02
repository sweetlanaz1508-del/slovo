'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { SOURCE_VERIFICATION_STATUSES, FRAGMENT_VERIFICATION_STATUSES, APPROVAL_STATUSES } = require('./constants');

class SqliteMethodicalAdapter {
  constructor(dbPath = ':memory:') {
    this.dbPath = dbPath;
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
  }
  initSchema(schemaPath) {
    const resolved = schemaPath || path.join(__dirname, '..', 'sql', 'schema.sql');
    this.db.exec(fs.readFileSync(resolved, 'utf8'));
  }
  close() { if (this.db) { this.db.close(); this.db = null; } }
  runInTransaction(fn) {
    this.db.exec('BEGIN IMMEDIATE;');
    try { const res = fn(); this.db.exec('COMMIT;'); return res; }
    catch (err) { try { this.db.exec('ROLLBACK;'); } catch (_) {} throw err; }
  }
  findImportBatch(ownerTeacherId, packageSha256) {
    return this.db.prepare("SELECT * FROM methodical_import_batches WHERE owner_teacher_id = ? AND package_sha256 = ?").get(ownerTeacherId, packageSha256) || null;
  }
  recordImportBatch(ownerTeacherId, b) {
    const info = this.db.prepare("INSERT INTO methodical_import_batches (owner_teacher_id, package_sha256, package_label, sources_created, sources_reused, fragments_created, fragments_skipped_duplicate, imported_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(ownerTeacherId, b.packageSha256, b.packageLabel || null, b.sourcesCreated, b.sourcesReused, b.fragmentsCreated, b.fragmentsSkippedDuplicate, new Date().toISOString());
    return Number(info.lastInsertRowid);
  }
  findSourceByFingerprint(ownerTeacherId, fp) {
    return this.db.prepare("SELECT * FROM methodical_sources WHERE owner_teacher_id = ? AND source_fingerprint = ?").get(ownerTeacherId, fp) || null;
  }
  getSourceById(ownerTeacherId, id) {
    return this.db.prepare("SELECT * FROM methodical_sources WHERE id = ? AND owner_teacher_id = ?").get(id, ownerTeacherId) || null;
  }
  insertSource(ownerTeacherId, s) {
    const now = new Date().toISOString();
    const info = this.db.prepare("INSERT INTO methodical_sources (owner_teacher_id, source_fingerprint, biblio_sha256, authors_json, title, publisher, publication_year, edition, subject, grade_min, grade_max, source_type, isbn, usage_basis, copyright_status, verification_status, approval_status, verified_by, verified_at, approved_by, approved_at, rejection_reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, ?, ?)").run(ownerTeacherId, s.sourceFingerprint, s.biblioSha256, JSON.stringify(s.authors), s.title, s.publisher, s.publicationYear, s.edition, s.subject, s.gradeMin, s.gradeMax, s.sourceType, s.isbn, s.usageBasis, s.copyrightStatus, SOURCE_VERIFICATION_STATUSES.UNVERIFIED, APPROVAL_STATUSES.PENDING, now, now);
    return this.getSourceById(ownerTeacherId, Number(info.lastInsertRowid));
  }
  findFragmentByFingerprint(ownerTeacherId, sourceId, fp) {
    return this.db.prepare("SELECT * FROM methodical_fragments WHERE owner_teacher_id = ? AND source_id = ? AND fragment_fingerprint = ?").get(ownerTeacherId, sourceId, fp) || null;
  }
  getFragmentById(ownerTeacherId, id) {
    return this.db.prepare("SELECT * FROM methodical_fragments WHERE id = ? AND owner_teacher_id = ?").get(id, ownerTeacherId) || null;
  }
  insertFragment(ownerTeacherId, sourceId, f) {
    const now = new Date().toISOString();
    const info = this.db.prepare("INSERT INTO methodical_fragments (source_id, owner_teacher_id, fragment_fingerprint, page_start, page_end, paragraph, exercise_number, fragment_kind, raw_text, text_sha256, teacher_notes, verification_status, approval_status, verified_by, verified_at, approved_by, approved_at, rejection_reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, ?, ?)").run(sourceId, ownerTeacherId, f.fragmentFingerprint, f.pageStart, f.pageEnd, f.paragraph, f.exerciseNumber, f.fragmentKind, f.rawText, f.textSha256, f.teacherNotes, FRAGMENT_VERIFICATION_STATUSES.UNVERIFIED, APPROVAL_STATUSES.PENDING, now, now);
    return this.getFragmentById(ownerTeacherId, Number(info.lastInsertRowid));
  }
  verifySourceBiblio(ownerTeacherId, sourceId, verifierId, usageBasisOverride) {
    const existing = this.getSourceById(ownerTeacherId, sourceId);
    if (!existing) throw new Error('Источник не найден или недоступен текущему преподавателю.');
    const now = new Date().toISOString();
    const nextBasis = usageBasisOverride !== undefined ? usageBasisOverride : existing.usage_basis;
    this.db.prepare("UPDATE methodical_sources SET verification_status = ?, usage_basis = ?, verified_by = ?, verified_at = ?, rejection_reason = NULL, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(SOURCE_VERIFICATION_STATUSES.BIBLIO_VERIFIED, nextBasis, verifierId, now, now, sourceId, ownerTeacherId);
    return this.getSourceById(ownerTeacherId, sourceId);
  }
  approveSource(ownerTeacherId, sourceId, approverId) {
    const existing = this.getSourceById(ownerTeacherId, sourceId);
    if (!existing) throw new Error('Источник не найден или недоступен текущему преподавателю.');
    if (existing.verification_status !== SOURCE_VERIFICATION_STATUSES.BIBLIO_VERIFIED) throw new Error('Нельзя утвердить источник до библиографической проверки.');
    if (!existing.usage_basis || !String(existing.usage_basis).trim()) throw new Error('Нельзя утвердить источник без основания использования.');
    if (existing.copyright_status === 'restricted') throw new Error('Источник restricted не может быть утверждён.');
    const now = new Date().toISOString();
    this.db.prepare("UPDATE methodical_sources SET approval_status = ?, approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(APPROVAL_STATUSES.APPROVED, approverId, now, now, sourceId, ownerTeacherId);
    return this.getSourceById(ownerTeacherId, sourceId);
  }
  updateSourceBiblio(ownerTeacherId, sourceId, u, newHashes) {
    const existing = this.getSourceById(ownerTeacherId, sourceId);
    if (!existing) throw new Error('Источник не найден или недоступен текущему преподавателю.');
    const changed = existing.biblio_sha256 !== newHashes.biblioSha256;
    const now = new Date().toISOString();
    const nextVer = changed ? SOURCE_VERIFICATION_STATUSES.UNVERIFIED : existing.verification_status;
    const nextApp = changed && existing.approval_status === APPROVAL_STATUSES.APPROVED ? APPROVAL_STATUSES.REVOKED : (changed ? APPROVAL_STATUSES.PENDING : existing.approval_status);
    const flag = changed ? 1 : 0;
    this.db.prepare("UPDATE methodical_sources SET source_fingerprint = ?, biblio_sha256 = ?, authors_json = ?, title = ?, publisher = ?, publication_year = ?, edition = ?, subject = ?, grade_min = ?, grade_max = ?, isbn = ?, usage_basis = ?, copyright_status = ?, verification_status = ?, approval_status = ?, verified_by = CASE WHEN ? THEN NULL ELSE verified_by END, verified_at = CASE WHEN ? THEN NULL ELSE verified_at END, approved_by = CASE WHEN ? THEN NULL ELSE approved_by END, approved_at = CASE WHEN ? THEN NULL ELSE approved_at END, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(newHashes.sourceFingerprint, newHashes.biblioSha256, JSON.stringify(u.authors), u.title, u.publisher, u.publicationYear, u.edition, u.subject, u.gradeMin, u.gradeMax, u.isbn, u.usageBasis, u.copyrightStatus, nextVer, nextApp, flag, flag, flag, flag, now, sourceId, ownerTeacherId);
    return { source: this.getSourceById(ownerTeacherId, sourceId), approvalRevoked: changed };
  }
  verifyFragmentText(ownerTeacherId, fragmentId, verifierId) {
    const existing = this.getFragmentById(ownerTeacherId, fragmentId);
    if (!existing) throw new Error('Фрагмент не найден или недоступен текущему преподавателю.');
    const now = new Date().toISOString();
    this.db.prepare("UPDATE methodical_fragments SET verification_status = ?, verified_by = ?, verified_at = ?, rejection_reason = NULL, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(FRAGMENT_VERIFICATION_STATUSES.TEXT_VERIFIED, verifierId, now, now, fragmentId, ownerTeacherId);
    return this.getFragmentById(ownerTeacherId, fragmentId);
  }
  approveFragment(ownerTeacherId, fragmentId, approverId) {
    const fragment = this.getFragmentById(ownerTeacherId, fragmentId);
    if (!fragment) throw new Error('Фрагмент не найден или недоступен текущему преподавателю.');
    const source = this.getSourceById(ownerTeacherId, fragment.source_id);
    if (!source || source.approval_status !== APPROVAL_STATUSES.APPROVED) throw new Error('Сначала утвердите источник.');
    if (fragment.verification_status !== FRAGMENT_VERIFICATION_STATUSES.TEXT_VERIFIED) throw new Error('Сначала проверьте текст фрагмента.');
    const now = new Date().toISOString();
    this.db.prepare("UPDATE methodical_fragments SET approval_status = ?, approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(APPROVAL_STATUSES.APPROVED, approverId, now, now, fragmentId, ownerTeacherId);
    return this.getFragmentById(ownerTeacherId, fragmentId);
  }
  updateFragmentText(ownerTeacherId, fragmentId, newRawText, newTextSha256, newFp) {
    const existing = this.getFragmentById(ownerTeacherId, fragmentId);
    if (!existing) throw new Error('Фрагмент не найден или недоступен текущему преподавателю.');
    const changed = existing.text_sha256 !== newTextSha256;
    const now = new Date().toISOString();
    const nextVer = changed ? FRAGMENT_VERIFICATION_STATUSES.UNVERIFIED : existing.verification_status;
    const nextApp = changed && existing.approval_status === APPROVAL_STATUSES.APPROVED ? APPROVAL_STATUSES.REVOKED : (changed ? APPROVAL_STATUSES.PENDING : existing.approval_status);
    const flag = changed ? 1 : 0;
this.db.prepare("UPDATE methodical_fragments SET raw_text = ?, text_sha256 = ?, fragment_fingerprint = ?, verification_status = ?, approval_status = ?, verified_by = CASE WHEN ? THEN NULL ELSE verified_by END, verified_at = CASE WHEN ? THEN NULL ELSE verified_at END, approved_by = CASE WHEN ? THEN NULL ELSE approved_by END, approved_at = CASE WHEN ? THEN NULL ELSE approved_at END, updated_at = ? WHERE id = ? AND owner_teacher_id = ?").run(newRawText, newTextSha256, newFp, nextVer, nextApp, flag, flag, flag, flag, now, fragmentId, ownerTeacherId);
return { fragment: this.getFragmentById(ownerTeacherId, fragmentId), verificationReset: changed };
}
listTeacherSources(ownerTeacherId) {
return this.db.prepare("SELECT * FROM methodical_sources WHERE owner_teacher_id = ? ORDER BY id ASC").all(ownerTeacherId);
}
listTeacherFragments(ownerTeacherId, sourceId = null) {
if (sourceId !== null) return this.db.prepare("SELECT * FROM methodical_fragments WHERE owner_teacher_id = ? AND source_id = ? ORDER BY id ASC").all(ownerTeacherId, sourceId);
return this.db.prepare("SELECT * FROM methodical_fragments WHERE owner_teacher_id = ? ORDER BY id ASC").all(ownerTeacherId);
}
listStudentAccessibleFragments(ownerTeacherId, filters = {}) {
const cond = ["f.owner_teacher_id = ?", "f.approval_status = 'approved'", "f.verification_status = 'text_verified'", "s.approval_status = 'approved'", "s.verification_status = 'biblio_verified'", "s.copyright_status != 'restricted'"];
const params = [ownerTeacherId];
if (filters.subject) { cond.push("s.subject = ?"); params.push(filters.subject); }
if (Number.isInteger(filters.grade)) { cond.push("s.grade_min <= ? AND s.grade_max >= ?"); params.push(filters.grade, filters.grade); }
return this.db.prepare("SELECT f.id AS fragment_id, f.source_id, f.page_start, f.page_end, f.paragraph, f.exercise_number, f.fragment_kind, f.raw_text, s.authors_json, s.title AS source_title, s.publisher, s.publication_year, s.edition, s.subject, s.grade_min, s.grade_max FROM methodical_fragments f JOIN methodical_sources s ON s.id = f.source_id WHERE " + cond.join(" AND ") + " ORDER BY f.id ASC").all(...params);
}
}
module.exports = { SqliteMethodicalAdapter };


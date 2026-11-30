import { getDb } from './db.js';
import { badRequest, id, notFound, now, parseJson } from './util.js';
import { teacherId } from './repo.js';

/**
 * SLOVO methodic primary-source catalogue.
 * Stores teacher-supplied verbatim rules, exercises and methodology snippets
 * with bibliographic provenance. It deliberately does not generate source text.
 */

export const METHODIC_SUBJECTS = ['russian', 'literature', 'both'];
export const METHODIC_SOURCE_TYPES = ['textbook', 'workbook', 'teacher_guide', 'collection', 'reference', 'other'];
export const METHODIC_SOURCE_RIGHTS = ['unknown', 'permitted', 'limited', 'prohibited'];
export const METHODIC_FRAGMENT_TYPES = ['rule', 'exercise', 'methodology', 'example', 'reference', 'assessment', 'text_excerpt'];
export const METHODIC_ROLES = ['explain', 'practice', 'example', 'assessment', 'methodology', 'reference'];
export const METHODIC_REVIEW_STATES = ['pending', 'approved', 'rejected', 'archived'];
export const METHODIC_TRANSCRIPTION_STATES = ['unverified', 'checked', 'not_verbatim'];

const GRADES_MIN = 4;
const GRADES_MAX = 11;
const MAX_TEXT = 30000;
const MAX_NOTES = 6000;
const MAX_LIST = 30;

function cleanText(value, field, max = 500, { required = false } = {}) {
  const text = String(value ?? '');
  if (required && !text.trim()) throw badRequest(`Заполните поле «${field}»`);
  if (text.length > max) throw badRequest(`Поле «${field}» слишком длинное`, { max });
  return text.trim();
}

function cleanVerbatim(value) {
  const text = String(value ?? '');
  if (!text.trim()) throw badRequest('Добавьте точный текст фрагмента из источника');
  if (text.length > MAX_TEXT) throw badRequest('Фрагмент слишком большой', { max: MAX_TEXT });
  // Preserve original punctuation, spacing and line breaks. Normalize only CRLF.
  return text.replace(/\r\n?/g, '\n');
}

function grade(value, fallback, field) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < GRADES_MIN || n > GRADES_MAX) {
    throw badRequest(`Поле «${field}» должно быть от ${GRADES_MIN} до ${GRADES_MAX}`);
  }
  return n;
}

function nullableYear(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  const max = new Date().getFullYear() + 1;
  if (!Number.isInteger(n) || n < 1800 || n > max) throw badRequest('Проверьте год издания');
  return n;
}

function nullablePage(value, field) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 100000) throw badRequest(`Поле «${field}» должно быть положительным номером страницы`);
  return n;
}

function enumValue(value, allowed, fallback, field) {
  if (value === undefined || value === null || value === '') return fallback;
  if (!allowed.includes(value)) throw badRequest(`Недопустимое значение поля «${field}»`, { allowed });
  return value;
}

function tagsValue(value, existing = []) {
  if (value === undefined) return existing;
  const values = Array.isArray(value) ? value : String(value ?? '').split(',');
  const tags = [...new Set(values.map((v) => String(v).trim()).filter(Boolean))];
  if (tags.length > MAX_LIST || tags.some((v) => v.length > 80)) throw badRequest('Слишком много или слишком длинные метки');
  return tags;
}

function ensureOwnerSource(sourceId, tid = teacherId()) {
  const row = getDb().prepare('SELECT * FROM methodic_sources WHERE id = ? AND teacher_id = ?').get(sourceId, tid);
  if (!row) throw notFound('Методический источник не найден');
  return row;
}

function ensureOwnerFragment(fragmentId, tid = teacherId()) {
  const row = getDb().prepare('SELECT * FROM methodic_fragments WHERE id = ? AND teacher_id = ?').get(fragmentId, tid);
  if (!row) throw notFound('Фрагмент методического источника не найден');
  return row;
}

function mapSource(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.source_type,
    subject: row.subject,
    title: row.title,
    authors: row.authors,
    publisher: row.publisher,
    publicationPlace: row.publication_place,
    edition: row.edition,
    publicationYear: row.publication_year,
    isbn: row.isbn,
    series: row.series,
    gradeMin: row.grade_min,
    gradeMax: row.grade_max,
    rightsStatus: row.rights_status,
    rightsBasis: row.rights_basis,
    sourceLocation: row.source_location,
    notes: row.source_notes,
    status: row.status,
    fragmentCount: row.fragment_count === undefined ? undefined : row.fragment_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFragment(row) {
  if (!row) return null;
  return {
    id: row.id,
    sourceId: row.source_id,
    kind: row.fragment_type,
    role: row.usage_role,
    title: row.title,
    content: row.content,
    subject: row.subject,
    gradeMin: row.grade_min,
    gradeMax: row.grade_max,
    section: row.section,
    topic: row.topic,
    skillId: row.skill_id,
    skillName: row.skill_name,
    paragraphRef: row.paragraph_ref,
    exerciseRef: row.exercise_ref,
    pageStart: row.page_start,
    pageEnd: row.page_end,
    tags: parseJson(row.tags, []),
    teacherNotes: row.teacher_notes,
    answerNotes: row.answer_notes,
    transcriptionStatus: row.transcription_status,
    reviewStatus: row.review_status,
    reviewNote: row.review_note,
    verifiedAt: row.verified_at,
    approvedAt: row.approved_at,
    source: row.source_title === undefined ? undefined : {
      id: row.source_id,
      title: row.source_title,
      authors: row.source_authors,
      publisher: row.source_publisher,
      publicationPlace: row.source_publication_place,
      edition: row.source_edition,
      publicationYear: row.source_year,
      isbn: row.source_isbn,
      rightsStatus: row.source_rights_status,
      rightsBasis: row.source_rights_basis,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sourceSelect() {
  return `SELECT s.*, (SELECT COUNT(*) FROM methodic_fragments f WHERE f.source_id = s.id AND f.teacher_id = s.teacher_id AND f.review_status <> 'archived') AS fragment_count
          FROM methodic_sources s`;
}

function fragmentSelect() {
  return `SELECT f.*, s.title AS source_title, s.authors AS source_authors,
                 s.publisher AS source_publisher, s.publication_place AS source_publication_place,
                 s.edition AS source_edition, s.publication_year AS source_year, s.isbn AS source_isbn,
                 s.rights_status AS source_rights_status, s.rights_basis AS source_rights_basis
          FROM methodic_fragments f JOIN methodic_sources s ON s.id = f.source_id AND s.teacher_id = f.teacher_id`;
}

/** Create additive tables; safe to call repeatedly and does not alter existing SLOVO tables. */
export function ensureMethodicSourcesSchema() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS methodic_sources (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      source_type TEXT NOT NULL,
      subject TEXT NOT NULL,
      title TEXT NOT NULL,
      authors TEXT NOT NULL DEFAULT '',
      publisher TEXT NOT NULL DEFAULT '',
      publication_place TEXT NOT NULL DEFAULT '',
      edition TEXT NOT NULL DEFAULT '',
      publication_year INTEGER,
      isbn TEXT NOT NULL DEFAULT '',
      series TEXT NOT NULL DEFAULT '',
      grade_min INTEGER NOT NULL DEFAULT 4,
      grade_max INTEGER NOT NULL DEFAULT 11,
      rights_status TEXT NOT NULL DEFAULT 'unknown',
      rights_basis TEXT NOT NULL DEFAULT '',
      source_location TEXT NOT NULL DEFAULT '',
      source_notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_methodic_sources_owner ON methodic_sources(teacher_id, status, subject, grade_min, grade_max);

    CREATE TABLE IF NOT EXISTS methodic_fragments (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      source_id TEXT NOT NULL REFERENCES methodic_sources(id) ON DELETE RESTRICT,
      fragment_type TEXT NOT NULL,
      usage_role TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade_min INTEGER NOT NULL DEFAULT 4,
      grade_max INTEGER NOT NULL DEFAULT 11,
      section TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT '',
      skill_id TEXT,
      skill_name TEXT NOT NULL DEFAULT '',
      paragraph_ref TEXT NOT NULL DEFAULT '',
      exercise_ref TEXT NOT NULL DEFAULT '',
      page_start INTEGER,
      page_end INTEGER,
      tags TEXT NOT NULL DEFAULT '[]',
      teacher_notes TEXT NOT NULL DEFAULT '',
      answer_notes TEXT NOT NULL DEFAULT '',
      transcription_status TEXT NOT NULL DEFAULT 'unverified',
      review_status TEXT NOT NULL DEFAULT 'pending',
      review_note TEXT NOT NULL DEFAULT '',
      verified_at TEXT,
      approved_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_methodic_fragments_owner ON methodic_fragments(teacher_id, source_id, review_status);
    CREATE INDEX IF NOT EXISTS idx_methodic_fragments_grade ON methodic_fragments(teacher_id, subject, grade_min, grade_max, usage_role);
    CREATE INDEX IF NOT EXISTS idx_methodic_fragments_skill ON methodic_fragments(teacher_id, skill_id, review_status);
  `);
  return { ok: true };
}

/** Create a bibliographic record. rightsStatus='permitted' requires a written rightsBasis. */
export function createMethodicSource(body = {}) {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const title = cleanText(body.title, 'Название источника', 500, { required: true });
  const gradeMin = grade(body.gradeMin, 4, 'Класс от');
  const gradeMax = grade(body.gradeMax, 11, 'Класс до');
  if (gradeMax < gradeMin) throw badRequest('Диапазон классов указан неверно');
  const rightsStatus = enumValue(body.rightsStatus, METHODIC_SOURCE_RIGHTS, 'unknown', 'права использования');
  const rightsBasis = cleanText(body.rightsBasis, 'Основание использования', MAX_NOTES);
  if (rightsStatus === 'permitted' && !rightsBasis) throw badRequest('Для разрешённого использования укажите основание');
  const row = {
    id: id('msrc'), teacher_id: teacherId(),
    source_type: enumValue(body.type, METHODIC_SOURCE_TYPES, 'textbook', 'тип источника'),
    subject: enumValue(body.subject, METHODIC_SUBJECTS, 'russian', 'предмет'),
    title,
    authors: cleanText(body.authors, 'Авторы', 1000),
    publisher: cleanText(body.publisher, 'Издательство', 300),
    publication_place: cleanText(body.publicationPlace, 'Место издания', 200),
    edition: cleanText(body.edition, 'Издание', 200),
    publication_year: nullableYear(body.publicationYear),
    isbn: cleanText(body.isbn, 'ISBN', 40),
    series: cleanText(body.series, 'Серия', 200),
    grade_min: gradeMin, grade_max: gradeMax,
    rights_status: rightsStatus, rights_basis: rightsBasis,
    source_location: cleanText(body.sourceLocation, 'Местонахождение источника', 1500),
    source_notes: cleanText(body.notes, 'Примечания', MAX_NOTES),
    status: 'active', created_at: now(), updated_at: now(),
  };
  db.prepare(`INSERT INTO methodic_sources (
    id, teacher_id, source_type, subject, title, authors, publisher, publication_place,
    edition, publication_year, isbn, series, grade_min, grade_max, rights_status, rights_basis,
    source_location, source_notes, status, created_at, updated_at
  ) VALUES (${new Array(21).fill('?').join(', ')})`).run(...Object.values(row));
  return getMethodicSource(row.id);
}

/** Update bibliographic metadata. Rights/status changes reset fragment approvals for safety. */
export function updateMethodicSource(sourceId, body = {}) {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const old = ensureOwnerSource(sourceId);
  const next = {
    source_type: body.type !== undefined ? enumValue(body.type, METHODIC_SOURCE_TYPES, old.source_type, 'тип источника') : old.source_type,
    subject: body.subject !== undefined ? enumValue(body.subject, METHODIC_SUBJECTS, old.subject, 'предмет') : old.subject,
    title: body.title !== undefined ? cleanText(body.title, 'Название источника', 500, { required: true }) : old.title,
    authors: body.authors !== undefined ? cleanText(body.authors, 'Авторы', 1000) : old.authors,
    publisher: body.publisher !== undefined ? cleanText(body.publisher, 'Издательство', 300) : old.publisher,
    publication_place: body.publicationPlace !== undefined ? cleanText(body.publicationPlace, 'Место издания', 200) : old.publication_place,
    edition: body.edition !== undefined ? cleanText(body.edition, 'Издание', 200) : old.edition,
    publication_year: body.publicationYear !== undefined ? nullableYear(body.publicationYear) : old.publication_year,
    isbn: body.isbn !== undefined ? cleanText(body.isbn, 'ISBN', 40) : old.isbn,
    series: body.series !== undefined ? cleanText(body.series, 'Серия', 200) : old.series,
    grade_min: body.gradeMin !== undefined ? grade(body.gradeMin, old.grade_min, 'Класс от') : old.grade_min,
    grade_max: body.gradeMax !== undefined ? grade(body.gradeMax, old.grade_max, 'Класс до') : old.grade_max,
    rights_status: body.rightsStatus !== undefined ? enumValue(body.rightsStatus, METHODIC_SOURCE_RIGHTS, old.rights_status, 'права использования') : old.rights_status,
    rights_basis: body.rightsBasis !== undefined ? cleanText(body.rightsBasis, 'Основание использования', MAX_NOTES) : old.rights_basis,
    source_location: body.sourceLocation !== undefined ? cleanText(body.sourceLocation, 'Местонахождение источника', 1500) : old.source_location,
    source_notes: body.notes !== undefined ? cleanText(body.notes, 'Примечания', MAX_NOTES) : old.source_notes,
    status: body.status !== undefined ? enumValue(body.status, ['active', 'archived'], old.status, 'статус источника') : old.status,
  };
  if (next.grade_max < next.grade_min) throw badRequest('Диапазон классов указан неверно');
  if (next.subject !== 'both') {
    const incompatible = db.prepare('SELECT 1 FROM methodic_fragments WHERE source_id=? AND teacher_id=? AND subject<>? LIMIT 1').get(sourceId, teacherId(), next.subject);
    if (incompatible) throw badRequest('Сначала измените предмет у фрагментов источника или оставьте для источника оба предмета');
  }
  if (next.rights_status === 'permitted' && !next.rights_basis) throw badRequest('Для разрешённого использования укажите основание');
  const invalidate = next.rights_status !== old.rights_status || next.rights_basis !== old.rights_basis || next.status !== old.status || next.grade_min !== old.grade_min || next.grade_max !== old.grade_max || next.subject !== old.subject || next.title !== old.title || next.authors !== old.authors || next.publisher !== old.publisher || next.publication_place !== old.publication_place || next.edition !== old.edition || next.publication_year !== old.publication_year || next.isbn !== old.isbn;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`UPDATE methodic_sources SET source_type=?, subject=?, title=?, authors=?, publisher=?, publication_place=?, edition=?, publication_year=?, isbn=?, series=?, grade_min=?, grade_max=?, rights_status=?, rights_basis=?, source_location=?, source_notes=?, status=?, updated_at=? WHERE id=? AND teacher_id=?`)
      .run(next.source_type, next.subject, next.title, next.authors, next.publisher, next.publication_place, next.edition, next.publication_year, next.isbn, next.series, next.grade_min, next.grade_max, next.rights_status, next.rights_basis, next.source_location, next.source_notes, next.status, now(), sourceId, teacherId());
    if (invalidate) {
      db.prepare(`UPDATE methodic_fragments SET review_status='pending', approved_at=NULL, updated_at=? WHERE source_id=? AND teacher_id=? AND review_status <> 'archived'`)
        .run(now(), sourceId, teacherId());
    }
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
  return getMethodicSource(sourceId);
}

/** Archive a source without deleting its bibliographic history or fragments. */
export function archiveMethodicSource(sourceId) {
  return updateMethodicSource(sourceId, { status: 'archived' });
}

export function getMethodicSource(sourceId) {
  ensureMethodicSourcesSchema();
  const row = getDb().prepare(`${sourceSelect()} WHERE s.id = ? AND s.teacher_id = ?`).get(sourceId, teacherId());
  if (!row) throw notFound('Методический источник не найден');
  return mapSource(row);
}

export function listMethodicSources({ q, subject, grade: gradeFilter, status = 'active', rightsStatus } = {}) {
  ensureMethodicSourcesSchema();
  const where = ['s.teacher_id = ?'];
  const args = [teacherId()];
  if (status !== 'all') { const selectedStatus = enumValue(status, ['active', 'archived'], status, 'статус источника'); where.push('s.status = ?'); args.push(selectedStatus); }
  if (subject && subject !== 'all') { const selected = enumValue(subject, ['russian', 'literature'], subject, 'предмет'); where.push('(s.subject = ? OR s.subject = \'both\')'); args.push(selected); }
  if (gradeFilter) {
    const g = grade(gradeFilter, 4, 'Класс');
    where.push('s.grade_min <= ? AND s.grade_max >= ?'); args.push(g, g);
  }
  if (rightsStatus && rightsStatus !== 'all') { where.push('s.rights_status = ?'); args.push(enumValue(rightsStatus, METHODIC_SOURCE_RIGHTS, rightsStatus, 'права использования')); }
  if (q) { where.push('(s.title LIKE ? OR s.authors LIKE ? OR s.publisher LIKE ? OR s.isbn LIKE ?)'); const like = `%${String(q).trim()}%`; args.push(like, like, like, like); }
  return getDb().prepare(`${sourceSelect()} WHERE ${where.join(' AND ')} ORDER BY s.publication_year DESC, s.title`).all(...args).map(mapSource);
}

function validateSkill(skillId, tid) {
  if (!skillId) return null;
  const row = getDb().prepare('SELECT id FROM skills WHERE id=? AND teacher_id=?').get(String(skillId), tid);
  if (!row) throw badRequest('Навык не найден у текущего преподавателя');
  return row.id;
}

/** Add a source fragment. Text is stored verbatim; it is not corrected or rewritten. */
export function createMethodicFragment(sourceId, body = {}) {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const source = ensureOwnerSource(sourceId);
  if (source.status !== 'active') throw badRequest('Нельзя добавлять фрагменты в архивный источник');
  const gradeMin = grade(body.gradeMin, source.grade_min, 'Класс от');
  const gradeMax = grade(body.gradeMax, source.grade_max, 'Класс до');
  if (gradeMax < gradeMin || gradeMin < source.grade_min || gradeMax > source.grade_max) {
    throw badRequest('Класс фрагмента должен входить в диапазон источника');
  }
  const pageStart = nullablePage(body.pageStart, 'Страница от');
  const pageEnd = nullablePage(body.pageEnd, 'Страница до');
  if (pageStart && pageEnd && pageEnd < pageStart) throw badRequest('Конечная страница меньше начальной');
  const skillId = validateSkill(body.skillId, teacherId());
  const tags = tagsValue(body.tags);
  const fragmentSubject = enumValue(body.subject, ['russian', 'literature'], source.subject === 'both' ? undefined : source.subject, 'предмет фрагмента');
  if (source.subject === 'both' && !body.subject) throw badRequest('Для источника по двум предметам укажите предмет фрагмента');
  if (source.subject !== 'both' && fragmentSubject !== source.subject) throw badRequest('Предмет фрагмента должен совпадать с предметом источника');
  const row = {
    id: id('mfrag'), teacher_id: teacherId(), source_id: sourceId,
    fragment_type: enumValue(body.kind, METHODIC_FRAGMENT_TYPES, 'exercise', 'тип фрагмента'),
    usage_role: enumValue(body.role, METHODIC_ROLES, 'practice', 'назначение'),
    title: cleanText(body.title, 'Название фрагмента', 500),
    content: cleanVerbatim(body.content),
    subject: fragmentSubject,
    grade_min: gradeMin, grade_max: gradeMax,
    section: cleanText(body.section, 'Раздел', 250), topic: cleanText(body.topic, 'Тема', 350),
    skill_id: skillId, skill_name: cleanText(body.skillName, 'Название навыка', 250),
    paragraph_ref: cleanText(body.paragraphRef, 'Параграф', 120),
    exercise_ref: cleanText(body.exerciseRef, 'Номер упражнения', 120),
    page_start: pageStart, page_end: pageEnd,
    tags: JSON.stringify(tags),
    teacher_notes: cleanText(body.teacherNotes, 'Заметки преподавателя', MAX_NOTES),
    answer_notes: cleanText(body.answerNotes, 'Ответы и критерии', MAX_NOTES),
    transcription_status: 'unverified', review_status: 'pending', review_note: '',
    verified_at: null, approved_at: null, created_at: now(), updated_at: now(),
  };
  db.prepare(`INSERT INTO methodic_fragments (
    id, teacher_id, source_id, fragment_type, usage_role, title, content, subject, grade_min, grade_max,
    section, topic, skill_id, skill_name, paragraph_ref, exercise_ref, page_start, page_end, tags,
    teacher_notes, answer_notes, transcription_status, review_status, review_note, verified_at, approved_at, created_at, updated_at
  ) VALUES (${new Array(28).fill('?').join(', ')})`).run(...Object.values(row));
  return getMethodicFragment(row.id);
}

export function getMethodicFragment(fragmentId) {
  ensureMethodicSourcesSchema();
  const row = getDb().prepare(`${fragmentSelect()} WHERE f.id=? AND f.teacher_id=?`).get(fragmentId, teacherId());
  if (!row) throw notFound('Фрагмент методического источника не найден');
  return mapFragment(row);
}

export function listMethodicFragments({ sourceId, grade: gradeFilter, subject, role, kind, skillId, reviewStatus, q, limit = 100 } = {}) {
  ensureMethodicSourcesSchema();
  const where = ['f.teacher_id = ?'];
  const args = [teacherId()];
  if (sourceId) { ensureOwnerSource(sourceId); where.push('f.source_id = ?'); args.push(sourceId); }
  if (gradeFilter) { const g = grade(gradeFilter, 4, 'Класс'); where.push('f.grade_min <= ? AND f.grade_max >= ? AND s.grade_min <= ? AND s.grade_max >= ?'); args.push(g, g, g, g); }
  if (subject && subject !== 'all') { const selected = enumValue(subject, ['russian', 'literature'], subject, 'предмет'); where.push('(f.subject = ? OR f.subject = \'both\')'); args.push(selected); }
  if (skillId) { where.push('f.skill_id = ?'); args.push(String(skillId)); }
  if (role && role !== 'all') { where.push('f.usage_role = ?'); args.push(enumValue(role, METHODIC_ROLES, role, 'назначение')); }
  if (kind && kind !== 'all') { where.push('f.fragment_type = ?'); args.push(enumValue(kind, METHODIC_FRAGMENT_TYPES, kind, 'тип фрагмента')); }
  if (reviewStatus && reviewStatus !== 'all') { where.push('f.review_status = ?'); args.push(enumValue(reviewStatus, METHODIC_REVIEW_STATES, reviewStatus, 'статус проверки')); }
  if (q) { where.push('(f.title LIKE ? OR f.content LIKE ? OR f.topic LIKE ? OR f.skill_name LIKE ? OR f.exercise_ref LIKE ?)'); const like = `%${String(q).trim()}%`; args.push(like, like, like, like, like); }
  const safeLimit = Math.min(500, Math.max(1, Number.isInteger(Number(limit)) ? Number(limit) : 100));
  return getDb().prepare(`${fragmentSelect()} WHERE ${where.join(' AND ')} ORDER BY f.updated_at DESC LIMIT ?`).all(...args, safeLimit).map(mapFragment);
}

/** Update a fragment. Any content/provenance change clears verification and approval. */
export function updateMethodicFragment(fragmentId, body = {}) {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const old = ensureOwnerFragment(fragmentId);
  const source = ensureOwnerSource(old.source_id);
  if (source.status !== 'active') throw badRequest('Нельзя редактировать фрагмент архивного источника');
  const gradeMin = body.gradeMin !== undefined ? grade(body.gradeMin, old.grade_min, 'Класс от') : old.grade_min;
  const gradeMax = body.gradeMax !== undefined ? grade(body.gradeMax, old.grade_max, 'Класс до') : old.grade_max;
  if (gradeMax < gradeMin || gradeMin < source.grade_min || gradeMax > source.grade_max) throw badRequest('Класс фрагмента должен входить в диапазон источника');
  const pageStart = body.pageStart !== undefined ? nullablePage(body.pageStart, 'Страница от') : old.page_start;
  const pageEnd = body.pageEnd !== undefined ? nullablePage(body.pageEnd, 'Страница до') : old.page_end;
  if (pageStart && pageEnd && pageEnd < pageStart) throw badRequest('Конечная страница меньше начальной');
  const skillId = body.skillId !== undefined ? validateSkill(body.skillId, teacherId()) : old.skill_id;
  const fragmentSubject = body.subject !== undefined ? enumValue(body.subject, ['russian', 'literature'], old.subject, 'предмет фрагмента') : old.subject;
  if (source.subject !== 'both' && fragmentSubject !== source.subject) throw badRequest('Предмет фрагмента должен совпадать с предметом источника');
  if (old.review_status === 'archived') throw badRequest('Архивный фрагмент нельзя редактировать');
  const nextContent = body.content !== undefined ? cleanVerbatim(body.content) : old.content;
  const contentChanged = nextContent !== old.content;
  const row = {
    fragment_type: body.kind !== undefined ? enumValue(body.kind, METHODIC_FRAGMENT_TYPES, old.fragment_type, 'тип фрагмента') : old.fragment_type,
    usage_role: body.role !== undefined ? enumValue(body.role, METHODIC_ROLES, old.usage_role, 'назначение') : old.usage_role,
    title: body.title !== undefined ? cleanText(body.title, 'Название фрагмента', 500) : old.title,
    content: nextContent,
    subject: fragmentSubject,
    grade_min: gradeMin, grade_max: gradeMax,
    section: body.section !== undefined ? cleanText(body.section, 'Раздел', 250) : old.section,
    topic: body.topic !== undefined ? cleanText(body.topic, 'Тема', 350) : old.topic,
    skill_id: skillId,
    skill_name: body.skillName !== undefined ? cleanText(body.skillName, 'Название навыка', 250) : old.skill_name,
    paragraph_ref: body.paragraphRef !== undefined ? cleanText(body.paragraphRef, 'Параграф', 120) : old.paragraph_ref,
    exercise_ref: body.exerciseRef !== undefined ? cleanText(body.exerciseRef, 'Номер упражнения', 120) : old.exercise_ref,
    page_start: pageStart, page_end: pageEnd,
    tags: JSON.stringify(tagsValue(body.tags, parseJson(old.tags, []))),
    teacher_notes: body.teacherNotes !== undefined ? cleanText(body.teacherNotes, 'Заметки преподавателя', MAX_NOTES) : old.teacher_notes,
    answer_notes: body.answerNotes !== undefined ? cleanText(body.answerNotes, 'Ответы и критерии', MAX_NOTES) : old.answer_notes,
  };
  const provenanceChanged = ['paragraphRef', 'exerciseRef', 'pageStart', 'pageEnd'].some((k) => body[k] !== undefined);
  const metadataChanged = ['title', 'kind', 'role', 'subject', 'gradeMin', 'gradeMax', 'section', 'topic', 'skillId', 'skillName', 'tags'].some((k) => body[k] !== undefined);
  const resetVerification = contentChanged || provenanceChanged;
  const resetReview = resetVerification || metadataChanged;
  db.prepare(`UPDATE methodic_fragments SET fragment_type=?, usage_role=?, title=?, content=?, subject=?, grade_min=?, grade_max=?, section=?, topic=?, skill_id=?, skill_name=?, paragraph_ref=?, exercise_ref=?, page_start=?, page_end=?, tags=?, teacher_notes=?, answer_notes=?, transcription_status=?, review_status=?, review_note=?, verified_at=?, approved_at=?, updated_at=? WHERE id=? AND teacher_id=?`)
    .run(row.fragment_type, row.usage_role, row.title, row.content, row.subject, row.grade_min, row.grade_max, row.section, row.topic, row.skill_id, row.skill_name, row.paragraph_ref, row.exercise_ref, row.page_start, row.page_end, row.tags, row.teacher_notes, row.answer_notes, resetVerification ? 'unverified' : old.transcription_status, resetReview ? 'pending' : old.review_status, resetReview ? '' : old.review_note, resetVerification ? null : old.verified_at, resetReview ? null : old.approved_at, now(), fragmentId, teacherId());
  return getMethodicFragment(fragmentId);
}

/** Mark that a human compared the stored transcription against the printed/digital source. */
export function verifyMethodicFragment(fragmentId, body = {}) {
  ensureMethodicSourcesSchema();
  const old = ensureOwnerFragment(fragmentId);
  if (body.exactTextChecked !== true) throw badRequest('Подтвердите, что текст сверён с первоисточником');
  if (old.review_status === 'archived') throw badRequest('Архивный фрагмент нельзя проверять');
  if (ensureOwnerSource(old.source_id).status !== 'active') throw badRequest('Нельзя проверить фрагмент архивного источника');
  getDb().prepare(`UPDATE methodic_fragments SET transcription_status='checked', review_status='pending', review_note=?, verified_at=?, approved_at=NULL, updated_at=? WHERE id=? AND teacher_id=?`)
    .run(cleanText(body.verificationNote, 'Комментарий проверки', MAX_NOTES), now(), now(), fragmentId, teacherId());
  return getMethodicFragment(fragmentId);
}

/** Approve for AI retrieval only after human text check and permitted source status. */
export function approveMethodicFragment(fragmentId, body = {}) {
  ensureMethodicSourcesSchema();
  const db = getDb();
  const fragment = ensureOwnerFragment(fragmentId);
  const source = ensureOwnerSource(fragment.source_id);
  if (fragment.review_status === 'archived') throw badRequest('Архивный фрагмент нельзя утвердить');
  if (fragment.transcription_status !== 'checked') throw badRequest('Сначала сверьте точность текста с источником');
  if (source.status !== 'active') throw badRequest('Источник находится в архиве');
  if (source.rights_status !== 'permitted' || !source.rights_basis.trim()) {
    throw badRequest('Нельзя допустить фрагмент к ИИ: не подтверждено право использования источника');
  }
  db.prepare(`UPDATE methodic_fragments SET review_status='approved', review_note=?, approved_at=?, updated_at=? WHERE id=? AND teacher_id=?`)
    .run(cleanText(body.reviewNote, 'Комментарий утверждения', MAX_NOTES), now(), now(), fragmentId, teacherId());
  return getMethodicFragment(fragmentId);
}

export function rejectMethodicFragment(fragmentId, body = {}) {
  ensureMethodicSourcesSchema();
  const old = ensureOwnerFragment(fragmentId);
  if (!String(body.reason ?? '').trim()) throw badRequest('Укажите причину отклонения фрагмента');
  getDb().prepare(`UPDATE methodic_fragments SET review_status='rejected', review_note=?, approved_at=NULL, updated_at=? WHERE id=? AND teacher_id=?`)
    .run(cleanText(body.reason, 'Причина отклонения', MAX_NOTES, { required: true }), now(), fragmentId, teacherId());
  return getMethodicFragment(old.id);
}

export function archiveMethodicFragment(fragmentId) {
  ensureMethodicSourcesSchema();
  ensureOwnerFragment(fragmentId);
  getDb().prepare(`UPDATE methodic_fragments SET review_status='archived', approved_at=NULL, updated_at=? WHERE id=? AND teacher_id=?`)
    .run(now(), fragmentId, teacherId());
  return getMethodicFragment(fragmentId);
}

/**
 * Search fragments that are safe to pass to a downstream lesson-planning AI.
 * Only human-verified, approved, active fragments from permitted sources are returned.
 */
export function findApprovedMethodicFragments({ grade: gradeFilter, subject, topic, skillId, skillName, role, kind, q, limit = 12 } = {}) {
  ensureMethodicSourcesSchema();
  const where = [
    'f.teacher_id = ?',
    "f.review_status = 'approved'",
    "f.transcription_status = 'checked'",
    "s.status = 'active'",
    "s.rights_status = 'permitted'",
    "TRIM(s.rights_basis) <> ''",
  ];
  const args = [teacherId()];
  if (gradeFilter) { const g = grade(gradeFilter, 4, 'Класс'); where.push('f.grade_min <= ? AND f.grade_max >= ? AND s.grade_min <= ? AND s.grade_max >= ?'); args.push(g, g, g, g); }
  if (subject && subject !== 'all') { where.push('(f.subject = ? OR f.subject = \'both\')'); args.push(enumValue(subject, ['russian', 'literature'], subject, 'предмет')); }
  if (topic) { where.push('f.topic LIKE ?'); args.push(`%${String(topic).trim()}%`); }
  if (skillId) { where.push('f.skill_id = ?'); args.push(String(skillId)); }
  if (skillName) { where.push('f.skill_name LIKE ?'); args.push(`%${String(skillName).trim()}%`); }
  if (role) { where.push('f.usage_role = ?'); args.push(enumValue(role, METHODIC_ROLES, role, 'назначение')); }
  if (kind) { where.push('f.fragment_type = ?'); args.push(enumValue(kind, METHODIC_FRAGMENT_TYPES, kind, 'тип фрагмента')); }
  if (q) { where.push('(f.title LIKE ? OR f.content LIKE ? OR f.topic LIKE ? OR f.skill_name LIKE ?)'); const like = `%${String(q).trim()}%`; args.push(like, like, like, like); }
  const safeLimit = Math.min(50, Math.max(1, Number.isInteger(Number(limit)) ? Number(limit) : 12));
  const rows = getDb().prepare(`${fragmentSelect()} WHERE ${where.join(' AND ')} ORDER BY CASE f.usage_role WHEN 'explain' THEN 0 WHEN 'practice' THEN 1 WHEN 'example' THEN 2 ELSE 3 END, f.grade_min, f.updated_at DESC LIMIT ?`).all(...args, safeLimit);
  return rows.map((row) => {
    const fragment = mapFragment(row);
    return {
      ...fragment,
      citation: formatMethodicCitation(fragment.source, fragment),
      aiUse: 'verbatim_source_fragment',
      mustPreserveWording: true,
    };
  });
}

export function formatMethodicCitation(source, fragment = {}) {
  const parts = [];
  const authorTitle = [source?.authors, source?.title].filter(Boolean).join('. ');
  if (authorTitle) parts.push(authorTitle);
  const edition = [source?.edition, source?.publicationPlace, source?.publisher, source?.publicationYear].filter(Boolean).join(', ');
  if (edition) parts.push(edition);
  if (fragment.paragraphRef) parts.push(fragment.paragraphRef);
  if (fragment.exerciseRef) parts.push(fragment.exerciseRef);
  if (fragment.pageStart) parts.push(fragment.pageEnd && fragment.pageEnd !== fragment.pageStart ? `С. ${fragment.pageStart}–${fragment.pageEnd}` : `С. ${fragment.pageStart}`);
  return parts.join(' — ');
}

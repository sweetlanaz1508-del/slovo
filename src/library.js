import { getDb } from './db.js';
import { badRequest, clampInt, id, notFound, now } from './util.js';
import { teacherId } from './repo.js';

// Методическая инфраструктура: разделы, темы, навыки, версии материалов.
// Наполнение — дело преподавателя; здесь только техническая структура.

export const MATERIAL_STATUSES = ['draft', 'ready', 'archived'];

/* ---------- Навыки ---------- */

export function listSkills() {
  const db = getDb();
  return db
    .prepare(
      `SELECT sk.*, (SELECT COUNT(*) FROM materials m WHERE m.skill = sk.name AND m.teacher_id = sk.teacher_id) AS material_count
       FROM skills sk WHERE sk.teacher_id = ? ORDER BY sk.area, sk.name`,
    )
    .all(teacherId())
    .map((r) => ({ id: r.id, name: r.name, area: r.area, materialCount: r.material_count }));
}

export function createSkill({ name, area }) {
  const clean = String(name ?? '').trim();
  if (!clean) throw badRequest('Нужно название навыка');
  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM skills WHERE teacher_id = ? AND name = ?')
    .get(teacherId(), clean);
  if (existing) return { id: existing.id, name: clean, area: String(area ?? '').trim() };
  const rowId = id('skl');
  db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(rowId, teacherId(), clean, String(area ?? '').trim(), now());
  return { id: rowId, name: clean, area: String(area ?? '').trim() };
}

export function deleteSkill(skillId) {
  const db = getDb();
  const result = db.prepare('DELETE FROM skills WHERE id = ? AND teacher_id = ?').run(skillId, teacherId());
  if (result.changes === 0) throw notFound('Навык не найден');
  return { ok: true };
}

/* ---------- Темы ---------- */

export function listTopics({ grade, q } = {}) {
  const db = getDb();
  const where = ['teacher_id = ?'];
  const args = [teacherId()];
  if (grade) {
    where.push('grade_min <= ? AND grade_max >= ?');
    args.push(Number(grade), Number(grade));
  }
  if (q) {
    where.push('name LIKE ?');
    args.push(`%${q}%`);
  }
  return db
    .prepare(`SELECT * FROM topics WHERE ${where.join(' AND ')} ORDER BY grade_min, name`)
    .all(...args)
    .map((r) => ({
      id: r.id,
      name: r.name,
      area: r.area,
      gradeMin: r.grade_min,
      gradeMax: r.grade_max,
      parentId: r.parent_id,
    }));
}

export function createTopic(body) {
  const name = String(body.name ?? '').trim();
  if (!name) throw badRequest('Нужно название темы');
  const gradeMin = clampInt(body.gradeMin, 4, 11, 5);
  const gradeMax = clampInt(body.gradeMax, 4, 11, Math.max(gradeMin, 11));
  if (gradeMax < gradeMin) throw badRequest('Верхняя граница класса меньше нижней');
  const db = getDb();
  const tid = teacherId();
  if (body.parentId) {
    const parent = db.prepare('SELECT id FROM topics WHERE id = ? AND teacher_id = ?').get(body.parentId, tid);
    if (!parent) throw notFound('Родительская тема не найдена');
  }
  const rowId = id('tpc');
  db.prepare(
    'INSERT INTO topics (id, teacher_id, name, area, grade_min, grade_max, parent_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(rowId, tid, name, String(body.area ?? '').trim(), gradeMin, gradeMax, body.parentId || null, now());
  return { id: rowId, name, area: String(body.area ?? '').trim(), gradeMin, gradeMax, parentId: body.parentId || null };
}

export function updateTopic(topicId, body) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(topicId, teacherId());
  if (!row) throw notFound('Тема не найдена');
  const gradeMin = body.gradeMin !== undefined ? clampInt(body.gradeMin, 5, 11, row.grade_min) : row.grade_min;
  const gradeMax = body.gradeMax !== undefined ? clampInt(body.gradeMax, 5, 11, row.grade_max) : row.grade_max;
  const parentId = body.parentId !== undefined ? body.parentId || null : row.parent_id;
  if (parentId) {
    if (parentId === topicId) throw badRequest('Тема не может быть родителем самой себя');
    const parent = db.prepare('SELECT id FROM topics WHERE id = ? AND teacher_id = ?').get(parentId, teacherId());
    if (!parent) throw notFound('Родительская тема не найдена');
  }
  if (gradeMax < gradeMin) throw badRequest('Верхняя граница класса меньше нижней');
  db.prepare('UPDATE topics SET name = ?, area = ?, grade_min = ?, grade_max = ?, parent_id = ? WHERE id = ? AND teacher_id = ?').run(
    body.name !== undefined ? String(body.name).trim() : row.name,
    body.area !== undefined ? String(body.area).trim() : row.area,
    gradeMin,
    gradeMax,
    parentId,
    topicId,
    teacherId(),
  );
  return { ok: true };
}

export function deleteTopic(topicId) {
  const db = getDb();
  const result = db.prepare('DELETE FROM topics WHERE id = ? AND teacher_id = ?').run(topicId, teacherId());
  if (result.changes === 0) throw notFound('Тема не найдена');
  return { ok: true };
}

/* ---------- Материалы: расширенное чтение ---------- */

export function mapFullMaterial(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    gradeMin: row.grade_min,
    gradeMax: row.grade_max,
    tags: row.tags ? row.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    body: row.body,
    url: row.url,
    section: row.section ?? '',
    topic: row.topic ?? '',
    skill: row.skill ?? '',
    source: row.source ?? '',
    status: row.status ?? 'draft',
    verifiedAt: row.verified_at ?? null,
    aiAllowed: Boolean(row.ai_allowed),
    publishOk: Boolean(row.publish_ok),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    versionCount: row.version_count ?? undefined,
  };
}

export function listMaterialsFull({ kind, grade, q, section, status, skill } = {}) {
  const db = getDb();
  const where = ['m.teacher_id = ?'];
  const args = [teacherId()];
  if (kind && kind !== 'all') {
    where.push('m.kind = ?');
    args.push(kind);
  }
  if (grade) {
    where.push('m.grade_min <= ? AND m.grade_max >= ?');
    args.push(Number(grade), Number(grade));
  }
  if (section) {
    where.push('m.section = ?');
    args.push(section);
  }
  if (status && status !== 'all') {
    where.push('m.status = ?');
    args.push(status);
  }
  if (skill) {
    where.push('m.skill = ?');
    args.push(skill);
  }
  if (q) {
    where.push('(m.title LIKE ? OR m.body LIKE ? OR m.tags LIKE ? OR m.topic LIKE ?)');
    const like = `%${q}%`;
    args.push(like, like, like, like);
  }
  return db
    .prepare(
      `SELECT m.*, (SELECT COUNT(*) FROM material_versions v WHERE v.material_id = m.id) AS version_count
       FROM materials m WHERE ${where.join(' AND ')} ORDER BY m.updated_at DESC`,
    )
    .all(...args)
    .map(mapFullMaterial);
}

export function getMaterialFull(materialId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM materials WHERE id = ? AND teacher_id = ?').get(materialId, teacherId());
  if (!row) throw notFound('Материал не найден');
  const material = mapFullMaterial(row);
  material.versions = db
    .prepare('SELECT * FROM material_versions WHERE material_id = ? ORDER BY version DESC')
    .all(materialId)
    .map((v) => ({
      id: v.id,
      version: v.version,
      title: v.title,
      body: v.body,
      url: v.url,
      note: v.note,
      createdAt: v.created_at,
    }));
  return material;
}

export function saveMaterialVersion(materialId, note = '') {
  const db = getDb();
  const row = db.prepare('SELECT * FROM materials WHERE id = ? AND teacher_id = ?').get(materialId, teacherId());
  if (!row) throw notFound('Материал не найден');
  const last = db
    .prepare('SELECT COALESCE(MAX(version), 0) AS v FROM material_versions WHERE material_id = ?')
    .get(materialId);
  db.prepare(
    'INSERT INTO material_versions (id, material_id, version, title, body, url, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(id('vrs'), materialId, (last?.v ?? 0) + 1, row.title, row.body, row.url, String(note).trim(), now());
  return getMaterialFull(materialId);
}

export function sectionsSummary() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT section, COUNT(*) AS total,
              SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready
       FROM materials WHERE teacher_id = ? AND section != ''
       GROUP BY section ORDER BY section`,
    )
    .all(teacherId());
  return rows.map((r) => ({ section: r.section, total: r.total, ready: r.ready }));
}

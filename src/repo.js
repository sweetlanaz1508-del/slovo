import { openDb, getDb } from './db.js';
import { HttpError, id, now, parseJson, requireFields, clampInt, badRequest, notFound } from './util.js';
import { currentTeacherId } from './tenantContext.js';

const TEACHER_NAME = 'Светлана';

// Крючки для модуля «Работа»: репозиторий ничего о нём не знает, но сообщает о событиях.
export const hooks = {};

// Ссылка на встречу: только http(s), чтобы в карточку не попало ничего лишнего.
export function cleanUrl(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    throw badRequest('Ссылка должна начинаться с https://');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw badRequest('Ссылка должна начинаться с https://');
  }
  return parsed.toString();
}

export function ensureTeacher() {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM teachers LIMIT 1').get();
  if (existing) return existing;
  const teacher = {
    id: id('tch'),
    full_name: TEACHER_NAME,
    subject: 'Русский язык и литература',
    created_at: now(),
  };
  db.prepare(
    'INSERT INTO teachers (id, full_name, subject, created_at) VALUES (?, ?, ?, ?)',
  ).run(teacher.id, teacher.full_name, teacher.subject, teacher.created_at);
  return teacher;
}

export function teacherId() {
  return currentTeacherId() || ensureTeacher().id;
}

// Любая ссылка на ученика проверяется по владельцу до чтения или изменения связанных данных.
function requireOwnedStudent(studentId) {
  if (!studentId) throw notFound('Ученик не найден');
  const row = getDb()
    .prepare('SELECT id FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!row) throw notFound('Ученик не найден');
  return row;
}

function requireOwnedRoute(routeIdValue) {
  const row = getDb()
    .prepare(
      `SELECT r.* FROM learning_routes r
       JOIN students s ON s.id = r.student_id
       WHERE r.id = ? AND s.teacher_id = ?`,
    )
    .get(routeIdValue, teacherId());
  if (!row) throw notFound('Маршрут не найден');
  return row;
}

function requireOwnedStep(stepId) {
  const row = getDb()
    .prepare(
      `SELECT st.* FROM route_steps st
       JOIN learning_routes r ON r.id = st.route_id
       JOIN students s ON s.id = r.student_id
       WHERE st.id = ? AND s.teacher_id = ?`,
    )
    .get(stepId, teacherId());
  if (!row) throw notFound('Шаг не найден');
  return row;
}

/* ---------- Ученики ---------- */

const STUDENT_STATUSES = ['active', 'paused', 'finished'];

function mapStudent(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    grade: row.grade,
    status: row.status,
    goals: row.goals,
    notes: row.notes,
    guardianContact: row.guardian_contact,
    defaultRate: row.default_rate ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listStudents({ status, grade, q } = {}) {
  const db = getDb();
  const where = ['teacher_id = ?'];
  const args = [teacherId()];
  if (status && status !== 'all') {
    where.push('status = ?');
    args.push(status);
  }
  if (grade) {
    where.push('grade = ?');
    args.push(Number(grade));
  }
  if (q) {
    where.push('(full_name LIKE ? OR goals LIKE ? OR notes LIKE ?)');
    const like = `%${q}%`;
    args.push(like, like, like);
  }
  const rows = db
    .prepare(`SELECT * FROM students WHERE ${where.join(' AND ')} ORDER BY full_name`)
    .all(...args);
  return rows.map(mapStudent);
}

export function getStudent(studentId) {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!row) throw notFound('Ученик не найден');
  const student = mapStudent(row);

  student.lessons = db
    .prepare(
      `SELECT * FROM lessons WHERE student_id = ? AND teacher_id = ? ORDER BY starts_at DESC LIMIT 10`,
    )
    .all(studentId, teacherId())
    .map(mapLesson);

  student.diagnostics = db
    .prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC')
    .all(studentId)
    .map(mapDiagnostic);

  student.routes = db
    .prepare('SELECT * FROM learning_routes WHERE student_id = ? ORDER BY created_at DESC')
    .all(studentId)
    .map(mapRoute);

  return student;
}

export function createStudent(body) {
  requireFields(body, ['fullName', 'grade']);
  const grade = clampInt(body.grade, 1, 11, 0);
  if (!grade) throw badRequest('Класс должен быть от 1 до 11');
  const db = getDb();
  const row = {
    id: id('stu'),
    teacher_id: teacherId(),
    full_name: String(body.fullName).trim(),
    grade,
    status: STUDENT_STATUSES.includes(body.status) ? body.status : 'active',
    goals: String(body.goals ?? '').trim(),
    notes: String(body.notes ?? '').trim(),
    guardian_contact: String(body.guardianContact ?? '').trim(),
    default_rate: clampInt(body.defaultRate, 0, 1000000, 0),
    created_at: now(),
    updated_at: now(),
  };
  db.prepare(
    `INSERT INTO students (id, teacher_id, full_name, grade, status, goals, notes, guardian_contact, default_rate, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    row.teacher_id,
    row.full_name,
    row.grade,
    row.status,
    row.goals,
    row.notes,
    row.guardian_contact,
    row.default_rate,
    row.created_at,
    row.updated_at,
  );
  return mapStudent(row);
}

export function updateStudent(studentId, body) {
  const db = getDb();
  const existing = getStudent(studentId);
  const next = {
    full_name: body.fullName !== undefined ? String(body.fullName).trim() : existing.fullName,
    grade: body.grade !== undefined ? clampInt(body.grade, 1, 11, existing.grade) : existing.grade,
    status:
      body.status !== undefined && STUDENT_STATUSES.includes(body.status)
        ? body.status
        : existing.status,
    goals: body.goals !== undefined ? String(body.goals).trim() : existing.goals,
    notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
    guardian_contact:
      body.guardianContact !== undefined
        ? String(body.guardianContact).trim()
        : existing.guardianContact,
    default_rate:
      body.defaultRate !== undefined ? clampInt(body.defaultRate, 0, 1000000, existing.defaultRate) : existing.defaultRate,
  };
  if (!next.full_name) throw badRequest('Укажите имя ученика');
  db.prepare(
    `UPDATE students SET full_name = ?, grade = ?, status = ?, goals = ?, notes = ?, guardian_contact = ?, default_rate = ?, updated_at = ?
     WHERE id = ? AND teacher_id = ?`,
  ).run(
    next.full_name,
    next.grade,
    next.status,
    next.goals,
    next.notes,
    next.guardian_contact,
    next.default_rate,
    now(),
    studentId,
    teacherId(),
  );
  return getStudent(studentId);
}

export function deleteStudent(studentId) {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM students WHERE id = ? AND teacher_id = ?')
    .run(studentId, teacherId());
  if (result.changes === 0) throw notFound('Ученик не найден');
  return { ok: true };
}

/* ---------- Занятия ---------- */

const LESSON_STATUSES = ['planned', 'done', 'cancelled', 'moved'];
const LESSON_FORMATS = ['online', 'offline'];
const ATTENDANCE = ['pending', 'present', 'absent', 'late'];

function mapLesson(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name ?? null,
    grade: row.grade ?? null,
    startsAt: row.starts_at,
    durationMin: row.duration_min,
    topic: row.topic,
    format: row.format,
    status: row.status,
    attendance: row.attendance,
    paid: Boolean(row.paid),
    notes: row.notes,
    meetingUrl: row.meeting_url ?? '',
    price: row.price ?? null,
    boardId: row.board_id ?? null,
    seriesId: row.series_id ?? null,
    recurrence: row.recurrence ?? '',
    objective: row.objective ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listLessons({ from, to, studentId, status } = {}) {
  const db = getDb();
  const where = ['l.teacher_id = ?'];
  const args = [teacherId()];
  if (from) {
    where.push('l.starts_at >= ?');
    args.push(from);
  }
  if (to) {
    where.push('l.starts_at <= ?');
    args.push(to);
  }
  if (studentId) {
    where.push('l.student_id = ?');
    args.push(studentId);
  }
  if (status && status !== 'all') {
    where.push('l.status = ?');
    args.push(status);
  }
  return db
    .prepare(
      `SELECT l.*, s.full_name AS student_name, s.grade AS grade
       FROM lessons l LEFT JOIN students s ON s.id = l.student_id AND s.teacher_id = l.teacher_id
       WHERE ${where.join(' AND ')} ORDER BY l.starts_at`,
    )
    .all(...args)
    .map(mapLesson);
}

export function getLesson(lessonId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT l.*, s.full_name AS student_name, s.grade AS grade
       FROM lessons l LEFT JOIN students s ON s.id = l.student_id AND s.teacher_id = l.teacher_id
       WHERE l.id = ? AND l.teacher_id = ?`,
    )
    .get(lessonId, teacherId());
  if (!row) throw notFound('Занятие не найдено');
  return mapLesson(row);
}

export function createLesson(body) {
  requireFields(body, ['startsAt']);
  const db = getDb();
  const row = {
    id: id('les'),
    teacher_id: teacherId(),
    student_id: body.studentId || null,
    starts_at: String(body.startsAt),
    duration_min: clampInt(body.durationMin, 15, 240, 60),
    topic: String(body.topic ?? '').trim(),
    format: LESSON_FORMATS.includes(body.format) ? body.format : 'online',
    status: LESSON_STATUSES.includes(body.status) ? body.status : 'planned',
    notes: String(body.notes ?? '').trim(),
    meeting_url: cleanUrl(body.meetingUrl),
    objective: String(body.objective ?? '').trim(),
  };
  if (row.student_id) requireOwnedStudent(row.student_id);

  // Цена занятия фиксируется в момент создания: ставка ученика или цена, названная явно.
  // Позже ставка ученика может измениться — старые занятия при этом не пересчитываются.
  let price = null;
  if (row.student_id) {
    const st = db.prepare('SELECT default_rate FROM students WHERE id = ? AND teacher_id = ?').get(row.student_id, teacherId());
    if (st) price = st.default_rate ?? 0;
  }
  if (body.price !== undefined && body.price !== null && body.price !== '') price = clampInt(body.price, 0, 1000000, price ?? 0);
  db.prepare(
    `INSERT INTO lessons (id, teacher_id, student_id, starts_at, duration_min, topic, format, status, notes,
       meeting_url, objective, price, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    row.teacher_id,
    row.student_id,
    row.starts_at,
    row.duration_min,
    row.topic,
    row.format,
    row.status,
    row.notes,
    row.meeting_url,
    row.objective,
    price,
    now(),
    now(),
  );
  return getLesson(row.id);
}

export function updateLesson(lessonId, body) {
  const existing = getLesson(lessonId);
  const db = getDb();
  const next = {
    student_id: body.studentId !== undefined ? body.studentId || null : existing.studentId,
    starts_at: body.startsAt !== undefined ? String(body.startsAt) : existing.startsAt,
    duration_min:
      body.durationMin !== undefined ? clampInt(body.durationMin, 15, 240, existing.durationMin) : existing.durationMin,
    topic: body.topic !== undefined ? String(body.topic).trim() : existing.topic,
    format: LESSON_FORMATS.includes(body.format) ? body.format : existing.format,
    status: LESSON_STATUSES.includes(body.status) ? body.status : existing.status,
    attendance: ATTENDANCE.includes(body.attendance) ? body.attendance : existing.attendance,
    paid: body.paid !== undefined ? (body.paid ? 1 : 0) : existing.paid ? 1 : 0,
    notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
    meeting_url: body.meetingUrl !== undefined ? cleanUrl(body.meetingUrl) : existing.meetingUrl,
    objective: body.objective !== undefined ? String(body.objective).trim() : existing.objective,
    price:
      body.price !== undefined ? (body.price === null || body.price === '' ? null : clampInt(body.price, 0, 1000000, existing.price ?? 0)) : existing.price,
  };
  if (next.student_id) requireOwnedStudent(next.student_id);
  db.prepare(
    `UPDATE lessons SET student_id = ?, starts_at = ?, duration_min = ?, topic = ?, format = ?, status = ?,
       attendance = ?, paid = ?, notes = ?, meeting_url = ?, objective = ?, price = ?, updated_at = ?
     WHERE id = ? AND teacher_id = ?`,
  ).run(
    next.student_id,
    next.starts_at,
    next.duration_min,
    next.topic,
    next.format,
    next.status,
    next.attendance,
    next.paid,
    next.notes,
    next.meeting_url,
    next.objective,
    next.price,
    now(),
    lessonId,
    teacherId(),
  );
  if (existing.startsAt !== next.starts_at || existing.student_id !== next.student_id) {
    db.prepare('INSERT INTO lesson_changes (id, lesson_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id('chg'), lessonId, 'reschedule', `${existing.startsAt} → ${next.starts_at}`, now());
  }
  return getLesson(lessonId);
}

export function deleteLesson(lessonId) {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM lessons WHERE id = ? AND teacher_id = ?')
    .run(lessonId, teacherId());
  if (result.changes === 0) throw notFound('Занятие не найдено');
  return { ok: true };
}

/* ---------- Диагностика ---------- */

function mapDiagnostic(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    takenAt: row.taken_at,
    title: row.title,
    sections: parseJson(row.sections, []),
    overall: row.overall,
    notes: row.notes,
  };
}

export function listDiagnostics(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC')
    .all(studentId);
  return rows.map(mapDiagnostic);
}

function recalcOverall(sections) {
  if (!sections.length) return 0;
  const sum = sections.reduce((acc, s) => acc + (Number(s.score) || 0), 0);
  return Math.round(sum / sections.length);
}

export function createDiagnostic(studentId, body) {
  const db = getDb();
  requireOwnedStudent(studentId);
  const sections = Array.isArray(body.sections)
    ? body.sections.map((s) => ({
        skill: String(s.skill ?? '').trim(),
        score: clampInt(s.score, 0, 100, 0),
        comment: String(s.comment ?? '').trim(),
      }))
    : [];
  const row = {
    id: id('dia'),
    student_id: studentId,
    taken_at: body.takenAt ? String(body.takenAt) : now(),
    title: String(body.title ?? 'Диагностика').trim(),
    sections: JSON.stringify(sections),
    overall: recalcOverall(sections),
    notes: String(body.notes ?? '').trim(),
  };
  db.prepare(
    `INSERT INTO diagnostics (id, student_id, taken_at, title, sections, overall, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(row.id, row.student_id, row.taken_at, row.title, row.sections, row.overall, row.notes, now());
  const mapped = mapDiagnostic(row);
  try { hooks.afterDiagnostic?.(studentId, mapped); } catch (e) { console.error('[slovo] после диагностики:', e.message); }
  return mapped;
}

export function deleteDiagnostic(diagnosticId) {
  const db = getDb();
  const result = db.prepare(
    `DELETE FROM diagnostics
     WHERE id = ? AND student_id IN (SELECT id FROM students WHERE teacher_id = ?)`,
  ).run(diagnosticId, teacherId());
  if (result.changes === 0) throw notFound('Диагностика не найдена');
  return { ok: true };
}

/* ---------- Маршруты ---------- */

const STEP_STATUSES = ['todo', 'in_progress', 'done'];

function mapStep(row) {
  return {
    id: row.id,
    routeId: row.route_id,
    position: row.position,
    title: row.title,
    description: row.description,
    skill: row.skill,
    status: row.status,
    dueAt: row.due_at,
  };
}

function mapRoute(row) {
  if (!row) return null;
  const db = getDb();
  const steps = db
    .prepare('SELECT * FROM route_steps WHERE route_id = ? ORDER BY position')
    .all(row.id)
    .map(mapStep);
  const done = steps.filter((s) => s.status === 'done').length;
  return {
    id: row.id,
    studentId: row.student_id,
    title: row.title,
    goal: row.goal,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    steps,
    progress: steps.length ? Math.round((done / steps.length) * 100) : 0,
  };
}

export function listRoutes(studentId) {
  const db = getDb();
  let rows;
  if (studentId) {
    requireOwnedStudent(studentId);
    rows = db.prepare('SELECT * FROM learning_routes WHERE student_id = ? ORDER BY created_at DESC').all(studentId);
  } else {
    rows = db
      .prepare(
        `SELECT r.*, s.full_name AS student_name, s.grade AS student_grade
         FROM learning_routes r JOIN students s ON s.id = r.student_id
         WHERE s.teacher_id = ? ORDER BY r.created_at DESC`,
      )
      .all(teacherId());
  }
  return rows.map((row) => {
    const route = mapRoute(row);
    // Имя нужно в списке маршрутов: без него непонятно, чья это траектория.
    if (row.student_name) route.studentName = row.student_name;
    if (row.student_grade) route.studentGrade = row.student_grade;
    return route;
  });
}

export function createRoute(studentId, body) {
  requireFields(body, ['title']);
  const db = getDb();
  requireOwnedStudent(studentId);
  const routeIdValue = id('rte');
  db.prepare(
    `INSERT INTO learning_routes (id, student_id, title, goal, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    routeIdValue,
    studentId,
    String(body.title).trim(),
    String(body.goal ?? '').trim(),
    'active',
    now(),
    now(),
  );
  const steps = Array.isArray(body.steps) ? body.steps : [];
  steps.forEach((step, i) => {
    if (!step?.title) return;
    db.prepare(
      `INSERT INTO route_steps (id, route_id, position, title, description, skill, status, due_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id('stp'),
      routeIdValue,
      i + 1,
      String(step.title).trim(),
      String(step.description ?? '').trim(),
      String(step.skill ?? '').trim(),
      STEP_STATUSES.includes(step.status) ? step.status : 'todo',
      step.dueAt ? String(step.dueAt) : null,
      now(),
    );
  });
  return mapRoute(db.prepare('SELECT * FROM learning_routes WHERE id = ?').get(routeIdValue));
}

export function addStep(routeIdValue, body) {
  requireFields(body, ['title']);
  const db = getDb();
  const route = requireOwnedRoute(routeIdValue);
  const max = db
    .prepare('SELECT COALESCE(MAX(position), 0) AS m FROM route_steps WHERE route_id = ?')
    .get(routeIdValue).m;
  const stepId = id('stp');
  db.prepare(
    `INSERT INTO route_steps (id, route_id, position, title, description, skill, status, due_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    stepId,
    routeIdValue,
    max + 1,
    String(body.title).trim(),
    String(body.description ?? '').trim(),
    String(body.skill ?? '').trim(),
    'todo',
    body.dueAt ? String(body.dueAt) : null,
    now(),
  );
  db.prepare('UPDATE learning_routes SET updated_at = ? WHERE id = ?').run(now(), routeIdValue);
  return mapRoute(db.prepare('SELECT * FROM learning_routes WHERE id = ?').get(routeIdValue));
}

export function updateStep(stepId, body) {
  const db = getDb();
  const step = requireOwnedStep(stepId);
  const status = STEP_STATUSES.includes(body.status) ? body.status : step.status;
  db.prepare(
    `UPDATE route_steps SET title = ?, description = ?, skill = ?, status = ?, due_at = ? WHERE id = ?`,
  ).run(
    body.title !== undefined ? String(body.title).trim() : step.title,
    body.description !== undefined ? String(body.description).trim() : step.description,
    body.skill !== undefined ? String(body.skill).trim() : step.skill,
    status,
    body.dueAt !== undefined ? (body.dueAt ? String(body.dueAt) : null) : step.due_at,
    stepId,
  );
  db.prepare('UPDATE learning_routes SET updated_at = ? WHERE id = ?').run(now(), step.route_id);
  return mapRoute(db.prepare('SELECT * FROM learning_routes WHERE id = ?').get(step.route_id));
}

export function deleteStep(stepId) {
  const db = getDb();
  const step = requireOwnedStep(stepId);
  db.prepare('DELETE FROM route_steps WHERE id = ?').run(stepId);
  db.prepare('UPDATE learning_routes SET updated_at = ? WHERE id = ?').run(now(), step.route_id);
  return { ok: true };
}

export function deleteRoute(routeIdValue) {
  const db = getDb();
  const result = db.prepare(
    `DELETE FROM learning_routes
     WHERE id = ? AND student_id IN (SELECT id FROM students WHERE teacher_id = ?)`,
  ).run(routeIdValue, teacherId());
  if (result.changes === 0) throw notFound('Маршрут не найден');
  return { ok: true };
}

/* ---------- Методическая библиотека ---------- */

const MATERIAL_KINDS = ['note', 'lesson', 'exercise', 'test', 'link', 'book'];

function mapMaterial(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    gradeMin: row.grade_min,
    gradeMax: row.grade_max,
    tags: row.tags
      ? row.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [],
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
  };
}

export function listMaterials({ kind, grade, q } = {}) {
  const db = getDb();
  const where = ['teacher_id = ?'];
  const args = [teacherId()];
  if (kind && kind !== 'all') {
    where.push('kind = ?');
    args.push(kind);
  }
  if (grade) {
    where.push('grade_min <= ? AND grade_max >= ?');
    args.push(Number(grade), Number(grade));
  }
  if (q) {
    where.push('(title LIKE ? OR body LIKE ? OR tags LIKE ?)');
    const like = `%${q}%`;
    args.push(like, like, like);
  }
  return db
    .prepare(`SELECT * FROM materials WHERE ${where.join(' AND ')} ORDER BY updated_at DESC`)
    .all(...args)
    .map(mapMaterial);
}

export function createMaterial(body) {
  requireFields(body, ['title']);
  const db = getDb();
  const row = {
    id: id('mat'),
    teacher_id: teacherId(),
    title: String(body.title).trim(),
    kind: MATERIAL_KINDS.includes(body.kind) ? body.kind : 'note',
    grade_min: clampInt(body.gradeMin, 5, 11, 5),
    grade_max: clampInt(body.gradeMax, 5, 11, 11),
    tags: Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean).join(',')
      : String(body.tags ?? '').trim(),
    body: String(body.body ?? ''),
    url: String(body.url ?? '').trim(),
  };
  if (row.grade_max < row.grade_min) throw badRequest('Верхняя граница класса меньше нижней');
  db.prepare(
    `INSERT INTO materials (id, teacher_id, title, kind, grade_min, grade_max, tags, body, url,
       section, topic, skill, source, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id,
    row.teacher_id,
    row.title,
    row.kind,
    row.grade_min,
    row.grade_max,
    row.tags,
    row.body,
    row.url,
    String(body.section ?? '').trim(),
    String(body.topic ?? '').trim(),
    String(body.skill ?? '').trim(),
    String(body.source ?? '').trim(),
    ['draft', 'ready', 'archived'].includes(body.status) ? body.status : 'draft',
    now(),
    now(),
  );
  return mapMaterial(db.prepare('SELECT * FROM materials WHERE id = ?').get(row.id));
}

export function updateMaterial(materialId, body) {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM materials WHERE id = ? AND teacher_id = ?')
    .get(materialId, teacherId());
  if (!existing) throw notFound('Материал не найден');
  const gradeMin = body.gradeMin !== undefined ? clampInt(body.gradeMin, 5, 11, existing.grade_min) : existing.grade_min;
  const gradeMax = body.gradeMax !== undefined ? clampInt(body.gradeMax, 5, 11, existing.grade_max) : existing.grade_max;
  if (gradeMax < gradeMin) throw badRequest('Верхняя граница класса меньше нижней');
  db.prepare(
    `UPDATE materials SET title = ?, kind = ?, grade_min = ?, grade_max = ?, tags = ?, body = ?, url = ?,
       section = ?, topic = ?, skill = ?, source = ?, status = ?, verified_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    body.title !== undefined ? String(body.title).trim() : existing.title,
    MATERIAL_KINDS.includes(body.kind) ? body.kind : existing.kind,
    gradeMin,
    gradeMax,
    Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean).join(',')
      : body.tags !== undefined
        ? String(body.tags).trim()
        : existing.tags,
    body.body !== undefined ? String(body.body) : existing.body,
    body.url !== undefined ? String(body.url).trim() : existing.url,
    body.section !== undefined ? String(body.section).trim() : existing.section ?? '',
    body.topic !== undefined ? String(body.topic).trim() : existing.topic ?? '',
    body.skill !== undefined ? String(body.skill).trim() : existing.skill ?? '',
    body.source !== undefined ? String(body.source).trim() : existing.source ?? '',
    ['draft', 'ready', 'archived'].includes(body.status) ? body.status : existing.status ?? 'draft',
    body.status === 'ready' ? now() : existing.verified_at ?? null,
    now(),
    materialId,
  );
  return mapMaterial(db.prepare('SELECT * FROM materials WHERE id = ?').get(materialId));
}

export function deleteMaterial(materialId) {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM materials WHERE id = ? AND teacher_id = ?')
    .run(materialId, teacherId());
  if (result.changes === 0) throw notFound('Материал не найден');
  return { ok: true };
}

/* ---------- Сводка ---------- */

export function dashboard() {
  const db = getDb();
  const tid = teacherId();
  const today = new Date();
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
  const dayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
  const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7).toISOString();

  const students = db.prepare('SELECT COUNT(*) AS c FROM students WHERE teacher_id = ?').get(tid).c;
  const activeStudents = db
    .prepare("SELECT COUNT(*) AS c FROM students WHERE teacher_id = ? AND status = 'active'")
    .get(tid).c;
  const todayLessons = listLessons({ from: dayStart, to: dayEnd });
  const upcoming = listLessons({ from: dayEnd, to: weekEnd });
  const totalLessons = db.prepare('SELECT COUNT(*) AS c FROM lessons WHERE teacher_id = ?').get(tid).c;
  const doneLessons = db
    .prepare("SELECT COUNT(*) AS c FROM lessons WHERE teacher_id = ? AND status = 'done'")
    .get(tid).c;
  const materials = db.prepare('SELECT COUNT(*) AS c FROM materials WHERE teacher_id = ?').get(tid).c;
  const activeRoutes = db
    .prepare(
      `SELECT COUNT(*) AS c FROM learning_routes r JOIN students s ON s.id = r.student_id
       WHERE s.teacher_id = ? AND r.status = 'active'`,
    )
    .get(tid).c;

  const toCheck = db
    .prepare(
      `SELECT COUNT(*) AS c FROM submissions sub JOIN assignments a ON a.id = sub.assignment_id
       WHERE a.teacher_id = ? AND sub.status = 'submitted'`,
    )
    .get(tid).c;

  const openAssignments = db
    .prepare("SELECT COUNT(*) AS c FROM assignments WHERE teacher_id = ? AND status IN ('draft','published')")
    .get(tid).c;

  const dueSoon = db
    .prepare('SELECT COUNT(*) AS c FROM reminders WHERE teacher_id = ? AND done_at IS NULL AND due_at <= ?')
    .get(tid, weekEnd).c;

  const weakSkills = db
    .prepare(
      `SELECT d.sections FROM diagnostics d JOIN students s ON s.id = d.student_id
       WHERE s.teacher_id = ? ORDER BY d.taken_at DESC LIMIT 20`,
    )
    .all(tid)
    .flatMap((r) => parseJson(r.sections, []))
    .filter((s) => Number(s.score) < 60)
    .reduce((acc, s) => {
      const key = s.skill || 'без навыка';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

  const currentTeacher = db.prepare('SELECT full_name FROM teachers WHERE id = ?').get(tid);
  if (!currentTeacher) throw notFound('Преподаватель не найден');

  return {
    teacher: currentTeacher.full_name,
    counts: {
      students,
      activeStudents,
      totalLessons,
      doneLessons,
      materials,
      activeRoutes,
      toCheck,
      openAssignments,
      dueSoon,
    },
    todayLessons,
    upcomingLessons: upcoming,
    reminders: db
      .prepare(
        `SELECT r.id, r.due_at, r.text, l.topic AS lesson_topic, s.full_name AS student_name
         FROM reminders r
         LEFT JOIN lessons l ON l.id = r.lesson_id
         LEFT JOIN students s ON s.id = l.student_id
         WHERE r.teacher_id = ? AND r.done_at IS NULL AND r.due_at <= ?
         ORDER BY r.due_at LIMIT 5`,
      )
      .all(tid, weekEnd)
      .map((r) => ({
        id: r.id,
        dueAt: r.due_at,
        text: r.text,
        lessonTopic: r.lesson_topic,
        studentName: r.student_name,
      })),
    weakSkills: Object.entries(weakSkills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([skill, count]) => ({ skill, count })),
  };
}

export function exportAll() {
  const db = getDb();
  const tid = teacherId();
  return {
    exportedAt: now(),
    teacher: db.prepare('SELECT * FROM teachers WHERE id = ?').get(tid),
    students: db.prepare('SELECT * FROM students WHERE teacher_id = ?').all(tid),
    lessons: db.prepare('SELECT * FROM lessons WHERE teacher_id = ?').all(tid),
    diagnostics: db
      .prepare(
        `SELECT d.* FROM diagnostics d JOIN students s ON s.id = d.student_id WHERE s.teacher_id = ?`,
      )
      .all(tid),
    routes: db
      .prepare(
        `SELECT r.* FROM learning_routes r JOIN students s ON s.id = r.student_id WHERE s.teacher_id = ?`,
      )
      .all(tid),
    steps: db
      .prepare(
        `SELECT st.* FROM route_steps st JOIN learning_routes r ON r.id = st.route_id
         JOIN students s ON s.id = r.student_id WHERE s.teacher_id = ?`,
      )
      .all(tid),
    materials: db.prepare('SELECT * FROM materials WHERE teacher_id = ?').all(tid),
  };
}


// Права на собственный материал: по умолчанию он виден только преподавателю.
// ИИ может использовать его только после отдельного разрешения, ученик видит — только если разрешено публиковать.
export function setMaterialAccess(materialId, { aiAllowed, publishOk }) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM materials WHERE id = ? AND teacher_id = ?').get(materialId, teacherId());
  if (!row) throw notFound('Материал не найден');
  db.prepare('UPDATE materials SET ai_allowed = ?, publish_ok = ?, updated_at = ? WHERE id = ?').run(
    aiAllowed === undefined ? row.ai_allowed : aiAllowed ? 1 : 0,
    publishOk === undefined ? row.publish_ok : publishOk ? 1 : 0,
    now(), materialId,
  );
  return mapMaterial(db.prepare('SELECT * FROM materials WHERE id = ?').get(materialId));
}

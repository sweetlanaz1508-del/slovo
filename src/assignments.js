import { getDb } from './db.js';
import { HttpError, badRequest, id, now, notFound, parseJson, clampInt } from './util.js';

// Задания и проверка.
// Жизненный цикл: draft → published → submitted → checked / returned.
// Ответы ученика версионируются: старые версии не затираются.

export const ASSIGNMENT_KINDS = ['text', 'choice', 'gaps', 'edit', 'essay', 'file'];
export const ASSIGNMENT_STATUSES = ['draft', 'published', 'submitted', 'checked', 'returned', 'archived'];

function mapAssignment(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name ?? null,
    lessonId: row.lesson_id,
    lessonStartsAt: row.lesson_starts_at ?? null,
    materialId: row.material_id,
    materialTitle: row.material_title ?? null,
    routeStepId: row.route_step_id,
    title: row.title,
    instructions: row.instructions,
    kind: row.kind,
    skill: row.skill,
    topic: row.topic,
    dueAt: row.due_at,
    status: row.status,
    maxScore: row.max_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    archivedAt: row.archived_at ?? null,
    submissionCount: row.submission_count ?? 0,
    lastSubmissionAt: row.last_submission_at ?? null,
    lastScore: row.last_score ?? null,
  };
}

const BASE_SELECT = `
  SELECT a.*, s.full_name AS student_name, l.starts_at AS lesson_starts_at,
         m.title AS material_title,
         (SELECT COUNT(*) FROM submissions sub WHERE sub.assignment_id = a.id) AS submission_count,
         (SELECT MAX(sub.submitted_at) FROM submissions sub WHERE sub.assignment_id = a.id) AS last_submission_at,
         (SELECT sub.score FROM submissions sub WHERE sub.assignment_id = a.id
            AND sub.score IS NOT NULL ORDER BY sub.version DESC LIMIT 1) AS last_score
  FROM assignments a
  LEFT JOIN students s ON s.id = a.student_id AND s.teacher_id = a.teacher_id
  LEFT JOIN lessons l ON l.id = a.lesson_id AND l.teacher_id = a.teacher_id
  LEFT JOIN materials m ON m.id = a.material_id AND m.teacher_id = a.teacher_id
`;

function validateAssignmentLinks(db, teacherId, { studentId, lessonId, materialId, routeStepId }) {
  if (studentId) {
    const student = db.prepare('SELECT id FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId);
    if (!student) throw notFound('Ученик не найден');
  }

  if (lessonId) {
    const lesson = db.prepare('SELECT id, student_id FROM lessons WHERE id = ? AND teacher_id = ?').get(lessonId, teacherId);
    if (!lesson) throw notFound('Занятие не найдено');
    if (studentId && lesson.student_id && lesson.student_id !== studentId) {
      throw badRequest('Занятие относится к другому ученику');
    }
  }

  if (materialId) {
    const material = db.prepare('SELECT id FROM materials WHERE id = ? AND teacher_id = ?').get(materialId, teacherId);
    if (!material) throw notFound('Материал не найден');
  }

  if (routeStepId) {
    const step = db.prepare(
      `SELECT st.id, r.student_id
       FROM route_steps st
       JOIN learning_routes r ON r.id = st.route_id
       JOIN students s ON s.id = r.student_id
       WHERE st.id = ? AND s.teacher_id = ?`,
    ).get(routeStepId, teacherId);
    if (!step) throw notFound('Шаг маршрута не найден');
    if (studentId && step.student_id !== studentId) {
      throw badRequest('Шаг маршрута относится к другому ученику');
    }
  }
}

export function listAssignments(teacherId, { studentId, status, q } = {}) {
  const db = getDb();
  const where = ['a.teacher_id = ?'];
  const args = [teacherId];
  if (studentId) {
    where.push('a.student_id = ?');
    args.push(studentId);
  }
  if (status && status !== 'all') {
    where.push('a.status = ?');
    args.push(status);
  } else if (!status) {
    where.push("a.status != 'archived'");
  }
  if (q) {
    where.push('(a.title LIKE ? OR a.topic LIKE ? OR a.skill LIKE ?)');
    const like = `%${q}%`;
    args.push(like, like, like);
  }
  return db
    .prepare(`${BASE_SELECT} WHERE ${where.join(' AND ')} ORDER BY COALESCE(a.due_at, a.created_at) DESC`)
    .all(...args)
    .map(mapAssignment);
}

export function getAssignment(teacherId, assignmentId) {
  const db = getDb();
  const row = db.prepare(`${BASE_SELECT} WHERE a.id = ? AND a.teacher_id = ?`).get(assignmentId, teacherId);
  if (!row) throw notFound('Задание не найдено');
  const assignment = mapAssignment(row);
  assignment.questions = db
    .prepare('SELECT * FROM assignment_questions WHERE assignment_id = ? ORDER BY position')
    .all(assignmentId)
    .map((r) => ({
      id: r.id,
      position: r.position,
      kind: r.kind,
      prompt: r.prompt,
      options: parseJson(r.options, []),
      answerKey: r.answer_key,
      points: r.points,
    }));
  assignment.submissions = db
    .prepare('SELECT * FROM submissions WHERE assignment_id = ? ORDER BY version DESC')
    .all(assignmentId)
    .map(mapSubmission);
  return assignment;
}

const FILE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
const MAX_FILES = 5;
const MAX_FILE = 4 * 1024 * 1024;

function filesOf(submissionId) {
  return getDb().prepare('SELECT id, name, mime, size FROM submission_files WHERE submission_id = ? ORDER BY created_at, rowid').all(submissionId)
    .map((f) => ({ id: f.id, name: f.name, mime: f.mime, size: f.size, isImage: f.mime.startsWith('image/') }));
}

function saveFiles(studentId, submissionId, files) {
  if (!Array.isArray(files) || !files.length) return;
  if (files.length > MAX_FILES) throw badRequest(`Можно прикрепить не больше ${MAX_FILES} файлов`);
  const ins = getDb().prepare('INSERT INTO submission_files (id, submission_id, student_id, name, mime, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (const f of files) {
    const m = /^data:([\w.+/-]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(f?.data || ''));
    if (!m || !FILE_MIME.has(m[1])) throw badRequest('Файл не подходит: можно фото (PNG, JPG, WebP), PDF, Word или текст');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > MAX_FILE) throw badRequest('Файл больше 4 МБ: уменьшите фото или сожмите документ');
    ins.run(id('fil'), submissionId, studentId, String(f.name || 'файл').slice(0, 120), m[1], buf.length, buf, now());
  }
}

/** Файл вложения для отдачи; доступ проверяет вызывающий (преподаватель — по владению заданием, ученик — по своему id). */
export function getSubmissionFile(fileId, { studentId, teacherId } = {}) {
  const r = getDb().prepare(
    `SELECT f.*, a.teacher_id AS tid
     FROM submission_files f
     JOIN submissions s ON s.id = f.submission_id
     JOIN assignments a ON a.id = s.assignment_id AND a.student_id = s.student_id
     WHERE f.id = ?`,
  ).get(fileId);
  if (!r) throw notFound('Файл не найден');
  if (studentId && r.student_id !== studentId) throw notFound('Файл не найден');
  if (teacherId && r.tid !== teacherId) throw notFound('Файл не найден');
  return { bin: Buffer.from(r.data), mime: r.mime, name: r.name };
}

function mapSubmission(row) {
  if (!row) return null;
  return {
    files: filesOf(row.id),
    id: row.id,
    assignmentId: row.assignment_id,
    studentId: row.student_id,
    version: row.version,
    status: row.status,
    text: row.text,
    fileName: row.file_name,
    fileSize: row.file_size,
    submittedAt: row.submitted_at,
    checkedAt: row.checked_at,
    score: row.score,
    comment: row.comment,
    studentName: row.student_name ?? null,
    assignmentTitle: row.assignment_title ?? null,
  };
}

function nextPosition(db, assignmentId) {
  const row = db
    .prepare('SELECT COALESCE(MAX(position), 0) AS p FROM assignment_questions WHERE assignment_id = ?')
    .get(assignmentId);
  return (row?.p ?? 0) + 1;
}

export function createAssignment(teacherId, body) {
  const db = getDb();
  const title = String(body.title || '').trim();
  if (!title) throw badRequest('Нужно название задания');
  const kind = ASSIGNMENT_KINDS.includes(body.kind) ? body.kind : 'text';
  validateAssignmentLinks(db, teacherId, {
    studentId: body.studentId || null,
    lessonId: body.lessonId || null,
    materialId: body.materialId || null,
    routeStepId: body.routeStepId || null,
  });
  const rowId = id('asg');
  db.prepare(
    `INSERT INTO assignments
      (id, teacher_id, student_id, lesson_id, material_id, route_step_id, title, instructions, kind,
       skill, topic, due_at, status, max_score, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
  ).run(
    rowId,
    teacherId,
    body.studentId || null,
    body.lessonId || null,
    body.materialId || null,
    body.routeStepId || null,
    title,
    String(body.instructions ?? '').trim(),
    kind,
    String(body.skill ?? '').trim(),
    String(body.topic ?? '').trim(),
    body.dueAt || null,
    body.maxScore === undefined || body.maxScore === null || body.maxScore === ''
      ? null
      : clampInt(body.maxScore, 1, 100, null),
    now(),
    now(),
  );

  const questions = Array.isArray(body.questions) ? body.questions : [];
  let position = 1;
  for (const q of questions) {
    const prompt = String(q.prompt || '').trim();
    if (!prompt) continue;
    db.prepare(
      `INSERT INTO assignment_questions (id, assignment_id, position, kind, prompt, options, answer_key, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id('qst'),
      rowId,
      position++,
      ASSIGNMENT_KINDS.includes(q.kind) ? q.kind : 'text',
      prompt,
      JSON.stringify(Array.isArray(q.options) ? q.options.map(String) : []),
      String(q.answerKey ?? '').trim(),
      clampInt(q.points, 1, 100, 1),
    );
  }
  return getAssignment(teacherId, rowId);
}

export function updateAssignment(teacherId, assignmentId, body) {
  const db = getDb();
  const current = getAssignment(teacherId, assignmentId);
  if (current.status === 'checked') {
    // Проверенное задание меняем только по содержанию, не трогая статус.
  }
  const next = {
    student_id: body.studentId !== undefined ? body.studentId || null : current.studentId,
    lesson_id: body.lessonId !== undefined ? body.lessonId || null : current.lessonId,
    material_id: body.materialId !== undefined ? body.materialId || null : current.materialId,
    route_step_id: body.routeStepId !== undefined ? body.routeStepId || null : current.routeStepId,
    title: body.title !== undefined ? String(body.title).trim() || current.title : current.title,
    instructions: body.instructions !== undefined ? String(body.instructions).trim() : current.instructions,
    kind: ASSIGNMENT_KINDS.includes(body.kind) ? body.kind : current.kind,
    skill: body.skill !== undefined ? String(body.skill).trim() : current.skill,
    topic: body.topic !== undefined ? String(body.topic).trim() : current.topic,
    due_at: body.dueAt !== undefined ? body.dueAt || null : current.dueAt,
    max_score:
      body.maxScore !== undefined
        ? body.maxScore === null || body.maxScore === ''
          ? null
          : clampInt(body.maxScore, 1, 100, current.maxScore)
        : current.maxScore,
  };
  validateAssignmentLinks(db, teacherId, {
    studentId: next.student_id,
    lessonId: next.lesson_id,
    materialId: next.material_id,
    routeStepId: next.route_step_id,
  });
  db.prepare(
    `UPDATE assignments SET student_id = ?, lesson_id = ?, material_id = ?, route_step_id = ?,
       title = ?, instructions = ?, kind = ?, skill = ?, topic = ?, due_at = ?, max_score = ?, updated_at = ?
     WHERE id = ? AND teacher_id = ?`,
  ).run(
    next.student_id,
    next.lesson_id,
    next.material_id,
    next.route_step_id,
    next.title,
    next.instructions,
    next.kind,
    next.skill,
    next.topic,
    next.due_at,
    next.max_score,
    now(),
    assignmentId,
    teacherId,
  );

  if (Array.isArray(body.questions)) {
    db.prepare('DELETE FROM assignment_questions WHERE assignment_id = ?').run(assignmentId);
    let position = 1;
    for (const q of body.questions) {
      const prompt = String(q.prompt || '').trim();
      if (!prompt) continue;
      db.prepare(
        `INSERT INTO assignment_questions (id, assignment_id, position, kind, prompt, options, answer_key, points)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id('qst'),
        assignmentId,
        position++,
        ASSIGNMENT_KINDS.includes(q.kind) ? q.kind : 'text',
        prompt,
        JSON.stringify(Array.isArray(q.options) ? q.options.map(String) : []),
        String(q.answerKey ?? '').trim(),
        clampInt(q.points, 1, 100, 1),
      );
    }
  }
  return getAssignment(teacherId, assignmentId);
}

export function publishAssignment(teacherId, assignmentId) {
  const db = getDb();
  const current = getAssignment(teacherId, assignmentId);
  if (!current.studentId) throw badRequest('Сначала выберите ученика');
  db.prepare("UPDATE assignments SET status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?")
    .run(now(), now(), assignmentId);
  return getAssignment(teacherId, assignmentId);
}

export function archiveAssignment(teacherId, assignmentId) {
  const db = getDb();
  db.prepare("UPDATE assignments SET status = 'archived', archived_at = ?, updated_at = ? WHERE id = ? AND teacher_id = ?")
    .run(now(), now(), assignmentId, teacherId);
  return { ok: true };
}

export function deleteAssignment(teacherId, assignmentId) {
  const db = getDb();
  const result = db.prepare('DELETE FROM assignments WHERE id = ? AND teacher_id = ?').run(assignmentId, teacherId);
  if (result.changes === 0) throw notFound('Задание не найдено');
  return { ok: true };
}

/* ---------- Проверка преподавателем ---------- */

export function listSubmissionsToCheck(teacherId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT sub.*, s.full_name AS student_name, a.title AS assignment_title, a.max_score
       FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id
       JOIN students s ON s.id = sub.student_id AND s.teacher_id = a.teacher_id
       WHERE a.teacher_id = ? AND a.student_id = sub.student_id AND sub.status = 'submitted'
       ORDER BY sub.submitted_at`,
    )
    .all(teacherId);
  const answerStmt = db.prepare(
    `SELECT sa.question_id, sa.answer, sa.auto_correct, sa.points,
            q.prompt, q.kind, q.answer_key, q.points AS max_points, q.position
     FROM submission_answers sa
     LEFT JOIN assignment_questions q ON q.id = sa.question_id
     WHERE sa.submission_id = ?
     ORDER BY q.position`,
  );
  return rows.map((row) => ({
    ...mapSubmission(row),
    maxScore: row.max_score ?? null,
    answers: answerStmt.all(row.id).map((a) => ({
      questionId: a.question_id,
      prompt: a.prompt ?? '',
      kind: a.kind ?? 'text',
      answer: a.answer,
      answerKey: a.answer_key ?? '',
      autoCorrect: a.auto_correct === null ? null : Boolean(a.auto_correct),
      points: a.points,
      maxPoints: a.max_points ?? null,
    })),
  }));
}

export function reviewSubmission(teacherId, submissionId, { score, comment, returnForRework }) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT sub.*, a.teacher_id, a.max_score FROM submissions sub
       JOIN assignments a ON a.id = sub.assignment_id AND a.student_id = sub.student_id
       JOIN students s ON s.id = sub.student_id AND s.teacher_id = a.teacher_id
       WHERE sub.id = ?`,
    )
    .get(submissionId);
  if (!row || row.teacher_id !== teacherId) throw notFound('Работа не найдена');
  const finalScore = score === null || score === undefined || score === '' ? null : clampInt(score, 0, 100, null);
  const status = returnForRework ? 'returned' : 'checked';
  db.prepare('UPDATE submissions SET status = ?, score = ?, comment = ?, checked_at = ? WHERE id = ?')
    .run(status, finalScore, String(comment ?? '').trim(), now(), submissionId);
  db.prepare('UPDATE assignments SET status = ?, updated_at = ? WHERE id = ?')
    .run(returnForRework ? 'returned' : 'checked', now(), row.assignment_id);
  return { ok: true };
}

/* ---------- Сторона ученика ---------- */

export function studentAssignments(studentId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*, m.title AS material_title,
              (SELECT COUNT(*) FROM submissions sub WHERE sub.assignment_id = a.id) AS submission_count,
              (SELECT sub.score FROM submissions sub WHERE sub.assignment_id = a.id
                 AND sub.score IS NOT NULL ORDER BY sub.version DESC LIMIT 1) AS last_score
       FROM assignments a
       LEFT JOIN materials m ON m.id = a.material_id AND m.teacher_id = a.teacher_id
       WHERE a.student_id = ? AND a.status IN ('published', 'submitted', 'checked', 'returned')
       ORDER BY COALESCE(a.due_at, a.created_at)`,
    )
    .all(studentId);
  return rows.map(mapAssignment);
}

export function studentAssignment(studentId, assignmentId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.*, m.title AS material_title, m.body AS material_body, m.url AS material_url
       FROM assignments a LEFT JOIN materials m ON m.id = a.material_id AND m.teacher_id = a.teacher_id
       WHERE a.id = ? AND a.student_id = ?
         AND a.status IN ('published', 'submitted', 'checked', 'returned')`,
    )
    .get(assignmentId, studentId);
  if (!row) throw notFound('Задание не найдено');
  const assignment = mapAssignment(row);
  assignment.material = row.material_title
    ? { title: row.material_title, body: row.material_body, url: row.material_url }
    : null;
  assignment.questions = db
    .prepare('SELECT * FROM assignment_questions WHERE assignment_id = ? ORDER BY position')
    .all(assignmentId)
    .map((r) => ({
      id: r.id,
      position: r.position,
      kind: r.kind,
      prompt: r.prompt,
      options: parseJson(r.options, []),
      points: r.points,
    }));
  assignment.submissions = db
    .prepare('SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ? ORDER BY version DESC')
    .all(assignmentId, studentId)
    .map(mapSubmission);
  return assignment;
}

export function submitWork(studentId, assignmentId, { text, answers, files }) {
  const fileName = Array.isArray(files) && files.length ? files.map((f) => f.name).join(', ') : '';
  const fileSize = 0;
  const db = getDb();
  const assignment = db
    .prepare("SELECT * FROM assignments WHERE id = ? AND student_id = ? AND status IN ('published','returned')")
    .get(assignmentId, studentId);
  if (!assignment) throw notFound('Задание недоступно для ответа');

  const last = db
    .prepare('SELECT COALESCE(MAX(version), 0) AS v FROM submissions WHERE assignment_id = ? AND student_id = ?')
    .get(assignmentId, studentId);
  const version = (last?.v ?? 0) + 1;
  const submissionId = id('sub');

  db.prepare(
    `INSERT INTO submissions (id, assignment_id, student_id, version, status, text, file_name, file_size, submitted_at)
     VALUES (?, ?, ?, ?, 'submitted', ?, ?, ?, ?)`,
  ).run(
    submissionId,
    assignmentId,
    studentId,
    version,
    String(text ?? '').trim(),
    String(fileName ?? '').trim(),
    clampInt(fileSize, 0, 20 * 1024 * 1024, 0),
    now(),
  );
  saveFiles(studentId, submissionId, files);

  const questions = db
    .prepare('SELECT * FROM assignment_questions WHERE assignment_id = ?')
    .all(assignmentId);
  const byId = new Map(questions.map((q) => [q.id, q]));
  let autoScore = 0;
  let autoMax = 0;
  const list = Array.isArray(answers) ? answers : [];

  for (const item of list) {
    const q = byId.get(item.questionId);
    if (!q) continue;
    const value = String(item.answer ?? '').trim();
    let autoCorrect = null;
    let points = null;
    if (q.answer_key) {
      autoMax += q.points;
      autoCorrect = value.toLowerCase() === q.answer_key.trim().toLowerCase() ? 1 : 0;
      points = autoCorrect ? q.points : 0;
      autoScore += points;
    }
    db.prepare(
      'INSERT INTO submission_answers (id, submission_id, question_id, answer, auto_correct, points) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(id('ans'), submissionId, q.id, value, autoCorrect, points);
  }

  db.prepare("UPDATE assignments SET status = 'submitted', updated_at = ? WHERE id = ?").run(now(), assignmentId);

  return {
    id: submissionId,
    version,
    autoChecked: autoMax > 0,
    autoScore: autoMax > 0 ? Math.round((autoScore / autoMax) * 100) : null,
    status: 'submitted',
  };
}

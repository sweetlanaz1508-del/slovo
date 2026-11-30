import { getDb } from './db.js';
import { badRequest, id, notFound, now } from './util.js';
import { teacherId } from './repo.js';

export const VIDEO_ROOM_STATUSES = ['waiting', 'active', 'closed', 'expired'];
export const VIDEO_SIGNAL_TYPES = ['offer', 'answer', 'ice-candidate', 'hangup'];
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
const SIGNAL_RETENTION_MS = 24 * 60 * 60 * 1000;
const MAX_SIGNAL_BYTES = 64 * 1024;
const MAX_POLL_LIMIT = 100;

/** Add the video signalling tables without altering the existing SLOVO schema. */
export function ensureVideoSchema() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS video_rooms (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'closed', 'expired')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      closed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_video_rooms_teacher_lesson
      ON video_rooms(teacher_id, lesson_id, status, created_at);
    CREATE INDEX IF NOT EXISTS idx_video_rooms_student
      ON video_rooms(student_id, status, created_at);
    CREATE TABLE IF NOT EXISTS video_signals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT NOT NULL REFERENCES video_rooms(id) ON DELETE CASCADE,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('teacher', 'student')),
      signal_type TEXT NOT NULL CHECK (signal_type IN ('offer', 'answer', 'ice-candidate', 'hangup')),
      payload TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_video_signals_room_id
      ON video_signals(room_id, id);
  `);
}

function mapRoom(row) {
  if (!row) return null;
  return {
    id: row.id,
    lessonId: row.lesson_id,
    studentId: row.student_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    expiresAt: row.expires_at,
    closedAt: row.closed_at,
  };
}

function mapSignal(row) {
  return {
    id: row.id,
    senderRole: row.sender_role,
    type: row.signal_type,
    payload: JSON.parse(row.payload),
    createdAt: row.created_at,
  };
}

function ownerLesson(lessonId, db, tid) {
  if (!lessonId || typeof lessonId !== 'string') throw badRequest('Нужен идентификатор занятия');
  const row = db
    .prepare(
      `SELECT l.id, l.teacher_id, l.student_id, l.status, l.format
       FROM lessons l WHERE l.id = ? AND l.teacher_id = ?`,
    )
    .get(lessonId, tid);
  if (!row) throw notFound('Занятие не найдено');
  if (!row.student_id) throw badRequest('Для видеовстречи у занятия должен быть выбран ученик');
  if (row.status === 'cancelled' || row.status === 'done') {
    throw badRequest('Нельзя открыть видеовстречу для отменённого или завершённого занятия');
  }
  if (row.format !== 'online') throw badRequest('Видеовстреча доступна только для онлайн-занятия');
  return row;
}

function expireIfNeeded(row, db = getDb()) {
  if (row && ['waiting', 'active'].includes(row.status) && row.expires_at <= now()) {
    const closedAt = now();
    db.prepare(
      `UPDATE video_rooms SET status = 'expired', updated_at = ?, closed_at = ?
       WHERE id = ? AND status IN ('waiting', 'active')`,
    ).run(closedAt, closedAt, row.id);
    return { ...row, status: 'expired', updated_at: closedAt, closed_at: closedAt };
  }
  return row;
}

function teacherRoom(roomId, db = getDb(), tid = teacherId()) {
  if (!roomId || typeof roomId !== 'string') throw badRequest('Нужен идентификатор видеовстречи');
  const row = db.prepare('SELECT * FROM video_rooms WHERE id = ? AND teacher_id = ?').get(roomId, tid);
  if (!row) throw notFound('Видеовстреча не найдена');
  return expireIfNeeded(row, db);
}

function studentRoom(roomId, studentId, db = getDb()) {
  if (!roomId || typeof roomId !== 'string') throw badRequest('Нужен идентификатор видеовстречи');
  if (!studentId || typeof studentId !== 'string') throw badRequest('Нужен идентификатор ученика');
  const row = db
    .prepare(
      `SELECT r.* FROM video_rooms r
       JOIN students s ON s.id = r.student_id AND s.teacher_id = r.teacher_id
       WHERE r.id = ? AND r.student_id = ?`,
    )
    .get(roomId, studentId);
  if (!row) throw notFound('Видеовстреча не найдена');
  return expireIfNeeded(row, db);
}

function openRoom(row) {
  if (!row || !['waiting', 'active'].includes(row.status)) {
    throw badRequest('Видеовстреча уже закрыта или истекло время её действия');
  }
}

function validateSignal(type, payload) {
  if (!VIDEO_SIGNAL_TYPES.includes(type)) {
    throw badRequest('Недопустимый тип сигнала видеосвязи', { allowed: VIDEO_SIGNAL_TYPES });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw badRequest('Данные сигнала должны быть объектом');
  }
  let serialized;
  try {
    serialized = JSON.stringify(payload);
  } catch {
    throw badRequest('Не удалось сериализовать данные сигнала');
  }
  if (!serialized || Buffer.byteLength(serialized, 'utf8') > MAX_SIGNAL_BYTES) {
    throw badRequest('Сигнал видеосвязи слишком большой', { maxBytes: MAX_SIGNAL_BYTES });
  }
  return serialized;
}

function cursorValue(value) {
  const cursor = value === undefined || value === null || value === '' ? 0 : Number(value);
  if (!Number.isSafeInteger(cursor) || cursor < 0) throw badRequest('Параметр after должен быть неотрицательным целым числом');
  return cursor;
}

function pollLimit(value) {
  const limit = value === undefined ? 50 : Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_POLL_LIMIT) {
    throw badRequest(`Лимит сигналов должен быть от 1 до ${MAX_POLL_LIMIT}`);
  }
  return limit;
}

function insertSignal(roomId, senderRole, type, payload, db) {
  const serialized = validateSignal(type, payload);
  const result = db
    .prepare(
      `INSERT INTO video_signals (room_id, sender_role, signal_type, payload, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(roomId, senderRole, type, serialized, now());
  return Number(result.lastInsertRowid);
}

/** Create an active waiting room for an online lesson, or return its existing open room. */
export function createVideoRoom(lessonId) {
  ensureVideoSchema();
  const db = getDb();
  const tid = teacherId();
  const lesson = ownerLesson(lessonId, db, tid);
  const timestamp = now();
  const expiresAt = new Date(Date.now() + ROOM_TTL_MS).toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare(
        `SELECT * FROM video_rooms
         WHERE teacher_id = ? AND lesson_id = ? AND status IN ('waiting', 'active')
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(tid, lesson.id);
    const current = expireIfNeeded(existing, db);
    if (current && ['waiting', 'active'].includes(current.status)) {
      db.exec('COMMIT');
      return mapRoom(current);
    }
    const roomId = id('vroom');
    db.prepare(
      `INSERT INTO video_rooms
       (id, teacher_id, lesson_id, student_id, status, created_at, updated_at, expires_at, closed_at)
       VALUES (?, ?, ?, ?, 'waiting', ?, ?, ?, NULL)`,
    ).run(roomId, tid, lesson.id, lesson.student_id, timestamp, timestamp, expiresAt);
    db.exec('COMMIT');
    return mapRoom(db.prepare('SELECT * FROM video_rooms WHERE id = ? AND teacher_id = ?').get(roomId, tid));
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* preserve original error */ }
    throw error;
  }
}

/** Return the current open room for a lesson to its assigned student. */
export function getStudentVideoRoomForLesson(lessonId, studentId) {
  ensureVideoSchema();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT r.* FROM video_rooms r
       JOIN lessons l ON l.id = r.lesson_id AND l.teacher_id = r.teacher_id
       WHERE r.lesson_id = ? AND r.student_id = ? AND l.student_id = ?
         AND r.status IN ('waiting', 'active')
       ORDER BY r.created_at DESC LIMIT 1`,
    )
    .get(lessonId, studentId, studentId);
  if (!row) return null;
  const current = expireIfNeeded(row, db);
  return ['waiting', 'active'].includes(current.status) ? mapRoom(current) : null;
}

/** Let the assigned student join a room and mark it active. */
export function joinVideoRoomAsStudent(roomId, studentId) {
  ensureVideoSchema();
  const db = getDb();
  const room = studentRoom(roomId, studentId, db);
  openRoom(room);
  const timestamp = now();
  db.prepare(
    `UPDATE video_rooms SET status = 'active', updated_at = ?
     WHERE id = ? AND student_id = ? AND status IN ('waiting', 'active')`,
  ).run(timestamp, roomId, studentId);
  return mapRoom(db.prepare('SELECT * FROM video_rooms WHERE id = ? AND student_id = ?').get(roomId, studentId));
}

/** Save an SDP or ICE signal sent by the authenticated teacher. */
export function sendTeacherVideoSignal(roomId, { type, payload } = {}) {
  ensureVideoSchema();
  const db = getDb();
  const room = teacherRoom(roomId, db);
  openRoom(room);
  const signalId = insertSignal(roomId, 'teacher', type, payload, db);
  return { id: signalId, createdAt: now() };
}

/** Save an SDP or ICE signal sent by the room's assigned student. */
export function sendStudentVideoSignal(roomId, studentId, { type, payload } = {}) {
  ensureVideoSchema();
  const db = getDb();
  const room = studentRoom(roomId, studentId, db);
  openRoom(room);
  const signalId = insertSignal(roomId, 'student', type, payload, db);
  return { id: signalId, createdAt: now() };
}

/** Poll signals addressed to the teacher; only the student's signals are returned. */
export function listTeacherVideoSignals(roomId, { after = 0, limit = 50 } = {}) {
  ensureVideoSchema();
  const db = getDb();
  const room = teacherRoom(roomId, db);
  const rows = db
    .prepare(
      `SELECT id, sender_role, signal_type, payload, created_at
       FROM video_signals WHERE room_id = ? AND sender_role = 'student' AND id > ?
       ORDER BY id LIMIT ?`,
    )
    .all(roomId, cursorValue(after), pollLimit(limit));
  return rows.map(mapSignal);
}

/** Poll signals addressed to the student; only the teacher's signals are returned. */
export function listStudentVideoSignals(roomId, studentId, { after = 0, limit = 50 } = {}) {
  ensureVideoSchema();
  const db = getDb();
  studentRoom(roomId, studentId, db);
  const rows = db
    .prepare(
      `SELECT id, sender_role, signal_type, payload, created_at
       FROM video_signals WHERE room_id = ? AND sender_role = 'teacher' AND id > ?
       ORDER BY id LIMIT ?`,
    )
    .all(roomId, cursorValue(after), pollLimit(limit));
  return rows.map(mapSignal);
}

/** Close a room from the teacher side and notify the other participant. */
export function closeVideoRoom(roomId) {
  ensureVideoSchema();
  const db = getDb();
  const room = teacherRoom(roomId, db);
  if (room.status === 'closed' || room.status === 'expired') return mapRoom(room);
  db.exec('BEGIN IMMEDIATE');
  try {
    insertSignal(roomId, 'teacher', 'hangup', { reason: 'teacher_closed' }, db);
    const timestamp = now();
    db.prepare(
      `UPDATE video_rooms SET status = 'closed', updated_at = ?, closed_at = ?
       WHERE id = ? AND teacher_id = ?`,
    ).run(timestamp, timestamp, roomId, teacherId());
    db.exec('COMMIT');
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* preserve original error */ }
    throw error;
  }
  return mapRoom(db.prepare('SELECT * FROM video_rooms WHERE id = ? AND teacher_id = ?').get(roomId, teacherId()));
}

/** Let a student leave without closing the teacher's room. */
export function leaveVideoRoomAsStudent(roomId, studentId) {
  ensureVideoSchema();
  const db = getDb();
  const room = studentRoom(roomId, studentId, db);
  if (!['waiting', 'active'].includes(room.status)) return { ok: true, alreadyClosed: true };
  insertSignal(roomId, 'student', 'hangup', { reason: 'student_left' }, db);
  return { ok: true, alreadyClosed: false };
}

/** Expire old rooms and purge SDP/ICE payloads after their retention period. */
export function cleanupVideoRooms({ at = now() } = {}) {
  ensureVideoSchema();
  const db = getDb();
  const cutoff = new Date(at);
  if (Number.isNaN(cutoff.getTime())) throw badRequest('Некорректная дата очистки видеовстреч');
  const cutoffIso = cutoff.toISOString();
  const expiry = db
    .prepare(
      `UPDATE video_rooms SET status = 'expired', updated_at = ?, closed_at = ?
       WHERE status IN ('waiting', 'active') AND expires_at <= ?`,
    )
    .run(cutoffIso, cutoffIso, cutoffIso);
  const retentionCutoff = new Date(cutoff.getTime() - SIGNAL_RETENTION_MS).toISOString();
  const deletedSignals = db
    .prepare(
      `DELETE FROM video_signals WHERE room_id IN
       (SELECT id FROM video_rooms WHERE status IN ('closed', 'expired') AND closed_at <= ?)`,
    )
    .run(retentionCutoff);
  return { expiredRooms: expiry.changes, deletedSignals: deletedSignals.changes };
}

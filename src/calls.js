import { randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { HttpError, badRequest, id, notFound, now } from './util.js';
import { teacherId, createLesson } from './repo.js';
import { createVideoRoom } from './video.js';
import { issueStudentSession } from './studentAuth.js';

// Звонок ученика без регистрации.
// У ученика одна постоянная личная ссылка /call/<токен>. Страница показывает только имя и кнопку-звонок.
// Токен даёт право только позвонить и (после ответа) войти в видеокомнату своего урока.

const RING_TTL_MS = 5 * 60 * 1000;

export function ensureCallSchema() {
  getDb().exec(`
    CREATE TABLE IF NOT EXISTS student_call_links (
      student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      meeting_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS calls (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'ringing',
      mode TEXT NOT NULL DEFAULT '',
      lesson_id TEXT,
      created_at TEXT NOT NULL,
      answered_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status, created_at);
  `);
}

function cleanUrl(value) {
  const v = String(value ?? '').trim();
  if (!v) return '';
  let u;
  try { u = new URL(v); } catch { throw badRequest('Ссылка на видеовстречу указана неверно'); }
  if (u.protocol !== 'https:') throw badRequest('Ссылка должна начинаться с https://');
  return u.toString();
}

function ownStudent(studentId) {
  const row = getDb().prepare('SELECT id, full_name, grade, default_rate FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!row) throw notFound('Ученик не найден');
  return row;
}

const mapLink = (row) => (row ? { token: row.token, path: `/call/${row.token}`, meetingUrl: row.meeting_url } : null);

export function getCallLink(studentId) {
  ensureCallSchema();
  ownStudent(studentId);
  return mapLink(getDb().prepare('SELECT * FROM student_call_links WHERE student_id = ?').get(studentId));
}

/** Создать ссылку, сменить её (regenerate) и/или сохранить постоянную ссылку Телемоста. */
export function saveCallLink(studentId, { meetingUrl, regenerate } = {}) {
  ensureCallSchema();
  ownStudent(studentId);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM student_call_links WHERE student_id = ?').get(studentId);
  const url = meetingUrl === undefined ? (existing?.meeting_url ?? '') : cleanUrl(meetingUrl);
  if (!existing) {
    db.prepare('INSERT INTO student_call_links (student_id, token, meeting_url, created_at) VALUES (?, ?, ?, ?)')
      .run(studentId, randomBytes(18).toString('base64url'), url, now());
  } else {
    const token = regenerate ? randomBytes(18).toString('base64url') : existing.token;
    db.prepare('UPDATE student_call_links SET token = ?, meeting_url = ? WHERE student_id = ?').run(token, url, studentId);
  }
  return getCallLink(studentId);
}

function byToken(token) {
  ensureCallSchema();
  const t = String(token || '');
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(t)) throw notFound('Ссылка не найдена');
  const row = getDb()
    .prepare(`SELECT l.*, s.full_name FROM student_call_links l JOIN students s ON s.id = l.student_id WHERE l.token = ?`)
    .get(t);
  if (!row) throw notFound('Ссылка не найдена');
  return row;
}

const firstName = (full) => String(full || '').trim().split(/\s+/)[0] || '';

function expireOld(db) {
  const cut = new Date(Date.now() - RING_TTL_MS).toISOString();
  db.prepare("UPDATE calls SET status = 'missed' WHERE status = 'ringing' AND created_at < ?").run(cut);
}

/* ---------- Ученик (по токену) ---------- */

export function studentCallInfo(token) {
  const link = byToken(token);
  return { name: firstName(link.full_name) };
}

export function studentRing(token) {
  const link = byToken(token);
  const db = getDb();
  expireOld(db);
  const open = db.prepare("SELECT id FROM calls WHERE student_id = ? AND status = 'ringing' ORDER BY created_at DESC LIMIT 1").get(link.student_id);
  if (open) return { callId: open.id, status: 'ringing' };
  const callId = id('call');
  db.prepare("INSERT INTO calls (id, student_id, status, created_at) VALUES (?, ?, 'ringing', ?)").run(callId, link.student_id, now());
  return { callId, status: 'ringing' };
}

export function studentCallStatus(token, callId, res) {
  const link = byToken(token);
  const db = getDb();
  expireOld(db);
  const call = db.prepare('SELECT * FROM calls WHERE id = ? AND student_id = ?').get(callId, link.student_id);
  if (!call) throw notFound('Звонок не найден');
  const out = { status: call.status, mode: call.mode };
  if (call.status === 'answered' && call.mode === 'telemost') out.meetingUrl = link.meeting_url;
  if (call.status === 'answered' && call.mode === 'builtin') {
    // Сессия выдаётся только после ответа учителя и только для видеокомнаты урока.
    const session = issueStudentSession(link.student_id);
    res?.setHeader?.('Set-Cookie', session.cookie);
    out.lessonId = call.lesson_id;
  }
  return out;
}

export function studentCancel(token, callId) {
  const link = byToken(token);
  getDb().prepare("UPDATE calls SET status = 'cancelled' WHERE id = ? AND student_id = ? AND status = 'ringing'").run(callId, link.student_id);
  return { ok: true };
}

/* ---------- Учитель ---------- */

export function listRinging() {
  ensureCallSchema();
  const db = getDb();
  expireOld(db);
  return db
    .prepare(
      `SELECT c.id, c.student_id, c.created_at, s.full_name, s.grade, k.meeting_url
       FROM calls c JOIN students s ON s.id = c.student_id
       LEFT JOIN student_call_links k ON k.student_id = c.student_id
       WHERE c.status = 'ringing' AND s.teacher_id = ? ORDER BY c.created_at`,
    )
    .all(teacherId())
    .map((r) => ({
      id: r.id, studentId: r.student_id, studentName: r.full_name, grade: r.grade,
      createdAt: r.created_at, hasTelemost: Boolean(r.meeting_url), meetingUrl: r.meeting_url || '',
    }));
}

function lessonForCall(student) {
  const db = getDb();
  const lo = new Date(Date.now() - 3 * 3600e3).toISOString();
  const hi = new Date(Date.now() + 3 * 3600e3).toISOString();
  const near = db
    .prepare(
      `SELECT id FROM lessons WHERE teacher_id = ? AND student_id = ? AND status = 'planned' AND starts_at BETWEEN ? AND ?
       ORDER BY ABS(julianday(starts_at) - julianday(?)) LIMIT 1`,
    )
    .get(teacherId(), student.id, lo, hi, now());
  if (near) return near.id;
  // Незапланированный звонок: создаём занятие «сейчас» по ставке ученика.
  return createLesson({ studentId: student.id, startsAt: now(), durationMin: 60, topic: 'Внеплановое занятие', format: 'online' }).id;
}

/** mode: 'telemost' (нужна постоянная ссылка) или 'builtin' (видео платформы). */
export function answerCall(callId, { mode } = {}) {
  ensureCallSchema();
  const db = getDb();
  const call = db.prepare('SELECT * FROM calls WHERE id = ?').get(callId);
  if (!call) throw notFound('Звонок не найден');
  const student = ownStudent(call.student_id);
  if (call.status !== 'ringing') throw new HttpError(409, 'Звонок уже обработан');
  const link = db.prepare('SELECT * FROM student_call_links WHERE student_id = ?').get(call.student_id);
  const chosen = mode || (link?.meeting_url ? 'telemost' : 'builtin');
  if (chosen === 'telemost' && !link?.meeting_url) throw badRequest('У ученика не задана постоянная ссылка Телемоста');
  const lessonId = lessonForCall(student);
  if (chosen === 'builtin') createVideoRoom(lessonId);
  db.prepare("UPDATE calls SET status = 'answered', mode = ?, lesson_id = ?, answered_at = ? WHERE id = ?")
    .run(chosen, lessonId, now(), callId);
  return { ok: true, mode: chosen, lessonId, meetingUrl: chosen === 'telemost' ? link.meeting_url : '' };
}

export function dismissCall(callId) {
  ensureCallSchema();
  getDb().prepare("UPDATE calls SET status = 'dismissed' WHERE id = ? AND status = 'ringing'").run(callId);
  return { ok: true };
}

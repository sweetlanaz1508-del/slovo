import { randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { badRequest, id, notFound, now, parseJson } from './util.js';
import { teacherId } from './repo.js';
import { toLines, levelOf, LEVELS } from './work.js';

// Отчёт для родителей: преподаватель сам решает, что в него войдёт (концепция, «Взаимодействие с родителями»).
// Родитель видит снимок, который утвердил преподаватель. Личные заметки, гипотезы ИИ и внутренние ошибки туда не попадают.

const own = (rid) => {
  const r = getDb().prepare('SELECT * FROM parent_reports WHERE id = ? AND teacher_id = ?').get(rid, teacherId());
  if (!r) throw notFound('Отчёт не найден');
  return r;
};
const student = (sid) => {
  const r = getDb().prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(sid, teacherId());
  if (!r) throw notFound('Ученик не найден');
  return r;
};
const map = (r) => ({ id: r.id, studentId: r.student_id, title: r.title, status: r.status, token: r.token, body: parseJson(r.body, {}), createdAt: r.created_at, publishedAt: r.published_at });

const list = (a) => a.join('; ');
/** Живой текст для родителя без цифр и процентов: что освоено, где ребёнок пока «плавает», что дальше. Преподаватель правит перед отправкой. */
export function humanMessage({ name, topics = [], learned = [], strong = [], shaky = [], focus = [] }) {
  const got = [...new Set([...learned, ...strong])].slice(0, 8);
  if (!got.length && !shaky.length && !topics.length && !focus.length) return '';
  const parts = [`Здравствуйте! Подвожу итог наших занятий с ${name}.`];
  if (topics.length) parts.push(`Что разбирали: ${list(topics)}.`);
  if (got.length) parts.push(`Что уже получается уверенно: ${list(got)}.`);
  if (shaky.length) parts.push(`Где пока «плавает»: ${list(shaky)}. Здесь ещё бывают ошибки, поэтому будем возвращаться к этим темам и повторять.`);
  if (shaky.length) parts.push(`Цифровой учитель советует: тему «${shaky[0]}» полезно один-два раза спокойно проработать с репетитором вживую. Если захотите, можно позвать репетитора прямо из кабинета родителя.`);
  if (focus.length) parts.push(`Дальше займёмся: ${list(focus)}.`);
  return parts.join('\n\n');
}

/** Черновик из фактов платформы: преподаватель его правит перед публикацией. */
export function draftReport(studentId, { from, to } = {}) {
  const db = getDb();
  const s = student(studentId);
  const end = to || now();
  const start = from || new Date(Date.parse(end) - 30 * 86400000).toISOString();
  const lessons = db.prepare("SELECT * FROM lessons WHERE student_id = ? AND starts_at >= ? AND starts_at <= ? ORDER BY starts_at").all(studentId, start, end);
  const done = lessons.filter((l) => l.status === 'done');
  const missed = lessons.filter((l) => l.status === 'missed' || l.status === 'cancelled').length;
  const notes = db.prepare('SELECT n.learned, n.next_focus, n.homework, l.starts_at FROM lesson_notes n JOIN lessons l ON l.id = n.lesson_id WHERE n.student_id = ? AND l.starts_at >= ? AND l.starts_at <= ? ORDER BY l.starts_at').all(studentId, start, end);
  const learned = [...new Set(notes.flatMap((n) => toLines(n.learned)))].slice(0, 8);
  const focus = [...new Set(notes.flatMap((n) => toLines(n.next_focus)))].slice(0, 5);
  const last = db.prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC LIMIT 1').get(studentId);
  const levels = last ? parseJson(last.sections, []).filter((x) => x.skill).map((x) => ({ skill: x.skill, level: levelOf(x.score), label: LEVELS[levelOf(x.score)] })) : [];
  const solved = db.prepare("SELECT title FROM review_items WHERE student_id = ? AND status = 'resolved' AND resolved_at >= ? AND resolved_at <= ?").all(studentId, start, end).map((r) => r.title);
  const skills = db.prepare('SELECT s.name, st.mastery FROM student_skill_state st JOIN skills s ON s.id = st.skill_id WHERE st.student_id = ? ORDER BY st.mastery').all(studentId);
  const strong = skills.filter((x) => Number(x.mastery) >= 75).map((x) => x.name).slice(-6);
  const shaky = skills.filter((x) => Number(x.mastery) < 50).map((x) => x.name).slice(0, 5);
  const topics = [...new Set(done.map((l) => l.topic).filter(Boolean))].slice(0, 10);
  return {
    from: start, to: end,
    studentName: s.full_name, grade: s.grade,
    skills: { strong, shaky },
    message: humanMessage({ name: s.full_name, topics, learned, strong, shaky, focus }),
    lessons: { held: done.length, missed },
    topics,
    learned, focus, solved, levels,
    // что показывать родителю: решает преподаватель
    show: { lessons: true, topics: true, learned: true, focus: true, solved: true, levels: Boolean(levels.length) },
  };
}

const clean = (b = {}) => {
  const t = (v, n) => String(v ?? '').trim().slice(0, n);
  const arr = (v, n = 12, m = 160) => (Array.isArray(v) ? v.map((x) => t(x, m)).filter(Boolean).slice(0, n) : []);
  const show = b.show && typeof b.show === 'object' ? b.show : {};
  return {
    from: t(b.from, 40), to: t(b.to, 40), studentName: t(b.studentName, 120), grade: Number(b.grade) || null,
    lessons: { held: Math.max(0, Number(b.lessons?.held) || 0), missed: Math.max(0, Number(b.lessons?.missed) || 0) },
    topics: arr(b.topics), learned: arr(b.learned), focus: arr(b.focus), solved: arr(b.solved),
    levels: (Array.isArray(b.levels) ? b.levels : []).slice(0, 12).map((x) => ({ skill: t(x.skill, 120), label: Object.values(LEVELS).includes(x.label) ? x.label : '' })).filter((x) => x.skill && x.label),
    message: t(b.message, 2000),
    show: Object.fromEntries(['lessons', 'topics', 'learned', 'focus', 'solved', 'levels'].map((k) => [k, show[k] !== false])),
  };
};

export function listReports(studentId) {
  student(studentId);
  return getDb().prepare('SELECT * FROM parent_reports WHERE student_id = ? AND teacher_id = ? ORDER BY created_at DESC').all(studentId, teacherId()).map(map);
}

export function createReport(studentId, body = {}) {
  const s = student(studentId);
  const content = clean(body.body ?? draftReport(studentId, body));
  const title = String(body.title || `Отчёт: ${s.full_name}`).slice(0, 160);
  const rid = id('rep');
  const t = now();
  getDb().prepare('INSERT INTO parent_reports (id, teacher_id, student_id, token, title, body, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(rid, teacherId(), studentId, randomBytes(18).toString('base64url'), title, JSON.stringify(content), 'draft', t, t);
  return map(own(rid));
}

export function updateReport(rid, body = {}) {
  const r = own(rid);
  const content = body.body ? clean(body.body) : parseJson(r.body, {});
  const title = body.title ? String(body.title).slice(0, 160) : r.title;
  let status = r.status; let published = r.published_at;
  if (body.status === 'published') { status = 'published'; published = published || now(); }
  else if (body.status === 'draft' || body.status === 'revoked') status = body.status;
  else if (body.status) throw badRequest('Неизвестный статус отчёта');
  getDb().prepare('UPDATE parent_reports SET title = ?, body = ?, status = ?, published_at = ?, updated_at = ? WHERE id = ?').run(title, JSON.stringify(content), status, published, now(), rid);
  return map(own(rid));
}

export function deleteReport(rid) { own(rid); getDb().prepare('DELETE FROM parent_reports WHERE id = ?').run(rid); return { ok: true }; }

/** Для родителя: только опубликованный отчёт, без идентификаторов и приватных полей. */
export function publicReport(token) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(String(token))) throw notFound('Отчёт не найден');
  const r = getDb().prepare("SELECT r.*, t.full_name AS teacher_name FROM parent_reports r LEFT JOIN teachers t ON t.id = r.teacher_id WHERE r.token = ? AND r.status = 'published'").get(token);
  if (!r) throw notFound('Отчёт недоступен: преподаватель его отозвал или ещё не опубликовал');
  const b = parseJson(r.body, {});
  const out = { title: r.title, teacher: r.teacher_name || '', publishedAt: r.published_at, studentName: b.studentName, grade: b.grade, from: b.from, to: b.to, message: b.message };
  for (const k of ['lessons', 'topics', 'learned', 'focus', 'solved', 'levels']) if (b.show?.[k] !== false && b[k] != null) out[k] = b[k];
  return out;
}

export function registerReportRoutes(api) {
  api.get('/api/students/:id/report-draft', (req, { params, query }) => draftReport(params.id, { from: query.from, to: query.to }));
  api.get('/api/students/:id/reports', (req, { params }) => listReports(params.id));
  api.post('/api/students/:id/reports', (req, { params, body }) => createReport(params.id, body ?? {}));
  api.patch('/api/reports/:id', (req, { params, body }) => updateReport(params.id, body ?? {}));
  api.delete('/api/reports/:id', (req, { params }) => deleteReport(params.id));
  // Без входа: только по токену (путь /api/student/ открыт для внешних адресов).
  api.get('/api/student/report/:token', (req, { params }) => publicReport(params.token));
}

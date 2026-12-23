// Подготовка к контрольной, самостоятельной, диктанту.
// Учитель называет дату и темы. Платформа каждый день заново раскладывает то, что ещё не освоено,
// на оставшиеся дни, слабое — вперёд. Ученик занимается с цифровым учителем в обычном уроке по этим темам.
import { getDb } from './db.js';
import { badRequest, id, notFound } from './util.js';
import { teacherId } from './repo.js';
import { sessionStart, planTopics, DONE_PCT, DONE_MIN } from './session.js';

const MAX_DAYS = 14;
const PER_DAY = 2;
const DAY = 86400000;

/** Сегодняшняя дата в Москве, ГГГГ-ММ-ДД. */
export const todayMsk = (now = Date.now()) => new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10);
const dayNum = (d) => Math.round(Date.parse(`${d}T00:00:00Z`) / DAY);

function ownStudent(studentId) {
  const s = getDb().prepare('SELECT id, grade FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!s) throw notFound('Ученик не найден');
  return s;
}

const parse = (row) => ({ id: row.id, studentId: row.student_id, title: row.title, dueDate: row.due_date, topics: JSON.parse(row.topics || '[]'), createdAt: row.created_at });

export function createPrep(studentId, body = {}) {
  ownStudent(studentId);
  const due = String(body.dueDate ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(Date.parse(due))) throw badRequest('Укажите дату работы');
  if (dayNum(due) < dayNum(todayMsk())) throw badRequest('Эта дата уже прошла');
  const ns = Array.isArray(body.topicNs) ? body.topicNs.map(Number).filter(Boolean).slice(0, 8) : [];
  const names = ns.length ? [] : (Array.isArray(body.topics) ? body.topics : String(body.topics ?? '').split(/[\n;]+/)).map((x) => String(x).trim()).filter(Boolean).slice(0, 8);
  if (!names.length && !ns.length) throw badRequest('Выберите хотя бы одну тему');
  const r = ns.length ? sessionStart(studentId, { topicNs: ns }) : sessionStart(studentId, { topics: names.join(';') });
  const found = (r.blocks || []).map((b) => ({ n: b.n, title: b.title }));
  if (!found.length) throw badRequest('Таких тем нет в учебной базе класса. Выберите тему из подсказки.');
  const pid = id('prp');
  const title = String(body.title ?? '').trim().slice(0, 80) || 'Контрольная работа';
  getDb().prepare('INSERT INTO exam_prep (id, student_id, title, due_date, topics, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(pid, studentId, title, due, JSON.stringify(found), new Date().toISOString());
  return { ...getPrep(pid), missing: r.missing || [] };
}

function getPrep(pid) {
  const row = getDb().prepare('SELECT * FROM exam_prep WHERE id = ?').get(pid);
  if (!row) throw notFound('Подготовка не найдена');
  return parse(row);
}

export const examTopics = (studentId) => { ownStudent(studentId); return planTopics(studentId); };

export function deletePrep(studentId, pid) {
  ownStudent(studentId);
  getDb().prepare('DELETE FROM exam_prep WHERE id = ? AND student_id = ?').run(pid, studentId);
  return { ok: true };
}

const word = (b) => (!b.attempts ? 'ещё не занимались' : b.mastery >= DONE_PCT && b.attempts >= DONE_MIN ? 'усвоено уверенно' : b.mastery >= 60 ? 'почти получается, нужно повторить' : 'пока плавает');

/** Разложить темы по дням. Освоенные в план не попадают. Слабое идёт первым. */
export function planFor(prep, studentId, today = todayMsk()) {
  const r = sessionStart(studentId, { topicNs: prep.topics.map((t) => t.n) });
  const blocks = (r.blocks || []).map((b) => ({ n: b.n, title: b.title, mastery: b.mastery, attempts: b.attempts, state: word(b), learned: b.attempts >= DONE_MIN && b.mastery >= DONE_PCT }));
  const left = dayNum(prep.dueDate) - dayNum(today);
  const todo = blocks.filter((b) => !b.learned).sort((a, b) => a.mastery - b.mastery);
  const days = Math.max(1, Math.min(MAX_DAYS, left <= 0 ? 1 : left));
  // последний день перед работой — спокойное повторение, поэтому темы кладём в дни до него
  const work = days >= 3 ? days - 1 : days;
  const per = Math.max(1, Math.min(PER_DAY, Math.ceil(todo.length / work)));
  const plan = [];
  for (let i = 0; i < todo.length; i += per) plan.push(todo.slice(i, i + per).map((b) => b.title));
  const todayTopics = todo.slice(0, per);
  return { daysLeft: left, topics: blocks, ready: todo.length === 0, todayTopics: todayTopics.map((b) => b.title), todayNs: todayTopics.map((b) => b.n), plan, weak: todo.filter((b) => b.attempts && b.mastery < 60).map((b) => b.title) };
}

/** Для кабинета: подготовки, у которых работа ещё не прошла (после даты показываем ещё сутки). */
export function activePreps(studentId, today = todayMsk()) {
  const rows = getDb().prepare('SELECT * FROM exam_prep WHERE student_id = ? ORDER BY due_date').all(studentId).map(parse);
  return rows.filter((p) => dayNum(p.dueDate) - dayNum(today) >= -1).map((p) => ({ ...p, ...planFor(p, studentId, today) }));
}

export function teacherPreps(studentId) {
  ownStudent(studentId);
  const today = todayMsk();
  const rows = getDb().prepare('SELECT * FROM exam_prep WHERE student_id = ? ORDER BY due_date DESC LIMIT 20').all(studentId).map(parse);
  return rows.map((p) => ({ ...p, past: dayNum(p.dueDate) < dayNum(today), ...planFor(p, studentId, today) }));
}

export function prepTopicNs(studentId, pid) {
  const row = getDb().prepare('SELECT * FROM exam_prep WHERE id = ? AND student_id = ?').get(pid, studentId);
  if (!row) throw notFound('Подготовка не найдена');
  const p = parse(row);
  const pl = planFor(p, studentId);
  return pl.todayNs.length ? pl.todayNs : p.topics.map((t) => t.n);
}

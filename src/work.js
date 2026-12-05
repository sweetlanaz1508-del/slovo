// Модуль «Работа»: платформа помнит за преподавателя и связывает этапы между собой.
// Ученик → урок → итоги → повторение → подготовка к следующему уроку; деньги, пропуски и задачи рядом.
// Ничего не хранится отдельно «для красоты»: каждая запись привязана к ученику или уроку.
import { getDb } from './db.js';
import { badRequest, id, notFound, now, parseJson } from './util.js';
import { addStep, createLesson, createRoute, getLesson, hooks, listRoutes, teacherId, updateLesson } from './repo.js';
import { ERROR_LABELS, getPlan, nextSteps } from './intellect.js';

const DAY = 864e5;
const LADDER = [2, 5, 12, 30, 60]; // интервалы повторения, дни
const addDays = (iso, n) => new Date(new Date(iso).getTime() + n * DAY).toISOString();
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** Описательный уровень вместо процентов (концепция §10): 75+ уверенно, 45–74 с подсказкой, ниже — не освоено. */
export const LEVELS = { sure: 'делает уверенно', hint: 'получается с подсказкой', gap: 'пока не освоено' };
export const levelOf = (score) => (Number(score) >= 75 ? 'sure' : Number(score) >= 45 ? 'hint' : 'gap');
const RANK = { gap: 0, hint: 1, sure: 2 };
const firstName = (full) => String(full ?? '').trim().split(/\s+/)[0] || '';

/** Построчный список из текстового поля: по строкам и по «;». */
export function toLines(text, max = 8) {
  return String(text ?? '')
    .split(/[\n;]+/)
    .map((x) => x.replace(/^[-•*\d.)\s]+/, '').trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, max);
}

function student(sid) {
  const row = getDb().prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(sid, teacherId());
  if (!row) throw notFound('Ученик не найден');
  return row;
}

/* ================= Повторение ================= */

function mapReview(r) {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name ?? undefined,
    title: r.title,
    source: r.source,
    status: r.status,
    stage: Math.min(r.step + 1, LADDER.length),
    stages: LADDER.length,
    dueAt: r.due_at,
    overdue: r.status === 'open' && r.due_at <= now(),
    lastReviewedAt: r.last_reviewed_at,
    resolvedAt: r.resolved_at,
    createdAt: r.created_at,
  };
}

export function addReview(studentId, title, { source = 'lesson', lessonId = null, days = LADDER[0] } = {}) {
  const db = getDb();
  student(studentId);
  const clean = String(title ?? '').trim().slice(0, 120);
  if (!clean) throw badRequest('Нужна тема или навык для повторения');
  const dup = db
    .prepare("SELECT * FROM review_items WHERE student_id = ? AND status = 'open'")
    .all(studentId)
    .find((r) => norm(r.title) === norm(clean));
  if (dup) return { item: mapReview(dup), created: false };
  const rid = id('rev');
  db.prepare(
    `INSERT INTO review_items (id, teacher_id, student_id, title, source, lesson_id, status, step, due_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'open', 0, ?, ?)`,
  ).run(rid, teacherId(), studentId, clean, source, lessonId, addDays(now(), days), now());
  return { item: mapReview(db.prepare('SELECT * FROM review_items WHERE id = ?').get(rid)), created: true };
}

export function listReview({ studentId, status = 'open', dueOnly = false } = {}) {
  const where = ['r.teacher_id = ?'];
  const args = [teacherId()];
  if (studentId) { where.push('r.student_id = ?'); args.push(studentId); }
  if (status !== 'all') { where.push('r.status = ?'); args.push(status); }
  if (dueOnly) { where.push('r.due_at <= ?'); args.push(now()); }
  return getDb()
    .prepare(
      `SELECT r.*, s.full_name AS student_name FROM review_items r
       JOIN students s ON s.id = r.student_id AND s.teacher_id = r.teacher_id
       WHERE ${where.join(' AND ')} ORDER BY r.status, r.due_at LIMIT 300`,
    )
    .all(...args)
    .map(mapReview);
}

/** Итог повторения: получилось — интервал растёт, не получилось — начинаем с короткого. */
export function reviewResult(reviewId, ok) {
  const db = getDb();
  const r = db.prepare('SELECT * FROM review_items WHERE id = ? AND teacher_id = ?').get(reviewId, teacherId());
  if (!r) throw notFound('Тема для повторения не найдена');
  if (r.status !== 'open') return mapReview(r);
  if (ok) {
    const step = r.step + 1;
    if (step >= LADDER.length) {
      db.prepare("UPDATE review_items SET status = 'resolved', step = ?, resolved_at = ?, last_reviewed_at = ? WHERE id = ?")
        .run(step, now(), now(), reviewId);
    } else {
      db.prepare('UPDATE review_items SET step = ?, due_at = ?, last_reviewed_at = ? WHERE id = ?')
        .run(step, addDays(now(), LADDER[step]), now(), reviewId);
    }
  } else {
    db.prepare('UPDATE review_items SET step = 0, due_at = ?, last_reviewed_at = ? WHERE id = ?')
      .run(addDays(now(), LADDER[0]), now(), reviewId);
  }
  return mapReview(db.prepare('SELECT * FROM review_items WHERE id = ?').get(reviewId));
}

export function resolveReview(reviewId) {
  const db = getDb();
  const r = db.prepare('SELECT 1 FROM review_items WHERE id = ? AND teacher_id = ?').get(reviewId, teacherId());
  if (!r) throw notFound('Тема для повторения не найдена');
  db.prepare("UPDATE review_items SET status = 'resolved', resolved_at = ? WHERE id = ?").run(now(), reviewId);
  return mapReview(db.prepare('SELECT * FROM review_items WHERE id = ?').get(reviewId));
}

export function deleteReview(reviewId) {
  const res = getDb().prepare('DELETE FROM review_items WHERE id = ? AND teacher_id = ?').run(reviewId, teacherId());
  if (!res.changes) throw notFound('Тема для повторения не найдена');
  return { ok: true };
}

/* ================= Задачи ================= */

const TASK_KINDS = ['write', 'check', 'prepare', 'other'];

function mapTask(r) {
  return {
    id: r.id,
    title: r.title,
    kind: r.kind,
    studentId: r.student_id,
    studentName: r.student_name ?? null,
    lessonId: r.lesson_id,
    lessonStartsAt: r.lesson_starts_at ?? null,
    lessonTopic: r.lesson_topic ?? null,
    dueAt: r.due_at,
    status: r.status,
    overdue: r.status !== 'done' && Boolean(r.due_at) && r.due_at < now(),
    createdAt: r.created_at,
    doneAt: r.done_at,
  };
}

const TASK_SELECT = `SELECT t.*, s.full_name AS student_name, l.starts_at AS lesson_starts_at, l.topic AS lesson_topic
  FROM tasks t
  LEFT JOIN students s ON s.id = t.student_id AND s.teacher_id = t.teacher_id
  LEFT JOIN lessons l ON l.id = t.lesson_id AND l.teacher_id = t.teacher_id`;

export function listTasks({ status = 'open', studentId } = {}) {
  const where = ['t.teacher_id = ?'];
  const args = [teacherId()];
  if (status === 'open') where.push("t.status != 'done'");
  else if (status === 'done') where.push("t.status = 'done'");
  if (studentId) { where.push('t.student_id = ?'); args.push(studentId); }
  return getDb()
    .prepare(`${TASK_SELECT} WHERE ${where.join(' AND ')} ORDER BY t.status = 'done', t.due_at IS NULL, t.due_at, t.created_at DESC LIMIT 300`)
    .all(...args)
    .map(mapTask);
}

export function createTask(body = {}) {
  const title = String(body.title ?? '').trim().slice(0, 200);
  if (!title) throw badRequest('Опишите задачу');
  const db = getDb();
  if (body.studentId) student(body.studentId);
  if (body.lessonId) {
    const lesson = getLesson(body.lessonId);
    if (body.studentId && lesson.studentId && lesson.studentId !== body.studentId) {
      throw badRequest('Занятие относится к другому ученику');
    }
  }
  const tid = id('tsk');
  db.prepare(
    `INSERT INTO tasks (id, teacher_id, title, kind, student_id, lesson_id, due_at, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'todo', ?)`,
  ).run(tid, teacherId(), title, TASK_KINDS.includes(body.kind) ? body.kind : 'other', body.studentId || null, body.lessonId || null, body.dueAt || null, now());
  return mapTask(db.prepare(`${TASK_SELECT} WHERE t.id = ?`).get(tid));
}

export function updateTask(taskId, body = {}) {
  const db = getDb();
  const t = db.prepare('SELECT * FROM tasks WHERE id = ? AND teacher_id = ?').get(taskId, teacherId());
  if (!t) throw notFound('Задача не найдена');
  const status = ['todo', 'doing', 'done'].includes(body.status) ? body.status : t.status;
  db.prepare('UPDATE tasks SET title = ?, status = ?, due_at = ?, done_at = ? WHERE id = ?').run(
    body.title !== undefined ? String(body.title).trim().slice(0, 200) || t.title : t.title,
    status,
    body.dueAt !== undefined ? body.dueAt || null : t.due_at,
    status === 'done' ? t.done_at || now() : null,
    taskId,
  );
  return mapTask(db.prepare(`${TASK_SELECT} WHERE t.id = ?`).get(taskId));
}

export function deleteTask(taskId) {
  const res = getDb().prepare('DELETE FROM tasks WHERE id = ? AND teacher_id = ?').run(taskId, teacherId());
  if (!res.changes) throw notFound('Задача не найдена');
  return { ok: true };
}

/* ================= Пропуски и переносы ================= */

function mapAbsence(r) {
  return {
    id: r.id,
    lessonId: r.lesson_id,
    studentId: r.student_id,
    studentName: r.student_name ?? null,
    lessonTopic: r.lesson_topic ?? '',
    kind: r.kind,
    initiator: r.initiator,
    reason: r.reason,
    makeup: r.makeup,
    makeupLessonId: r.makeup_lesson_id,
    makeupStartsAt: r.makeup_starts_at ?? null,
    originalStartsAt: r.original_starts_at,
    createdAt: r.created_at,
    resolvedAt: r.resolved_at,
  };
}

const ABS_SELECT = `SELECT a.*, s.full_name AS student_name, l.topic AS lesson_topic, m.starts_at AS makeup_starts_at
  FROM absences a
  LEFT JOIN students s ON s.id = a.student_id AND s.teacher_id = a.teacher_id
  LEFT JOIN lessons l ON l.id = a.lesson_id AND l.teacher_id = a.teacher_id
  LEFT JOIN lessons m ON m.id = a.makeup_lesson_id AND m.teacher_id = a.teacher_id`;

export function listAbsences({ studentId, pending = false } = {}) {
  const where = ['a.teacher_id = ?'];
  const args = [teacherId()];
  if (studentId) { where.push('a.student_id = ?'); args.push(studentId); }
  if (pending) where.push("a.makeup IN ('needed','scheduled')");
  return getDb()
    .prepare(`${ABS_SELECT} WHERE ${where.join(' AND ')} ORDER BY a.created_at DESC LIMIT 200`)
    .all(...args)
    .map(mapAbsence);
}

function recordAbsence(lesson, kind, { reason, initiator, to } = {}) {
  if (!lesson.studentId) return;
  // Сдвиг внутри одного дня — это правка времени, а не перенос урока.
  if (kind === 'moved' && to && new Date(to).toDateString() === new Date(lesson.startsAt).toDateString()) return;
  const init = ['student', 'teacher'].includes(initiator) ? initiator : 'unknown';
  const moved = kind === 'moved';
  getDb()
    .prepare(
      `INSERT INTO absences (id, teacher_id, lesson_id, student_id, kind, initiator, reason, makeup, original_starts_at, created_at, resolved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id('abs'), teacherId(), lesson.id, lesson.studentId, kind, init, String(reason ?? '').trim().slice(0, 300),
      moved ? 'none' : 'needed', lesson.startsAt, now(), moved ? now() : null);
}

export function updateAbsence(absId, body = {}) {
  const db = getDb();
  const a = db.prepare('SELECT * FROM absences WHERE id = ? AND teacher_id = ?').get(absId, teacherId());
  if (!a) throw notFound('Запись не найдена');
  const makeup = ['needed', 'scheduled', 'done', 'none'].includes(body.makeup) ? body.makeup : a.makeup;
  db.prepare('UPDATE absences SET makeup = ?, resolved_at = ? WHERE id = ?')
    .run(makeup, makeup === 'done' || makeup === 'none' ? a.resolved_at || now() : null, absId);
  return mapAbsence(db.prepare(`${ABS_SELECT} WHERE a.id = ?`).get(absId));
}

/** Назначить отработку: создаёт обычный урок и связывает его с пропуском. */
export function scheduleMakeup(absId, body = {}) {
  const db = getDb();
  const a = db.prepare('SELECT * FROM absences WHERE id = ? AND teacher_id = ?').get(absId, teacherId());
  if (!a) throw notFound('Запись не найдена');
  if (!body.startsAt) throw badRequest('Укажите дату и время отработки');
  const src = a.lesson_id
    ? db.prepare('SELECT topic, duration_min, price FROM lessons WHERE id = ? AND teacher_id = ?').get(a.lesson_id, teacherId())
    : null;
  const lesson = createLesson({
    studentId: a.student_id,
    startsAt: body.startsAt,
    durationMin: src?.duration_min || 60,
    topic: `Отработка${src?.topic ? `: ${src.topic}` : ''}`,
  });
  db.prepare("UPDATE absences SET makeup = 'scheduled', makeup_lesson_id = ?, resolved_at = NULL WHERE id = ?").run(lesson.id, absId);
  return { absence: mapAbsence(db.prepare(`${ABS_SELECT} WHERE a.id = ?`).get(absId)), lesson };
}

/** Вернуть отменённый урок в расписание и снять пропуск с контроля. */
export function restoreLesson(lessonId) {
  const db = getDb();
  getLesson(lessonId);
  const lesson = updateLesson(lessonId, { status: 'planned', attendance: 'pending' });
  db.prepare("UPDATE absences SET makeup = 'none', resolved_at = ? WHERE lesson_id = ? AND kind IN ('cancelled','missed') AND resolved_at IS NULL")
    .run(now(), lessonId);
  return lesson;
}

/* ================= Деньги ================= */

function creditOf(db, studentId) {
  const r = db
    .prepare("SELECT COALESCE(SUM(CASE WHEN kind='in' THEN amount ELSE 0 END),0) AS i, COALESCE(SUM(CASE WHEN kind='apply' THEN amount ELSE 0 END),0) AS a FROM payments WHERE student_id = ? AND teacher_id = ?")
    .get(studentId, teacherId());
  return Math.max(0, r.i - r.a);
}

const lessonPrice = (l, s) => Number(l.price ?? s.default_rate ?? 0) || 0;

/** Зачесть полученные деньги в проведённые неоплаченные уроки: сначала выбранный, потом по порядку. */
function allocate(db, studentId, firstLessonId = null) {
  const s = student(studentId);
  const lessons = db
    .prepare("SELECT * FROM lessons WHERE student_id = ? AND teacher_id = ? AND status = 'done' AND paid = 0 ORDER BY starts_at")
    .all(studentId, teacherId());
  lessons.sort((a, b) => (a.id === firstLessonId ? -1 : b.id === firstLessonId ? 1 : 0));
  let credit = creditOf(db, studentId);
  for (const l of lessons) {
    const price = lessonPrice(l, s);
    if (price <= 0) { db.prepare('UPDATE lessons SET paid = 1 WHERE id = ? AND teacher_id = ?').run(l.id, teacherId()); continue; }
    if (credit < price) continue;
    credit -= price;
    db.prepare('UPDATE lessons SET paid = 1 WHERE id = ? AND teacher_id = ?').run(l.id, teacherId());
    db.prepare("INSERT INTO payments (id, teacher_id, student_id, lesson_id, amount, paid_at, note, created_at, kind) VALUES (?, ?, ?, ?, ?, ?, 'зачтено за урок', ?, 'apply')")
      .run(id('pay'), teacherId(), studentId, l.id, price, now(), now());
  }
}

export function addPayment(body = {}) {
  const amount = Math.round(Number(body.amount));
  if (!(amount > 0)) throw badRequest('Сумма должна быть больше нуля');
  const db = getDb();
  student(body.studentId);
  db.prepare("INSERT INTO payments (id, teacher_id, student_id, lesson_id, amount, paid_at, note, created_at, kind) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 'in')")
    .run(id('pay'), teacherId(), body.studentId, amount, body.paidAt || now(), String(body.note ?? '').slice(0, 200), now());
  allocate(db, body.studentId);
  return moneyOf(db, body.studentId);
}

export function addSubscription(body = {}) {
  const total = Math.round(Number(body.lessonsTotal));
  if (!(total > 0 && total <= 200)) throw badRequest('Число занятий в абонементе — от 1 до 200');
  const amount = Math.max(0, Math.round(Number(body.amount) || 0));
  const db = getDb();
  student(body.studentId);
  db.prepare('INSERT INTO subscriptions (id, teacher_id, student_id, lessons_total, amount, started_at, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id('sub'), teacherId(), body.studentId, total, amount, now(), String(body.note ?? '').slice(0, 200), now());
  if (amount > 0) addPayment({ studentId: body.studentId, amount, note: `Абонемент на ${total} занятий` });
  return moneyOf(db, body.studentId);
}

function moneyOf(db, studentId) {
  const s = student(studentId);
  const done = db.prepare("SELECT * FROM lessons WHERE student_id = ? AND teacher_id = ? AND status = 'done' ORDER BY starts_at").all(studentId, teacherId());
  const unpaid = done.filter((l) => !l.paid);
  const subs = db.prepare('SELECT * FROM subscriptions WHERE student_id = ? AND teacher_id = ? ORDER BY started_at').all(studentId, teacherId());
  let subscription = null;
  if (subs.length) {
    const total = subs.reduce((a, x) => a + x.lessons_total, 0);
    const since = subs[0].started_at;
    const used = done.filter((l) => l.starts_at >= since).length;
    subscription = { total, used: Math.min(used, total), remaining: Math.max(0, total - used) };
  }
  const last = db.prepare("SELECT paid_at FROM payments WHERE student_id = ? AND teacher_id = ? AND kind = 'in' ORDER BY paid_at DESC LIMIT 1").get(studentId, teacherId());
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  return {
    studentId,
    studentName: s.full_name,
    rate: s.default_rate,
    status: s.status,
    done: done.length,
    earned: done.reduce((a, l) => a + lessonPrice(l, s), 0),
    debt: unpaid.reduce((a, l) => a + lessonPrice(l, s), 0),
    credit: creditOf(db, studentId),
    unpaid: unpaid.map((l) => ({ id: l.id, startsAt: l.starts_at, topic: l.topic, price: lessonPrice(l, s) })),
    subscription,
    lastPaymentAt: last?.paid_at ?? null,
    monthDone: done.filter((l) => new Date(l.starts_at) >= m0).length,
  };
}

export function finance() {
  const db = getDb();
  const students = db.prepare("SELECT id FROM students WHERE teacher_id = ? AND archived_at IS NULL AND status != 'finished' ORDER BY full_name").all(teacherId());
  const rows = students.map((s) => moneyOf(db, s.id));
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const received = db
    .prepare("SELECT COALESCE(SUM(amount),0) AS v FROM payments WHERE teacher_id = ? AND kind = 'in' AND paid_at >= ?")
    .get(teacherId(), m0.toISOString()).v;
  return {
    students: rows,
    totals: {
      debt: rows.reduce((a, r) => a + r.debt, 0),
      credit: rows.reduce((a, r) => a + r.credit, 0),
      monthDone: rows.reduce((a, r) => a + r.monthDone, 0),
      monthReceived: received,
      debtors: rows.filter((r) => r.debt > 0).length,
    },
    payInfo: getPaymentInfo().text,
    payLink: getPaymentInfo().link,
    payQr: getPaymentInfo().qr,
  };
}

export function studentFinance(studentId) {
  return moneyOf(getDb(), studentId);
}

/* ================= Как платить (СБП): указывает преподаватель, платформа денег не принимает ================= */

export function getPaymentInfo() {
  const r = getDb().prepare('SELECT pay_info, pay_link, pay_qr FROM teachers WHERE id = ?').get(teacherId());
  return { text: r?.pay_info ?? '', link: r?.pay_link ?? '', qr: r?.pay_qr ?? '' };
}

export function setPaymentInfo(body = {}) {
  const cur = getPaymentInfo();
  const text = body.text === undefined ? cur.text : String(body.text ?? '').trim().slice(0, 600);
  let link = body.link === undefined ? cur.link : String(body.link ?? '').trim().slice(0, 500);
  if (link && !/^https?:\/\//i.test(link)) throw badRequest('Ссылка на оплату должна начинаться с http:// или https://');
  let qr = body.qr === undefined ? cur.qr : String(body.qr ?? '');
  if (qr && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(qr)) throw badRequest('QR-код должен быть картинкой PNG, JPG или WebP');
  if (qr.length > 700_000) throw badRequest('Картинка QR слишком большая: до 500 КБ');
  getDb().prepare('UPDATE teachers SET pay_info = ?, pay_link = ?, pay_qr = ? WHERE id = ?').run(text, link, qr, teacherId());
  return { text, link, qr };
}

/* ================= Шаблоны занятий ================= */

function mapTemplate(r) {
  return { id: r.id, title: r.title, topic: r.topic, grade: r.grade, objective: r.objective, steps: parseJson(r.steps, []), uses: r.uses, createdAt: r.created_at };
}

const cleanSteps = (steps) =>
  (Array.isArray(steps) ? steps : []).map((s, i) => ({
    position: i,
    kind: s.kind || 'work',
    title: String(s.title ?? '').slice(0, 120),
    minutes: Math.max(1, Math.min(120, Number(s.minutes) || 5)),
    description: String(s.description ?? '').slice(0, 800),
    skillIds: Array.isArray(s.skillIds) ? s.skillIds : [],
    skills: Array.isArray(s.skills) ? s.skills : [],
    materials: Array.isArray(s.materials) ? s.materials : [],
    branch: s.branch && typeof s.branch === 'object' ? s.branch : {},
  }));

const depersonalize = (text, full) => {
  let out = String(text ?? '');
  for (const name of [full, firstName(full)].filter((n) => n && n.length > 2)) out = out.split(name).join('{имя}');
  return out;
};
const personalize = (text, full) => String(text ?? '').split('{имя}').join(firstName(full));

export function listTemplates() {
  return getDb().prepare('SELECT * FROM lesson_templates WHERE teacher_id = ? ORDER BY uses DESC, created_at DESC').all(teacherId()).map(mapTemplate);
}

export function createTemplate(body = {}) {
  const title = String(body.title ?? '').trim().slice(0, 120);
  if (!title) throw badRequest('Назовите шаблон');
  const db = getDb();
  const tid = id('tpl');
  db.prepare('INSERT INTO lesson_templates (id, teacher_id, title, topic, grade, objective, steps, uses, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)')
    .run(tid, teacherId(), title, String(body.topic ?? '').slice(0, 160), body.grade ? Number(body.grade) : null,
      String(body.objective ?? '').slice(0, 400), JSON.stringify(cleanSteps(body.steps)), now());
  return mapTemplate(db.prepare('SELECT * FROM lesson_templates WHERE id = ?').get(tid));
}

export function templateFromPlan(planId, body = {}) {
  const plan = getPlan(planId);
  const lesson = plan.lessonId ? getLesson(plan.lessonId) : null;
  const full = plan.student;
  return createTemplate({
    title: body.title || lesson?.topic || `Шаблон ${new Date().toLocaleDateString('ru-RU')}`,
    topic: lesson?.topic || '',
    grade: plan.grade,
    objective: depersonalize(plan.objective, full),
    steps: plan.steps.map((s) => ({ ...s, title: depersonalize(s.title, full), description: depersonalize(s.description, full) })),
  });
}

export function applyTemplate(templateId, body = {}) {
  const db = getDb();
  const t = db.prepare('SELECT * FROM lesson_templates WHERE id = ? AND teacher_id = ?').get(templateId, teacherId());
  if (!t) throw notFound('Шаблон не найден');
  const s = student(body.studentId);
  const steps = cleanSteps(parseJson(t.steps, [])).map((x) => ({ ...x, title: personalize(x.title, s.full_name), description: personalize(x.description, s.full_name) }));
  const pid = id('pln');
  db.prepare(
    `INSERT INTO lesson_plans (id, teacher_id, lesson_id, student_id, objective, status, steps, current_step, log, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'draft', ?, 0, '[]', ?, ?)`,
  ).run(pid, teacherId(), body.lessonId || null, body.studentId, personalize(t.objective, s.full_name) || `Занятие по шаблону «${t.title}»`, JSON.stringify(steps), now(), now());
  db.prepare('UPDATE lesson_templates SET uses = uses + 1 WHERE id = ?').run(templateId);
  return getPlan(pid);
}

export function deleteTemplate(templateId) {
  const res = getDb().prepare('DELETE FROM lesson_templates WHERE id = ? AND teacher_id = ?').run(templateId, teacherId());
  if (!res.changes) throw notFound('Шаблон не найден');
  return { ok: true };
}

/* ================= Закрытие урока ================= */

export function getNote(lessonId) {
  getLesson(lessonId);
  const r = getDb().prepare('SELECT * FROM lesson_notes WHERE lesson_id = ? AND teacher_id = ?').get(lessonId, teacherId());
  return r ? { lessonId, learned: r.learned, shaky: r.shaky, nextFocus: r.next_focus, homework: r.homework, updatedAt: r.updated_at } : null;
}

function nextLessonOf(db, studentId, afterIso) {
  return db
    .prepare("SELECT * FROM lessons WHERE student_id = ? AND teacher_id = ? AND status = 'planned' AND starts_at > ? ORDER BY starts_at LIMIT 1")
    .get(studentId, teacherId(), afterIso);
}

/**
 * Одно действие вместо пяти: отметить результат, оплату и итоги — а платформа сама
 * заведёт повторение, задачи и сводку к следующему уроку.
 */
export function closeLesson(lessonId, body = {}) {
  const db = getDb();
  const lesson = getLesson(lessonId);
  const missed = body.result === 'missed';
  const learned = String(body.learned ?? '').trim();
  const shaky = String(body.shaky ?? '').trim();
  const nextFocus = String(body.nextFocus ?? '').trim();
  const homework = String(body.homework ?? '').trim();
  const created = { review: [], tasks: [], resolved: [] };

  if (missed) {
    updateLesson(lessonId, { status: 'cancelled', attendance: 'absent' });
    if (lesson.studentId) {
      db.prepare(
        `INSERT INTO absences (id, teacher_id, lesson_id, student_id, kind, initiator, reason, makeup, original_starts_at, created_at)
         VALUES (?, ?, ?, ?, 'missed', 'student', ?, 'needed', ?, ?)`,
      ).run(id('abs'), teacherId(), lessonId, lesson.studentId, String(body.reason ?? 'не пришёл').slice(0, 300), lesson.startsAt, now());
    }
    return { lesson: getLesson(lessonId), ...created, money: lesson.studentId ? moneyOf(db, lesson.studentId) : null };
  }

  updateLesson(lessonId, { status: 'done', attendance: 'present' });
  const sid = lesson.studentId;

  // заметки — единственный источник «памяти» для сводки перед следующим уроком
  if (learned || shaky || nextFocus || homework) {
    const old = db.prepare('SELECT id FROM lesson_notes WHERE lesson_id = ? AND teacher_id = ?').get(lessonId, teacherId());
    if (old) {
      db.prepare('UPDATE lesson_notes SET learned = ?, shaky = ?, next_focus = ?, homework = ?, updated_at = ? WHERE id = ? AND teacher_id = ?')
        .run(learned, shaky, nextFocus, homework, now(), old.id, teacherId());
    } else {
      db.prepare('INSERT INTO lesson_notes (id, teacher_id, lesson_id, student_id, learned, shaky, next_focus, homework, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id('nte'), teacherId(), lessonId, sid, learned, shaky, nextFocus, homework, now(), now());
    }
  }

  if (sid) {
    // что получилось — закрывает такие же темы в повторении
    const open = db.prepare("SELECT * FROM review_items WHERE student_id = ? AND teacher_id = ? AND status = 'open'").all(sid, teacherId());
    for (const line of toLines(learned)) {
      const hit = open.find((r) => norm(r.title) === norm(line) || (norm(line).length > 4 && norm(r.title).includes(norm(line))));
      if (hit) { reviewResult(hit.id, true); created.resolved.push(hit.title); }
    }
    // что не закрепилось — идёт в повторение с интервалом
    for (const line of toLines(shaky)) {
      const r = addReview(sid, line, { source: 'lesson', lessonId });
      if (r.created) created.review.push(r.item);
    }
    const next = nextLessonOf(db, sid, lesson.startsAt);
    if (homework) {
      created.tasks.push(createTask({
        title: `Проверить домашнее задание: ${homework.slice(0, 120)}`, kind: 'check', studentId: sid,
        lessonId: next?.id || lessonId, dueAt: next?.starts_at || addDays(now(), 3),
      }));
    }
    if (nextFocus) {
      created.tasks.push(createTask({
        title: `Подготовить к следующему уроку: ${nextFocus.slice(0, 120)}`, kind: 'prepare', studentId: sid,
        lessonId: next?.id || null, dueAt: next ? addDays(next.starts_at, -0.25) : null,
      }));
    }
    // отработка засчитана
    db.prepare("UPDATE absences SET makeup = 'done', resolved_at = ? WHERE makeup_lesson_id = ? AND teacher_id = ?").run(now(), lessonId, teacherId());

    // деньги
    const s = student(sid);
    if (body.paid) {
      const missing = Math.max(0, lessonPrice(lesson, s) - creditOf(db, sid));
      if (missing > 0) {
        db.prepare("INSERT INTO payments (id, teacher_id, student_id, lesson_id, amount, paid_at, note, created_at, kind) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 'in')")
          .run(id('pay'), teacherId(), sid, missing, now(), 'оплата при закрытии урока', now());
      }
    }
    allocate(db, sid, lessonId);

    // абонемент заканчивается — напомнить продлить
    const m = moneyOf(db, sid);
    if (m.subscription && m.subscription.remaining <= 1) {
      const exists = db.prepare("SELECT 1 FROM tasks WHERE student_id = ? AND status != 'done' AND kind = 'write' AND title LIKE 'Предложить продлить%'").get(sid);
      if (!exists) {
        created.tasks.push(createTask({
          title: `Предложить продлить абонемент: ${firstName(s.full_name)} (осталось ${m.subscription.remaining})`, kind: 'write', studentId: sid,
        }));
      }
    }
  }

  db.prepare("UPDATE lesson_plans SET status = 'finished', finished_at = ? WHERE lesson_id = ? AND teacher_id = ? AND status != 'finished'").run(now(), lessonId, teacherId());
  return { lesson: getLesson(lessonId), ...created, money: sid ? moneyOf(db, sid) : null };
}

/* ================= Предложения по диагностике ================= */

/** Разделы последней диагностики, которые ещё не взяты в повторение или маршрут. */
export function diagnosticGaps(studentId) {
  student(studentId);
  const db = getDb();
  const d = db.prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC LIMIT 1').get(studentId);
  if (!d) return { at: null, gaps: [] };
  const open = new Set(listReview({ studentId, status: 'open' }).map((r) => norm(r.title)));
  const inRoute = new Set(listRoutes(studentId).filter((r) => r.status === 'active').flatMap((r) => (r.steps || []).map((x) => norm(x.skill || x.title))));
  const gaps = parseJson(d.sections, [])
    .filter((x) => x.skill && levelOf(x.score) !== 'sure' && !open.has(norm(x.skill)) && !inRoute.has(norm(x.skill)))
    .sort((a, b) => a.score - b.score)
    .map((x) => ({ skill: x.skill, level: levelOf(x.score), label: LEVELS[levelOf(x.score)], comment: x.comment || '' }));
  return { at: d.taken_at, gaps };
}

/** Преподаватель решил: взять выбранные разделы в повторение или в маршрут. */
export function acceptGaps(studentId, { skills, to } = {}) {
  const s = student(studentId);
  const list = (Array.isArray(skills) ? skills : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 12);
  if (!list.length) throw badRequest('Выберите хотя бы один раздел');
  if (to === 'review') {
    for (const k of list) addReview(studentId, k, { source: 'diagnostic', days: 1 });
    return { added: list.length, to };
  }
  if (to !== 'route') throw badRequest('Куда добавить: в повторение или в маршрут');
  const steps = list.map((k) => ({ title: `Закрыть пробел: ${k}`, description: '', skill: k }));
  const route = listRoutes(studentId).find((r) => r.status === 'active');
  if (!route) createRoute(studentId, { title: 'Индивидуальный маршрут', goal: s.goals || '', steps });
  else for (const st of steps) addStep(route.id, st);
  return { added: list.length, to };
}

/* ================= Подготовка к следующему уроку ================= */

const fmtDay = (iso) => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export function prepBrief(studentId, lessonId = null) {
  const db = getDb();
  const s = student(studentId);
  const lesson = lessonId
    ? getLesson(lessonId)
    : (() => { const r = db.prepare("SELECT id FROM lessons WHERE student_id = ? AND teacher_id = ? AND status = 'planned' AND starts_at > ? ORDER BY starts_at LIMIT 1").get(studentId, teacherId(), new Date(Date.now() - 3600e3).toISOString()); return r ? getLesson(r.id) : null; })();
  const before = lesson ? lesson.startsAt : now();
  const notes = db
    .prepare(
      `SELECT n.*, l.starts_at, l.topic FROM lesson_notes n JOIN lessons l ON l.id = n.lesson_id
       WHERE n.student_id = ? AND n.teacher_id = ? AND l.teacher_id = ?
         AND l.starts_at < ? ORDER BY l.starts_at DESC LIMIT 8`,
    )
    .all(studentId, teacherId(), teacherId(), before);
  const last = notes[0] || null;

  // повторяющееся: тема «не закрепилась» в разных уроках, плюс ошибки из практики
  const counts = new Map();
  for (const n of notes) for (const line of toLines(n.shaky)) { const k = norm(line); const c = counts.get(k) || { label: line, n: 0 }; c.n += 1; counts.set(k, c); }
  const recurring = [...counts.values()].filter((c) => c.n >= 2).sort((a, b) => b.n - a.n).slice(0, 4).map((c) => ({ label: c.label, times: c.n, source: 'lessons' }));
  const errs = db
    .prepare(
      `SELECT error_kind, COUNT(*) AS c FROM practice_attempts
       WHERE student_id = ? AND correct = 0 AND error_kind NOT IN ('none','unclassified') AND created_at >= ?
       GROUP BY error_kind HAVING c >= 2 ORDER BY c DESC LIMIT 3`,
    )
    .all(studentId, new Date(Date.now() - 60 * DAY).toISOString());
  for (const e of errs) recurring.push({ label: ERROR_LABELS[e.error_kind] || e.error_kind, times: e.c, source: 'practice' });

  const review = listReview({ studentId, status: 'open' });
  const dueReview = review.filter((r) => r.overdue);
  const openTasks = listTasks({ status: 'open', studentId });
  const hwTask = openTasks.find((t) => t.kind === 'check');
  const money = moneyOf(db, studentId);
  const makeups = listAbsences({ studentId, pending: true }).filter((a) => a.makeup === 'needed');
  let skillSteps = [];
  try { skillSteps = nextSteps(studentId).steps.filter((x) => x.kind !== 'diagnostic'); } catch { skillSteps = []; }

  const suggestions = [];
  const dg = diagnosticGaps(studentId);
  if (dg.gaps.length) {
    suggestions.push({ kind: 'diagnostic', text: `По диагностике от ${fmtDay(dg.at)} стоит решить, что взять в работу: ${dg.gaps.slice(0, 4).map((g) => g.skill).join('; ')}`, why: `${dg.gaps.slice(0, 3).map((g) => `${g.skill}: ${g.label}`).join('; ')}. Маршрут меняете вы: добавьте в повторение или в маршрут.`, skills: dg.gaps.map((g) => g.skill) });
  }
  if (hwTask) suggestions.push({ kind: 'homework', text: `Проверить домашнее задание: ${hwTask.title.replace(/^Проверить домашнее задание:\s*/, '')}`, why: 'Задано на прошлом уроке, проверка не отмечена.' });
  if (dueReview.length) suggestions.push({ kind: 'review', text: `Вернуться к: ${dueReview.slice(0, 3).map((r) => r.title).join('; ')}`, why: 'Подошёл срок повторения.', reviewIds: dueReview.slice(0, 3).map((r) => r.id) });
  for (const r of recurring.slice(0, 2)) suggestions.push({ kind: 'recurring', text: `Закрепить: ${r.label}`, why: `Повторяется: ${r.times} раза.` });
  if (last?.next_focus) suggestions.push({ kind: 'plan', text: last.next_focus, why: 'Вы записали это на прошлом уроке.' });
  for (const st of skillSteps.slice(0, 2)) if (!suggestions.some((x) => x.text.includes(st.text.slice(0, 20)))) suggestions.push({ kind: 'skill', text: st.text, why: st.reason });
  if (makeups.length) suggestions.push({ kind: 'makeup', text: `Отработать пропущенное: ${makeups[0].lessonTopic || 'урок'}`, why: 'Пропуск ждёт отработки.' });

  const parts = [];
  if (last) {
    parts.push(`Прошлый урок (${fmtDay(last.starts_at)}${last.topic ? `, «${last.topic}»` : ''}).`);
    if (last.learned) parts.push(`Получилось: ${toLines(last.learned).join('; ')}.`);
    if (last.shaky) parts.push(`Не закрепилось: ${toLines(last.shaky).join('; ')}.`);
  }
  return {
    student: { id: s.id, name: s.full_name, grade: s.grade, goals: s.goals },
    lesson: lesson ? { id: lesson.id, startsAt: lesson.startsAt, topic: lesson.topic } : null,
    last: last ? { date: last.starts_at, topic: last.topic, learned: toLines(last.learned), shaky: toLines(last.shaky), homework: last.homework, nextFocus: last.next_focus } : null,
    recurring,
    review: review.slice(0, 6),
    dueReview: dueReview.length,
    tasks: openTasks.slice(0, 5),
    makeups: makeups.length,
    money: { debt: money.debt, credit: money.credit, remaining: money.subscription?.remaining ?? null },
    suggestions: suggestions.slice(0, 7),
    summary: parts.join(' ') || 'Заметок по этому ученику пока нет. После первого урока здесь появится сводка.',
    hasHistory: Boolean(last),
  };
}

/* ================= История изменений ученика ================= */

export function studentTimeline(studentId) {
  const db = getDb();
  const s = student(studentId);
  const events = [];
  const diags = db.prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at').all(studentId).map((d) => ({ ...d, sections: parseJson(d.sections, []) }));
  const names = (d, lv) => d.sections.filter((x) => levelOf(x.score) === lv).map((x) => x.skill).filter(Boolean);
  const view = (d) => ({ at: d.taken_at, title: d.title, strong: names(d, 'sure'), hint: names(d, 'hint'), gaps: names(d, 'gap') });
  diags.forEach((d, i) => {
    const v = view(d);
    const bits = [];
    if (v.strong.length) bits.push(`уверенно: ${v.strong.join(', ')}`);
    if (v.hint.length) bits.push(`с подсказкой: ${v.hint.join(', ')}`);
    if (v.gaps.length) bits.push(`пока не освоено: ${v.gaps.join(', ')}`);
    events.push({ at: d.taken_at, kind: 'diagnostic', title: i === 0 ? 'Начали с диагностики' : 'Повторная диагностика', text: `${d.title}. ${bits.join('; ') || 'разделы не заполнены'}` });
  });
  const notes = db.prepare(
    `SELECT n.*, l.starts_at, l.topic FROM lesson_notes n
     JOIN lessons l ON l.id = n.lesson_id AND l.teacher_id = n.teacher_id
     WHERE n.student_id = ? AND n.teacher_id = ? ORDER BY l.starts_at`,
  ).all(studentId, teacherId());
  for (const n of notes) {
    if (n.learned) events.push({ at: n.starts_at, kind: 'learned', title: 'Получилось', text: toLines(n.learned).join('; '), topic: n.topic });
    if (n.shaky) events.push({ at: n.starts_at, kind: 'shaky', title: 'Не закрепилось', text: toLines(n.shaky).join('; '), topic: n.topic });
  }
  const solved = db.prepare("SELECT * FROM review_items WHERE student_id = ? AND teacher_id = ? AND status = 'resolved'").all(studentId, teacherId());
  for (const r of solved) events.push({ at: r.resolved_at, kind: 'solved', title: 'Проблема решена', text: r.title });
  const abs = db.prepare('SELECT * FROM absences WHERE student_id = ? AND teacher_id = ?').all(studentId, teacherId());
  for (const a of abs) events.push({ at: a.created_at, kind: a.kind, title: a.kind === 'moved' ? 'Перенос' : a.kind === 'missed' ? 'Пропуск' : 'Отмена', text: a.reason || '' });
  events.sort((a, b) => String(b.at).localeCompare(String(a.at)));

  const first = diags[0]; const latest = diags[diags.length - 1];
  const skills = [];
  if (first && latest && first.id !== latest.id) {
    for (const sec of latest.sections) {
      const was = first.sections.find((x) => norm(x.skill) === norm(sec.skill));
      if (!was) continue;
      const from = levelOf(was.score); const to = levelOf(sec.score);
      skills.push({ skill: sec.skill, from, to, fromLabel: LEVELS[from], toLabel: LEVELS[to], status: RANK[to] > RANK[from] ? (from === 'gap' && to === 'sure' ? 'solved' : 'improved') : RANK[to] < RANK[from] ? 'worse' : 'same' });
    }
  }
  const lessonsDone = db.prepare("SELECT COUNT(*) AS c FROM lessons WHERE student_id = ? AND teacher_id = ? AND status = 'done'").get(studentId, teacherId()).c;
  return {
    student: { id: s.id, name: s.full_name, grade: s.grade, goals: s.goals },
    start: first ? view(first) : null,
    now: latest && latest !== first ? view(latest) : null,
    skills,
    solved: solved.length,
    open: db.prepare("SELECT COUNT(*) AS c FROM review_items WHERE student_id = ? AND teacher_id = ? AND status = 'open'").get(studentId, teacherId()).c,
    lessonsDone,
    events: events.slice(0, 60),
  };
}

/* ================= Сводка для обзора ================= */

export function workSummary() {
  const db = getDb();
  const tid = teacherId();
  const reviewDue = db.prepare("SELECT COUNT(*) AS c FROM review_items WHERE teacher_id = ? AND status = 'open' AND due_at <= ?").get(tid, now()).c;
  const tasksOpen = db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE teacher_id = ? AND status != 'done'").get(tid).c;
  const tasksOverdue = db.prepare("SELECT COUNT(*) AS c FROM tasks WHERE teacher_id = ? AND status != 'done' AND due_at IS NOT NULL AND due_at < ?").get(tid, now()).c;
  const makeups = db.prepare("SELECT COUNT(*) AS c FROM absences WHERE teacher_id = ? AND makeup = 'needed'").get(tid).c;
  const toClose = db.prepare("SELECT COUNT(*) AS c FROM lessons WHERE teacher_id = ? AND status = 'planned' AND datetime(starts_at, '+' || duration_min || ' minutes') < datetime('now')").get(tid).c;
  const f = finance().totals;
  return { reviewDue, tasksOpen, tasksOverdue, makeups, toClose, debt: f.debt, debtors: f.debtors };
}

/* ================= Автосвязи ================= */

// Отмена и перенос попадают в контроль пропусков сами.
hooks.afterLessonChange = (lesson, kind, info) => recordAbsence(lesson, kind, info);

// Диагностика сама ничего не меняет в маршруте: она предлагает (см. prepBrief → diagnosticGaps),
// а решение принимает преподаватель (концепция §10, §15).

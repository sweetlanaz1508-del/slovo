import { planCatalog, tutorPlanName, lessonsInPlan } from './plans.js';
import { getDb } from './db.js';
import { badRequest, id, now, notFound } from './util.js';
import { hashPassword, verifyPassword } from './studentAuth.js';
import { teacherId } from './repo.js';

// Семейный контур. Данных о ребёнке минимум: псевдоним, класс, персонаж.
// Фамилий, школ, фото и почты ребёнка здесь нет.
export const CONSENT_VERSION = 'v0';
const DAY = 86400e3;

const normContact = (c) => String(c || '').trim().toLowerCase().replace(/\s+/g, '');
const isEmail = (c) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c);
const isPhone = (c) => /^\+?\d{10,15}$/.test(c);

export function createParent({ contact, password, consent }) {
  const c = normContact(contact);
  if (!isEmail(c) && !isPhone(c)) throw badRequest('Укажите почту или телефон');
  if (String(password || '').length < 8) throw badRequest('Пароль не короче 8 символов');
  if (!consent) throw badRequest('Нужно согласие на обработку данных');
  const db = getDb();
  if (db.prepare('SELECT 1 FROM parents WHERE contact = ?').get(c)) throw badRequest('Этот контакт уже зарегистрирован');
  const { salt, hash } = hashPassword(password);
  const pid = id('par');
  db.prepare(`INSERT INTO parents (id, contact, contact_kind, pass_hash, salt, consent_at, consent_version, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(pid, c, isEmail(c) ? 'email' : 'phone', hash, salt, now(), CONSENT_VERSION, now());
  return { id: pid, contact: c };
}

export function checkParent(contact, password) {
  const row = getDb().prepare("SELECT * FROM parents WHERE contact = ? AND status = 'active'").get(normContact(contact));
  if (!row || !verifyPassword(password, row.salt, row.pass_hash)) return null;
  return { id: row.id, contact: row.contact };
}

export function addChild(parentId, { alias, grade, character = '' }) {
  const db = getDb();
  if (!db.prepare('SELECT 1 FROM parents WHERE id = ?').get(parentId)) throw notFound('Родитель не найден');
  const a = String(alias || '').trim();
  const g = Number(grade);
  if (!a || a.length > 30) throw badRequest('Псевдоним: от 1 до 30 символов');
  if (!Number.isInteger(g) || g < 1 || g > 11) throw badRequest('Класс: от 1 до 11');
  const sid = id('stu');
  db.prepare(`INSERT INTO students (id, teacher_id, full_name, grade, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, 'active', ?, ?)`).run(sid, teacherId(), a, g, now(), now());
  db.prepare('INSERT INTO family_children (student_id, parent_id, alias, character, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(sid, parentId, a, String(character).slice(0, 40), now());
  return { studentId: sid, alias: a, grade: g };
}

export function listChildren(parentId) {
  return getDb().prepare(`
    SELECT c.student_id AS studentId, c.alias, c.character, s.grade
    FROM family_children c JOIN students s ON s.id = c.student_id
    WHERE c.parent_id = ? ORDER BY c.created_at`).all(parentId);
}

// Родитель видит только своих детей.
export function ownsChild(parentId, studentId) {
  return !!getDb().prepare('SELECT 1 FROM family_children WHERE parent_id = ? AND student_id = ?').get(parentId, studentId);
}

export function startSubscription(parentId, { plan = 'base', priceRub = 0, days = 30, status = 'trial', note = '' } = {}) {
  const db = getDb();
  const sid = id('sub');
  const start = new Date();
  const end = new Date(start.getTime() + days * DAY);
  db.prepare(`INSERT INTO family_subscriptions (id, parent_id, plan, status, price_rub, period_start, period_end, payment_note, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(sid, parentId, plan, status, priceRub, start.toISOString(), end.toISOString(), note, now());
  return { id: sid, periodEnd: end.toISOString() };
}

// Ручная оплата: владелец отмечает «оплачено» и продлевает период.
export function markPaid(subId, { days = 30, note = '' } = {}) {
  const db = getDb();
  const sub = db.prepare('SELECT * FROM family_subscriptions WHERE id = ?').get(subId);
  if (!sub) throw notFound('Подписка не найдена');
  const base = Math.max(Date.now(), new Date(sub.period_end).getTime());
  const end = new Date(base + days * DAY).toISOString();
  db.prepare("UPDATE family_subscriptions SET status = 'active', period_end = ?, payment_note = ? WHERE id = ?").run(end, note, subId);
  return { periodEnd: end };
}

export function subscriptionState(parentId) {
  const sub = getDb().prepare('SELECT * FROM family_subscriptions WHERE parent_id = ? ORDER BY period_end DESC LIMIT 1').get(parentId);
  if (!sub) return { state: 'none' };
  const live = new Date(sub.period_end).getTime() > Date.now();
  const included = lessonsInPlan(sub.plan);
  let used = 0;
  if (included) {
    used = getDb().prepare(`SELECT COUNT(*) AS n FROM lessons l JOIN family_children c ON c.student_id = l.student_id
      WHERE c.parent_id = ? AND l.status IN ('planned','done') AND l.starts_at >= ? AND l.starts_at < ?`).get(parentId, sub.period_start, sub.period_end).n;
  }
  return { state: live ? sub.status : 'expired', periodEnd: sub.period_end, id: sub.id, plan: sub.plan, lessonsIncluded: included, lessonsLeft: included ? Math.max(0, included - used) : 0 };
}

export function requestLesson(parentId, studentId, { topic = '', tried = '' } = {}) {
  if (!ownsChild(parentId, studentId)) throw notFound('Ребёнок не найден');
  const rid = id('req');
  getDb().prepare(`INSERT INTO lesson_requests (id, parent_id, student_id, topic, tried, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?)`).run(rid, parentId, studentId, String(topic).slice(0, 200), String(tried).slice(0, 1000), now(), now());
  return { id: rid };
}

export function setRequestStatus(reqId, status) {
  if (!['new', 'accepted', 'done', 'cancelled'].includes(status)) throw badRequest('Неизвестный статус');
  const r = getDb().prepare('UPDATE lesson_requests SET status = ?, updated_at = ? WHERE id = ?').run(status, now(), reqId);
  if (!r.changes) throw notFound('Заявка не найдена');
}

// Память: факт отличается от гипотезы; запись можно отозвать, а не стирать молча.
export function remember(studentId, { kind = 'hypothesis', text, evidence = '' }) {
  if (!['fact', 'hypothesis'].includes(kind)) throw badRequest('Тип записи: fact или hypothesis');
  if (!String(text || '').trim()) throw badRequest('Пустая запись');
  const mid = id('mem');
  getDb().prepare('INSERT INTO child_memory (id, student_id, kind, text, evidence, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(mid, studentId, kind, String(text).slice(0, 500), String(evidence).slice(0, 500), now());
  return { id: mid };
}
export const revokeMemory = (memId) => getDb().prepare('UPDATE child_memory SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(now(), memId);
export const activeMemory = (studentId) => getDb().prepare('SELECT * FROM child_memory WHERE student_id = ? AND revoked_at IS NULL ORDER BY created_at').all(studentId);

export function logMessage(studentId, role, text) {
  if (!['child', 'teacher', 'system'].includes(role)) throw badRequest('Неизвестная роль');
  getDb().prepare('INSERT INTO tutor_messages (id, student_id, role, text, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id('msg'), studentId, role, String(text).slice(0, 4000), now());
}
export const recentMessages = (studentId, limit = 50) =>
  getDb().prepare('SELECT role, text, created_at FROM tutor_messages WHERE student_id = ? ORDER BY created_at DESC LIMIT ?').all(studentId, limit).reverse();
// Срок хранения протокола ограничен; родитель может удалить всё сразу.
export const purgeMessages = (olderThanDays = 90) =>
  getDb().prepare('DELETE FROM tutor_messages WHERE created_at < ?').run(new Date(Date.now() - olderThanDays * DAY).toISOString()).changes;
export const deleteChildData = (parentId, studentId) => {
  if (!ownsChild(parentId, studentId)) throw notFound('Ребёнок не найден');
  getDb().prepare('DELETE FROM students WHERE id = ?').run(studentId);
};

// ---- Для владельца: семьи, подписки, заявки ----
export function ownerFamilies() {
  const db = getDb();
  const parents = db.prepare('SELECT id, contact, contact_kind, consent_at, created_at FROM parents ORDER BY created_at DESC').all();
  const req = db.prepare(`SELECT r.id, r.topic, r.tried, r.status, r.created_at, c.alias, s.grade
    FROM lesson_requests r JOIN family_children c ON c.student_id = r.student_id JOIN students s ON s.id = r.student_id
    WHERE r.parent_id = ? ORDER BY r.created_at DESC`);
  return parents.map((p) => ({
    id: p.id, contact: p.contact, consentAt: p.consent_at, createdAt: p.created_at,
    subscription: subscriptionState(p.id),
    children: listChildren(p.id),
    requests: req.all(p.id),
  }));
}

export function ownerRequests(status = 'new') {
  return getDb().prepare(`SELECT r.id, r.topic, r.tried, r.status, r.created_at, p.contact, c.alias, s.grade
    FROM lesson_requests r JOIN parents p ON p.id = r.parent_id
    JOIN family_children c ON c.student_id = r.student_id JOIN students s ON s.id = r.student_id
    WHERE r.status = ? ORDER BY r.created_at`).all(status);
}

// Владелец отметила оплату: новый оплаченный период (продлевает действующий).
export function ownerGrantPeriod(parentId, { days = 30, priceRub = 0, note = '', lessons = 0 } = {}) {
  const n = Number(lessons) || 0;
  if (n && !planCatalog().packages.some((p) => p.lessons === n)) throw badRequest('Такого пакета занятий нет');
  const plan = n ? tutorPlanName(n) : 'base';
  const d = Math.min(Math.max(Number(days) || 30, 1), 366);
  const sub = getDb().prepare('SELECT id FROM family_subscriptions WHERE parent_id = ? ORDER BY period_end DESC LIMIT 1').get(parentId);
  if (!sub) return startSubscription(parentId, { plan, days: d, status: 'active', priceRub: Number(priceRub) || 0, note });
  const r = markPaid(sub.id, { days: d, note });
  getDb().prepare('UPDATE family_subscriptions SET plan = ? WHERE id = ?').run(plan, sub.id);
  if (priceRub) getDb().prepare('UPDATE family_subscriptions SET price_rub = ? WHERE id = ?').run(Number(priceRub) || 0, sub.id);
  return r;
}

// Тревожные сигналы: только тип и время, без текста ребёнка. Видит родитель этого ребёнка.
export const ALERT_KINDS = { distress: 'Ребёнок написал о том, что ему плохо или страшно', secret: 'Ребёнок просил учителя что-то скрыть от родителей', self_down: 'Ребёнок сильно себя ругает (говорит, что глупый или ничего не может)' };
export function raiseAlert(studentId, kind) {
  if (!ALERT_KINDS[kind]) return;
  const dup = getDb().prepare('SELECT 1 FROM teacher_alerts WHERE student_id = ? AND kind = ? AND created_at > ?').get(studentId, kind, new Date(Date.now() - 600e3).toISOString());
  if (dup) return; // не засыпаем родителя одинаковыми сигналами
  getDb().prepare('INSERT INTO teacher_alerts (id, student_id, kind, created_at) VALUES (?, ?, ?, ?)').run(id('alr'), studentId, kind, now());
}
export const listAlerts = (studentId, limit = 10) =>
  getDb().prepare('SELECT id, kind, created_at, seen_at FROM teacher_alerts WHERE student_id = ? ORDER BY created_at DESC LIMIT ?').all(studentId, limit)
    .map((a) => ({ id: a.id, kind: a.kind, text: ALERT_KINDS[a.kind] || a.kind, at: a.created_at, seen: !!a.seen_at }));
export function markAlertsSeen(parentId, studentId) {
  if (!ownsChild(parentId, studentId)) throw notFound('Ребёнок не найден');
  getDb().prepare('UPDATE teacher_alerts SET seen_at = ? WHERE student_id = ? AND seen_at IS NULL').run(now(), studentId);
}

// Настройки общения: родитель выбирает, учитель подстраивается. Содержание и правила не меняются.
export const COMM_OPTIONS = { tone: ['calm', 'normal', 'lively'], length: ['short', 'normal', 'detailed'], independence: ['normal', 'more'] };
export function getCommSettings(studentId) {
  const r = getDb().prepare('SELECT tone, length, independence FROM child_comm_settings WHERE student_id = ?').get(studentId);
  return r ? { ...r } : { tone: 'normal', length: 'normal', independence: 'normal' };
}
export function setCommSettings(parentId, studentId, patch = {}) {
  if (!ownsChild(parentId, studentId)) throw notFound('Ребёнок не найден');
  const cur = getCommSettings(studentId);
  for (const k of Object.keys(COMM_OPTIONS)) {
    if (patch[k] === undefined) continue;
    if (!COMM_OPTIONS[k].includes(patch[k])) throw badRequest('Недопустимое значение настройки');
    cur[k] = patch[k];
  }
  getDb().prepare('INSERT INTO child_comm_settings (student_id, tone, length, independence, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(student_id) DO UPDATE SET tone=excluded.tone, length=excluded.length, independence=excluded.independence, updated_at=excluded.updated_at')
    .run(studentId, cur.tone, cur.length, cur.independence, now());
  return cur;
}

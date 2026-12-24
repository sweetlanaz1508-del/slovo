import { planCatalog } from './plans.js';
import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { HttpError, badRequest, id, notFound, now } from './util.js';
import { isLoopback } from './auth.js';
import { studentSkillProfile } from './intellect.js';
import { createInvite } from './studentAuth.js';
import * as fam from './family.js';
import { persona, isPersona } from './teacher.js';

// Кабинет родителя: /api/parent/*, собственная сессия (кука slovo_parent). Родитель видит только своих детей.
const SESSION_DAYS = 30;
const hashToken = (t) => createHash('sha256').update(t).digest('hex');

// Пока юридические тексты не готовы, регистрация открыта только владельцу (локально) или при SLOVO_FAMILY_OPEN=1.
const registrationOpen = (req) => process.env.SLOVO_FAMILY_OPEN === '1' || isLoopback(req);

// Простая защита от перебора: не больше 10 попыток входа за 15 минут с одного адреса.
const attempts = new Map();
function throttle(req) {
  const key = req.socket?.remoteAddress || 'x';
  const t = Date.now();
  const list = (attempts.get(key) || []).filter((x) => t - x < 15 * 60e3);
  if (list.length >= 10) throw new HttpError(429, 'Слишком много попыток. Попробуйте позже.');
  list.push(t); attempts.set(key, list);
}

function issue(parentId) {
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400e3).toISOString();
  getDb().prepare('INSERT INTO parent_sessions (id, parent_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id('ps'), parentId, hashToken(token), expires, now());
  return `slovo_parent=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
const tokenOf = (req) => {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...r] = part.trim().split('=');
    if (k === 'slovo_parent') return r.join('=');
  }
  return null;
};
export function readParent(req) {
  const t = tokenOf(req);
  if (!t) return null;
  const row = getDb().prepare(`SELECT s.parent_id, p.contact FROM parent_sessions s JOIN parents p ON p.id = s.parent_id
    WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND p.status = 'active'`).get(hashToken(t), now());
  return row ? { id: row.parent_id, contact: row.contact } : null;
}
const requireParent = (req) => {
  const p = readParent(req);
  if (!p) throw new HttpError(401, 'Нужно войти');
  return p;
};

// Критерии показываем родителю прямо в кабинете: никаких «процентов знаний» без объяснения.
export const CRITERIA = {
  mastered: 'Навык считаем освоенным, если было не меньше 5 ответов, верных не меньше 85% и последние 3 подряд верные.',
  review: 'Навык требует закрепления, если было не меньше 3 ответов и верных меньше 70%, либо ошибка повторялась после верных ответов, либо подошёл срок повторения.',
  recommend: 'Совет о занятии с репетитором появляется, только когда навык не поддаётся после не менее 6 ответов, верных меньше 50%. Решение всегда за вами.',
};
const dayKey = (t) => String(t).slice(0, 10);

function childView(parentId, c) {
  const db = getDb();
  const prof = studentSkillProfile(c.studentId);
  const dayAgo = new Date(Date.now() - 86400e3).toISOString();
  const weekAgo = new Date(Date.now() - 7 * 86400e3).toISOString();
  const cnt = (since) => db.prepare('SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM practice_attempts WHERE student_id = ? AND created_at >= ?').get(c.studentId, since);
  const d = cnt(dayAgo), w = cnt(weekAgo);
  const last = db.prepare('SELECT MAX(created_at) t FROM practice_attempts WHERE student_id = ?').get(c.studentId)?.t || null;
  const days = db.prepare('SELECT COUNT(DISTINCT substr(created_at,1,10)) n FROM practice_attempts WHERE student_id = ? AND created_at >= ?').get(c.studentId, weekAgo).n;

  // Регулярность: последние 14 дней, был ли хотя бы один ответ.
  const since14 = new Date(Date.now() - 13 * 86400e3).toISOString().slice(0, 10);
  const activeSet = new Set(db.prepare('SELECT DISTINCT substr(created_at,1,10) d FROM practice_attempts WHERE student_id = ? AND substr(created_at,1,10) >= ?').all(c.studentId, since14).map((r) => r.d));
  const calendar = Array.from({ length: 14 }, (_, i) => { const day = new Date(Date.now() - (13 - i) * 86400e3).toISOString().slice(0, 10); return { day, active: activeSet.has(day) }; });

  const rows = db.prepare(`SELECT a.skill_id, a.correct, a.created_at FROM practice_attempts a
    WHERE a.student_id = ? AND a.skill_id IS NOT NULL ORDER BY a.created_at`).all(c.studentId);
  const bySkill = new Map();
  rows.forEach((r) => { if (!bySkill.has(r.skill_id)) bySkill.set(r.skill_id, []); bySkill.get(r.skill_id).push(r.correct ? 1 : 0); });
  const tail = (arr, n) => arr.slice(-n);
  const mastered = []; const review = []; const dynamics = [];
  prof.skills.forEach((s) => {
    const seq = bySkill.get(s.skillId) || [];
    const lastThree = tail(seq, 3);
    const item = { skill: s.skill, attempts: s.attempts, correct: s.correct };
    if (s.attempts >= 5 && s.accuracy >= 85 && lastThree.length === 3 && lastThree.every(Boolean)) mastered.push(item);
    else if ((s.attempts >= 3 && s.accuracy < 70) || s.lapses >= 2 || s.isDue) review.push({ ...item, reason: s.isDue ? 'пора повторить' : s.lapses >= 2 ? 'ошибка повторялась' : 'много ошибок' });
    if (seq.length >= 6) {
      const first = seq.slice(0, 3).reduce((x, y) => x + y, 0); const lastN = seq.slice(-3).reduce((x, y) => x + y, 0);
      if (first !== lastN) dynamics.push({ skill: s.skill, from: `${first} из 3`, to: `${lastN} из 3`, better: lastN > first });
    }
  });
  review.sort((a, b) => a.correct / a.attempts - b.correct / b.attempts);

  const errs = {};
  prof.recentAttempts.filter((r) => !r.correct && r.errorKind && r.errorKind !== 'none' && r.errorKind !== 'unclassified').forEach((r) => { errs[r.errorLabel] = (errs[r.errorLabel] || 0) + 1; });
  const errorTypes = Object.entries(errs).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([label, n]) => ({ label, n }));

  // Рекомендации: только с основаниями, без диагнозов и без давления.
  const advice = [];
  const idleDays = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400e3) : null;
  if (last && idleDays >= 3) advice.push({ kind: 'regular', text: `Ребёнок не занимался уже ${idleDays} дн.`, why: 'Регулярные короткие занятия работают лучше редких длинных. Можно договориться о постоянном времени.' });
  prof.skills.forEach((s) => {
    const seq = bySkill.get(s.skillId) || [];
    if (seq.length >= 6 && s.accuracy < 50) {
      advice.push({ kind: 'live', skill: s.skill, text: `Тему «${s.skill}» лучше один-два раза проработать с репетитором.`, why: 'Ребёнок заходит на неё снова и снова, и самому ему пока не удаётся её закрепить. Живой разбор обычно быстро сдвигает такое с места. Решение за вами.' });
    }
  });
  if (!advice.length && prof.skills.length) advice.push({ kind: 'ok', text: 'Всё идёт по плану. Дополнительная помощь сейчас не нужна.', why: 'Нет повторяющихся ошибок и длительных перерывов.' });

  const goalSkill = review[0] || null;
  const lessons = db.prepare('SELECT topic, status, created_at FROM lesson_requests WHERE student_id = ? ORDER BY created_at DESC LIMIT 5').all(c.studentId)
    .map((r) => ({ topic: r.topic, status: r.status, at: r.created_at }));
  return {
    studentId: c.studentId, alias: c.alias, grade: c.grade, character: c.character,
    teacher: isPersona(c.character) ? persona(c.character).name : null,
    lastActiveAt: last,
    today: { answers: d.n, correct: d.ok },
    week: { answers: w.n, correct: w.ok, activeDays: days },
    calendar,
    goal: goalSkill ? `Закрепить: ${goalSkill.skill}` : (prof.skills.length ? 'Продолжать по плану урока' : 'Определится после первых занятий'),
    mastered: mastered.slice(0, 8), review: review.slice(0, 5), dynamics: dynamics.slice(0, 4), errorTypes, advice,
    lessons,
    alerts: fam.listAlerts(c.studentId, 5), settings: fam.getCommSettings(c.studentId),
    recent: prof.recentAttempts.slice(0, 8).map((r) => ({ correct: r.correct, topic: r.topic, skill: r.skill, error: r.errorLabel })),
    hasData: prof.skills.length > 0 || prof.recentAttempts.length > 0,
  };
}

export function registerParentRoutes(api) {
  api.post('/api/parent/register', (req, { body }) => {
    if (!registrationOpen(req)) throw new HttpError(403, 'Регистрация откроется позже');
    throttle(req);
    const p = fam.createParent({ contact: body?.contact, password: body?.password, consent: body?.consent === true });
    fam.startSubscription(p.id, { days: 7, status: 'trial', plan: 'base' });
    return { ok: true, cookie: issue(p.id), contact: p.contact };
  });

  api.post('/api/parent/login', (req, { body }) => {
    throttle(req);
    const p = fam.checkParent(body?.contact, body?.password);
    if (!p) throw new HttpError(401, 'Неверная почта/телефон или пароль');
    return { ok: true, cookie: issue(p.id), contact: p.contact };
  });

  api.post('/api/parent/logout', (req) => {
    const t = tokenOf(req);
    if (t) getDb().prepare('UPDATE parent_sessions SET revoked_at = ? WHERE token_hash = ?').run(now(), hashToken(t));
    return { ok: true, cookie: 'slovo_parent=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' };
  });

  api.get('/api/parent/me', (req) => {
    const p = readParent(req);
    if (!p) return { authorized: false, registrationOpen: registrationOpen(req) };
    return { authorized: true, contact: p.contact, subscription: fam.subscriptionState(p.id), plans: planCatalog(), criteria: CRITERIA, children: fam.listChildren(p.id).map((c) => childView(p.id, c)) };
  });

  api.post('/api/parent/children', (req, { body }) => {
    const p = requireParent(req);
    const c = fam.addChild(p.id, { alias: body?.alias, grade: body?.grade, character: body?.character });
    const inv = createInvite(c.studentId);
    return { ok: true, child: c, inviteCode: inv.code };
  });

  // Новый код входа для ребёнка (старый действует 72 часа и сгорает после использования).
  api.post('/api/parent/children/:id/invite', (req, { params }) => {
    const p = requireParent(req);
    if (!fam.ownsChild(p.id, params.id)) throw notFound('Ребёнок не найден');
    return { inviteCode: createInvite(params.id).code };
  });

  api.post('/api/parent/children/:id/plan-request', (req, { params, body }) => {
    const p = requireParent(req);
    const pkg = planCatalog().packages.find((x) => x.lessons === Number(body?.lessons));
    if (!pkg) throw new HttpError(400, 'Выберите пакет занятий');
    return fam.requestLesson(p.id, params.id, { topic: `Подписка «С репетитором»: ${pkg.lessons} занятий в месяц, ${pkg.priceRub} ₽`, tried: 'Пакет выбран родителем в кабинете' });
  });
  api.post('/api/parent/children/:id/lesson-request', (req, { params, body }) => {
    const p = requireParent(req);
    return fam.requestLesson(p.id, params.id, { topic: body?.topic, tried: body?.tried });
  });

  api.post('/api/parent/children/:id/alerts/seen', (req, { params }) => {
    const p = requireParent(req);
    fam.markAlertsSeen(p.id, params.id);
    return { ok: true };
  });

  api.put('/api/parent/children/:id/settings', (req, { params, body }) => {
    const p = requireParent(req);
    return fam.setCommSettings(p.id, params.id, body ?? {});
  });

  api.delete('/api/parent/children/:id', (req, { params }) => {
    const p = requireParent(req);
    fam.deleteChildData(p.id, params.id);
    return { ok: true };
  });
}

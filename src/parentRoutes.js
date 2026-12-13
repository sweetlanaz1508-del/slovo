import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { HttpError, badRequest, id, notFound, now } from './util.js';
import { isLoopback } from './auth.js';
import { studentSkillProfile } from './intellect.js';
import { createInvite } from './studentAuth.js';
import * as fam from './family.js';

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

function childView(parentId, c) {
  const db = getDb();
  const prof = studentSkillProfile(c.studentId);
  const dayAgo = new Date(Date.now() - 86400e3).toISOString();
  const weekAgo = new Date(Date.now() - 7 * 86400e3).toISOString();
  const cnt = (since) => db.prepare('SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok FROM practice_attempts WHERE student_id = ? AND created_at >= ?').get(c.studentId, since);
  const d = cnt(dayAgo), w = cnt(weekAgo);
  const last = db.prepare('SELECT MAX(created_at) t FROM practice_attempts WHERE student_id = ?').get(c.studentId)?.t || null;
  const days = db.prepare('SELECT COUNT(DISTINCT substr(created_at,1,10)) n FROM practice_attempts WHERE student_id = ? AND created_at >= ?').get(c.studentId, weekAgo).n;
  const weak = prof.skills.filter((s) => s.attempts >= 3).sort((a, b) => a.accuracy - b.accuracy).slice(0, 3);
  return {
    studentId: c.studentId, alias: c.alias, grade: c.grade, character: c.character,
    lastActiveAt: last,
    today: { answers: d.n, correct: d.ok },
    week: { answers: w.n, correct: w.ok, activeDays: days },
    weak: weak.map((s) => ({ skill: s.skill, accuracy: s.accuracy, attempts: s.attempts })),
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
    return { authorized: true, contact: p.contact, subscription: fam.subscriptionState(p.id), children: fam.listChildren(p.id).map((c) => childView(p.id, c)) };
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

  api.post('/api/parent/children/:id/lesson-request', (req, { params, body }) => {
    const p = requireParent(req);
    return fam.requestLesson(p.id, params.id, { topic: body?.topic, tried: body?.tried });
  });

  api.delete('/api/parent/children/:id', (req, { params }) => {
    const p = requireParent(req);
    fam.deleteChildData(p.id, params.id);
    return { ok: true };
  });
}

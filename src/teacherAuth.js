import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { getDb } from './db.js';
import { ensureTeacher } from './repo.js';
import { HttpError, badRequest, id, now } from './util.js';

const COOKIE = 'slovo_teacher';
const SESSION_DAYS = 30;
const MIN_PASSWORD_LENGTH = 10;
const attempts = new Map();
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function normalizeLogin(login) {
  return String(login ?? '').trim().toLowerCase().replace(/\s+/g, '');
}

function validateCredentials({ login, password }) {
  const cleanLogin = normalizeLogin(login);
  if (!/^[a-z0-9._-]{3,32}$/.test(cleanLogin)) {
    throw badRequest('Логин: 3–32 символа, латиница, цифры, точка, дефис или подчёркивание');
  }
  if (String(password ?? '').length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Пароль должен содержать не менее ${MIN_PASSWORD_LENGTH} символов`);
  }
  return { cleanLogin, cleanPassword: String(password) };
}

function makePassword(password) {
  const salt = randomBytes(16).toString('hex');
  const passHash = scryptSync(password, salt, 64).toString('hex');
  return { salt, passHash };
}

function passwordMatches(password, salt, passHash) {
  const attempt = scryptSync(String(password ?? ''), salt, 64);
  const expected = Buffer.from(passHash, 'hex');
  return attempt.length === expected.length && timingSafeEqual(attempt, expected);
}

function insertAccount(db, teacherId, cleanLogin, password) {
  const { salt, passHash } = makePassword(password);
  db.prepare(
    `INSERT INTO teacher_accounts
       (id, teacher_id, login, pass_hash, salt, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?)`,
  ).run(id('tac'), teacherId, cleanLogin, passHash, salt, now());
  return { teacherId, login: cleanLogin };
}

/** Привязывает первый персональный вход к уже существующему кабинету. */
export function createDefaultTeacherAccount(input = {}) {
  const { cleanLogin, cleanPassword } = validateCredentials(input);
  const db = getDb();
  const teacher = ensureTeacher();
  const exists = db.prepare('SELECT id FROM teacher_accounts WHERE teacher_id = ?').get(teacher.id);
  if (exists) throw new HttpError(409, 'Для основного кабинета персональный вход уже создан');
  const duplicate = db.prepare('SELECT id FROM teacher_accounts WHERE login = ?').get(cleanLogin);
  if (duplicate) throw new HttpError(409, 'Этот логин уже используется');
  return insertAccount(db, teacher.id, cleanLogin, cleanPassword);
}

/** Создаёт отдельный кабинет преподавателя и персональный вход к нему. */
export function createTenantTeacherAccount(input = {}) {
  const { cleanLogin, cleanPassword } = validateCredentials(input);
  const fullName = String(input.fullName ?? '').trim();
  if (fullName.length < 2) throw badRequest('Укажите имя преподавателя');
  const subject = String(input.subject ?? 'Русский язык и литература').trim().slice(0, 120);
  const db = getDb();
  const duplicate = db.prepare('SELECT id FROM teacher_accounts WHERE login = ?').get(cleanLogin);
  if (duplicate) throw new HttpError(409, 'Этот логин уже используется');
  const teacherId = id('tch');
  const createdAt = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      'INSERT INTO teachers (id, full_name, subject, created_at) VALUES (?, ?, ?, ?)',
    ).run(teacherId, fullName, subject || 'Русский язык и литература', createdAt);
    const account = insertAccount(db, teacherId, cleanLogin, cleanPassword);
    db.exec('COMMIT');
    return { ...account, fullName };
  } catch (error) {
    db.exec('ROLLBACK');
    if (String(error?.message ?? '').includes('UNIQUE constraint failed')) {
      throw new HttpError(409, 'Этот логин уже используется');
    }
    throw error;
  }
}

function parseCookie(req) {
  const raw = String(req?.headers?.cookie ?? '');
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === COOKIE) return rest.join('=');
  }
  return null;
}

function loginIp(req) {
  const remote = String(req?.socket?.remoteAddress ?? 'unknown');
  const isLocalProxy = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote);
  const forwarded = isLocalProxy ? String(req?.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim() : '';
  return forwarded || remote;
}

export function loginTeacher(req, input = {}) {
  const { cleanLogin, cleanPassword } = validateCredentials(input);
  const ip = loginIp(req);
  const stamp = Date.now();
  const attempt = attempts.get(ip) || { count: 0, since: stamp };
  if (stamp - attempt.since > 10 * 60 * 1000) {
    attempt.count = 0;
    attempt.since = stamp;
  }
  if (attempt.count >= 8) {
    throw new HttpError(429, 'Слишком много попыток. Подождите 10 минут.');
  }

  const db = getDb();
  const account = db.prepare(
    `SELECT a.*, t.full_name
     FROM teacher_accounts a JOIN teachers t ON t.id = a.teacher_id
     WHERE a.login = ?`,
  ).get(cleanLogin);
  // Одинаковая дорогостоящая операция при неизвестном логине снижает различимость ответов.
  const matches = account
    ? passwordMatches(cleanPassword, account.salt, account.pass_hash)
    : passwordMatches(cleanPassword, 'slovo-teacher-login-fallback-salt', scryptSync('not-a-real-account', 'slovo-teacher-login-fallback-salt', 64).toString('hex'));
  if (!account || account.status !== 'active' || !matches) {
    attempt.count += 1;
    attempts.set(ip, attempt);
    throw new HttpError(401, 'Неверный логин или пароль');
  }
  attempts.delete(ip);

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  db.prepare(
    'INSERT INTO teacher_sessions (id, teacher_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id('ths'), account.teacher_id, hashToken(token), expiresAt, now());
  db.prepare('UPDATE teacher_accounts SET last_login_at = ? WHERE id = ?').run(now(), account.id);
  const secure = String(req?.headers?.['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https';
  return {
    ok: true,
    teacherId: account.teacher_id,
    fullName: account.full_name,
    expiresAt,
    cookie: `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`,
  };
}

export function resolveTeacherSession(req) {
  const token = parseCookie(req);
  if (!token) return null;
  const row = getDb().prepare(
    `SELECT s.teacher_id
     FROM teacher_sessions s
     JOIN teacher_accounts a ON a.teacher_id = s.teacher_id AND a.status = 'active'
     WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`,
  ).get(hashToken(token), now());
  return row?.teacher_id ?? null;
}

export function isTeacherSessionAuthorized(req) {
  return Boolean(resolveTeacherSession(req));
}

export function logoutTeacher(req) {
  const token = parseCookie(req);
  if (token) {
    getDb().prepare('UPDATE teacher_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
      .run(now(), hashToken(token));
  }
  return {
    ok: true,
    cookie: `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  };
}

export function clearTeacherCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

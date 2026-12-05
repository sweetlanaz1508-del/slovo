import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { getDb } from './db.js';
import { HttpError, badRequest, id, now, notFound } from './util.js';
import { teacherId } from './repo.js';

// РЈС‡РµРЅРёС‡РµСЃРєРёР№ РґРѕСЃС‚СѓРї.
// - РЈ РєР°Р¶РґРѕРіРѕ СѓС‡РµРЅРёРєР° РѕС‚РґРµР»СЊРЅС‹Р№ Р»РѕРіРёРЅ Рё РїР°СЂРѕР»СЊ (scrypt-С…РµС€, СЃРѕР»СЊ РЅР° Р·Р°РїРёСЃСЊ).
// - РЎРµСЃСЃРёСЏ СѓС‡РµРЅРёРєР° вЂ” СЃР»СѓС‡Р°Р№РЅС‹Р№ С‚РѕРєРµРЅ, РІ Р±Р°Р·Рµ С…СЂР°РЅРёС‚СЃСЏ С‚РѕР»СЊРєРѕ РµРіРѕ SHA-256.
// - РџСЂРёРіР»Р°С€РµРЅРёРµ вЂ” РѕРґРЅРѕСЂР°Р·РѕРІС‹Р№ РєРѕРґ СЃРѕ СЃСЂРѕРєРѕРј РґРµР№СЃС‚РІРёСЏ, С‚РѕР¶Рµ С‚РѕР»СЊРєРѕ С…РµС€РµРј.
// - РџСЂРµРїРѕРґР°РІР°С‚РµР»СЊ РјРѕР¶РµС‚ РѕС‚РѕР·РІР°С‚СЊ РґРѕСЃС‚СѓРї РІ Р»СЋР±РѕР№ РјРѕРјРµРЅС‚.

const SESSION_DAYS = 14;
const INVITE_HOURS = 72;

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(String(password), salt, 64).toString('hex') };
}

function verifyPassword(password, salt, expectedHex) {
  const attempt = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (attempt.length !== expected.length) return false;
  return timingSafeEqual(attempt, expected);
}

function normalizeLogin(login) {
  return String(login || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function loginIsValid(login) {
  return /^[a-z0-9._-]{3,32}$/.test(login);
}

function requireOwnedStudent(studentId) {
  const row = getDb()
    .prepare('SELECT id FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!row) throw notFound('Ученик не найден');
  return row;
}

function accountByStudentUnchecked(studentId) {
  const row = getDb()
    .prepare('SELECT * FROM student_accounts WHERE student_id = ?')
    .get(studentId);
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    login: row.login,
    status: row.status,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function getAccountByStudent(studentId) {
  requireOwnedStudent(studentId);
  return accountByStudentUnchecked(studentId);
}

export function listAccounts(teacherId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT a.*, s.full_name, s.grade
       FROM student_accounts a JOIN students s ON s.id = a.student_id
       WHERE s.teacher_id = ? ORDER BY s.full_name`,
    )
    .all(teacherId)
    .map((row) => ({
      id: row.id,
      studentId: row.student_id,
      fullName: row.full_name,
      grade: row.grade,
      login: row.login,
      status: row.status,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    }));
}

export function setAccount(studentId, { login, password }) {
  requireOwnedStudent(studentId);
  const db = getDb();
  const cleanLogin = normalizeLogin(login);
  if (!loginIsValid(cleanLogin)) {
    throw badRequest('Логин: 3–32 символа, латиница, цифры, точка, дефис или подчёркивание');
  }
  if (String(password || '').length < 6) {
    throw badRequest('Пароль должен быть не короче 6 символов');
  }
  const busy = db
    .prepare('SELECT student_id FROM student_accounts WHERE login = ?')
    .get(cleanLogin);
  if (busy && busy.student_id !== studentId) {
    throw new HttpError(409, 'Такой логин уже занят');
  }
  const { salt, hash } = hashPassword(password);
  const existing = accountByStudentUnchecked(studentId);
  if (existing) {
    db.prepare('UPDATE student_accounts SET login = ?, pass_hash = ?, salt = ?, status = ? WHERE student_id = ?')
      .run(cleanLogin, hash, salt, 'active', studentId);
  } else {
    db.prepare(
      'INSERT INTO student_accounts (id, student_id, login, pass_hash, salt, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id('acc'), studentId, cleanLogin, hash, salt, 'active', now());
  }
  return accountByStudentUnchecked(studentId);
}

export function revokeAccount(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  db.prepare("UPDATE student_accounts SET status = 'revoked' WHERE student_id = ?").run(studentId);
  db.prepare('UPDATE student_sessions SET revoked_at = ? WHERE student_id = ? AND revoked_at IS NULL')
    .run(now(), studentId);
  return { ok: true };
}

export function deleteAccount(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  db.prepare('DELETE FROM student_accounts WHERE student_id = ?').run(studentId);
  db.prepare('DELETE FROM student_sessions WHERE student_id = ?').run(studentId);
  return { ok: true };
}

/* ---------- РџСЂРёРіР»Р°С€РµРЅРёСЏ ---------- */

export function createInvite(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  const code = randomBytes(6).toString('hex').toUpperCase().slice(0, 10);
  const salt = randomBytes(16).toString('hex');
  const codeHash = scryptSync(code, salt, 32).toString('hex');
  const expiresAt = new Date(Date.now() + INVITE_HOURS * 3600 * 1000).toISOString();
  db.prepare(
    'INSERT INTO student_invites (id, student_id, code_hash, salt, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id('inv'), studentId, codeHash, salt, expiresAt, now());
  return { code, expiresAt };
}

export function listInvites(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  return db
    .prepare('SELECT id, expires_at, used_at, created_at FROM student_invites WHERE student_id = ? ORDER BY created_at DESC')
    .all(studentId)
    .map((r) => ({
      id: r.id,
      expiresAt: r.expires_at,
      usedAt: r.used_at,
      createdAt: r.created_at,
    }));
}

function consumeInvite(code) {
  const db = getDb();
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return null;
  const rows = db
    .prepare("SELECT * FROM student_invites WHERE used_at IS NULL AND expires_at > ?")
    .all(now());
  for (const row of rows) {
    const attempt = scryptSync(clean, row.salt, 32);
    const expected = Buffer.from(row.code_hash, 'hex');
    if (attempt.length === expected.length && timingSafeEqual(attempt, expected)) {
      return row;
    }
  }
  return null;
}

/* ---------- Р’С…РѕРґ ---------- */

export function studentLogin({ login, password, invite }) {
  const db = getDb();

  // Р’С…РѕРґ РїРѕ РїСЂРёРіР»Р°С€РµРЅРёСЋ: РєРѕРґ Р·Р°РјРµРЅСЏРµС‚ Р»РѕРіРёРЅ/РїР°СЂРѕР»СЊ РЅР° РїРµСЂРІРѕРј С€Р°РіРµ.
  if (invite) {
    const inv = consumeInvite(invite);
    if (!inv) throw new HttpError(401, 'Код приглашения недействителен или истёк');
    db.prepare('UPDATE student_invites SET used_at = ? WHERE id = ?').run(now(), inv.id);
    return { studentId: inv.student_id, needsSetup: !accountByStudentUnchecked(inv.student_id) };
  }

  const clean = normalizeLogin(login);
  const account = db.prepare('SELECT * FROM student_accounts WHERE login = ?').get(clean);
  if (!account) throw new HttpError(401, 'Неверный логин или пароль');
  if (account.status !== 'active') throw new HttpError(403, 'Доступ закрыт преподавателем');
  if (!verifyPassword(password, account.salt, account.pass_hash)) {
    throw new HttpError(401, 'Неверный логин или пароль');
  }
  db.prepare('UPDATE student_accounts SET last_login_at = ? WHERE id = ?').run(now(), account.id);
  return { studentId: account.student_id };
}

export function issueStudentSession(studentId) {
  const db = getDb();
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  db.prepare(
    'INSERT INTO student_sessions (id, student_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id('ses'), studentId, hashToken(token), expiresAt, now());
  return {
    token,
    expiresAt,
    cookie: `slovo_student=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`,
  };
}

export function readStudentSession(req) {
  const raw = req.headers.cookie || '';
  let token = null;
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === 'slovo_student') token = rest.join('=');
  }
  if (!token) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.*, a.status AS account_status
       FROM student_sessions s
       LEFT JOIN student_accounts a ON a.student_id = s.student_id
       WHERE s.token_hash = ?`,
    )
    .get(hashToken(token));
  if (!row) return null;
  if (row.revoked_at) return null;
  if (row.expires_at < now()) return null;
  if (row.account_status && row.account_status !== 'active') return null;
  return { sessionId: row.id, studentId: row.student_id };
}

export function logoutStudent(req) {
  const raw = req.headers.cookie || '';
  let token = null;
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === 'slovo_student') token = rest.join('=');
  }
  if (token) {
    const db = getDb();
    db.prepare('UPDATE student_sessions SET revoked_at = ? WHERE token_hash = ?').run(now(), hashToken(token));
  }
  return { ok: true, cookie: 'slovo_student=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' };
}

export function listSessions(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  return db
    .prepare('SELECT id, created_at, expires_at, revoked_at FROM student_sessions WHERE student_id = ? ORDER BY created_at DESC')
    .all(studentId)
    .map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      revokedAt: r.revoked_at,
    }));
}

export function revokeSessions(studentId) {
  requireOwnedStudent(studentId);
  const db = getDb();
  db.prepare('UPDATE student_sessions SET revoked_at = ? WHERE student_id = ? AND revoked_at IS NULL')
    .run(now(), studentId);
  return { ok: true };
}


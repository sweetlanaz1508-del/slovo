import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// Доступ к платформе.
// - Запросы с самого компьютера (loopback) пропускаются без пароля.
// - Запросы с телефона/планшета по локальной сети требуют код доступа.
// - Код хранится только как scrypt-хеш; в файле нет открытого пароля.
// - Сессия — подписанная HMAC-кука, живёт 30 дней.

const FILE = process.env.SLOVO_ACCESS || resolve(process.cwd(), 'data', 'access.json');
const COOKIE = 'slovo_session';
const MAX_AGE_SEC = 30 * 24 * 3600;

let cache = null;

function load() {
  if (cache) return cache;
  if (!existsSync(FILE)) return null;
  try {
    cache = JSON.parse(readFileSync(FILE, 'utf8'));
    return cache;
  } catch {
    return null;
  }
}

export function hasCode() {
  return Boolean(load()?.hash);
}

export function setCode(code) {
  const clean = String(code || '').trim();
  if (clean.length < 4) throw new Error('Код должен быть не короче 4 символов');
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(clean, salt, 64).toString('hex');
  const secret = randomBytes(32).toString('hex');
  mkdirSync(dirname(FILE), { recursive: true });
  const payload = { salt, hash, secret, createdAt: new Date().toISOString() };
  writeFileSync(FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
  cache = payload;
  return true;
}

function verifyCode(code) {
  const rec = load();
  if (!rec?.hash) return false;
  const attempt = scryptSync(String(code || ''), rec.salt, 64);
  const expected = Buffer.from(rec.hash, 'hex');
  if (attempt.length !== expected.length) return false;
  return timingSafeEqual(attempt, expected);
}

function sign(value) {
  const rec = load();
  if (!rec?.secret) return null;
  return createHmac('sha256', rec.secret).update(value).digest('hex');
}

export function issueCookie(secure = false) {
  const expires = Date.now() + MAX_AGE_SEC * 1000;
  const payload = String(expires);
  const token = `${payload}.${sign(payload)}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure ? '; Secure' : ''}`;
}

export function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

export function isAuthorized(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const [expires, signature] = token.split('.');
  if (!expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  const expected = sign(expires);
  if (!expected || signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function isLoopback(req) {
  const addr = req.socket?.remoteAddress || '';
  if (!(addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1')) return false;
  // Туннель (cloudflared, ssh) подключается с этого же компьютера, но запрос пришёл снаружи:
  // такие запросы несут заголовки прокси или публичное имя сайта — это НЕ хозяйка.
  const h = req.headers || {};
  if (h['x-forwarded-for'] || h['x-forwarded-host'] || h['forwarded'] || h['cf-connecting-ip'] || h['cf-ray']) return false;
  const host = String(h.host || '').replace(/:\d+$/, '').toLowerCase();
  return !host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

// Ограничение попыток входа: 8 неудач за 10 минут с одного адреса
const attempts = new Map();

export function tryLogin(req, code) {
  // За https-прокси (Caddy) настоящий адрес посетителя лежит в X-Forwarded-For; сам прокси подставляет его надёжно.
  const loop = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress);
  const fwd = loop ? String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() : '';
  const ip = fwd || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const rec = attempts.get(ip) || { count: 0, since: now };
  if (now - rec.since > 10 * 60 * 1000) {
    rec.count = 0;
    rec.since = now;
  }
  if (rec.count >= 8) {
    return { ok: false, reason: 'Слишком много попыток. Подождите 10 минут.' };
  }
  if (!verifyCode(code)) {
    rec.count += 1;
    attempts.set(ip, rec);
    return { ok: false, reason: 'Неверный код' };
  }
  attempts.delete(ip);
  return { ok: true, cookie: issueCookie(String(req.headers?.['x-forwarded-proto'] || '') === 'https') };
}

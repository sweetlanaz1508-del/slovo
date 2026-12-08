// SLOVO · Диагностика 4→5. Отдельный сайт без внешних зависимостей (Node 22+).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { autoScore, rubricScore, inputKind, partsOf, statementsOf, maxOf } from './lib/score.js';
import { buildReport } from './lib/report.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3950);
const DB_FILE = process.env.DIAG_DB || path.join(ROOT, 'data', 'diag.db');
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ru-4-5.json'), 'utf8'));
const itemById = Object.fromEntries(bank.items.map(i => [i.id, i]));
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'schools.json'), 'utf8'));
const recs = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'recs-ru45.json'), 'utf8'));

// ---- код доступа владельца (только у неё): из переменной окружения или файла data/admin-code.txt
let ADMIN_CODE = process.env.DIAG_ADMIN_CODE;
if (!ADMIN_CODE) {
  const f = path.join(path.dirname(DB_FILE), 'admin-code.txt');
  if (!fs.existsSync(f)) fs.writeFileSync(f, 'Diag-' + crypto.randomBytes(5).toString('hex') + '\n');
  ADMIN_CODE = fs.readFileSync(f, 'utf8').trim();
}
const SECRET = crypto.createHash('sha256').update('diag|' + ADMIN_CODE).digest('hex');
const sessionToken = () => crypto.createHmac('sha256', SECRET).update('admin').digest('hex');

// ---- база данных: три таблицы (заказы, ответы, оценки)
const db = new DatabaseSync(DB_FILE);
db.exec(`
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL, report_token TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL, consent_at TEXT, started_at TEXT, submitted_at TEXT, reviewed_at TEXT, published_at TEXT,
  adult_note TEXT DEFAULT '', conditions TEXT DEFAULT '', expert_summary TEXT DEFAULT '', recommendations TEXT DEFAULT '',
  tool_version TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS answers(
  order_id INTEGER NOT NULL, item_id TEXT NOT NULL, answer_json TEXT NOT NULL, time_sec INTEGER DEFAULT 0, updated_at TEXT NOT NULL,
  PRIMARY KEY(order_id,item_id));
CREATE TABLE IF NOT EXISTS reviews(
  order_id INTEGER NOT NULL, item_id TEXT NOT NULL, score REAL NOT NULL, max REAL NOT NULL, help_code TEXT NOT NULL,
  source TEXT NOT NULL, levels_json TEXT, error_type TEXT DEFAULT '', comment TEXT DEFAULT '', updated_at TEXT NOT NULL,
  PRIMARY KEY(order_id,item_id));
`);
for (const [col, def] of [['goal', "TEXT NOT NULL DEFAULT 'gaps'"], ['schools', "TEXT NOT NULL DEFAULT '[]'"]]) {
  if (!db.prepare('PRAGMA table_info(orders)').all().some(c => c.name === col)) db.exec(`ALTER TABLE orders ADD COLUMN ${col} ${def}`);
}
const now = () => new Date().toISOString();
const tok = () => crypto.randomBytes(12).toString('base64url');

// ---- вспомогательное
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };
const send = (res, code, body, type = 'application/json; charset=utf-8', extra = {}) => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex', ...extra });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};
const readBody = req => new Promise((ok, no) => {
  let s = ''; req.on('data', c => { s += c; if (s.length > 6500000) { no(new Error('too big')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(new Error('bad json')); } });
});
const isAdmin = req => (req.headers.cookie || '').split(/;\s*/).includes('da=' + sessionToken());
const orderByToken = t => db.prepare('SELECT * FROM orders WHERE token=?').get(t);
const orderByReport = t => db.prepare('SELECT * FROM orders WHERE report_token=?').get(t);

function childItem(i) {
  const kind = inputKind(i);
  const v = { id: i.id, tier: i.tier, module: i.module || null, area: i.area, format: i.format, kind, instruction: kind === 'order' ? i.instruction.replace(/\s*Запиши номера\./, '') : i.instruction, stem: i.stem, minutes: i.minutes };
  if (i.options) v.options = i.options;
  v.ui = i.ui || null;
  if (i.tray) v.tray = i.tray;
  if (i.sentence) v.sentence = i.sentence;
  if (i.hint) v.hint = i.hint;
  if (kind === 'fill') {
    v.parts = partsOf(i);
    const keys = i.key;
    if (i.ui === 'classify') v.choices = [...new Set(keys)];      // категории для перетаскивания
    else v.maxlen = Math.max(...keys.map(k => k.length));
  }
  if (kind === 'fields') v.parts = partsOf(i);
  if (kind === 'order') v.statements = statementsOf(i);
  return v;
}
const childItems = o => bank.items.filter(i => i.module !== 'admission' || o.goal === 'admission').map(childItem);

// пересчёт автоматических оценок (не трогает оценки, выставленные экспертом вручную)
function autoGrade(orderId) {
  const ans = Object.fromEntries(db.prepare('SELECT * FROM answers WHERE order_id=?').all(orderId).map(a => [a.item_id, JSON.parse(a.answer_json)]));
  const up = db.prepare(`INSERT INTO reviews(order_id,item_id,score,max,help_code,source,updated_at) VALUES(?,?,?,?,?,'auto',?)
    ON CONFLICT(order_id,item_id) DO UPDATE SET score=excluded.score,max=excluded.max,help_code=excluded.help_code,updated_at=excluded.updated_at WHERE reviews.source='auto'`);
  for (const i of bank.items) {
    if (i.autoCheck) {
      const a = ans[i.id], r = autoScore(i, a);
      up.run(orderId, i.id, r.score, r.max, a?.skip ? '?' : (a ? 'С' : '?'), now());
    } else if (!db.prepare('SELECT 1 FROM reviews WHERE order_id=? AND item_id=?').get(orderId, i.id)) {
      // открытые: ждут оценки эксперта; пока код «?» (не проверено)
      db.prepare(`INSERT INTO reviews(order_id,item_id,score,max,help_code,source,updated_at) VALUES(?,?,?,?,?,'pending',?)`)
        .run(orderId, i.id, 0, maxOf(i), ans[i.id]?.skip ? '?' : (ans[i.id] ? '?' : '?'), now());
    }
  }
}

// ---- маршруты API
async function api(req, res, url) {
  const p = url.pathname, m = req.method;
  let g;
  // --- ребёнок и родитель (по токену ссылки)
  if ((g = p.match(/^\/api\/c\/([\w-]+)$/)) && m === 'GET') {
    const o = orderByToken(g[1]); if (!o) return send(res, 404, { error: 'Ссылка не найдена' });
    const answers = Object.fromEntries(db.prepare('SELECT item_id,answer_json FROM answers WHERE order_id=?').all(o.id).map(a => [a.item_id, JSON.parse(a.answer_json)]));
    return send(res, 200, {
      status: o.status, consent: !!o.consent_at, answers, items: childItems(o), goal: o.goal, text: bank.text.body,
      disclaimer: bank.disclaimer, areas: bank.spec.map(s => ({ area: s.area, name: s.name })),
    });
  }
  if ((g = p.match(/^\/api\/c\/([\w-]+)\/consent$/)) && m === 'POST') {
    const o = orderByToken(g[1]); if (!o) return send(res, 404, { error: 'Ссылка не найдена' });
    const b = await readBody(req);
    if (!b.agree) return send(res, 400, { error: 'Нужно отметить согласие' });
    db.prepare(`UPDATE orders SET consent_at=?, status=CASE WHEN status='new' THEN 'consented' ELSE status END, adult_note=?, conditions=? WHERE id=?`)
      .run(now(), String(b.note || '').slice(0, 1000), String(b.conditions || '').slice(0, 1000), o.id);
    return send(res, 200, { ok: true });
  }
  if ((g = p.match(/^\/api\/c\/([\w-]+)\/answer$/)) && m === 'POST') {
    const o = orderByToken(g[1]); if (!o) return send(res, 404, { error: 'Ссылка не найдена' });
    if (!o.consent_at) return send(res, 403, { error: 'Нет согласия родителя' });
    if (['submitted', 'reviewed', 'report_ready'].includes(o.status)) return send(res, 409, { error: 'Работа уже отправлена' });
    const b = await readBody(req);
    if (!itemById[b.itemId]) return send(res, 400, { error: 'Нет такого задания' });
    const item = itemById[b.itemId];
    let v = b.v;
    if (v && typeof v === 'object' && !Array.isArray(v) && ('ink' in v || 'audio' in v || 'text' in v) && !item.autoCheck) {
      // письменные задания: текст, рисунок с доски (png) и голосовая запись (webm/ogg/mp4) — только по проверенным типам и размерам
      const okImg = x => typeof x === 'string' && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 1500000;
      const okAud = x => typeof x === 'string' && /^data:audio\/(webm|ogg|mp4|mpeg|x-m4a|aac)(;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 4500000;
      v = { text: String(v.text || '').slice(0, 4000) };
      if (b.v.ink) { if (!okImg(b.v.ink)) return send(res, 400, { error: 'Рисунок не принят' }); v.ink = b.v.ink; }
      if (b.v.audio) { if (!okAud(b.v.audio)) return send(res, 400, { error: 'Запись не принята' }); v.audio = b.v.audio; v.audioSecs = Math.min(Number(b.v.audioSecs) || 0, 300); }
    } else if (v && typeof v === 'object' && !Array.isArray(v) && ('ink' in v || 'audio' in v)) return send(res, 400, { error: 'Для этого задания нужен обычный ответ' });
    const ans = b.skip ? { skip: true } : { v };
    const prev = db.prepare('SELECT time_sec FROM answers WHERE order_id=? AND item_id=?').get(o.id, b.itemId);
    db.prepare(`INSERT INTO answers(order_id,item_id,answer_json,time_sec,updated_at) VALUES(?,?,?,?,?)
      ON CONFLICT(order_id,item_id) DO UPDATE SET answer_json=excluded.answer_json,time_sec=answers.time_sec+excluded.time_sec,updated_at=excluded.updated_at`)
      .run(o.id, b.itemId, JSON.stringify(ans), Math.min(Number(b.timeSec) || 0, 3600), now());
    db.prepare(`UPDATE orders SET status='in_progress', started_at=COALESCE(started_at,?) WHERE id=? AND status IN ('new','consented','in_progress')`).run(now(), o.id);
    return send(res, 200, { ok: true });
  }
  if ((g = p.match(/^\/api\/c\/([\w-]+)\/submit$/)) && m === 'POST') {
    const o = orderByToken(g[1]); if (!o) return send(res, 404, { error: 'Ссылка не найдена' });
    if (!['in_progress', 'consented'].includes(o.status)) return send(res, 409, { error: 'Нельзя отправить в этом состоянии' });
    autoGrade(o.id);
    db.prepare(`UPDATE orders SET status='report_ready', submitted_at=?, published_at=? WHERE id=?`).run(now(), now(), o.id);
    return send(res, 200, { ok: true });
  }
  // --- публичный отчёт по отдельной ссылке
  if ((g = p.match(/^\/api\/r\/([\w-]+)$/)) && m === 'GET') {
    const o = orderByReport(g[1]); if (!o || o.status !== 'report_ready') return send(res, 404, { error: 'Отчёт не найден или ещё не готов' });
    const rep = buildReport(bank, recs, registry, o, db.prepare('SELECT * FROM answers WHERE order_id=?').all(o.id), db.prepare('SELECT * FROM reviews WHERE order_id=?').all(o.id));
    return send(res, 200, rep);
  }
  // --- владелец
  if (p === '/api/admin/login' && m === 'POST') {
    const b = await readBody(req);
    if (String(b.code || '').trim() !== ADMIN_CODE) return send(res, 401, { error: 'Неверный код' });
    return send(res, 200, { ok: true }, 'application/json; charset=utf-8', { 'Set-Cookie': `da=${sessionToken()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000` });
  }
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return send(res, 401, { error: 'Нужен вход' });
    if (p === '/api/admin/orders' && m === 'GET') {
      const rows = db.prepare('SELECT id,token,report_token,label,goal,schools,status,created_at,consent_at,submitted_at,reviewed_at,published_at FROM orders ORDER BY id DESC').all();
      const pend = db.prepare(`SELECT r.order_id AS id, COUNT(*) AS n FROM reviews r JOIN answers a ON a.order_id=r.order_id AND a.item_id=r.item_id WHERE r.source='pending' AND a.answer_json NOT LIKE '%"skip"%' GROUP BY r.order_id`).all();
      const pm = Object.fromEntries(pend.map(x => [x.id, x.n])); rows.forEach(r => r.ext_pending = pm[r.id] || 0);
      return send(res, 200, { orders: rows, schools: registry.schools.map(x => ({ id: x.id, name: x.name, level: x.level })) });
    }
    if (p === '/api/admin/orders' && m === 'POST') {
      const b = await readBody(req);
      const goal = b.goal === 'admission' ? 'admission' : 'gaps';
      const ids = new Set(registry.schools.map(x => x.id));
      const schools = goal === 'admission' ? (Array.isArray(b.schools) ? b.schools.filter(x => ids.has(x)).slice(0, 3) : []) : [];
      const r = db.prepare('INSERT INTO orders(token,report_token,label,created_at,tool_version,goal,schools) VALUES(?,?,?,?,?,?,?)')
        .run(tok(), tok(), String(b.label || '').slice(0, 60), now(), bank.code + ' v' + bank.version, goal, JSON.stringify(schools));
      return send(res, 200, { id: Number(r.lastInsertRowid) });
    }
    if ((g = p.match(/^\/api\/admin\/orders\/(\d+)$/)) && m === 'GET') {
      const o = db.prepare('SELECT * FROM orders WHERE id=?').get(g[1]); if (!o) return send(res, 404, { error: 'Нет заказа' });
      const answers = Object.fromEntries(db.prepare('SELECT * FROM answers WHERE order_id=?').all(o.id).map(a => [a.item_id, { ...JSON.parse(a.answer_json), timeSec: a.time_sec }]));
      const reviews = Object.fromEntries(db.prepare('SELECT * FROM reviews WHERE order_id=?').all(o.id).map(r => [r.item_id, r]));
      return send(res, 200, { order: o, answers, reviews, items: bank.items, spec: bank.spec, helpCodes: bank.helpCodes, text: bank.text.body });
    }
    if ((g = p.match(/^\/api\/admin\/orders\/(\d+)\/review$/)) && m === 'POST') {
      const o = db.prepare('SELECT * FROM orders WHERE id=?').get(g[1]); if (!o) return send(res, 404, { error: 'Нет заказа' });
      const b = await readBody(req), item = itemById[b.itemId];
      if (!item) return send(res, 400, { error: 'Нет такого задания' });
      if (!Object.keys(bank.helpCodes).includes(b.helpCode)) return send(res, 400, { error: 'Неверный код помощи' });
      let r;
      if (item.autoCheck && b.score != null) r = { score: Math.max(0, Math.min(Number(b.score), maxOf(item))), max: maxOf(item) };
      else if (item.autoCheck) { const a = db.prepare('SELECT answer_json FROM answers WHERE order_id=? AND item_id=?').get(o.id, item.id); r = autoScore(item, a ? JSON.parse(a.answer_json) : null); }
      else r = rubricScore(item, b.levels);
      db.prepare(`INSERT INTO reviews(order_id,item_id,score,max,help_code,source,levels_json,error_type,comment,updated_at) VALUES(?,?,?,?,?,'expert',?,?,?,?)
        ON CONFLICT(order_id,item_id) DO UPDATE SET score=excluded.score,max=excluded.max,help_code=excluded.help_code,source='expert',levels_json=excluded.levels_json,error_type=excluded.error_type,comment=excluded.comment,updated_at=excluded.updated_at`)
        .run(o.id, item.id, r.score, r.max, b.helpCode, JSON.stringify(b.levels || null), String(b.errorType || '').slice(0, 200), String(b.comment || '').slice(0, 1000), now());
      return send(res, 200, { ok: true, score: r.score, max: r.max });
    }
    if ((g = p.match(/^\/api\/admin\/orders\/(\d+)\/finalize$/)) && m === 'POST') {
      const b = await readBody(req);
      db.prepare(`UPDATE orders SET expert_summary=?, recommendations=?, reviewed_at=?, status=CASE WHEN ?=1 THEN 'report_ready' WHEN status='report_ready' THEN 'report_ready' ELSE 'reviewed' END, published_at=CASE WHEN ?=1 THEN ? ELSE published_at END WHERE id=?`)
        .run(String(b.summary || '').slice(0, 4000), String(b.recommendations || '').slice(0, 4000), now(), b.publish ? 1 : 0, b.publish ? 1 : 0, now(), g[1]);
      return send(res, 200, { ok: true });
    }
    if ((g = p.match(/^\/api\/admin\/orders\/(\d+)$/)) && m === 'DELETE') {
      db.prepare('DELETE FROM reviews WHERE order_id=?').run(g[1]); db.prepare('DELETE FROM answers WHERE order_id=?').run(g[1]); db.prepare('DELETE FROM orders WHERE id=?').run(g[1]);
      return send(res, 200, { ok: true });
    }
  }
  return send(res, 404, { error: 'Нет такого адреса' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const pages = { '/': 'index.html', '/admin': 'admin.html' };
    let file = pages[url.pathname];
    if (/^\/d\/[\w-]+$/.test(url.pathname)) file = 'child.html';
    if (/^\/r\/[\w-]+$/.test(url.pathname)) file = 'report.html';
    if (!file && /^\/[\w.-]+\.(js|css|svg)$/.test(url.pathname)) file = url.pathname.slice(1);
    if (!file) return send(res, 404, 'Страница не найдена', 'text/plain; charset=utf-8');
    const fp = path.join(ROOT, 'public', file);
    return send(res, 200, fs.readFileSync(fp), MIME[path.extname(fp)] || 'application/octet-stream');
  } catch (e) {
    return send(res, 400, { error: e.message });
  }
});
server.listen(PORT, () => {
  console.log(`SLOVO · Диагностика: http://localhost:${PORT}/admin`);
  console.log(`Код входа владельца: ${ADMIN_CODE}`);
});
export { server, db };

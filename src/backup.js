// Резервное копирование и восстановление.
// Правило проекта: копия считается рабочей только после успешного восстановления.
// Поэтому каждая копия содержит манифест с количеством строк, а восстановление
// проверяет целостность и сверяет количество строк до и после.

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getDb, openDb } from './db.js';
import { badRequest, notFound } from './util.js';

// Порядок важен: сначала родительские таблицы, потом зависимые.
export const TABLES = [
  'teachers',
  'students',
  'skills',
  'topics',
  'materials',
  'material_versions',
  'learning_routes',
  'route_steps',
  'diagnostics',
  'lessons',
  'lesson_changes',
  'reminders',
  'assignments',
  'assignment_questions',
  'submissions',
  'submission_answers',
  'boards',
  'student_accounts',
  'student_invites',
  'student_sessions',
  'assistant_messages',
  'activity_log',
  // Учебный контур и учёт: раньше в копию не попадали.
  'topic_edges',
  'topic_skills',
  'skill_edges',
  'material_links',
  'student_skill_state',
  'practice_attempts',
  'lesson_plans',
  'diagnosis_notes',
  'payments',
  'lesson_notes',
  'review_items',
  'parent_reports',
  'tasks',
  'absences',
  'subscriptions',
  'lesson_templates',
];

// Служебные таблицы, которые не переносим: миграции восстанавливаются кодом.
const SKIP = new Set(['schema_migrations']);

/** Имя копии — только безопасные символы: никаких путей и «..». */
export function safeBackupName(name) {
  const value = String(name ?? '');
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(value) || value.includes('..')) {
    throw badRequest('Некорректное имя копии');
  }
  return value;
}

export function backupDir() {
  const dir = process.env.SLOVO_DB ? resolve(dirname(process.env.SLOVO_DB), 'backups') : resolve(process.cwd(), 'data', 'backups');
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function dbPath() {
  return process.env.SLOVO_DB || resolve(process.cwd(), 'data', 'slovo.db');
}

function stamp() {
  // Миллисекунды нужны, чтобы две копии в одну секунду не получили одинаковое имя.
  return new Date().toISOString().replaceAll(':', '-').replace(/[.Z]/g, '');
}

function uniqueName(dir, base) {
  let name = base;
  let n = 1;
  while (existsSync(join(dir, `${name}.db`)) || existsSync(join(dir, `${name}.manifest.json`))) {
    n += 1;
    name = `${base}-${n}`;
  }
  return name;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function tableCounts(db) {
  const counts = {};
  for (const table of TABLES) {
    try {
      counts[table] = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    } catch {
      counts[table] = null; // таблицы может не быть в старой копии
    }
  }
  return counts;
}

function readAllRows(db) {
  const dump = {};
  for (const table of TABLES) {
    try {
      dump[table] = db.prepare(`SELECT * FROM ${table}`).all();
    } catch {
      dump[table] = [];
    }
  }
  return dump;
}

/** Полная выгрузка в переносимом виде: все таблицы, без служебных. */
export function exportFull() {
  const db = getDb();
  return {
    format: 'slovo-export',
    version: 2,
    exportedAt: new Date().toISOString(),
    tables: readAllRows(db),
    counts: tableCounts(db),
  };
}

/** Создаёт копию: снимок базы, полный JSON и манифест с хешем. */
export function createBackup({ note = '' } = {}) {
  const db = getDb();
  const dir = backupDir();
  const name = uniqueName(dir, `slovo-${stamp()}`);
  const dbFile = join(dir, `${name}.db`);
  const jsonFile = join(dir, `${name}.json`);
  const manifestFile = join(dir, `${name}.manifest.json`);

  // VACUUM INTO делает целостный снимок даже при открытом WAL.
  db.exec(`VACUUM INTO '${dbFile.replaceAll("'", "''")}'`);

  const counts = tableCounts(db);
  const dump = exportFull();
  writeFileSync(jsonFile, JSON.stringify(dump, null, 2), 'utf8');

  const manifest = {
    format: 'slovo-backup',
    version: 2,
    name,
    createdAt: new Date().toISOString(),
    note: String(note).slice(0, 200),
    dbFile: basename(dbFile),
    jsonFile: basename(jsonFile),
    dbBytes: statSync(dbFile).size,
    dbSha256: sha256(dbFile),
    counts,
    totalRows: Object.values(counts).reduce((sum, n) => sum + (n || 0), 0),
    verified: false,
    verifiedAt: null,
    verifyDetail: null,
  };
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf8');
  pruneOld();
  return manifest;
}

/** Проверяет копию: целостность SQLite и совпадение количества строк с манифестом. */
export function verifyBackup(name) {
  name = safeBackupName(name);
  const dir = backupDir();
  const manifestPath = join(dir, `${name}.manifest.json`);
  if (!existsSync(manifestPath)) throw notFound('Копия не найдена');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const dbFile = join(dir, manifest.dbFile);

  const problems = [];
  if (!existsSync(dbFile)) problems.push('нет файла базы в копии');
  else {
    if (sha256(dbFile) !== manifest.dbSha256) problems.push('хеш файла не совпадает с манифестом');
    let probe;
    try {
      probe = new DatabaseSync(dbFile, { readOnly: true });
      const integrity = probe.prepare('PRAGMA integrity_check').get();
      if (integrity?.integrity_check !== 'ok') problems.push('SQLite сообщает о повреждении');
      const counts = tableCounts(probe);
      for (const [table, expected] of Object.entries(manifest.counts || {})) {
        if (expected === null) continue;
        if (counts[table] === null) problems.push(`в копии нет таблицы ${table}`);
        else if (counts[table] !== expected) {
          problems.push(`${table}: ожидалось ${expected}, в копии ${counts[table]}`);
        }
      }
      const fk = probe.prepare('PRAGMA foreign_key_check').all();
      if (fk.length) problems.push(`нарушены ссылки между таблицами: ${fk.length}`);
      probe.close();
    } catch (e) {
      problems.push(`не удалось открыть копию: ${e.message}`);
      try { probe?.close(); } catch { /* уже закрыта */ }
    }
  }

  const ok = problems.length === 0;
  manifest.verified = ok;
  manifest.verifiedAt = new Date().toISOString();
  manifest.verifyDetail = ok ? 'целостность и количество строк совпадают' : problems.join('; ');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  return { ok, problems, manifest };
}

export function listBackups() {
  const dir = backupDir();
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.manifest.json'))
    .map((f) => {
      try {
        const m = JSON.parse(readFileSync(join(dir, f), 'utf8'));
        const dbExists = existsSync(join(dir, m.dbFile));
        return {
          name: m.name,
          createdAt: m.createdAt,
          note: m.note,
          totalRows: m.totalRows,
          dbBytes: m.dbBytes,
          verified: Boolean(m.verified),
          verifiedAt: m.verifiedAt,
          verifyDetail: m.verifyDetail,
          available: dbExists,
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Сколько строк в текущей базе — нужно для отчёта о восстановлении. */
export function currentCounts() {
  return tableCounts(getDb());
}

/**
 * Восстанавливает данные из JSON-выгрузки внутрь работающей базы.
 * Одна транзакция: либо все данные заменены, либо ничего не изменилось.
 */
export function restoreFromJson(payload, { requireVerified = false } = {}) {
  const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
  if (!data || data.format !== 'slovo-export' || !data.tables) {
    throw badRequest('Это не выгрузка «Слово»: нет обязательных полей');
  }

  const db = getDb();
  const before = tableCounts(db);

  // Предохранительная копия перед заменой данных.
  const safety = createBackup({ note: 'перед восстановлением' });

  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.exec('BEGIN IMMEDIATE');
    for (const table of [...TABLES].reverse()) {
      try { db.exec(`DELETE FROM ${table}`); } catch { /* таблицы может не быть */ }
    }
    for (const table of TABLES) {
      const rows = data.tables[table];
      if (!Array.isArray(rows) || !rows.length) continue;
      const columns = Object.keys(rows[0]);
      const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
      const stmt = db.prepare(sql);
      for (const row of rows) stmt.run(...columns.map((c) => (row[c] === undefined ? null : row[c])));
    }
    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* транзакция уже закрыта */ }
    db.exec('PRAGMA foreign_keys = ON');
    throw badRequest(`Восстановление отменено, данные не изменены: ${e.message}`);
  }
  db.exec('PRAGMA foreign_keys = ON');

  const fk = db.prepare('PRAGMA foreign_key_check').all();
  const after = tableCounts(db);
  const mismatches = [];
  for (const [table, rows] of Object.entries(data.tables)) {
    if (SKIP.has(table)) continue;
    const expected = Array.isArray(rows) ? rows.length : 0;
    if ((after[table] ?? 0) !== expected) mismatches.push(`${table}: ожидалось ${expected}, стало ${after[table] ?? 0}`);
  }

  return {
    ok: fk.length === 0 && mismatches.length === 0,
    restoredFrom: data.exportedAt || null,
    safetyBackup: safety.name,
    before,
    after,
    mismatches,
    brokenLinks: fk.length,
    requireVerified,
  };
}

/** Восстановление из файла копии по имени (берёт JSON рядом с .db). */
export function restoreFromBackup(name, opts = {}) {
  name = safeBackupName(name);
  const dir = backupDir();
  const manifestPath = join(dir, `${name}.manifest.json`);
  if (!existsSync(manifestPath)) throw notFound('Копия не найдена');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const jsonFile = join(dir, manifest.jsonFile);
  if (!existsSync(jsonFile)) throw notFound('В копии нет файла данных (JSON)');

  if (opts.verifyFirst !== false) {
    const check = verifyBackup(name);
    if (!check.ok) throw badRequest(`Копия не прошла проверку: ${check.problems.join('; ')}`);
  }

  const payload = readFileSync(jsonFile, 'utf8');
  return { ...restoreFromJson(payload), backupName: name };
}

/** Тест восстановления на отдельной базе: копия не трогает рабочие данные. */
export function restoreTest(name) {
  name = safeBackupName(name);
  const dir = backupDir();
  const manifestPath = join(dir, `${name}.manifest.json`);
  if (!existsSync(manifestPath)) throw notFound('Копия не найдена');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const dbFile = join(dir, manifest.dbFile);
  if (!existsSync(dbFile)) throw notFound('В копии нет файла базы');

  const probeFile = join(dir, `_restore-test-${stamp()}.db`);
  copyFileSync(dbFile, probeFile);
  const result = { name, probeFile: basename(probeFile), ok: false, problems: [] };
  let probe;
  try {
    probe = new DatabaseSync(probeFile);
    probe.exec('PRAGMA foreign_keys = ON');
    const integrity = probe.prepare('PRAGMA integrity_check').get();
    if (integrity?.integrity_check !== 'ok') result.problems.push('SQLite сообщает о повреждении');

    const counts = tableCounts(probe);
    for (const [table, expected] of Object.entries(manifest.counts || {})) {
      if (expected === null) continue;
      if ((counts[table] ?? 0) !== expected) {
        result.problems.push(`${table}: ожидалось ${expected}, в копии ${counts[table] ?? 0}`);
      }
    }
    const fk = probe.prepare('PRAGMA foreign_key_check').all();
    if (fk.length) result.problems.push(`нарушены ссылки: ${fk.length}`);
    result.counts = counts;
    result.totalRows = Object.values(counts).reduce((s, n) => s + (n || 0), 0);
    result.ok = result.problems.length === 0;
  } catch (e) {
    result.problems.push(e.message);
  } finally {
    try { probe?.close(); } catch { /* уже закрыта */ }
  }
  try { unlinkSync(probeFile); } catch { /* файл мог остаться заблокированным */ }
  result.probeRemoved = !existsSync(probeFile);
  return result;
}

function pruneOld(keep = 20) {
  const dir = backupDir();
  const dbs = readdirSync(dir).filter((f) => f.endsWith('.db') && !f.startsWith('_')).sort().reverse();
  for (const old of dbs.slice(keep)) {
    const name = old.replace(/\.db$/, '');
    for (const ext of ['.db', '.json', '.manifest.json']) {
      try { unlinkSync(join(dir, name + ext)); } catch { /* пары может не быть */ }
    }
  }
}

export function backupFile(name, ext) {
  name = safeBackupName(name);
  const dir = backupDir();
  const file = join(dir, `${name}${ext}`);
  if (!existsSync(file)) throw notFound('Файл копии не найден');
  return file;
}

export { openDb };

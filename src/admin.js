// Администрирование: техническая сводка для владельца платформы (только чтение).
import { statSync, readFileSync, readdirSync, statfsSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { getDb } from './db.js';
import { hasCode } from './auth.js';
import { dbPath, listBackups } from './backup.js';
import { materialsDoc } from './base.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STARTED = Date.now();

function count(table) {
  try { return getDb().prepare(`SELECT COUNT(*) n FROM ${table}`).get().n; } catch { return null; }
}
function gitInfo() {
  try {
    const run = (a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return { commit: run(['rev-parse', '--short', 'HEAD']), message: run(['log', '-1', '--format=%s']), date: run(['log', '-1', '--format=%cI']) };
  } catch { return null; }
}
function contentFiles(dir) {
  try { return readdirSync(resolve(ROOT, dir)).filter((f) => f.endsWith('.json')).length; } catch { return 0; }
}

export function adminOverview() {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  let dbSize = null; try { dbSize = statSync(dbPath()).size; } catch { /* нет файла */ }
  let disk = null;
  try { const s = statfsSync(ROOT); disk = { freeBytes: Number(s.bavail) * Number(s.bsize), totalBytes: Number(s.blocks) * Number(s.bsize) }; } catch { /* не поддерживается */ }
  const grades = [];
  for (let g = 1; g <= 11; g += 1) {
    const m = materialsDoc(g);
    const topics = Array.isArray(m?.topics) ? m.topics : [];
    grades.push({
      grade: g,
      topics: topics.length,
      rules: topics.reduce((s, t) => s + (t.rules || []).length, 0),
      exercises: topics.reduce((s, t) => s + (t.exercises || []).length, 0),
      olympiad: Array.isArray(m?.olympiad) ? m.olympiad.length : (m?.olympiad && Array.isArray(m.olympiad.tasks) ? m.olympiad.tasks.length : 0),
    });
  }
  const backups = (() => { try { return listBackups(); } catch { return []; } })();
  const last = backups[0] || null;
  return {
    app: { name: pkg.name, version: pkg.version, node: process.version, platform: process.platform, uptimeSec: Math.round((Date.now() - STARTED) / 1000), git: gitInfo() },
    db: { sizeBytes: dbSize, rows: { students: count('students'), lessons: count('lessons'), materials: count('materials'), assignments: count('assignments'), boards: count('boards') } },
    disk,
    content: { grades, sourceMaps: contentFiles('content/curriculum/source-maps'), sourceFiles: (() => { try { return readdirSync(resolve(ROOT, 'content/materials')).filter((f) => f.startsWith('source-') && f.endsWith('.json')).length; } catch { return 0; } })(), examsFiles: contentFiles('content/exams') },
    backups: { total: backups.length, verified: backups.filter((b) => b.verified).length, last: last ? { name: last.name, createdAt: last.createdAt || last.created_at || null, verified: !!last.verified } : null },
    access: { codeSet: hasCode(), envCode: Boolean(process.env.SLOVO_ACCESS_CODE), hosting: process.env.CODESPACES ? 'GitHub Codespaces' : process.env.RENDER ? 'Render' : 'компьютер' },
  };
}

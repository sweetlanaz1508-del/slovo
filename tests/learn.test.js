import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.SLOVO_DB = join(mkdtempSync(join(tmpdir(), 'slovo-ln-')), 't.db');
const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const { pickStyle, recordStyleOutcome } = await import('../src/learn.js');
before(() => { openDb(); repo.ensureTeacher?.(); const t = new Date().toISOString();
  getDb().prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES ('s1', (SELECT id FROM teachers LIMIT 1), 'x', 6, ?, ?)").run(t, t); });
test('выбор стиля и запись результата', () => {
  const a = pickStyle('s1', 'unclassified'); assert.equal(a.context, '5-6:unclassified');
  for (let i = 0; i < 40; i++) { const p = pickStyle('s1', 'unclassified'); recordStyleOutcome(p.context, p.style, p.style === 'steps'); }
  const rows = getDb().prepare('SELECT style, trials, wins FROM style_stats').all();
  assert.equal(rows.reduce((n, r) => n + r.trials, 0), 40);
  assert.equal(pickStyle('s1', 'unclassified').style, 'steps'); // после накопления данных выигрывает лучший
});
test('мусор не принимается', () => { assert.throws(() => recordStyleOutcome('x', 'rule', true)); assert.throws(() => recordStyleOutcome('5-6:a', 'zzz', true)); });

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.SLOVO_DB = join(mkdtempSync(join(tmpdir(), 'slovo-al-')), 't.db');
const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const fam = await import('../src/family.js');
const { teacherReply, commText } = await import('../src/teacher.js');

function setup() {
  openDb(); repo.ensureTeacher?.();
  const db = getDb(); const t = new Date().toISOString();
  db.prepare("INSERT INTO parents (id,contact,pass_hash,salt,created_at) VALUES ('p1','a@b.c','x','y',?)").run(t);
  db.prepare("INSERT INTO parents (id,contact,pass_hash,salt,created_at) VALUES ('p2','d@e.f','x','y',?)").run(t);
  const mk = (sid, pid) => { db.prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES (?, (SELECT id FROM teachers LIMIT 1), ?, 5, ?, ?)").run(sid, sid, t, t); db.prepare("INSERT INTO family_children (student_id,parent_id,alias,character,created_at) VALUES (?,?,?,?,?)").run(sid, pid, sid, 'nastavnik', t); };
  mk('s1', 'p1'); mk('s2', 'p2');
}

test('сигнал создаётся без текста ребёнка и не дублируется', async () => {
  setup();
  await teacherReply('s1', { text: 'я не хочу жить' });
  await teacherReply('s1', { text: 'я не хочу жить' });
  const a = fam.listAlerts('s1');
  assert.equal(a.length, 1); assert.equal(a[0].kind, 'distress');
  assert.ok(!JSON.stringify(a).includes('жить'));
  assert.equal(fam.listAlerts('s2').length, 0);
});
test('чужой родитель не может отметить сигнал и менять настройки', () => {
  assert.throws(() => fam.markAlertsSeen('p2', 's1'));
  assert.throws(() => fam.setCommSettings('p2', 's1', { tone: 'calm' }));
  fam.markAlertsSeen('p1', 's1'); assert.equal(fam.listAlerts('s1')[0].seen, true);
});
test('настройки общения: проверка значений и влияние на промпт', async () => {
  assert.throws(() => fam.setCommSettings('p1', 's1', { tone: 'rude' }));
  fam.setCommSettings('p1', 's1', { tone: 'calm', length: 'short' });
  assert.deepEqual(fam.getCommSettings('s1'), { tone: 'calm', length: 'short', independence: 'normal' });
  assert.match(commText(fam.getCommSettings('s1')), /спокойно/);
  const r = await teacherReply('s1', { text: 'помоги', task: { text: 'з_мля', topic: 'x' } });
  assert.ok(r.reply.split(/[.?!]/).filter(Boolean).length <= 2);
  assert.ok(!/подсказ|ответ:/i.test(commText({ tone: 'lively', length: 'detailed', independence: 'more' })));
});

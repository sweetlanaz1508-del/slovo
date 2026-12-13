import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-fam-'));
process.env.SLOVO_DB = join(dir, 't.db');
const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const f = await import('../src/family.js');
before(() => { openDb(); repo.ensureTeacher?.(); });
after(() => rmSync(dir, { recursive: true, force: true }));

test('родитель: нужно согласие, пароль и контакт', () => {
  assert.throws(() => f.createParent({ contact: 'нет', password: '12345678', consent: true }));
  assert.throws(() => f.createParent({ contact: 'a@b.ru', password: '123', consent: true }));
  assert.throws(() => f.createParent({ contact: 'a@b.ru', password: '12345678', consent: false }));
  const p = f.createParent({ contact: 'A@B.ru', password: '12345678', consent: true });
  assert.equal(p.contact, 'a@b.ru');
  assert.throws(() => f.createParent({ contact: 'a@b.ru', password: '12345678', consent: true }));
  assert.ok(f.checkParent('a@b.ru', '12345678'));
  assert.equal(f.checkParent('a@b.ru', 'wrong-pass'), null);
});

test('ребёнок: только псевдоним и класс; чужого не видно', () => {
  const p1 = f.createParent({ contact: 'p1@x.ru', password: '12345678', consent: true });
  const p2 = f.createParent({ contact: '+79990001122', password: '12345678', consent: true });
  assert.throws(() => f.addChild(p1.id, { alias: '', grade: 5 }));
  assert.throws(() => f.addChild(p1.id, { alias: 'Лис', grade: 12 }));
  const c = f.addChild(p1.id, { alias: 'Лис', grade: 6, character: 'fox' });
  assert.equal(f.listChildren(p1.id).length, 1);
  assert.equal(f.listChildren(p2.id).length, 0);
  assert.ok(f.ownsChild(p1.id, c.studentId));
  assert.ok(!f.ownsChild(p2.id, c.studentId));
  assert.throws(() => f.requestLesson(p2.id, c.studentId, { topic: 'x' }));
  f.requestLesson(p1.id, c.studentId, { topic: 'пре- и при-', tried: 'два объяснения' });
});

test('подписка: пробный период, ручная оплата, истечение', () => {
  const p = f.createParent({ contact: 'p3@x.ru', password: '12345678', consent: true });
  assert.equal(f.subscriptionState(p.id).state, 'none');
  const s = f.startSubscription(p.id, { days: 7 });
  assert.equal(f.subscriptionState(p.id).state, 'trial');
  f.markPaid(s.id, { days: 30, note: 'перевод' });
  assert.equal(f.subscriptionState(p.id).state, 'active');
  getDb().prepare('UPDATE family_subscriptions SET period_end = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), s.id);
  assert.equal(f.subscriptionState(p.id).state, 'expired');
});

test('память и протокол: гипотеза/факт, отзыв, срок хранения, удаление', () => {
  const p = f.createParent({ contact: 'p4@x.ru', password: '12345678', consent: true });
  const c = f.addChild(p.id, { alias: 'Кот', grade: 7 });
  assert.throws(() => f.remember(c.studentId, { kind: 'диагноз', text: 'x' }));
  const m = f.remember(c.studentId, { kind: 'hypothesis', text: 'путает -тся/-ться', evidence: '3 ошибки' });
  assert.equal(f.activeMemory(c.studentId).length, 1);
  f.revokeMemory(m.id);
  assert.equal(f.activeMemory(c.studentId).length, 0);
  f.logMessage(c.studentId, 'child', 'привет');
  f.logMessage(c.studentId, 'teacher', 'здравствуй');
  assert.equal(f.recentMessages(c.studentId).length, 2);
  getDb().prepare('UPDATE tutor_messages SET created_at = ?').run(new Date(Date.now() - 200 * 86400e3).toISOString());
  assert.equal(f.purgeMessages(90), 2);
  f.logMessage(c.studentId, 'child', 'ещё');
  f.deleteChildData(p.id, c.studentId);
  assert.equal(f.listChildren(p.id).length, 0);
  assert.equal(f.recentMessages(c.studentId).length, 0);
});

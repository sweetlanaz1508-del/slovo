// «Позвать репетитора»: ребёнок просит помощи, репетитор видит сигнал во «Входящих».
// Текст переписки ребёнка с цифровым учителем остаётся у учителя и репетитору не передаётся.
import { getDb } from './db.js';
import { id, now as nowIso } from './util.js';

export function callTutor(studentId, { topic = '' } = {}) {
  const db = getDb();
  const st = db.prepare('SELECT full_name, teacher_id FROM students WHERE id = ?').get(studentId);
  if (!st) return { ok: false };
  const t = String(topic ?? '').trim().slice(0, 120);
  const text = `${st.full_name} просит помощи${t ? ` по теме «${t}»` : ''}`;
  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const dup = db.prepare("SELECT 1 FROM reminders WHERE teacher_id = ? AND kind = 'call' AND text = ? AND done_at IS NULL AND created_at > ?").get(st.teacher_id, text, since);
  if (!dup) db.prepare("INSERT INTO reminders (id, teacher_id, lesson_id, due_at, text, kind, created_at) VALUES (?, ?, NULL, ?, ?, 'call', ?)")
    .run(id('rem'), st.teacher_id, nowIso(), text, nowIso());
  return { ok: true, sent: !dup };
}

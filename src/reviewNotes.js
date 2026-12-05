// Замечания владельца по интерфейсу: что добавить, убрать или исправить на конкретном экране.
import { getDb } from './db.js';
import { id, now, badRequest, notFound } from './util.js';
import { issueStudentSession } from './studentAuth.js';
import { getStudent } from './repo.js';

const AREAS = ['teacher', 'student'];
const KINDS = ['add', 'remove', 'fix', 'question'];
const row = (r) => ({ id: r.id, area: r.area, screen: r.screen, kind: r.kind, text: r.text, status: r.status, createdAt: r.created_at });

export const listNotes = () => getDb().prepare("SELECT * FROM review_notes ORDER BY status = 'done', created_at DESC").all().map(row);
export function createNote(b) {
  const text = String(b.text ?? '').trim().slice(0, 4000);
  if (!text) throw badRequest('Напишите замечание');
  const area = AREAS.includes(b.area) ? b.area : 'teacher';
  const kind = KINDS.includes(b.kind) ? b.kind : 'fix';
  const i = id('rn'); const t = now();
  getDb().prepare('INSERT INTO review_notes (id,area,screen,kind,text,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)').run(i, area, String(b.screen ?? '').slice(0, 200), kind, text, 'open', t, t);
  return row(getDb().prepare('SELECT * FROM review_notes WHERE id=?').get(i));
}
export function updateNote(i, b) {
  if (!getDb().prepare('SELECT 1 FROM review_notes WHERE id=?').get(i)) throw notFound('Замечание не найдено');
  if (b.status && ['open', 'done'].includes(b.status)) getDb().prepare('UPDATE review_notes SET status=?, updated_at=? WHERE id=?').run(b.status, now(), i);
  if (typeof b.text === 'string' && b.text.trim()) getDb().prepare('UPDATE review_notes SET text=?, updated_at=? WHERE id=?').run(b.text.trim().slice(0, 4000), now(), i);
  return row(getDb().prepare('SELECT * FROM review_notes WHERE id=?').get(i));
}
export function deleteNote(i) {
  if (!getDb().prepare('DELETE FROM review_notes WHERE id=?').run(i).changes) throw notFound('Замечание не найдено');
  return { ok: true };
}
// Вход в кабинет выбранного ученика для просмотра владельцем (ставит cookie ученика в этом браузере)
export function previewStudent(studentId, res) {
  // Создавать сессию предпросмотра может только преподаватель, владеющий учеником.
  getStudent(studentId);
  res.setHeader('set-cookie', issueStudentSession(studentId).cookie);
  return { ok: true };
}

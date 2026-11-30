import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/slovo.db');
const del = db.prepare("DELETE FROM assistant_messages WHERE content LIKE '%Смоук%'").run();
console.log('удалено сообщений помощника:', del.changes);
const count = (table) => db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get().c;
console.log(
  'students:', count('students'),
  'lessons:', count('lessons'),
  'routes:', count('learning_routes'),
  'materials:', count('materials'),
  'diagnostics:', count('diagnostics'),
  'messages:', count('assistant_messages'),
);

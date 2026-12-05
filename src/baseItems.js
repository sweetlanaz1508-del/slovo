// Материалы, которые владелец загружает вручную: правила, упражнения, диктанты, тексты.
import { getDb } from './db.js';
import { id, now, badRequest, notFound } from './util.js';

export const PROFILES = { weak: 'слабый', mid: 'средний', strong: 'сильный' };
export const LEVELS = { basic: 'базовая', mid: 'средняя', hard: 'повышенная' };
const KINDS = { rule: 'Правило', exercise: 'Упражнение', dictation: 'Диктант', text: 'Текст' };
const row = (r) => ({ id: r.id, grade: r.grade, topic: r.topic, kind: r.kind, kindName: KINDS[r.kind] || r.kind, title: r.title, instr: r.instr, body: r.body, answers: r.answers, example: r.example, src: r.src, published: !!r.published, profile: r.profile || '', difficulty: r.difficulty || '', createdAt: r.created_at });

function clean(b, partial = false) {
  const o = {};
  const s = (v, max) => String(v ?? '').trim().slice(0, max);
  if (!partial || b.grade != null) { const g = Number(b.grade); if (!(g >= 1 && g <= 11)) throw badRequest('Укажите класс от 1 до 11'); o.grade = g; }
  if (!partial || 'topic' in b) { const t = b.topic === '' || b.topic == null ? null : Number(b.topic); o.topic = Number.isFinite(t) ? t : null; }
  if (!partial || b.kind != null) { if (!KINDS[b.kind]) throw badRequest('Выберите вид материала'); o.kind = b.kind; }
  for (const [k, max] of [['title', 300], ['instr', 2000], ['body', 20000], ['answers', 10000], ['example', 2000], ['src', 500]]) if (!partial || k in b) o[k] = s(b[k], max);
  if (!partial || 'profile' in b) { const p = String(b.profile || ''); if (p && !PROFILES[p]) throw badRequest('Неверный профиль ученика'); o.profile = p; }
  if (!partial || 'difficulty' in b) { const d = String(b.difficulty || ''); if (d && !LEVELS[d]) throw badRequest('Неверная сложность'); o.difficulty = d; }
  if (!partial || 'published' in b) o.published = b.published === false || b.published === 0 ? 0 : 1;
  if (!partial && !o.title && !o.body) throw badRequest('Добавьте название или текст');
  return o;
}

export function listBaseItems({ grade, topic, profile, difficulty } = {}) {
  const w = []; const a = [];
  if (grade) { w.push('grade = ?'); a.push(Number(grade)); }
  if (topic) { w.push('topic = ?'); a.push(Number(topic)); }
  if (profile) { w.push('(profile = ? OR profile = \'\')'); a.push(profile); }
  if (difficulty) { w.push('difficulty = ?'); a.push(difficulty); }
  return getDb().prepare(`SELECT * FROM base_items ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY grade, topic, created_at`).all(...a).map(row);
}
export function createBaseItem(b) {
  const o = clean(b); const t = now();
  const i = id('bi');
  getDb().prepare('INSERT INTO base_items (id,grade,topic,kind,title,instr,body,answers,example,src,published,profile,difficulty,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(i, o.grade, o.topic, o.kind, o.title, o.instr, o.body, o.answers, o.example, o.src, o.published, o.profile, o.difficulty, t, t);
  return row(getDb().prepare('SELECT * FROM base_items WHERE id=?').get(i));
}
// Пакетная вставка: блоки текста, разделённые строкой из трёх дефисов (---) или пустой строкой при mode=lines
export function createBaseItemsBulk(b) {
  const text = String(b.text ?? '').replace(/\r/g, '').trim();
  if (!text) throw badRequest('Вставьте текст');
  const blocks = text.split(/\n\s*---+\s*\n/).map((x) => x.trim()).filter(Boolean).slice(0, 200);
  const out = [];
  for (const blk of blocks) {
    const lines = blk.split('\n');
    const title = lines[0].slice(0, 300);
    out.push(createBaseItem({ ...b, title, body: lines.slice(1).join('\n') }));
  }
  return { created: out.length, items: out };
}
export function updateBaseItem(i, b) {
  const cur = getDb().prepare('SELECT * FROM base_items WHERE id=?').get(i);
  if (!cur) throw notFound('Материал не найден');
  const o = clean(b, true);
  const keys = Object.keys(o);
  if (keys.length) getDb().prepare(`UPDATE base_items SET ${keys.map((k) => k + '=?').join(',')}, updated_at=? WHERE id=?`).run(...keys.map((k) => o[k]), now(), i);
  return row(getDb().prepare('SELECT * FROM base_items WHERE id=?').get(i));
}
export function deleteBaseItem(i) {
  if (!getDb().prepare('DELETE FROM base_items WHERE id=?').run(i).changes) throw notFound('Материал не найден');
  return { ok: true };
}
// Для Учебной базы: то же, что в content/materials, но с пометкой «вручную»
export function manualForGrade(grade, onlyPublished = true) {
  return listBaseItems({ grade }).filter((x) => !onlyPublished || x.published);
}

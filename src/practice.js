import { getDb } from './db.js';
import { badRequest, notFound, id, now } from './util.js';
import { planDoc } from './base.js';
import { recordAttempt } from './intellect.js';
import { teacherId } from './repo.js';

// Практика из учебной базы для ученика: правила и упражнения темы, проверка по ключу на сервере.
// Ключи (ответы) уходят ученику только после его ответа. Попытки пишутся в practice_attempts и двигают освоение умения темы.

const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е');
const clean = (s) => norm(s).replace(/[«»"“”„.,;:!?()…]/g, ' ').replace(/\s+/g, ' ').trim();
const isDraft = (x) => /draft|needs-teacher-check/.test(String(x?.verificationStatus || ''));

export function getShowDrafts() {
  const r = getDb().prepare('SELECT show_drafts AS v FROM teachers WHERE id = ?').get(teacherId());
  return Boolean(r && r.v);
}
export function setShowDrafts(v) {
  getDb().prepare('UPDATE teachers SET show_drafts = ? WHERE id = ?').run(v ? 1 : 0, teacherId());
  return { ok: true, showDrafts: Boolean(v) };
}

// Умение темы: одно на тему, чтобы попытки двигали освоение и статус темы.
export function ensureTopicSkill(topicId) {
  const db = getDb(); const tid = teacherId();
  const t = db.prepare('SELECT id, name FROM topics WHERE id = ? AND teacher_id = ?').get(topicId, tid);
  if (!t) throw notFound('Тема не найдена');
  const linked = db.prepare('SELECT skill_id FROM topic_skills WHERE topic_id = ? LIMIT 1').get(topicId);
  if (linked) return linked.skill_id;
  let sk = db.prepare('SELECT id FROM skills WHERE teacher_id = ? AND name = ?').get(tid, t.name);
  if (!sk) {
    sk = { id: id('skl') };
    db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)').run(sk.id, tid, t.name, 'Тематический план', now());
  }
  db.prepare('INSERT INTO topic_skills (id, teacher_id, topic_id, skill_id, weight, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(id('tps'), tid, topicId, sk.id, now());
  return sk.id;
}

function materialsFor(grade, topicName) {
  const doc = planDoc(grade);
  if (!doc || !Array.isArray(doc.topics)) return null;
  const pt = doc.topics.find((t) => norm(t.title).trim() === norm(topicName).trim());
  if (!pt) return null;
  const mt = (doc.materials?.topics || []).find((x) => x.n === pt.n);
  return mt || { n: pt.n, rules: [], exercises: [] };
}

const splitKey = (k) => String(k).split(/\s\/\s|\sили\s/).map((x) => x.replace(/\s*\(.*$/, '')).map(clean).filter(Boolean);

// Если в ключе есть знаки препинания, сравниваем и их: иначе «Ах как красиво» засчиталось бы за «Ах, как красиво!».
const hasPunct = (k) => /[,;:!?—]/.test(String(k).replace(/\s*\(.*$/, ''));
const strict = (s) => norm(s).replace(/[«»"“”„]/g, '').replace(/\s+[–—-]\s+/g, ' — ').replace(/\s*([,;:!?])\s*/g, '$1 ').replace(/[.…]+\s*$/, '').replace(/\s+/g, ' ').trim();
const strictKeys = (k) => String(k).split(/\s\/\s/).map((x) => x.replace(/\s*\(.*$/, '')).map(strict).filter(Boolean);

// Режим проверки пункта: stress (поставь ударение), auto (короткий ответ), self (развёрнутый: ученик сверяет сам).
export function modeOf(item, key) {
  const k = String(key ?? '').trim();
  if (!k) return 'self';
  if (/^[а-яё]*[А-ЯЁ][а-яё]*$/.test(k) && norm(k) === norm(item).trim()) return 'stress';
  if (k.length <= 30 && !/[:;\n]/.test(k) && !/^образец/i.test(k)) return 'auto';
  return 'self';
}

export function practiceFor(studentId, topicKey) {
  const db = getDb();
  const st = db.prepare('SELECT grade FROM students WHERE id = ?').get(studentId);
  const t = db.prepare('SELECT id, name FROM topics WHERE id = ?').get(topicKey);
  if (!st || !t) throw notFound('Тема не найдена');
  const mt = materialsFor(st.grade, t.name);
  const drafts = getShowDrafts();
  if (!mt) return { rules: [], exercises: [], hiddenDrafts: false };
  let hidden = 0;
  const rules = [];
  for (const r of mt.rules || []) { if (!drafts && isDraft(r)) { hidden += 1; continue; } rules.push({ title: r.title, text: r.text, example: r.example || '', trick: r.trick || '', draft: isDraft(r) }); }
  const exercises = [];
  (mt.exercises || []).forEach((e, ex) => {
    if (!drafts && isDraft(e)) { hidden += 1; return; }
    exercises.push({ ex, kind: e.kind, levelId: e.levelId || 'basic', level: e.level || '', instr: e.instr, draft: isDraft(e),
      items: (e.items || []).map((text, i) => ({ i, text: String(text).split('||')[0], mode: modeOf(text, (e.answers || [])[i]) })) });
  });
  return { rules, exercises, hiddenDrafts: hidden > 0 };
}

function pick(studentId, topicKey, ex, i) {
  const db = getDb();
  const st = db.prepare('SELECT grade FROM students WHERE id = ?').get(studentId);
  const t = db.prepare('SELECT id, name FROM topics WHERE id = ?').get(topicKey);
  if (!st || !t) throw notFound('Тема не найдена');
  const mt = materialsFor(st.grade, t.name);
  const e = mt && (mt.exercises || [])[Number(ex)];
  if (!e || !(Number(i) >= 0) || Number(i) >= (e.items || []).length) throw notFound('Упражнение не найдено');
  if (!getShowDrafts() && isDraft(e)) throw notFound('Упражнение не найдено');
  const item = e.items[Number(i)]; const key = (e.answers || [])[Number(i)] ?? '';
  return { t, item, key, mode: modeOf(item, key) };
}

function record(studentId, t, correct, answer, seconds, note = '') {
  const skillId = ensureTopicSkill(t.id);
  return recordAttempt(studentId, { skillId, topicId: t.id, source: 'practice', correct, answer: String(answer ?? ''), seconds, note });
}

export function checkAnswer(studentId, topicKey, body = {}) {
  const { t, item, key, mode } = pick(studentId, topicKey, body.ex, body.i);
  const answer = String(body.answer ?? '').slice(0, 2000);
  if (!answer.trim()) throw badRequest('Сначала запиши ответ');
  if (mode === 'self') return { mode };
  const ok = mode === 'stress' ? answer.trim() === String(key).trim() : hasPunct(key) ? strictKeys(key).includes(strict(answer)) : splitKey(key).includes(clean(answer));
  if (ok) { record(studentId, t, true, answer, Number(body.seconds) || 0); return { mode, correct: true, key }; }
  record(studentId, t, false, answer, Number(body.seconds) || 0);
  return { mode, correct: false, key };
}

export function verdict(studentId, topicKey, body = {}) {
  const { t, key } = pick(studentId, topicKey, body.ex, body.i);
  const v = ['right', 'wrong', 'partly'].includes(body.verdict) ? body.verdict : null;
  if (!v) throw badRequest('Нужна отметка: верно, неверно или частично');
  const r = record(studentId, t, v === 'right', body.answer, Number(body.seconds) || 0, v === 'partly' ? 'частично' : 'сверил сам');
  return { ok: true, key, state: r.state };
}

// Сверка ответа с ключом без записи попытки (для урока у преподавателя).
export function matchAnswer(key, answer) {
  const a = String(answer ?? '');
  if (!a.trim()) return false;
  return hasPunct(key) ? strictKeys(key).includes(strict(a)) : splitKey(key).includes(clean(a));
}

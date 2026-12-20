import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.SLOVO_DB = join(mkdtempSync(join(tmpdir(), 'slovo-ail-')), 't.db');
const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const { designLessonDraft } = await import('../src/aiBridge.js');
const { lessonSlides } = await import('../src/lessonPlayer.js');

const t = () => new Date().toISOString();
let tid;
before(() => {
  openDb(); repo.ensureTeacher?.();
  tid = getDb().prepare('SELECT id FROM teachers LIMIT 1').get().id;
  const db = getDb();
  db.prepare("INSERT INTO students (id, teacher_id, full_name, grade, goals, created_at, updated_at) VALUES ('s5', ?, 'Проверка Интерфейса', 5, 'Освоить правописание безударных гласных в корне', ?, ?)").run(tid, t(), t());
  db.prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES ('s0', ?, 'Без Класса', 0, ?, ?)").run(tid, t(), t());
  db.prepare("INSERT INTO skills (id, teacher_id, name, created_at) VALUES ('k1', ?, 'Безударные гласные в корне', ?)").run(tid, t());
  // Две ошибки подряд: данные для сценария есть, ничего не выдумывается.
  for (const [i, ok] of [[1, 0], [2, 0], [3, 1]]) {
    db.prepare("INSERT INTO practice_attempts (id, teacher_id, student_id, skill_id, correct, created_at) VALUES (?, ?, 's5', 'k1', ?, ?)").run(`a${i}`, tid, ok, `2026-12-0${i}T10:00:00.000Z`);
    db.prepare("INSERT INTO practice_attempts (id, teacher_id, student_id, skill_id, correct, created_at) VALUES (?, ?, 's0', 'k1', ?, ?)").run(`b${i}`, tid, ok, `2026-12-0${i}T10:00:00.000Z`);
  }
});

test('черновик: у этапов появляются материалы из учебной базы, ссылки читаются «Готовым уроком»', async () => {
  const r = await designLessonDraft('s5', { goal: 'Безударные гласные в корне', topic: 'безударные гласные', skillIds: ['k1'], durationMin: 45, successCriterion: 'два новых задания без подсказок' });
  assert.equal(r.status, 'draft_ready');
  assert.ok(r.base, 'есть сведения о подборе из базы');
  assert.ok(['weak', 'mid', 'strong'].includes(r.base.profile.key));
  if (r.base.found) {
    assert.ok(r.base.attached > 0, 'материалы прикреплены');
    const ids = r.steps.flatMap((s) => s.materials.map((m) => m.id));
    assert.ok(ids.every((x) => /^file:5:\d+:[rem]:\d+$/.test(x)), 'формат ссылок совпадает с «Готовым уроком»');
    assert.equal(new Set(ids).size, ids.length, 'один материал не повторяется на разных этапах');
    const slides = lessonSlides(r.planId).slides;
    assert.ok(slides.some((s) => s.type === 'rule' || s.type === 'exercise'), 'в готовом уроке есть настоящие правила или упражнения');
  } else {
    assert.ok(r.limitations.some((l) => l.includes('учебной базе')), 'об отсутствии темы сказано прямо');
    assert.ok(r.steps.every((s) => s.materials.length === 0), 'ничего не выдумано');
  }
});

test('несуществующая тема: материалов нет, преподавателю сказано об этом, ничего не выдумано', async () => {
  const r = await designLessonDraft('s5', { goal: 'Освоить умение', topic: 'ъъъ ццц щщщ', skillIds: ['k1'], durationMin: 45 });
  assert.equal(r.status, 'draft_ready');
  if (!r.base.found) {
    assert.equal(r.base.attached, 0);
    assert.ok(r.steps.every((s) => s.materials.length === 0));
    assert.ok(r.limitations.some((l) => l.includes('учебной базе')));
  }
});

test('класс вне 1–11 (не указан): черновик строится, из базы ничего не берётся, об этом сказано', async () => {
  const r = await designLessonDraft('s0', { goal: 'Освоить умение', skillIds: ['k1'], durationMin: 45 });
  assert.equal(r.status, 'draft_ready');
  assert.equal(r.base.found, false);
  assert.equal(r.base.attached, 0);
  assert.ok(r.limitations.some((l) => l.includes('не указан класс')));
});

test('без цели черновик не составляется (поведение не нарушено)', async () => {
  getDb().prepare("UPDATE students SET goals = '' WHERE id = 's5'").run();
  const r = await designLessonDraft('s5', { skillIds: ['k1'], durationMin: 45 });
  assert.notEqual(r.status, 'draft_ready');
});

const { suggestLessonTopics } = await import('../src/aiBridge.js');

test('тема следующего урока: слабое место из диагностики → тема учебной базы', () => {
  const db = getDb();
  db.prepare("INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at) VALUES ('s6', ?, 'Проверка Диагностики', 5, ?, ?)").run(tid, t(), t());
  const none = suggestLessonTopics('s6');
  assert.deepEqual(none.suggestions, [], 'без данных предложений нет');
  assert.ok(none.note.includes('диагностику'), 'об отсутствии данных сказано прямо');
  db.prepare("INSERT INTO diagnostics (id, student_id, taken_at, title, sections, overall, notes, created_at) VALUES ('d1', 's6', ?, 'Входная', ?, 0, '', ?)")
    .run(t(), JSON.stringify([{ skill: 'Безударные гласные в корне', score: 30, comment: '' }, { skill: 'Запятая в сложном предложении', score: 85, comment: '' }, { skill: 'Совсем нет такой темы ъъъ', score: 40, comment: '' }]), t());
  const r = suggestLessonTopics('s6');
  assert.ok(r.suggestions.length >= 1);
  assert.equal(r.suggestions[0].skill, 'Безударные гласные в корне', 'самое слабое — первым');
  assert.equal(r.suggestions[0].score, 30);
  assert.ok(!r.suggestions.some((x) => x.skill.startsWith('Запятая')), 'сильные разделы (85%) не предлагаются');
  const missing = r.suggestions.find((x) => x.skill.startsWith('Совсем нет'));
  if (missing) { assert.equal(missing.inBase, false); assert.ok(missing.note.includes('нет'), 'отсутствие темы названо прямо'); }
});

test('тема следующего урока: слабый навык платформы получает skillId, повторов тем нет', () => {
  const db = getDb();
  db.prepare("INSERT INTO student_skill_state (student_id, skill_id, mastery, updated_at) VALUES ('s5', 'k1', 20, ?)").run(t());
  const r = suggestLessonTopics('s5');
  const mine = r.suggestions.find((x) => x.skillId === 'k1');
  assert.ok(mine, 'навык платформы с id попал в предложения');
  const topics = r.suggestions.filter((x) => x.topicN != null).map((x) => x.topicN);
  assert.equal(new Set(topics).size, topics.length);
});

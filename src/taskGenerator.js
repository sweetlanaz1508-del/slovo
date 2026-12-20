// Персональная сборка заданий для ученика из учебной базы.
// Ничего не сочиняем: берём готовые задания темы, оставляем те, что можно проверить автоматически
// (короткий однозначный ответ), подбираем под уровень ученика и не повторяем уже выданное.
// Результат — предложение: преподаватель просматривает ключ и сам сохраняет его как черновик задания.
import { getDb } from './db.js';
import { badRequest, notFound } from './util.js';
import { materialsDoc, buildVariant } from './base.js';
import { studentProfile, pickTopic } from './intellect.js';
import { getShowDrafts } from './practice.js';
import { teacherId } from './repo.js';

const OPEN = /сжат|сочинен|рассужд|изложен|текст|план|позици|разбор|памятк/i;
const isDraft = (x) => /draft|needs-teacher-check/.test(String(x?.verificationStatus || ''));
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const PROFILE_RU = { weak: 'слабый', mid: 'средний', strong: 'сильный' };
// Какие уровни заданий берём и в каких долях.
const LEVEL_PLAN = {
  weak: [['basic', 1]],
  mid: [['basic', 0.6], ['advanced', 0.4]],
  strong: [['advanced', 0.7], ['basic', 0.3]],
};

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, rand) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// Автопроверка сервера — точное сравнение без учёта регистра. Поэтому берём только ключи, где оно не ошибётся:
// короткий ответ, без вариантов и пояснений, без «ё» (ученик может набрать «е»), не «поставь ударение» (регистр важен).
export function safeAuto(item, key) {
  const k = String(key ?? '').trim();
  const it = String(item ?? '').split('||')[0].trim();
  if (!k || !it || k.length > 30 || it.length > 170) return false;
  if (/[()/,;:\n]|\sили\s/i.test(k)) return false;
  if (/ё/i.test(k) || /ё/i.test(it)) return false;
  if (/[а-яё][А-ЯЁ]/.test(k) || /^[А-ЯЁ][а-яё]*[А-ЯЁ]/.test(k)) return false; // ударение
  if (/^образец/i.test(k) || norm(k) === norm(it)) return false;
  // Задание с пропуском и ответом-словом: слово обязано совпасть с заданием по началу и концу, иначе ключ ошибочен.
  if (it.includes('_') && !/\s/.test(it) && k.length > 2) {
    const pre = norm(it.split('_')[0]); const suf = norm(it.split('_').at(-1));
    if (!norm(k).startsWith(pre) || !norm(k).endsWith(suf)) return false;
  }
  return true;
}

function loadStudent(studentId) {
  const s = getDb().prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!s) throw notFound('Ученик не найден');
  return s;
}

// Что ученику уже выдавали: тексты заданий из его прежних заданий (чтобы не повторять).
function alreadyGiven(studentId) {
  const rows = getDb().prepare(
    `SELECT q.prompt FROM assignment_questions q JOIN assignments a ON a.id = q.assignment_id WHERE a.student_id = ?`,
  ).all(studentId);
  return new Set(rows.map((r) => norm(String(r.prompt).split('\n').at(-1))));
}

export function personalVariant(studentId, q = {}) {
  const student = loadStudent(studentId);
  const grade = Number(student.grade);
  if (!(grade >= 1 && grade <= 11)) throw badRequest('У ученика не указан класс от 1 до 11: подобрать задания нельзя');
  const doc = materialsDoc(grade);
  if (doc) doc.grade = grade;
  const forced = q.topic !== undefined && q.topic !== '' && Number.isFinite(Number(q.topic)) ? Number(q.topic) : null;
  const topic = pickTopic(doc, String(q.topicName ?? ''), forced);
  if (!topic) throw notFound('Подходящей темы в учебной базе не нашлось: выберите тему или добавьте материалы');
  const topicTitle = topic.title || topic.rules?.[0]?.title || `Тема № ${topic.n}`;

  const prof = studentProfile(studentId, q.profile);
  const levelPlan = ['basic', 'advanced', 'olympiad'].includes(q.level) ? [[q.level, 1]] : (LEVEL_PLAN[prof.key] ?? LEVEL_PLAN.mid);
  const n = Math.min(20, Math.max(3, Number(q.n) || 8));
  const seed = Number.isFinite(Number(q.seed)) && q.seed !== undefined && q.seed !== '' ? Number(q.seed) : Math.floor(Math.random() * 1e9);
  const rand = rng(seed);
  const given = alreadyGiven(studentId);
  const drafts = getShowDrafts();

  const all = [];
  let skippedDraft = 0;
  for (const e of topic.exercises || []) {
    if (OPEN.test(e.kind) || !e.levelId || (e.items || []).length !== (e.answers || []).length) continue;
    if (!drafts && isDraft(e)) { skippedDraft += 1; continue; }
    e.items.forEach((it, i) => {
      if (!safeAuto(it, e.answers[i])) return;
      all.push({
        kind: String(e.kind).replace(/\s*\(серия.*$/, ''), instr: e.instr, item: String(it).split('||')[0].trim(),
        key: String(e.answers[i]).trim(), levelId: e.levelId, own: e.sourceType === 'slovo-original' || !e.verificationStatus || e.verificationStatus === 'in-base',
      });
    });
  }
  const fresh = all.filter((x) => !given.has(norm(x.item)));
  const repeatsDropped = all.length - fresh.length;
  if (fresh.length < 3) {
    throw notFound(all.length >= 3
      ? 'Новых заданий по этой теме для этого ученика не осталось: всё подходящее уже выдавалось. Выберите другую тему.'
      : 'Для этой темы в базе пока мало заданий с коротким проверяемым ответом: добавьте материалы или выберите другую тему.');
  }

  // По уровням: сначала доли по уровню ученика, потом добор из остальных, с чередованием видов заданий.
  const byKind = (pool) => {
    const groups = new Map();
    shuffle([...pool], rand).forEach((x) => { if (!groups.has(x.kind)) groups.set(x.kind, []); groups.get(x.kind).push(x); });
    const order = shuffle([...groups.keys()], rand); const out = [];
    for (let added = true; added;) { added = false; for (const k of order) { const g = groups.get(k); if (g.length) { out.push(g.shift()); added = true; } } }
    return out;
  };
  const picked = []; const used = new Set();
  const take = (list, cnt) => { for (const x of list) { if (cnt <= 0 || picked.length >= n) break; if (used.has(x)) continue; used.add(x); picked.push(x); cnt -= 1; } };
  for (const [lv, share] of levelPlan) take(byKind(fresh.filter((x) => x.levelId === lv)), Math.round(n * share));
  if (picked.length < n) take(byKind(fresh.filter((x) => levelPlan.some(([lv]) => lv === x.levelId))), n - picked.length);
  if (picked.length < n) take(byKind(fresh), n - picked.length);
  picked.sort((a, b) => (a.instr > b.instr ? 1 : a.instr < b.instr ? -1 : 0));

  const caveats = [];
  const ownCount = picked.filter((x) => x.own).length;
  if (ownCount) caveats.push(`Просмотрите ключ перед публикацией: ${ownCount} из ${picked.length} заданий составлены для базы SLOVO и не сверены с печатным учебником.`);
  if (picked.length < n) caveats.push(`Свежих подходящих заданий нашлось только ${picked.length} из запрошенных ${n}.`);
  if (repeatsDropped) caveats.push(`Исключено ${repeatsDropped} заданий, которые ученик уже получал.`);
  if (skippedDraft) caveats.push(`Не взято ${skippedDraft} упражнений с пометкой «черновик».`);

  const items = picked.map((x, i) => ({ num: i + 1, instr: x.instr, item: x.item, kind: x.kind }));
  const key = picked.map((x, i) => ({ num: i + 1, answer: x.key }));
  return {
    studentId, grade, seed, count: picked.length, poolSize: fresh.length,
    topic: { n: topic.n, title: topicTitle },
    profile: { key: prof.key, label: PROFILE_RU[prof.key], why: prof.why },
    items, key, caveats,
    scoring: 'Каждое верно выполненное задание — 1 балл; ответы проверяются автоматически, регистр не важен.',
    // Тело для существующего POST /api/assignments: создаётся черновик, ученику не виден, пока вы его не опубликуете.
    assignment: {
      studentId, title: `Тренировка: ${topicTitle}`, kind: 'text', topic: topicTitle, maxScore: picked.length,
      instructions: 'Выполни задания. В каждом отвечай коротко, как просит задание: одним словом, буквой или «да»/«нет». Регистр не важен.',
      questions: picked.map((x) => ({ kind: 'text', prompt: `${x.instr}\n${x.item}`, answerKey: x.key, points: 1 })),
    },
  };
}

// Общий вход для /api/base/variant: с ?studentId — персональный подбор, без него — прежний общий вариант.
export function variantFor(query = {}) {
  return query.studentId ? personalVariant(query.studentId, query) : buildVariant(query);
}

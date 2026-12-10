// Правка учебной базы прямо из платформы: правила и упражнения лежат в content/materials/grade-NN.json,
// редактор меняет этот же файл — база одна, отдельной копии нет.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { badRequest, notFound } from './util.js';

const DIR = fileURLToPath(new URL('../content/', import.meta.url));
const LEVELS = { basic: 'базовый', advanced: 'усложнённый', olympiad: 'олимпиадный' };
const file = (g) => `${DIR}materials/grade-${String(g).padStart(2, '0')}.json`;
const grade = (g) => { const n = Number(g); if (!(n >= 1 && n <= 11)) throw badRequest('Класс от 1 до 11'); return n; };
function load(g) {
  const f = file(grade(g));
  if (!existsSync(f)) throw notFound('Для класса нет материалов');
  return JSON.parse(readFileSync(f, 'utf-8'));
}
function save(g, d) {
  const f = file(g);
  const tmp = `${f}.tmp`;
  writeFileSync(tmp, JSON.stringify(d, null, 1) + '\n');
  renameSync(tmp, f);
}
function topicOf(d, n) {
  const t = (d.topics || []).find((x) => x.n === Number(n));
  if (!t) throw notFound('Тема не найдена');
  t.rules = t.rules || []; t.exercises = t.exercises || [];
  return t;
}
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const lines = (v) => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map((x) => String(x).trim()).filter(Boolean).slice(0, 200);

function ruleFrom(b, old = {}) {
  const r = { ...old, title: str(b.title, 300), text: str(b.text, 5000), example: str(b.example, 1500), trick: str(b.trick, 600), src: str(b.src, 500) || old.src || 'Автор платформы' };
  if (!r.title || !r.text) throw badRequest('У правила должны быть название и текст');
  if (!old.tags) { r.tags = ['правило']; r.sourceType = 'teacher'; r.verificationStatus = 'in-base'; r.publishable = true; r.verbatim = false; }
  return r;
}
function exerciseFrom(b, old = {}) {
  const items = lines(b.items); const answers = lines(b.answers);
  const levelId = LEVELS[b.levelId] ? b.levelId : (old.levelId || 'basic');
  const e = { ...old, kind: str(b.kind, 200), levelId, level: LEVELS[levelId], instr: str(b.instr, 1000), items, answers, src: str(b.src, 500) || old.src || 'Автор платформы' };
  if (!e.kind || !e.instr) throw badRequest('У упражнения должны быть вид и задание');
  if (!items.length) throw badRequest('Добавьте хотя бы один пример (каждый с новой строки)');
  if (answers.length && answers.length !== items.length) throw badRequest(`Примеров ${items.length}, ответов ${answers.length}: их должно быть поровну`);
  if (!old.tags) { e.tags = [LEVELS[levelId], 'упражнение']; e.sourceType = 'teacher'; e.verificationStatus = 'in-base'; e.publishable = true; e.verbatim = false; e.stage = 'Тренажёр'; e.method = answers.length ? 'тренажёр с ключом' : 'письменно'; }
  return e;
}

export function editorTopic(g, n) {
  const d = load(g); const t = topicOf(d, n);
  return { grade: grade(g), topic: t.n, rules: t.rules.map((r, i) => ({ i, title: r.title, text: r.text, example: r.example || '', trick: r.trick || '', src: r.src || '' })),
    exercises: t.exercises.map((e, i) => ({ i, kind: e.kind, levelId: e.levelId || 'basic', instr: e.instr, items: e.items || [], answers: e.answers || [], src: e.src || '' })) };
}
export function editorSummary(g) {
  const d = load(g);
  return (d.topics || []).map((t) => ({ n: t.n, rules: (t.rules || []).length, exercises: (t.exercises || []).length }));
}
const KIND = { rules: [ruleFrom, 'правило'], exercises: [exerciseFrom, 'упражнение'] };
function listOf(t, kind) { if (!KIND[kind]) throw notFound('Неизвестный раздел'); return t[kind]; }
export function editorSave(g, n, kind, i, b) {
  const d = load(g); const t = topicOf(d, n); const list = listOf(t, kind); const [make] = KIND[kind];
  if (i === 'new') list.push(make(b ?? {}));
  else { const k = Number(i); if (!list[k]) throw notFound('Запись не найдена'); list[k] = make(b ?? {}, list[k]); }
  save(g, d); return editorTopic(g, n);
}
export function editorDelete(g, n, kind, i) {
  const d = load(g); const t = topicOf(d, n); const list = listOf(t, kind); const k = Number(i);
  if (!list[k]) throw notFound('Запись не найдена');
  list.splice(k, 1); save(g, d); return editorTopic(g, n);
}
export function editorMove(g, n, kind, i, dir) {
  const d = load(g); const t = topicOf(d, n); const list = listOf(t, kind); const k = Number(i); const j = k + (dir === 'up' ? -1 : 1);
  if (!list[k] || !list[j]) return editorTopic(g, n);
  [list[k], list[j]] = [list[j], list[k]]; save(g, d); return editorTopic(g, n);
}

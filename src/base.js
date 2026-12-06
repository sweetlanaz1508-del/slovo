// Учебная база: единый каталог материалов по семи разделам.
// Ничего не дублируется: материалы библиотеки и проверенные фрагменты из «Методики» — это те же записи,
// здесь они лишь собираются в разделы. Вымышленного содержимого нет: пока материалов нет, раздел пуст.
import { manualForGrade } from './baseItems.js';
import { getDb } from './db.js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { badRequest, notFound, now } from './util.js';
import { teacherId } from './repo.js';
import { listMaterialsFull, getMaterialFull } from './library.js';
import { listMethodicFragments, getMethodicFragment } from './methodicSources.js';

// Постоянные технические идентификаторы разделов (в интерфейсе — только русские названия).
const PLAN_DIR = fileURLToPath(new URL('../content/curriculum/', import.meta.url));
// Тематический план класса: темы, «знать» и «уметь» — дословно из документов преподавателя. Часов и поурочной привязки нет.
export function planDoc(grade) {
  const g = Number(grade);
  if (!(g >= 1 && g <= 11)) return null;
  const f = `${PLAN_DIR}grade-${String(g).padStart(2, '0')}.json`;
  if (!existsSync(f)) return null;
  try { const d = JSON.parse(readFileSync(f, 'utf-8')); d.commonSources = commonSources(g); d.materials = materialsDoc(g); return d; } catch { return null; }
}
// Правила и упражнения класса (content/materials/grade-NN.json): у каждой записи указан источник и пометка «пересказ/черновик».
export function materialsDoc(grade) {
  const g = Number(grade);
  const f = `${PLAN_DIR}../materials/grade-${String(g).padStart(2, '0')}.json`;
  let d = null;
  if (existsSync(f)) { try { d = JSON.parse(readFileSync(f, 'utf-8')); } catch { d = null; } }
  let manual = [];
  try { manual = manualForGrade(g); } catch { manual = []; }
  if (!manual.length) return d;
  d = d || { grade: g, status: 'Материалы загружены вручную', topics: [] };
  d.topics = d.topics || [];
  d.manual = [];
  for (const m of manual) {
    const lines = m.body.split('\n').map((x) => x.trim()).filter(Boolean);
    const t = m.topic != null ? d.topics.find((x) => x.n === m.topic) : null;
    const rec = m.kind === 'rule'
      ? { title: m.title || 'Правило', text: m.body, example: m.example, src: m.src || 'загружено вручную', manual: true, verbatim: true, levelId: m.difficulty === 'hard' ? 'olympiad' : m.difficulty === 'mid' ? 'advanced' : m.difficulty === 'basic' ? 'basic' : '', profile: m.profile || '' }
      : { kind: m.kindName + (m.title ? `: ${m.title}` : ''), level: '', levelId: m.difficulty === 'hard' ? 'olympiad' : m.difficulty === 'mid' ? 'advanced' : m.difficulty === 'basic' ? 'basic' : '', profile: m.profile || '', instr: m.instr, items: m.kind === 'exercise' ? lines : [m.body], answers: m.answers ? m.answers.split('\n').map((x) => x.trim()).filter(Boolean) : [], src: m.src || 'загружено вручную', manual: true, verbatim: true };
    if (!t) { d.manual.push({ ...rec, isRule: m.kind === 'rule' }); continue; }
    if (m.kind === 'rule') (t.rules = t.rules || []).push(rec); else (t.exercises = t.exercises || []).push(rec);
  }
  return d;
}
// Нормативные сведения экзаменов: только то, что проверено по официальным документам ФИПИ (с адресами).
export function examInfo(id) {
  if (!['oge', 'ege'].includes(id)) return null;
  try { return JSON.parse(readFileSync(`${PLAN_DIR}../exams/${id}.json`, 'utf-8')); } catch { return null; }
}
// Общий список источников SLOVO для группы классов (из списка преподавателя) — дополняет источники самого плана.
export function commonSources(grade) {
  try {
    const d = JSON.parse(readFileSync(`${PLAN_DIR}sources.json`, 'utf-8'));
    const g = Number(grade);
    return d.groups.filter((x) => g >= x.from && g <= x.to);
  } catch { return []; }
}
const hasTag = (tags, names) => (tags || []).some((x) => names.includes(String(x).toLowerCase()));
const blockOf = (tags) => (hasTag(tags, ['olymp', 'olympiad', 'олимпиада', 'олимпиадный']) ? 'olymp' : hasTag(tags, ['vpr', 'впр']) ? 'vpr' : '');
export const VPR_GRADES = [4, 8, 10];

export const BASE_SECTIONS = [
  { id: 'curriculum', title: 'Тематическое планирование', hint: 'Темы по классам и умения, которые за ними стоят' },
  { id: 'theory_rules', title: 'Теория и правила', hint: 'Определения, правила и примеры из проверенных источников' },
  { id: 'exercises', title: 'Упражнения и задания', hint: 'Задания из учебников с указанием источника и номера' },
  { id: 'dictionaries_references', title: 'Словари и справочники', hint: 'Орфографические, орфоэпические, толковые и другие справочники' },
  { id: 'analysis_algorithms', title: 'Разборы и алгоритмы', hint: 'Виды разбора, образцы и последовательность действий' },
  { id: 'visual_materials', title: 'Визуальные материалы', hint: 'Схемы, таблицы, карточки, интеллект-карты, коллажи' },
  { id: 'diagnostics', title: 'Диагностика и контрольные', hint: 'Входные и итоговые тесты, проверочные работы, критерии оценивания' },
  { id: 'reading', title: 'Чтение', hint: 'Тексты для чтения с вопросами по содержанию и языку' },
  { id: 'writing_projects', title: 'Письмо и проекты', hint: 'Сочинения, изложения, образцы текстов, планы, мини-проекты' },
  { id: 'teacher_resources', title: 'Для преподавателя', hint: 'Сценарии занятий, конспекты, памятки по ведению урока' },
];
const IDS = BASE_SECTIONS.map((s) => s.id);
const EXAMS = { oge: 'ОГЭ', ege: 'ЕГЭ' };
const examOf = (tags) => ((tags || []).map((x) => String(x).toLowerCase()).includes('oge') || (tags || []).map((x) => String(x).toLowerCase()).includes('огэ') ? 'oge' : (tags || []).map((x) => String(x).toLowerCase()).some((x) => x === 'ege' || x === 'егэ') ? 'ege' : '');

// Проверенный фрагмент попадает в раздел по своему типу.
const FRAGMENT_SECTION = { rule: 'theory_rules', example: 'theory_rules', text_excerpt: 'theory_rules', reference: 'dictionaries_references', exercise: 'exercises', assessment: 'exercises' };
const PURPOSE = { explain: 'объяснить', practice: 'потренировать', example: 'показать пример', assessment: 'проверить', methodology: 'для преподавателя', reference: 'справка' };
const KIND = { note: 'Заметка', lesson: 'Конспект занятия', exercise: 'Упражнение', test: 'Тест', link: 'Ссылка', book: 'Книга' };
const STATUS_FRAGMENT = { approved: 'approved', pending: 'pending', rejected: 'rejected' };

const tagHas = (tags, words) => (tags || []).map((x) => String(x).toLowerCase()).some((t) => words.some((w) => t.includes(w)));
// Раздел по смыслу материала (без новых полей в базе): тип, роль и теги.
function sectionByMeaning(base, { kind, role, tags }) {
  if (kind === 'test' || kind === 'assessment' || role === 'assessment') return 'diagnostics';
  if (kind === 'lesson' || role === 'methodology') return 'teacher_resources';
  if (tagHas(tags, ['сочинен', 'изложен', 'эссе', 'проект'])) return 'writing_projects';
  if (tagHas(tags, ['чтени'])) return 'reading';
  return base;
}

const range = (a, b) => (a === b ? `${a}` : `${a}–${b}`);

function fromMaterial(m) {
  return {
    key: `material:${m.id}`, type: 'material', id: m.id,
    section: sectionByMeaning('', { kind: m.kind, tags: m.tags }), // для остальных личных материалов раздел не задан (нужно новое поле)
    title: m.title, grades: range(m.gradeMin, m.gradeMax), gradeMin: m.gradeMin, gradeMax: m.gradeMax,
    topic: m.topic, purpose: KIND[m.kind] || m.kind,
    source: m.source ? { title: m.source } : null,
    status: m.status === 'ready' ? 'approved' : 'draft', aiAllowed: m.aiAllowed,
    exam: examOf(m.tags), block: blockOf(m.tags), updatedAt: m.updatedAt,
  };
}

function fromFragment(f) {
  const loc = [f.paragraphRef && `§ ${f.paragraphRef}`, f.exerciseRef && `упр. ${f.exerciseRef}`, f.pageStart && `с. ${f.pageEnd && f.pageEnd !== f.pageStart ? `${f.pageStart}–${f.pageEnd}` : f.pageStart}`].filter(Boolean).join(', ');
  return {
    key: `fragment:${f.id}`, type: 'fragment', id: f.id,
    section: sectionByMeaning(FRAGMENT_SECTION[f.kind] || '', { kind: f.kind, role: f.role, tags: f.tags }),
    title: f.title, grades: range(f.gradeMin, f.gradeMax), gradeMin: f.gradeMin, gradeMax: f.gradeMax,
    topic: f.topic || '', purpose: PURPOSE[f.role] || f.role,
    source: f.source ? { title: f.source.title, authors: f.source.authors, edition: f.source.edition, year: f.source.publicationYear, location: loc } : null,
    status: STATUS_FRAGMENT[f.reviewStatus] || 'draft', aiAllowed: f.reviewStatus === 'approved',
    exam: examOf(f.tags), block: blockOf(f.tags), updatedAt: f.updatedAt,
  };
}

function topicRows() {
  return getDb().prepare('SELECT id, name, area, grade_min FROM topics WHERE teacher_id = ? ORDER BY grade_min, area, name').all(teacherId());
}

function skillsByTopic() {
  const rows = getDb().prepare(
    `SELECT ts.topic_id AS tid, sk.name AS name FROM topic_skills ts JOIN skills sk ON sk.id = ts.skill_id`,
  ).all();
  const m = new Map();
  for (const r of rows) { const a = m.get(r.tid) || []; a.push(r.name); m.set(r.tid, a); }
  return m;
}

function allItems({ grade, q } = {}) {
  const mats = listMaterialsFull({ grade, q }).filter((m) => m.status !== 'archived').map(fromMaterial);
  let frs = [];
  try { frs = listMethodicFragments({ grade, q, limit: 500 }).filter((f) => f.reviewStatus !== 'archived').map(fromFragment); } catch { frs = []; }
  return [...mats, ...frs];
}

function topicItems(grade, q) {
  let tl = topicRows();
  if (grade) tl = tl.filter((t) => t.grade_min === Number(grade));
  const sk = skillsByTopic();
  const ql = String(q || '').trim().toLowerCase();
  return tl.map((t) => ({
    key: `topic:${t.id}`, type: 'topic', id: t.id, section: 'curriculum', title: t.name, grades: String(t.grade_min), gradeMin: t.grade_min, gradeMax: t.grade_min,
    topic: t.name, purpose: t.area || 'без раздела программы', source: null, status: 'frame', skills: sk.get(t.id) || [],
  })).filter((t) => !ql || t.title.toLowerCase().includes(ql) || t.purpose.toLowerCase().includes(ql));
}

export function baseOverview() {
  const items = allItems();
  const counts = Object.fromEntries(IDS.map((i) => [i, 0]));
  const blocks = {};
  for (const it of items) {
    if (it.section && !it.block && !it.exam) counts[it.section] += 1;
    for (const k of ['olymp', 'vpr']) if (it.block === k) blocks[k] = (blocks[k] || 0) + 1;
    if (it.exam) blocks[it.exam] = (blocks[it.exam] || 0) + 1;
  }
  counts.curriculum = 0;
  for (let g = 1; g <= 11; g += 1) { const pd = planDoc(g); counts.curriculum += pd && Array.isArray(pd.topics) ? pd.topics.length : 0; }
  // правила и упражнения из файлов content/materials (пересказ ИИ, помечены в самих материалах)
  for (let g = 1; g <= 11; g += 1) {
    const m = materialsDoc(g);
    for (const t of (m && Array.isArray(m.topics) ? m.topics : [])) {
      counts.theory_rules += (t.rules || []).length;
      counts.exercises += (t.exercises || []).length;
    }
  }
  return {
    sections: BASE_SECTIONS.map((s) => ({ ...s, count: counts[s.id] })),
    unassigned: items.filter((i) => !i.section).length,
    pending: items.filter((i) => i.status === 'pending' || i.status === 'draft').length,
    grades: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    plans: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((g) => planDoc(g)),
    vprGrades: VPR_GRADES, blocks,
  };
}

export function baseCatalog({ section, grade, q, source, topic, purpose, unassigned, exam, block } = {}) {
  if (section && !IDS.includes(section)) throw badRequest('Такого раздела нет');
  let items = section === 'curriculum' ? topicItems(grade, q) : allItems({ grade, q });
  if (!section && !unassigned) items = [...topicItems(grade, q), ...items];
  if (section && section !== 'curriculum') items = items.filter((i) => i.section === section);
  if (unassigned) items = items.filter((i) => !i.section);
  const has = (v, s) => String(v || '').toLowerCase().includes(String(s).toLowerCase());
  if (source) items = items.filter((i) => has(i.source?.title, source) || has(i.source?.authors, source));
  if (topic) items = items.filter((i) => has(i.topic, topic));
  if (purpose) items = items.filter((i) => has(i.purpose, purpose));
  if (exam) items = items.filter((i) => i.exam === exam);
  if (block) items = items.filter((i) => i.block === block);
  else if (grade && !exam) items = items.filter((i) => !i.block); // олимпиадный уровень и ВПР не смешиваются с основной программой
  return items.slice(0, 300);
}

export function baseItem(type, itemId) {
  if (type === 'material') {
    const m = getMaterialFull(itemId); if (!m) throw notFound('Материал не найден');
    return { ...fromMaterial(m), content: m.body, url: m.url, skill: m.skill, tags: m.tags, sourceNote: m.source };
  }
  if (type === 'fragment') {
    const f = getMethodicFragment(itemId); if (!f) throw notFound('Материал не найден');
    return { ...fromFragment(f), content: f.content, skill: f.skillName, tags: f.tags, teacherNotes: f.teacherNotes, reviewNote: f.reviewNote,
      sourceFull: f.source ? { rights: f.source.rightsStatus, publisher: f.source.publisher, place: f.source.publicationPlace, isbn: f.source.isbn } : null };
  }
  if (type === 'topic') {
    const t = getDb().prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(itemId, teacherId()); if (!t) throw notFound('Тема не найдена');
    return { key: `topic:${t.id}`, type: 'topic', id: t.id, section: 'curriculum', title: t.name, grades: String(t.grade_min), gradeMin: t.grade_min, topic: t.name, purpose: t.area, skills: skillsByTopic().get(t.id) || [], status: 'frame' };
  }
  throw badRequest('Неизвестный тип материала');
}

// Подборка по теме: ссылки на материалы разных разделов. Копий не создаётся.
export function baseTopicSet(grade, name) {
  const g = Number(grade);
  const n = String(name || '').trim().toLowerCase();
  if (!n) throw badRequest('Укажите тему');
  const items = allItems({ grade: g || undefined }).filter((i) => i.topic && (i.topic.toLowerCase() === n || i.topic.toLowerCase().includes(n) || n.includes(i.topic.toLowerCase())));
  const by = {};
  for (const s of BASE_SECTIONS) if (s.id !== 'curriculum') by[s.id] = items.filter((i) => i.section === s.id);
  return { topic: name, grade: g || null, sections: BASE_SECTIONS.filter((s) => s.id !== 'curriculum').map((s) => ({ id: s.id, title: s.title, items: by[s.id] })), total: items.length };
}

export function registerBaseRoutes(api) {
  api.get('/api/base/overview', () => baseOverview());
  api.get('/api/base/catalog', (req, { query }) => baseCatalog({ ...query, unassigned: query.unassigned === '1' }));
  api.get('/api/base/item/:type/:id', (req, { params }) => baseItem(params.type, params.id));
  api.get('/api/base/variant', (req, { query }) => buildVariant(query ?? {}));
  api.get('/api/base/plan/:grade', (req, { params }) => { const d = planDoc(params.grade); if (!d) throw notFound('Тематический план этого класса ещё не передан'); return d; });
  api.get('/api/base/exam/:id', (req, { params }) => { const d = examInfo(params.id); if (!d) throw notFound('Направление не найдено'); return d; });
  api.get('/api/base/topic-set', (req, { query }) => baseTopicSet(query.grade, query.topic));
}

// ---------- Контрольные варианты: случайная выборка заданий из базы с ключом ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const OPEN = /сжат|сочинен|рассужд|изложен|текст|план|позици|разбор|памятк/i;
export function buildVariant(q = {}) {
  const grade = Number(q.grade);
  if (!Number.isInteger(grade) || grade < 1 || grade > 11) throw Object.assign(new Error('Укажите класс от 1 до 11'), { status: 400 });
  const doc = materialsDoc(grade);
  const topicN = q.topic !== undefined && q.topic !== '' ? Number(q.topic) : null;
  const level = ['basic', 'advanced', 'olympiad'].includes(q.level) ? q.level : '';
  const n = Math.min(30, Math.max(3, Number(q.n) || 10));
  const seed = Number.isFinite(Number(q.seed)) && q.seed !== undefined && q.seed !== '' ? Number(q.seed) : Math.floor(Math.random() * 1e9);
  const pool = [];
  for (const t of (doc && doc.topics) || []) {
    if (topicN !== null && t.n !== topicN) continue;
    for (const e of t.exercises || []) {
      if (level && e.levelId !== level) continue;
      if (!e.levelId || OPEN.test(e.kind) || e.items.length < 3 || e.items.length !== e.answers.length) continue;
      e.items.forEach((it, i) => { if (String(it).length <= 170 && String(e.answers[i]).length <= 200) pool.push({ kind: e.kind.replace(/\s*\(серия.*$/, ''), instr: e.instr, item: it, answer: e.answers[i], topic: t.n, level: e.levelId }); });
    }
  }
  if (pool.length < 3) throw Object.assign(new Error('Для выбранной темы и уровня в базе пока мало заданий'), { status: 404 });
  const rand = rng(seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const perInstr = new Map(); const picked = [];
  for (const x of pool) { if (picked.length >= n) break; const c = perInstr.get(x.instr) || 0; if (c >= 4) continue; perInstr.set(x.instr, c + 1); picked.push(x); }
  for (const x of pool) { if (picked.length >= n) break; if (!picked.includes(x)) picked.push(x); }
  picked.sort((a, b) => (a.instr > b.instr ? 1 : a.instr < b.instr ? -1 : 0));
  return {
    grade, topic: topicN, level, seed, count: picked.length, poolSize: pool.length,
    items: picked.map((x, i) => ({ num: i + 1, instr: x.instr, item: x.item, kind: x.kind })),
    key: picked.map((x, i) => ({ num: i + 1, answer: x.answer })),
    scoring: 'Каждое верно выполненное задание — 1 балл. Ориентир: «5» — не менее 90%, «4» — 75–89%, «3» — 50–74%. Шкалу можно изменить.',
  };
}

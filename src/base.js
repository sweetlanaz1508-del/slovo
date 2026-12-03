// Учебная база: единый каталог материалов по шести разделам.
// Ничего не дублируется: материалы библиотеки и проверенные фрагменты из «Методики» — это те же записи,
// здесь они лишь собираются в разделы. Вымышленного содержимого нет: пока материалов нет, раздел пуст.
import { getDb } from './db.js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { badRequest, notFound, now } from './util.js';
import { teacherId } from './repo.js';
import { listMaterialsFull, getMaterialFull } from './library.js';
import { listMethodicFragments, getMethodicFragment } from './methodicSources.js';

// Постоянные технические идентификаторы разделов (в интерфейсе — только русские названия).
const PLAN_DIR = fileURLToPath(new URL('../content/curriculum/', import.meta.url));
const LITERATURE_DIR = fileURLToPath(new URL('../content/literature/', import.meta.url));
const SUPPORTED_SUBJECTS = new Set(['russian', 'literature']);
const normalizeSubject = (value) => { const s = String(value || 'russian').toLowerCase(); if (!SUPPORTED_SUBJECTS.has(s)) throw badRequest('Такой предмет ещё не подключён к учебной базе'); return s; };
// Тематический план класса: темы, «знать» и «уметь» — дословно из документов преподавателя. Часов и поурочной привязки нет.
export function planDoc(grade) {
  const g = Number(grade);
  if (!(g >= 1 && g <= 11)) return null;
  const f = `${PLAN_DIR}grade-${String(g).padStart(2, '0')}.json`;
  if (!existsSync(f)) return null;
  try { const d = JSON.parse(readFileSync(f, 'utf-8')); d.commonSources = commonSources(g); d.materials = materialsDoc(g); return d; } catch { return null; }
}
// Правила и упражнения класса (content/materials/grade-NN.json): у каждой записи указан источник и пометка «пересказ/черновик».
export function literaturePlanDoc(grade) {
  const g = Number(grade);
  if (!(g >= 1 && g <= 11)) return null;
  const f = `${LITERATURE_DIR}grade-${String(g).padStart(2, '0')}.json`;
  if (!existsSync(f)) return null;
  try {
    const d = JSON.parse(readFileSync(f, 'utf-8'));
    const library = JSON.parse(readFileSync(`${LITERATURE_DIR}official-resources-2026-27.json`, 'utf-8'));
    const isPrimaryReading = g >= 1 && g <= 4;
    d.currentMethodicalLetter = isPrimaryReading
      ? library.primaryMethodicalLetter
      : library.currentMethodicalLetter;
    d.officialResources = isPrimaryReading
      ? (library.primaryResources || []).filter((item) => (item.grades || []).includes(g))
      : (library.resources || []).filter((item) => (item.grades || []).includes(g));
    d.readerActivityGuidance = isPrimaryReading ? library.primaryReaderActivityGuidance : null;
    d.interactiveMaterialTopics = library.interactiveMaterialsByGrade?.[String(g)] || [];
    d.knowledgeModelPath = 'content/literature/knowledge-model-v0.1.0.json';
    return d;
  } catch { return null; }
}

export function materialsDoc(grade) {
  const f = `${PLAN_DIR}../materials/grade-${String(Number(grade)).padStart(2, '0')}.json`;
  if (!existsSync(f)) return null;
  try { return JSON.parse(readFileSync(f, 'utf-8')); } catch { return null; }
}
// Нормативные сведения экзаменов: только то, что проверено по официальным документам ФИПИ (с адресами).
export function examInfo(id, subject = 'russian') {
  if (!['oge', 'ege'].includes(id)) return null;
  const selectedSubject = normalizeSubject(subject);
  const file = selectedSubject === 'literature'
    ? `${LITERATURE_DIR}exams/${id}.json`
    : `${PLAN_DIR}../exams/${id}.json`;
  try { return JSON.parse(readFileSync(file, 'utf-8')); } catch { return null; }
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
];
const IDS = BASE_SECTIONS.map((s) => s.id);
const EXAMS = { oge: 'ОГЭ', ege: 'ЕГЭ' };
const examOf = (tags) => ((tags || []).map((x) => String(x).toLowerCase()).includes('oge') || (tags || []).map((x) => String(x).toLowerCase()).includes('огэ') ? 'oge' : (tags || []).map((x) => String(x).toLowerCase()).some((x) => x === 'ege' || x === 'егэ') ? 'ege' : '');

// Проверенный фрагмент попадает в раздел по своему типу.
const FRAGMENT_SECTION = { rule: 'theory_rules', example: 'theory_rules', text_excerpt: 'theory_rules', reference: 'dictionaries_references', exercise: 'exercises', assessment: 'exercises' };
const PURPOSE = { explain: 'объяснить', practice: 'потренировать', example: 'показать пример', assessment: 'проверить', methodology: 'для преподавателя', reference: 'справка' };
const KIND = { note: 'Заметка', lesson: 'Конспект занятия', exercise: 'Упражнение', test: 'Тест', link: 'Ссылка', book: 'Книга' };
const STATUS_FRAGMENT = { approved: 'approved', pending: 'pending', rejected: 'rejected' };

const range = (a, b) => (a === b ? `${a}` : `${a}–${b}`);

function fromMaterial(m) {
  return {
    key: `material:${m.id}`, type: 'material', id: m.id,
    subject: m.subject || 'russian',
    section: m.section || '',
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
    subject: f.subject || 'russian', section: f.section || FRAGMENT_SECTION[f.kind] || '',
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

function allItems({ grade, q, subject } = {}) {
  const selectedSubject = subject ? normalizeSubject(subject) : undefined;
  const mats = listMaterialsFull({ grade, q, subject: selectedSubject }).filter((m) => m.status !== 'archived').map(fromMaterial);
  let frs = [];
  try { frs = listMethodicFragments({ grade, q, subject: selectedSubject, limit: 500 }).filter((f) => f.reviewStatus !== 'archived').map(fromFragment); } catch { frs = []; }
  return [...mats, ...frs];
}

function literatureTopicItems(grade, q) {
  const docs = grade ? [literaturePlanDoc(grade)].filter(Boolean) : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(literaturePlanDoc).filter(Boolean);
  const rows = [];
  for (const d of docs) {
    const entries = d.contentElements || (d.contentAxes || []).map((title, i) => ({ code: String(i + 1), title })) || [];
    for (const [i, entry] of entries.entries()) {
      rows.push({
        key: `lit-topic:${d.grade}:${entry.code || i + 1}`, type: 'literatureTopic',
        id: `${d.grade}:${entry.code || i + 1}`, subject: 'literature', section: 'curriculum',
        title: entry.title || String(entry), grades: String(d.grade), gradeMin: d.grade, gradeMax: d.grade,
        topic: entry.title || String(entry), purpose: entry.selection || 'Элемент программы',
        source: d.source ? { title: d.source.title, year: d.source.year } : null,
        status: 'draft', block: '', exam: ''
      });
    }
    if (!entries.length && d.mapSummary?.length) {
      rows.push({ key: `lit-topic:${d.grade}:overview`, type: 'literatureTopic', id: `${d.grade}:overview`, subject: 'literature', section: 'curriculum', title: 'Обзор карты читательских навыков', grades: String(d.grade), gradeMin: d.grade, gradeMax: d.grade, topic: 'Обзор карты читательских навыков', purpose: 'Рабочая карта', source: d.source ? { title: d.source.title } : null, status: 'draft', block: '', exam: '' });
    }
  }
  const ql = String(q || '').trim().toLowerCase();
  return rows.filter((r) => !ql || r.title.toLowerCase().includes(ql) || r.purpose.toLowerCase().includes(ql));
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

export function baseOverview({ subject = 'russian' } = {}) {
  const selectedSubject = normalizeSubject(subject);
  const items = allItems({ subject: selectedSubject });
  const counts = Object.fromEntries(IDS.map((i) => [i, 0]));
  const blocks = {};
  for (const it of items) {
    if (it.section && !it.block && !it.exam) counts[it.section] += 1;
    for (const k of ['olymp', 'vpr']) if (it.block === k) blocks[k] = (blocks[k] || 0) + 1;
    if (it.exam) blocks[it.exam] = (blocks[it.exam] || 0) + 1;
  }
  counts.curriculum += selectedSubject === 'literature' ? literatureTopicItems().length : topicRows().length;
  return {
    subject: selectedSubject,
    sections: BASE_SECTIONS.map((s) => ({ ...s, count: counts[s.id] })),
    unassigned: items.filter((i) => !i.section).length,
    pending: items.filter((i) => i.status === 'pending' || i.status === 'draft').length,
    grades: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    plans: selectedSubject === 'literature'
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((g) => literaturePlanDoc(g))
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((g) => planDoc(g)),
    vprGrades: selectedSubject === 'literature' ? [] : VPR_GRADES, blocks,
  };
}

export function baseCatalog({ section, grade, q, source, topic, purpose, unassigned, exam, block, subject = 'russian' } = {}) {
  const selectedSubject = normalizeSubject(subject);
  if (section && !IDS.includes(section)) throw badRequest('Такого раздела нет');
  const curriculum = selectedSubject === 'literature' ? literatureTopicItems(grade, q) : topicItems(grade, q);
  const sourceItems = allItems({ grade, q, subject: selectedSubject });
  let items;
  if (section === 'curriculum') {
    items = [...curriculum, ...sourceItems.filter((i) => i.section === 'curriculum')];
  } else {
    items = sourceItems;
    if (!section && !unassigned) items = [...curriculum, ...sourceItems.filter((i) => i.section !== 'curriculum')];
  }
  if (section && section !== 'curriculum') items = items.filter((i) => i.section === section);
  if (unassigned) items = items.filter((i) => !i.section);
  const has = (v, s) => String(v || '').toLowerCase().includes(String(s).toLowerCase());
  if (source) items = items.filter((i) => has(i.source?.title, source) || has(i.source?.authors, source));
  if (topic) items = items.filter((i) => has(i.topic, topic));
  if (purpose) items = items.filter((i) => has(i.purpose, purpose));
  if (exam) items = items.filter((i) => i.exam === exam);
  if (block) items = items.filter((i) => i.block === block);
  else if (grade && !exam) items = items.filter((i) => !i.block);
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
  if (type === 'literatureTopic') {
    const [gradeValue, code] = String(itemId).split(':');
    const d = literaturePlanDoc(gradeValue);
    const entries = d?.contentElements || (d?.contentAxes || []).map((title, i) => ({ code: String(i + 1), title })) || [];
    const item = entries.find((x, i) => String(x.code || i + 1) === code) || (code === 'overview' ? { title: 'Обзор карты читательских навыков' } : null);
    if (!d || !item) throw notFound('Элемент программы не найден');
    return { key: `lit-topic:${gradeValue}:${code}`, type: 'literatureTopic', id: itemId, subject: 'literature', section: 'curriculum', title: item.title, grades: String(gradeValue), gradeMin: Number(gradeValue), topic: item.title, content: [item.selection, ...(item.examples || []), ...(d.mapSummary || [])].filter(Boolean).join('\\n'), purpose: item.selection || 'Элемент программы', status: 'draft', source: d.source };
  }
  if (type === 'topic') {
    const t = getDb().prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(itemId, teacherId()); if (!t) throw notFound('Тема не найдена');
    return { key: `topic:${t.id}`, type: 'topic', id: t.id, section: 'curriculum', title: t.name, grades: String(t.grade_min), gradeMin: t.grade_min, topic: t.name, purpose: t.area, skills: skillsByTopic().get(t.id) || [], status: 'frame' };
  }
  throw badRequest('Неизвестный тип материала');
}

// Подборка по теме: ссылки на материалы разных разделов. Копий не создаётся.
export function baseTopicSet(grade, name, subject = 'russian') {
  const g = Number(grade);
  const n = String(name || '').trim().toLowerCase();
  if (!n) throw badRequest('Укажите тему');
  const items = allItems({ grade: g || undefined, subject }).filter((i) => i.topic && (i.topic.toLowerCase() === n || i.topic.toLowerCase().includes(n) || n.includes(i.topic.toLowerCase())));
  const by = {};
  for (const s of BASE_SECTIONS) if (s.id !== 'curriculum') by[s.id] = items.filter((i) => i.section === s.id);
  return { topic: name, grade: g || null, sections: BASE_SECTIONS.filter((s) => s.id !== 'curriculum').map((s) => ({ id: s.id, title: s.title, items: by[s.id] })), total: items.length };
}

export function registerBaseRoutes(api) {
  api.get('/api/base/overview', (req, { query }) => baseOverview({ subject: query.subject }));
  api.get('/api/base/catalog', (req, { query }) => baseCatalog({ ...query, unassigned: query.unassigned === '1' }));
  api.get('/api/base/item/:type/:id', (req, { params }) => baseItem(params.type, params.id));
  api.get('/api/base/plan/:grade', (req, { params }) => { const d = planDoc(params.grade); if (!d) throw notFound('Тематический план этого класса ещё не передан'); return d; });
  api.get('/api/base/literature/plan/:grade', (req, { params }) => { const d = literaturePlanDoc(params.grade); if (!d) throw notFound('Карта литературы этого класса ещё не перенесена'); return d; });
  api.get('/api/base/exam/:id', (req, { params, query }) => { const d = examInfo(params.id, query.subject); if (!d) throw notFound('Экзаменационная карта этого предмета ещё не передана'); return d; });
  api.get('/api/base/topic-set', (req, { query }) => baseTopicSet(query.grade, query.topic, query.subject));
}

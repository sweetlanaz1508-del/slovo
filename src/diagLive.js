import { randomBytes } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from './db.js';
import { badRequest, id, notFound, now } from './util.js';
import { teacherId, createDiagnostic, createRoute } from './repo.js';

// Живая диагностика: урок-исследование с ответами ученика в реальном времени.
// Ученик заходит по ссылке /d/<токен> без регистрации и видит только задания (без ключей).
// Ключи, автопроверка и оценки — только у преподавателя.

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'content', 'diagnostics');
const STATUSES = ['С', 'У', 'П', 'Н', 'И'];
export const ERROR_TYPES = ['не знает правило', 'знает, но не применяет', 'смешивает понятия', 'не видит явление', 'ошибка в алгоритме', 'невнимательность', 'не понял формулировку', 'трудно выразить мысль', 'пробел в базовом навыке'];
const MAX_PHOTO = 1_800_000;

/** Журнал действий (основа для будущих кабинетов и ролей). Никогда не ломает основную операцию. */
export function audit(action, entity, entityId, meta = {}) {
  try {
    getDb().exec('CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, teacher_id TEXT, action TEXT NOT NULL, entity TEXT, entity_id TEXT, meta TEXT, at TEXT NOT NULL)');
    getDb().prepare('INSERT INTO audit_log (id, teacher_id, action, entity, entity_id, meta, at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id('aud'), teacherId(), action, entity, entityId, JSON.stringify(meta), now());
  } catch { /* журнал вторичен */ }
}
export function listAudit(limit = 100) {
  try {
    return getDb().prepare('SELECT action, entity, entity_id AS entityId, meta, at FROM audit_log WHERE teacher_id = ? ORDER BY at DESC LIMIT ?').all(teacherId(), Math.min(500, Number(limit) || 100)).map((r) => ({ ...r, meta: JSON.parse(r.meta || '{}') }));
  } catch { return []; }
}

export function ensureDiagSchema() {
  getDb().exec(`
    CREATE TABLE IF NOT EXISTS diag_sessions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      template TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      state TEXT NOT NULL DEFAULT '{}',
      diagnostic_id TEXT,
      route_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_diag_sessions_student ON diag_sessions(student_id, created_at);
  `);
}

/* ---------- Шаблоны ---------- */

const cache = new Map();
export function listTemplates() {
  return readdirSync(DIR).filter((f) => /^ru-\d+-[a-z0-9-]+\.json$/i.test(f)).map((f) => {
    const t = loadTemplate(f.replace(/\.json$/, ''));
    return { id: t.id, title: t.title, grade: t.grade, durationMin: t.durationMin, slides: t.slides.length, max: totals(t).base, extraMax: totals(t).extra };
  });
}
export function loadTemplate(templateId) {
  if (!/^[a-z0-9-]+$/.test(String(templateId))) throw notFound('Диагностика не найдена');
  if (!cache.has(templateId)) {
    try { cache.set(templateId, JSON.parse(readFileSync(join(DIR, `${templateId}.json`), 'utf8'))); }
    catch { throw notFound('Диагностика не найдена'); }
  }
  return cache.get(templateId);
}

const slideMax = (s) => (s.parts ?? []).reduce((a, p) => a + p.max, 0) + (s.oral ?? []).reduce((a, o) => a + o.max, 0);
function totals(t) {
  let base = 0; let extra = 0;
  for (const s of t.slides) (s.extra ? (extra += slideMax(s)) : (base += slideMax(s)));
  return { base, extra };
}

/** Версия шаблона для ученика: без ключей и ожидаемых ответов. */
function studentSlides(t) {
  return t.slides.map((s) => {
    const { teacherNote, rubric, oral, parts, dictation, retellingNote, competencyRefs, competencyMappingStatus, evidenceTypes, ...rest } = s;
    return {
      ...rest,
      oral: (oral ?? []).map((o) => ({ id: o.id, q: o.ask })).filter((o) => o.q),
      parts: (parts ?? []).map((p) => {
        const { key, rows, ...pr } = p;
        return { ...pr, rows: rows?.map(({ key: _k, ...r }) => r) };
      }),
    };
  });
}

/* ---------- Автопроверка ---------- */

const norm = (v) => String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s-]/g, '').replace(/\s+/g, ' ').trim();
const sameSet = (a, b) => a.length === b.length
  && new Set(a).size === a.length
  && new Set(b).size === b.length
  && a.every((x) => b.includes(x));

export function scorePart(part, ans) {
  const max = part.max;
  if (ans == null || ans === '') return 0;
  switch (part.type) {
    case 'single': return ans === part.key ? max : 0;
    case 'multi': {
      const picks = Array.isArray(ans) ? ans : [];
      if (part.exact) return sameSet([...picks].sort(), [...part.key].sort()) ? max : 0;
      // Повтор одного варианта не должен давать дополнительный балл.
      // Каждый повтор сверх первого считается ошибочным выбором.
      const unique = [...new Set(picks)];
      const good = unique.filter((x) => part.key.includes(x)).length;
      const bad = picks.length - good;
      return Math.max(0, Math.min(max, good - bad));
    }
    case 'sort': {
      const m = ans && typeof ans === 'object' ? ans : {};
      return Object.entries(part.key).filter(([k, v]) => m[k] === v).length;
    }
    case 'select': {
      const m = ans && typeof ans === 'object' ? ans : {};
      return part.rows.filter((r) => m[r.id] === r.key).length;
    }
    case 'order': {
      const a = Array.isArray(ans) ? ans : [];
      const correct = a.filter((x, i) => x === part.key[i]).length;
      if (a.length === part.key.length && correct === part.key.length) return max;
      // Частичный балл: не менее 60% последовательности на своих местах.
      const threshold = Math.max(1, Math.ceil(part.key.length * 0.6));
      return correct >= threshold ? Math.max(1, Math.floor(max / 2)) : 0;
    }
    case 'roles': {
      const m = ans && typeof ans === 'object' ? ans : {};
      const good = Object.entries(part.key).filter(([k, v]) => m[k] === v).length;
      const bad = Object.entries(m).filter(([k, v]) => v && part.key[k] !== v).length;
      return Math.max(0, good - bad);
    }
    case 'text': {
      const m = ans && typeof ans === 'object' ? ans : {};
      const good = part.rows.filter((r) => m[r.id] && [].concat(r.key).some((k) => norm(k) === norm(m[r.id]))).length;
      if (part.tiers) return good === part.rows.length ? max : good >= part.tiers ? 1 : 0;
      return good;
    }
    case 'commas': {
      const a = Array.isArray(ans) ? [...ans].sort((x, y) => x - y) : [];
      const k = [...part.key].sort((x, y) => x - y);
      return a.length === k.length && a.every((x, i) => x === k[i]) ? max : 0;
    }
    case 'counts': {
      const m = ans && typeof ans === 'object' ? ans : {};
      const good = part.rows.filter((r) => Number(m[r.id]) === r.key).length;
      return Math.floor((max * good) / part.rows.length);
    }
    default: return 0;
  }
}

/** Баллы по слайдам: авто + оценка преподавателя. */
export function computeScores(t, state) {
  const ev = state.eval ?? {};
  const out = {};
  for (const s of t.slides) {
    const max = slideMax(s);
    if (!max) continue;
    const e = ev[s.id] ?? {};
    const auto = {};
    let autoSum = 0;
    for (const p of s.parts ?? []) {
      const answered = state.answers?.[`${s.id}.${p.id}`];
      const v = scorePart(p, answered);
      auto[p.id] = { score: v, max: p.max, answered: answered != null && answered !== '' };
      autoSum += v;
    }
    let oralSum = 0;
    for (const o of s.oral ?? []) oralSum += Math.max(0, Math.min(o.max, Number(e.oral?.[o.id]) || 0));
    const override = e.override != null && e.override !== '' ? Math.max(0, Math.min(max, Number(e.override))) : null;
    const touched = Object.values(auto).some((a) => a.answered) || (s.oral ?? []).some((o) => e.oral?.[o.id] != null) || override != null || !!e.status;
    out[s.id] = { touched, max, auto, autoSum, oralSum, score: override ?? autoSum + oralSum, overridden: override != null, status: STATUSES.includes(e.status) ? e.status : null, extra: !!s.extra };
  }
  return out;
}

export function summarize(t, state) {
  const sc = computeScores(t, state);
  let earned = 0; let max = 0; let extraEarned = 0; let extraMax = 0; let skipped = 0;
  const skills = new Map();
  for (const s of t.slides) {
    const r = sc[s.id];
    if (!r) continue;
    if (r.status === 'И') { skipped += r.max; continue; }
    if (s.extra) {
      extraEarned += r.score;
      extraMax += r.max;
      continue; // Дополнительные задания не меняют профиль основных компетенций.
    }
    earned += r.score;
    max += r.max;
    if (!s.skill) continue;
    const cur = skills.get(s.skill) ?? {
      skill: s.skill, score: 0, max: 0, statuses: [], touched: false,
      evidenceCount: 0, touchedSlides: 0,
    };
    cur.touched ||= r.touched;
    cur.evidenceCount += 1;
    if (r.touched) cur.touchedSlides += 1;
    cur.score += r.score;
    cur.max += r.max;
    if (r.status) cur.statuses.push(r.status);
    skills.set(s.skill, cur);
  }
  const areas = new Map();
  for (const sl of t.slides) {
    const r = sc[sl.id];
    if (!r || !sl.area || sl.extra || r.status === 'И') continue;
    const a = areas.get(sl.area) ?? { area: sl.area, score: 0, max: 0 };
    a.score += r.score; a.max += r.max; areas.set(sl.area, a);
  }
  const bySkill = [...skills.values()].map((x) => {
    const percent = x.max ? Math.round((x.score / x.max) * 100) : 0;
    const helped = x.statuses.some((st) => st === 'П' || st === 'Н');
    // Один блок — только предварительный сигнал, а не доказательство устойчивого навыка.
    const level = !x.max || !x.touched || x.touchedSlides < 2
      ? 'check'
      : percent >= 85 && !helped ? 'stable' : percent >= 60 ? 'unstable' : percent >= 25 ? 'forming' : 'none';
    return { ...x, percent, level };
  });
  return { earned, max, percent: max ? Math.round((earned / max) * 100) : 0, extraEarned, extraMax, skippedMax: skipped, bySkill, byArea: [...areas.values()] };
}

/* ---------- Сессии ---------- */

const parse = (row) => ({ ...row, state: JSON.parse(row.state || '{}') });
const baseState = () => ({ slide: 0, teacherSlide: 0, follow: false, answers: {}, eval: {}, notes: { reading: '', general: '' }, startedAt: now(), timer: { running: false, elapsed: 0, since: null } });

function ownStudent(studentId) {
  const row = getDb().prepare('SELECT id, full_name, grade FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!row) throw notFound('Ученик не найден');
  return row;
}
function ownSession(sessionId) {
  ensureDiagSchema();
  const row = getDb().prepare(`SELECT d.* FROM diag_sessions d JOIN students s ON s.id = d.student_id WHERE d.id = ? AND s.teacher_id = ?`).get(sessionId, teacherId());
  if (!row) throw notFound('Диагностика не найдена');
  return parse(row);
}
function bySessionToken(token) {
  ensureDiagSchema();
  const t = String(token || '');
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(t)) throw notFound('Ссылка не найдена');
  const row = getDb().prepare(`SELECT d.*, s.full_name FROM diag_sessions d JOIN students s ON s.id = d.student_id WHERE d.token = ?`).get(t);
  if (!row) throw notFound('Ссылка не найдена');
  return parse(row);
}
function save(row) {
  getDb().prepare('UPDATE diag_sessions SET state = ?, status = ?, diagnostic_id = ?, route_id = ?, updated_at = ? WHERE id = ?')
    .run(JSON.stringify(row.state), row.status, row.diagnostic_id ?? null, row.route_id ?? null, now(), row.id);
}
const firstName = (full) => String(full || '').trim().split(/\s+/)[0] || '';
const mapListItem = (r) => {
  const t = loadTemplate(r.template);
  const sum = summarize(t, r.state);
  return { id: r.id, studentId: r.student_id, template: r.template, title: t.title, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at, token: r.token, path: `/d/${r.token}`, earned: sum.earned, max: sum.max, percent: sum.percent, answered: Object.keys(r.state.answers ?? {}).length, diagnosticId: r.diagnostic_id ?? null, routeId: r.route_id ?? null };
};

export function createSession(studentId, { template } = {}) {
  ensureDiagSchema();
  const st = ownStudent(studentId);

  // Комплект выбирается строго по классу ученика. Молчаливый fallback на 3 класс
  // недопустим: он создаёт ложные результаты и неверный профиль навыков.
  let selectedTemplate;
  if (template) {
    selectedTemplate = loadTemplate(template);
    if (Number(selectedTemplate.grade) !== Number(st.grade)) {
      throw badRequest('Класс ученика не совпадает с классом диагностического комплекта', {
        studentGrade: st.grade,
        template: selectedTemplate.id,
        templateGrade: selectedTemplate.grade,
      });
    }
  } else {
    const matching = listTemplates()
      .filter((item) => Number(item.grade) === Number(st.grade))
      .sort((a, b) => a.id.localeCompare(b.id));
    if (!matching.length) {
      const availableGrades = [...new Set(listTemplates().map((item) => Number(item.grade)))].sort((a, b) => a - b);
      throw badRequest(`Для ${st.grade} класса пока нет диагностического комплекта`, {
        studentGrade: st.grade,
        availableGrades,
      });
    }
    selectedTemplate = loadTemplate(matching[0].id);
  }

  const selectedId = selectedTemplate.id;
  const db = getDb();
  // Незавершённую сессию продолжаем только для того же класса и комплекта.
  const open = db.prepare("SELECT * FROM diag_sessions WHERE student_id = ? AND status = 'active' AND template = ? ORDER BY created_at DESC LIMIT 1").get(studentId, selectedId);
  if (open) return mapListItem(parse(open));
  const sid = id('dgs');
  db.prepare('INSERT INTO diag_sessions (id, student_id, template, token, state, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(sid, st.id, selectedId, randomBytes(18).toString('base64url'), JSON.stringify(baseState()), now(), now());
  audit('diag.start', 'diag_session', sid, { template: selectedId, studentId: st.id, grade: st.grade });
  return mapListItem(ownSession(sid));
}

export function listSessions(studentId) {
  ensureDiagSchema();
  ownStudent(studentId);
  return getDb().prepare('SELECT * FROM diag_sessions WHERE student_id = ? ORDER BY created_at DESC').all(studentId).map((r) => mapListItem(parse(r)));
}

/** Все диагностики преподавателя (для списка на странице «Диагностика»). */
export function listAllSessions() {
  ensureDiagSchema();
  return getDb().prepare(`SELECT d.*, s.full_name FROM diag_sessions d JOIN students s ON s.id = d.student_id WHERE s.teacher_id = ? ORDER BY d.created_at DESC LIMIT 100`).all(teacherId())
    .map((r) => ({ ...mapListItem(parse(r)), studentName: r.full_name }));
}

export function teacherGet(sessionId) {
  const row = ownSession(sessionId);
  const t = loadTemplate(row.template);
  const st = getDb().prepare('SELECT id, full_name, grade FROM students WHERE id = ?').get(row.student_id);
  const state = { ...row.state, answers: Object.fromEntries(Object.entries(row.state.answers ?? {}).map(([k, v]) => [k, k.endsWith('.photo') ? true : v])) };
  const hasScan = Object.fromEntries(Object.keys(row.state.scans ?? {}).map((k) => [k, true]));
  state.scans = hasScan;
  return { session: mapListItem(row), student: { id: st.id, name: st.full_name, grade: st.grade }, template: t, state, scores: computeScores(t, row.state), summary: summarize(t, row.state) };
}

export function teacherUpdate(sessionId, body = {}) {
  const row = ownSession(sessionId);
  if (row.status === 'finished') throw badRequest('Диагностика уже завершена');
  const s = row.state;
  const t = loadTemplate(row.template);
  const known = new Set(t.slides.map((x) => x.id));
  if (Number.isInteger(body.teacherSlide)) s.teacherSlide = Math.max(0, Math.min(t.slides.length - 1, body.teacherSlide));
  if (typeof body.follow === 'boolean') s.follow = body.follow;
  if (body.timer && typeof body.timer === 'object') {
    const cur = s.timer ?? { running: false, elapsed: 0, since: null };
    if (body.timer.action === 'start' && !cur.running) s.timer = { running: true, elapsed: cur.elapsed, since: Date.now() };
    if (body.timer.action === 'pause' && cur.running) s.timer = { running: false, elapsed: cur.elapsed + Math.round((Date.now() - cur.since) / 1000), since: null };
    if (body.timer.action === 'reset') s.timer = { running: false, elapsed: 0, since: null };
  }
  if (body.scan && typeof body.scan === 'object') {
    const sl = t.slides.find((x) => x.id === body.scan.slideId);
    if (!sl?.scanSlot) throw badRequest('Для этого слайда скан не нужен');
    s.scans ??= {};
    if (body.scan.data === null) delete s.scans[sl.id];
    else if (typeof body.scan.data === 'string' && body.scan.data.startsWith('data:image/jpeg;base64,') && body.scan.data.length <= MAX_PHOTO) s.scans[sl.id] = body.scan.data;
    else throw badRequest('Скан должен быть изображением JPEG до 1,8 МБ');
  }
  if (body.notes && typeof body.notes === 'object') {
    for (const k of ['reading', 'general']) if (typeof body.notes[k] === 'string') s.notes[k] = body.notes[k].slice(0, 4000);
  }
  if (body.eval && typeof body.eval === 'object') {
    for (const [slideId, e] of Object.entries(body.eval)) {
      if (!known.has(slideId) || !e || typeof e !== 'object') continue;
      const cur = s.eval[slideId] ?? {};
      if ('status' in e) cur.status = STATUSES.includes(e.status) ? e.status : null;
      if (Array.isArray(e.errors)) cur.errors = e.errors.filter((x) => ERROR_TYPES.includes(x));
      if ('note' in e) cur.note = String(e.note ?? '').slice(0, 2000);
      if ('override' in e) cur.override = e.override === null || e.override === '' ? null : Number(e.override);
      if (e.oral && typeof e.oral === 'object') cur.oral = { ...(cur.oral ?? {}), ...Object.fromEntries(Object.entries(e.oral).map(([k, v]) => [k, Number(v) || 0])) };
      s.eval[slideId] = cur;
    }
  }
  save(row);
  return teacherGet(sessionId);
}

const ROUTE_HINTS = {
  'Орфография: безударные гласные, парные и непроизносимые согласные': 'Три группы орфограмм в корне; способы проверки: изменить форму, подобрать однокоренное.',
  'Состав слова: корень, родственные слова': 'Форма слова и однокоренные слова; выделение корня.',
  'Состав слова: морфемный разбор': 'Приставка, корень, суффикс, окончание — разбор по частям.',
  'Разделительные Ъ и Ь': 'Когда пишем Ъ, когда Ь; тренировка на подборе слов.',
  'Связность текста': 'Восстановление порядка событий, план рассказа.',
  'Лексика: антонимы, пословицы': 'Антонимы, смысл пословиц своими словами.',
  'Синтаксис: основа и словосочетание': 'Подлежащее и сказуемое; словосочетания внутри предложения.',
  'Морфология: род существительных': 'Определение рода, слова на мягкий знак.',
  'Приставки и предлоги': 'Слитно и раздельно: приставка или предлог.',
  'Типы предложений по цели высказывания': 'Повествовательные, вопросительные, побудительные.',
  'Фонетика: звуки и буквы': 'Звуко-буквенный разбор; буквы е, ё, ю, я.',
  'Фразеологизмы': 'Устойчивые выражения и их значение.',
  'Понимание прочитанного': 'Вопросы к тексту: причина и следствие, детали.',
  'Связная письменная речь': 'Пересказ и изложение по плану.',
};

export function finishSession(sessionId) {
  const row = ownSession(sessionId);
  if (row.status === 'finished') return teacherGet(sessionId);
  const t = loadTemplate(row.template);
  const sum = summarize(t, row.state);
  const LV = { stable: 'устойчиво', unstable: 'нестабильно', forming: 'формируется', none: 'не выявлено', check: 'нужна проверка' };
  const errsBy = new Map();
  for (const sl of t.slides) {
    if (sl.extra || !sl.skill) continue;
    for (const er of row.state.eval?.[sl.id]?.errors ?? []) {
      errsBy.set(sl.skill, [...(errsBy.get(sl.skill) ?? []), er]);
    }
  }
  const sections = sum.bySkill.filter((x) => x.max > 0).map((x) => ({
    skill: x.skill,
    score: x.percent,
    comment: `${LV[x.level]} · ${x.score} из ${x.max}${x.statuses.length ? ` · статусы: ${x.statuses.join(' ')}` : ''}${errsBy.has(x.skill) ? ` · ошибки: ${[...new Set(errsBy.get(x.skill))].join(', ')}` : ''}`,
  }));
  const diag = createDiagnostic(row.student_id, {
    title: t.title,
    sections,
    notes: [row.state.notes?.general, row.state.notes?.reading && `Чтение: ${row.state.notes.reading}`].filter(Boolean).join('\\n'),
  });
  row.status = 'finished';
  row.diagnostic_id = diag.id;
  row.route_id = null;
  save(row);
  audit('diag.finish', 'diag_session', sessionId, { diagnosticId: diag.id, routeId: null, routeRequiresTeacherApproval: true });
  return teacherGet(sessionId);
}

/** Создаёт предварительный маршрут только после отдельного действия преподавателя. */
export function createRouteFromDiagnostic(sessionId) {
  const row = ownSession(sessionId);
  if (row.status !== 'finished') throw badRequest('Сначала завершите диагностику и проверьте результаты');
  if (row.route_id) return teacherGet(sessionId);

  const t = loadTemplate(row.template);
  const sum = summarize(t, row.state);
  const weak = sum.bySkill
    .filter((x) => x.max > 0 && x.touchedSlides > 0 && x.percent < 70 && x.skill)
    .sort((a, b) => a.percent - b.percent);
  if (!weak.length) return teacherGet(sessionId);

  const route = createRoute(row.student_id, {
    title: `Предварительный маршрут после диагностики · ${t.grade} класс`,
    goal: 'Проверить и закрепить предварительные сигналы диагностики; шаги подтверждает преподаватель',
    steps: weak.map((w) => ({
      title: `Проверить и закрепить: ${w.skill}`,
      description: [
        ROUTE_HINTS[w.skill] ?? 'Подобрать короткое задание по этому навыку и разобрать ход решения.',
        `На диагностике результат: ${w.percent >= 45 ? 'ниже ожидаемого, местами с поддержкой' : 'низкий по этому блоку'}.`,
        w.touchedSlides < 2
          ? 'Это предварительный сигнал по одному диагностическому блоку; подтвердите отдельным заданием, прежде чем считать пробел устойчивым.'
          : 'Сверьте вывод с работами ученика и наблюдениями преподавателя.',
      ].join(' '),
      skill: w.skill,
    })),
  });
  row.route_id = route.id;
  save(row);
  audit('diag.route.create', 'diag_session', sessionId, {
    diagnosticId: row.diagnostic_id ?? null,
    routeId: route.id,
    stepCount: route.steps.length,
    teacherApproved: true,
  });
  return teacherGet(sessionId);
}

export function deleteSession(sessionId) {
  ownSession(sessionId);
  getDb().prepare('DELETE FROM diag_sessions WHERE id = ?').run(sessionId);
  audit('diag.delete', 'diag_session', sessionId);
  return { ok: true };
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function protocolCsv(sessionId) {
  const g = teacherGet(sessionId);
  const rows = [['Задание', 'Макс. балл', 'Балл ученика', 'Статус (С/У/П/Н/И)', 'Наблюдение']];
  for (const s of g.template.slides) {
    const r = g.scores[s.id];
    if (!r) continue;
    rows.push([`${s.n}. ${s.title}${s.extra ? ' (доп.)' : ''}`, r.max, r.score, r.status ?? '', g.state.eval?.[s.id]?.note ?? '']);
  }
  rows.push(['ИТОГО (без доп. блока и тем со статусом И)', g.summary.max, g.summary.earned, '', `${g.summary.percent}%`]);
  return `﻿${rows.map((r) => r.map(csvCell).join(';')).join('\r\n')}`;
}

/* ---------- Ученик (по токену) ---------- */

export function studentView(token) {
  const row = bySessionToken(token);
  const t = loadTemplate(row.template);
  return { name: firstName(row.full_name), title: t.title, status: row.status, slides: studentSlides(t), scans: row.state.scans ?? {}, answers: row.state.answers ?? {}, teacherSlide: row.state.teacherSlide ?? 0, follow: !!row.state.follow };
}

export function studentSync(token, body = {}) {
  const row = bySessionToken(token);
  const t = loadTemplate(row.template);
  if (row.status === 'finished') return { status: 'finished', teacherSlide: row.state.teacherSlide, follow: !!row.state.follow };
  const valid = new Map();
  for (const s of t.slides) for (const p of s.parts ?? []) valid.set(`${s.id}.${p.id}`, p);
  for (const s of t.slides) if (s.kind === 'retell' || s.kind === 'writing') valid.set(`${s.id}.photo`, { type: 'photo' }), valid.set(`${s.id}.notebook`, { type: 'flag' });
  let changed = false;
  if (body.answers && typeof body.answers === 'object') {
    for (const [k, v] of Object.entries(body.answers)) {
      const p = valid.get(k);
      if (!p) continue;
      if (p.type === 'photo') {
        if (typeof v === 'string' && v.startsWith('data:image/jpeg;base64,') && v.length <= MAX_PHOTO) { row.state.answers[k] = v; changed = true; }
        continue;
      }
      if (JSON.stringify(v).length > 4000) continue;
      row.state.answers[k] = v; changed = true;
    }
  }
  if (Number.isInteger(body.slide)) { row.state.slide = Math.max(0, Math.min(t.slides.length - 1, body.slide)); changed = true; }
  if (changed) save(row);
  return { status: row.status, teacherSlide: row.state.teacherSlide ?? 0, follow: !!row.state.follow };
}

export function teacherScan(sessionId, slideId) {
  const v = ownSession(sessionId).state.scans?.[String(slideId)];
  if (!v) throw notFound('Скана нет');
  return { data: v };
}

export function teacherPhoto(sessionId, slideId) {
  const row = ownSession(sessionId);
  const v = row.state.answers?.[`${String(slideId)}.photo`];
  if (!v) throw notFound('Фото нет');
  return { data: v };
}

export function registerDiagRoutes(api) {
  api.get('/api/diag/templates', () => listTemplates());
  api.get('/api/audit', (req, { query }) => listAudit(query.limit));
  api.get('/api/diag/error-types', () => ERROR_TYPES);
  api.get('/api/diag/sessions', () => listAllSessions());
  api.post('/api/students/:id/diag', (req, { params, body }) => createSession(params.id, body ?? {}));
  api.get('/api/students/:id/diag', (req, { params }) => listSessions(params.id));
  api.get('/api/diag/sessions/:id', (req, { params }) => teacherGet(params.id));
  api.patch('/api/diag/sessions/:id', (req, { params, body }) => teacherUpdate(params.id, body ?? {}));
  api.post('/api/diag/sessions/:id/finish', (req, { params, body }) => finishSession(params.id, body ?? {}));
  api.post('/api/diag/sessions/:id/route', (req, { params }) => createRouteFromDiagnostic(params.id));
  api.get('/api/diag/sessions/:id/scan/:slide', (req, { params }) => teacherScan(params.id, params.slide));
  api.get('/api/diag/sessions/:id/photo/:slide', (req, { params }) => teacherPhoto(params.id, params.slide));
  api.delete('/api/diag/sessions/:id', (req, { params }) => deleteSession(params.id));
  api.get('/api/diag/sessions/:id/protocol.csv', (req, { params, res }) => {
    res.setHeader('content-type', 'text/csv; charset=utf-8');
    res.setHeader('content-disposition', 'attachment; filename="protocol.csv"');
    return { raw: protocolCsv(params.id) };
  });
  // Ученический контур: без входа, только по токену сессии.
  api.get('/api/student/diag/:token', (req, { params }) => studentView(params.token));
  api.post('/api/student/diag/:token/sync', (req, { params, body }) => studentSync(params.token, body ?? {}));
}

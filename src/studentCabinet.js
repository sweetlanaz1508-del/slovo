import { getDb } from './db.js';
import { badRequest, notFound, now } from './util.js';
import { requireStudent } from './studentRoutes.js';
import { practiceFor, checkAnswer, verdict } from './practice.js';

// Кабинет ученика: «Мои темы», страница темы, прогресс, оформление.
// Всё считается только по данным самого ученика. Проценты и сравнения с другими не показываются.
// Статус темы всегда с основанием: ученик видит, на чём он держится.

// Темы ученика берутся из тем преподавателя (таблица topics) и связанных с ними умений.
// Собственного списка тем здесь нет: пока преподаватель не добавил или не загрузил утверждённое планирование, список пуст.
function teacherTopics(tid, grade) {
  const db = getDb();
  const rows = db.prepare('SELECT id, name, area, grade_min FROM topics WHERE teacher_id = ? AND grade_min <= ? AND grade_max >= ? ORDER BY area, rowid').all(tid, grade, grade);
  const sk = db.prepare('SELECT sk.name AS name, sk.area AS area FROM topic_skills ts JOIN skills sk ON sk.id = ts.skill_id WHERE ts.topic_id = ?');
  return rows.map((r) => ({ key: r.id, grade, section: r.area || 'Без раздела', topic: r.name, skills: sk.all(r.id) }));
}

const levelOf = (m) => (Number(m) >= 75 ? 'sure' : Number(m) >= 45 ? 'hint' : 'gap');
// Порог перехода к следующей теме: среднее освоение умений темы не ниже 80%.
export const GATE = 80;
const LEVEL_TEXT = { sure: 'делает уверенно', hint: 'получается с подсказкой', gap: 'пока не освоено' };
export const TOPIC_STATUS = { todo: 'Предстоит изучить', learning: 'Изучаем сейчас', review: 'Нужно повторить', done: 'Освоено' };

const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е');

function studentRow(studentId) {
  const s = getDb().prepare('SELECT id, grade, teacher_id FROM students WHERE id = ?').get(studentId);
  if (!s) throw notFound('Ученик не найден');
  return s;
}

function gradeTopics(grade, tid) {
  return teacherTopics(tid, grade);
}

function context(studentId) {
  const db = getDb();
  const st = studentRow(studentId);
  const skillRows = db
    .prepare(
      `SELECT s.name, ss.mastery, ss.attempts, ss.due_at, ss.last_practice_at
       FROM student_skill_state ss JOIN skills s ON s.id = ss.skill_id WHERE ss.student_id = ?`,
    )
    .all(studentId);
  const skills = new Map(skillRows.map((r) => [norm(r.name), r]));
  const lessons = db
    .prepare("SELECT id, starts_at, topic, status FROM lessons WHERE student_id = ? AND status != 'cancelled'")
    .all(studentId);
  const assignments = db
    .prepare("SELECT id, title, topic, skill, status, due_at FROM assignments WHERE student_id = ? AND status IN ('published','submitted','checked','returned')")
    .all(studentId);
  return { st, skills, lessons, assignments };
}

function lessonsOn(ctx, name) {
  const n = norm(name);
  return ctx.lessons.filter((l) => l.topic && (norm(l.topic).includes(n) || n.includes(norm(l.topic))));
}

function topicState(ctx, topic) {
  const linked = topic.skills.map((s) => ({ name: s.name, st: ctx.skills.get(norm(s.name)) })).filter((x) => x.st && x.st.attempts > 0);
  const on = lessonsOn(ctx, topic.topic);
  const held = on.filter((l) => l.status === 'done' || l.status === 'completed');
  const planned = on.filter((l) => l.status === 'planned' && new Date(l.starts_at) >= new Date(Date.now() - 3600000));
  const due = linked.filter((x) => x.st.due_at && x.st.due_at <= now());
  const pct = linked.length ? Math.round(linked.reduce((a, x) => a + x.st.mastery, 0) / linked.length) : null;
  const sure = linked.length && pct >= GATE && linked.every((x) => x.st.mastery >= 60);
  const gate = pct == null ? '' : pct >= GATE ? 'Порог 80% пройден.' : `До перехода к следующей теме осталось ${GATE - pct}% (порог ${GATE}%).`;
  if (!linked.length && !held.length && !planned.length) return { status: 'todo', reason: 'Этой темы в занятиях ещё не было.', pct, gate };
  if (sure && !due.length) return { status: 'done', reason: 'В заданиях уверенно справляетесь с умениями этой темы.', pct, gate };
  if (sure && due.length) return { status: 'review', reason: 'Тема освоена, но пора проверить, что она не забылась.', pct, gate };
  if (due.length) return { status: 'review', reason: 'Пора вернуться к теме и закрепить её.', pct, gate };
  if (planned.length && !linked.length) return { status: 'learning', reason: 'Тема стоит в ближайшем занятии.', pct, gate };
  if (held.length && !linked.length) return { status: 'learning', reason: 'Тема разбиралась на занятии.', pct, gate };
  return { status: 'learning', reason: 'Идёт работа: часть умений уже получается, часть — с подсказкой.', pct, gate };
}

export function studentTopics(studentId) {
  const ctx = context(studentId);
  const items = gradeTopics(ctx.st.grade, ctx.st.teacher_id).map((t) => {
    const s = topicState(ctx, t);
    return { key: t.key, name: t.topic, section: t.section, status: s.status, statusText: TOPIC_STATUS[s.status], reason: s.reason, pct: s.pct, gate: s.gate };
  });
  const counts = { todo: 0, learning: 0, review: 0, done: 0 };
  items.forEach((i) => { counts[i.status] += 1; });
  const sections = [...new Set(items.map((i) => i.section))];
  return { grade: ctx.st.grade, subject: 'Русский язык', counts, sections, items };
}

export function studentTopic(studentId, key) {
  const db = getDb();
  const ctx = context(studentId);
  const t = gradeTopics(ctx.st.grade, ctx.st.teacher_id).find((x) => x.key === key);
  if (!t) throw notFound('Тема не найдена');
  const s = topicState(ctx, t);
  const nTopic = norm(t.topic);
  const names = t.skills.map((x) => norm(x.name));
  const mats = db
    .prepare(
      `SELECT id, title, kind, body, url, tags FROM materials
       WHERE teacher_id = ? AND status = 'ready' AND publish_ok = 1 AND grade_min <= ? AND grade_max >= ? ORDER BY updated_at DESC LIMIT 200`,
    )
    .all(ctx.st.teacher_id, ctx.st.grade, ctx.st.grade)
    .filter((m) => {
      const hay = norm(`${m.title} ${m.tags}`);
      return hay.includes(nTopic) || names.some((n) => hay.includes(n));
    })
    .map((m) => ({ id: m.id, title: m.title, kind: m.kind, body: m.body, url: m.url }));
  const tasks = ctx.assignments
    .filter((a) => (a.topic && (norm(a.topic).includes(nTopic) || nTopic.includes(norm(a.topic)))) || (a.skill && names.includes(norm(a.skill))))
    .map((a) => ({ id: a.id, title: a.title, status: a.status, dueAt: a.due_at }));
  const lessons = lessonsOn(ctx, t.topic).map((l) => ({ id: l.id, startsAt: l.starts_at, status: l.status }));
  return {
    key: t.key, name: t.topic, section: t.section, grade: t.grade,
    status: s.status, statusText: TOPIC_STATUS[s.status], reason: s.reason, pct: s.pct, gate: s.gate,
    skills: t.skills.map((x) => {
      const r = ctx.skills.get(norm(x.name));
      const level = r && r.attempts > 0 ? levelOf(r.mastery) : null;
      return { name: x.name, level, levelText: level ? LEVEL_TEXT[level] : 'ещё не проверяли' };
    }),
    materials: mats,
    assignments: tasks,
    lessons,
  };
}

const BADGES = [
  { id: 'first-lesson', title: 'Первое занятие', test: (m) => m.lessons >= 1, hint: 'Проведи первое занятие' },
  { id: 'five-lessons', title: 'Пять занятий', test: (m) => m.lessons >= 5, hint: 'Проведи пять занятий' },
  { id: 'first-task', title: 'Первое проверенное задание', test: (m) => m.checked >= 1, hint: 'Сдай задание и получите проверку' },
  { id: 'five-tasks', title: 'Пять проверенных заданий', test: (m) => m.checked >= 5, hint: 'Получи проверку пяти заданий' },
  { id: 'first-sure', title: 'Первое уверенное умение', test: (m) => m.sure >= 1, hint: 'Доведи одно умение до уверенного' },
  { id: 'first-topic', title: 'Первая освоенная тема', test: (m) => m.topicsDone >= 1, hint: 'Освой одну тему целиком' },
  { id: 'five-topics', title: 'Пять освоенных тем', test: (m) => m.topicsDone >= 5, hint: 'Освой пять тем' },
];

export function studentProgress(studentId) {
  const db = getDb();
  const topics = studentTopics(studentId);
  const ctx = context(studentId);
  const byLevel = { sure: 0, hint: 0, gap: 0 };
  const skills = db
    .prepare(
      `SELECT s.name, s.area, ss.mastery, ss.last_practice_at FROM student_skill_state ss JOIN skills s ON s.id = ss.skill_id
       WHERE ss.student_id = ? AND ss.attempts > 0 ORDER BY s.area, s.name`,
    )
    .all(studentId)
    .map((r) => {
      const level = levelOf(r.mastery);
      byLevel[level] += 1;
      return { name: r.name, area: r.area, level, levelText: LEVEL_TEXT[level], lastAt: r.last_practice_at };
    });
  const lessons = ctx.lessons.filter((l) => l.status === 'done' || l.status === 'completed').length;
  const checked = ctx.assignments.filter((a) => a.status === 'checked').length;
  const metrics = { lessons, checked, sure: byLevel.sure, topicsDone: topics.counts.done };
  const badges = BADGES.map((b) => ({ id: b.id, title: b.title, hint: b.hint, earned: b.test(metrics) }));
  const recent = db
    .prepare(
      `SELECT a.title, a.updated_at FROM assignments a WHERE a.student_id = ? AND a.status = 'checked' ORDER BY a.updated_at DESC LIMIT 5`,
    )
    .all(studentId)
    .map((r) => ({ title: r.title, at: r.updated_at }));
  return {
    grade: topics.grade,
    topics: topics.counts,
    totalTopics: topics.items.length,
    skills, skillCounts: byLevel,
    lessons, checked,
    badges,
    recent,
    note: 'Это твой личный путь. Здесь нет оценок и сравнения с другими учениками.',
  };
}

/* ---------- Оформление ---------- */
export const THEMES = ['auto', 'light', 'dark'];
export const WALLPAPERS = ['plain', 'dots', 'waves', 'paper', 'dawn', 'forest', 'night', 'grid', 'space', 'sea', 'mountains', 'city', 'aurora', 'garden', 'candy', 'books', 'custom'];

function ensurePrefsTable() {
  getDb().exec(`CREATE TABLE IF NOT EXISTS student_prefs (
    student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
    theme TEXT NOT NULL DEFAULT 'auto',
    wallpaper TEXT NOT NULL DEFAULT 'dawn',
    updated_at TEXT NOT NULL
  )`);
  try { getDb().exec("ALTER TABLE student_prefs ADD COLUMN image TEXT NOT NULL DEFAULT ''"); } catch { /* столбец уже есть */ }
}

export function getPrefs(studentId) {
  ensurePrefsTable();
  const r = getDb().prepare('SELECT theme, wallpaper, image FROM student_prefs WHERE student_id = ?').get(studentId);
  return { theme: r?.theme ?? 'auto', wallpaper: r?.wallpaper ?? 'dawn', image: r?.image ?? '', themes: THEMES, wallpapers: WALLPAPERS };
}

export function setPrefs(studentId, body) {
  ensurePrefsTable();
  const cur = getPrefs(studentId);
  const theme = body.theme ?? cur.theme;
  const wallpaper = body.wallpaper ?? cur.wallpaper;
  if (!THEMES.includes(theme)) throw badRequest('Такой темы оформления нет');
  if (!WALLPAPERS.includes(wallpaper)) throw badRequest('Такого фона нет');
  const image = body.image === undefined ? cur.image : String(body.image ?? '');
  if (image && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) throw badRequest('Своя картинка: PNG, JPG или WebP');
  if (image.length > 1_400_000) throw badRequest('Картинка слишком большая: уменьшите её');
  if (wallpaper === 'custom' && !image) throw badRequest('Сначала загрузите свою картинку');
  getDb()
    .prepare(
      `INSERT INTO student_prefs (student_id, theme, wallpaper, image, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(student_id) DO UPDATE SET theme = excluded.theme, wallpaper = excluded.wallpaper, image = excluded.image, updated_at = excluded.updated_at`,
    )
    .run(studentId, theme, wallpaper, image, now());
  return getPrefs(studentId);
}

/* ---------- Уведомления на главной ---------- */
export function studentNotices(studentId) {
  const db = getDb();
  const out = [];
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  db.prepare("SELECT title, published_at FROM assignments WHERE student_id = ? AND status = 'published' AND published_at >= ? ORDER BY published_at DESC LIMIT 3")
    .all(studentId, since).forEach((a) => out.push({ kind: 'task', text: `Новое задание: ${a.title}`, at: a.published_at }));
  db.prepare("SELECT title, updated_at FROM assignments WHERE student_id = ? AND status = 'returned' ORDER BY updated_at DESC LIMIT 3")
    .all(studentId).forEach((a) => out.push({ kind: 'returned', text: `Задание вернули на доработку: ${a.title}`, at: a.updated_at }));
  db.prepare("SELECT title, updated_at FROM assignments WHERE student_id = ? AND status = 'checked' AND updated_at >= ? ORDER BY updated_at DESC LIMIT 3")
    .all(studentId, since).forEach((a) => out.push({ kind: 'checked', text: `Проверено: ${a.title}`, at: a.updated_at }));
  db.prepare(
    `SELECT c.kind, c.created_at, l.starts_at, l.topic FROM lesson_changes c JOIN lessons l ON l.id = c.lesson_id
     WHERE l.student_id = ? AND c.kind IN ('moved','cancelled') AND c.created_at >= ?
       AND c.created_at = (SELECT MAX(c2.created_at) FROM lesson_changes c2 WHERE c2.lesson_id = c.lesson_id AND c2.kind IN ('moved','cancelled'))
     ORDER BY c.created_at DESC LIMIT 3`,
  ).all(studentId, since).forEach((c) => out.push({ kind: c.kind, text: c.kind === 'moved' ? `Занятие перенесено на ${new Date(c.starts_at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Занятие отменено', at: c.created_at }));
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 6);
}

export function registerStudentCabinetRoutes(api) {
  api.get('/api/student/topics', (req) => studentTopics(requireStudent(req)));
  api.get('/api/student/topics/:key', (req, { params }) => studentTopic(requireStudent(req), params.key));
  api.get('/api/student/topics/:key/practice', (req, { params }) => practiceFor(requireStudent(req), params.key));
  api.post('/api/student/topics/:key/practice/check', (req, { params, body }) => checkAnswer(requireStudent(req), params.key, body ?? {}));
  api.post('/api/student/topics/:key/practice/verdict', (req, { params, body }) => verdict(requireStudent(req), params.key, body ?? {}));
  api.get('/api/student/progress', (req) => studentProgress(requireStudent(req)));
  api.get('/api/student/prefs', (req) => getPrefs(requireStudent(req)));
  api.put('/api/student/prefs', (req, { body }) => setPrefs(requireStudent(req), body ?? {}));
  api.get('/api/student/notices', (req) => studentNotices(requireStudent(req)));
}

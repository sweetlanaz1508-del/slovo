// Урок, который собирается сам: темы из программы класса и из истории ошибок ученика.
// Нет таймера и подсказок. Тема закрывается при 90% верных (не меньше 10 ответов), иначе работа продолжается.
// Правило темы остаётся на экране, пока освоение ниже 70%.
import { getDb } from './db.js';
import { badRequest, id, notFound } from './util.js';
import { teacherId } from './repo.js';
import { planDoc } from './base.js';
import { recordAttempt, studentSkillProfile } from './intellect.js';
import { modeOf, matchAnswer } from './practice.js';
import { diagnose, questionFor, restateFor, guideSteps } from './socratic.js';

export const DONE_PCT = 90;
export const DONE_MIN = 10;
export const HIDE_RULE_AT = 70;
const isDraft = (x) => /draft|needs-teacher-check/.test(JSON.stringify(x.verificationStatus ?? ''));
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е');
const toks = (t) => norm(t).split(/[^а-яa-z0-9]+/).filter((w) => w.length > 1 && !['при', 'для', 'над', 'под'].includes(w)).map((w) => w.slice(0, 5));

function student(studentId) {
  const s = getDb().prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!s) throw notFound('Ученик не найден');
  return s;
}

function docFor(grade) {
  const doc = planDoc(grade);
  if (!doc) throw badRequest('Для этого класса нет учебного плана');
  const mats = new Map((doc.materials?.topics || []).map((t) => [t.n, t]));
  const topics = (doc.topics || []).map((t) => ({ n: t.n, title: t.title, mat: mats.get(t.n) || null }))
    .filter((t) => t.mat && (t.mat.exercises || []).some((e) => !isDraft(e)));
  return { topics };
}

function skillIdFor(title) {
  const db = getDb(); const tid = teacherId();
  const f = db.prepare('SELECT id FROM skills WHERE teacher_id = ? AND name = ?').get(tid, title);
  if (f) return f.id;
  const sid = id('skl');
  db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)').run(sid, tid, title, 'Тематический план', new Date().toISOString());
  return sid;
}

function history(studentId) {
  const rows = getDb().prepare("SELECT correct, note FROM practice_attempts WHERE student_id = ? AND teacher_id = ? AND note LIKE 'ref:%' ORDER BY created_at").all(studentId, teacherId());
  const last = new Map();
  for (const r of rows) last.set(r.note, r.correct ? 1 : 0);
  return last; // ref → последний результат
}

function stats(studentId) {
  const m = new Map();
  for (const s of studentSkillProfile(studentId).skills || []) m.set(norm(s.skill), s);
  return m;
}

const ruleOut = (r) => ({ title: r.title, text: r.text, example: r.example || '', trick: r.trick || '', src: String(r.src || ''), quote: r.verbatim === true && r.sourceType !== 'slovo-original' });
function blockFor(t, st) {
  const s = st.get(norm(t.title));
  return {
    n: t.n, title: t.title,
    mastery: s ? Math.round(s.mastery) : 0, attempts: s ? s.attempts : 0,
    rules: (t.mat.rules || []).filter((r) => !isDraft(r)).map(ruleOut),
    memos: (t.mat.memos || []).slice(0, 2),
  };
}

/** Темы программы класса ученика, по которым есть задания: для выбора учителем. */
export function planTopics(studentId) {
  const s = student(studentId);
  return docFor(s.grade).topics.map((t) => ({ n: t.n, title: t.title }));
}

/** Что предложить, когда тема не названа, и с чего начать. */
export function sessionStart(studentId, body = {}) {
  const s = student(studentId);
  const { topics } = docFor(s.grade);
  const st = stats(studentId);
  const asked = String(body.topics ?? '').split(/[\n;]+/).map((x) => x.trim()).filter(Boolean).slice(0, 6);
  const exam = /огэ|егэ/i.test(`${s.goals ?? ''}`) ? (/егэ/i.test(s.goals) ? 'ЕГЭ' : 'ОГЭ') : '';
  const base = { student: s.full_name, grade: s.grade, exam, examNote: exam ? `Цель — ${exam}: задания КИМ ФИПИ в базе пока не загружены, идут задания по программе.` : '' };
  const hasHistory = [...st.values()].some((x) => x.attempts > 0);

  if (Array.isArray(body.topicNs) && body.topicNs.length) {
    const want = new Set(body.topicNs.map(Number));
    return { ...base, mode: 'topics', blocks: topics.filter((t) => want.has(t.n)).map((t) => blockFor(t, st)), missing: [] };
  }
  if (asked.length) {
    const found = []; const missing = [];
    for (const a of asked) {
      const hs = new Set(toks(a));
      let best = null; let bs = 0;
      for (const t of topics) {
        const w = toks([t.title, ...(t.mat.rules || []).map((r) => r.title), ...(t.mat.exercises || []).map((e) => e.kind)].join(' '));
        const sc = w.filter((x) => hs.has(x)).length;
        if (sc > bs) { best = t; bs = sc; }
      }
      if (best && !found.includes(best)) found.push(best); else if (!best) missing.push(a);
    }
    return { ...base, mode: 'topics', blocks: found.map((t) => blockFor(t, st)), missing };
  }
  if (!hasHistory) {
    // Первый урок: проверочная работа по ближайшим темам программы
    const pick = topics.filter((t) => (t.mat.exercises || []).length).slice(0, 8);
    return { ...base, mode: 'check', rulesDefault: false, blocks: pick.map((t) => blockFor(t, st)), note: 'Первое занятие: проверочная работа по темам программы класса. По её итогам соберу профиль ученика.' };
  }
  const weak = topics.filter((t) => { const x = st.get(norm(t.title)); return x && x.attempts > 0 && x.mastery < 60; }).map((t) => blockFor(t, st)).sort((a, b) => a.mastery - b.mastery).slice(0, 4);
  const touched = new Set(topics.filter((t) => st.get(norm(t.title))?.attempts > 0).map((t) => t.n));
  const nextTopics = topics.filter((t) => !touched.has(t.n)).slice(0, 3).map((t) => blockFor(t, st));
  const options = [];
  if (weak.length) options.push({ label: 'Разбор прошлых ошибок', why: `Проседают: ${weak.map((b) => b.title).join('; ')}`, blocks: weak });
  if (nextTopics.length) options.push({ label: 'Следующие темы программы', why: nextTopics.map((b) => b.title).join('; '), blocks: nextTopics });
  if (!options.length) options.push({ label: 'Закрепить пройденное', why: 'Все начатые темы освоены, повторяем самые давние', blocks: topics.filter((t) => touched.has(t.n)).slice(0, 3).map((t) => blockFor(t, st)) });
  return { ...base, mode: 'suggest', options };
}

// Формат задания: устно, письменно, диктант или короткий ответ. Нужен, чтобы урок не сводился к тестам.
const formatOf = (e, mode) => {
  const t = `${e.kind} ${e.instr}`.toLowerCase();
  if (/диктант/.test(t)) return 'dictation';
  if (mode !== 'self') return 'short';
  if (/сочин|изложен|мини-текст|напиши текст|текст-рассужд|письменн/.test(t)) return 'write';
  if (/устно|расскаж|объясни|докажи|прочита|выразительн|пересказ|ответь на вопрос/.test(t)) return 'speak';
  return mode === 'self' ? 'write' : 'short';
};
export const FORMAT_LABEL = { speak: 'Устно', write: 'Письменно', dictation: 'Диктант', short: 'Короткий ответ' };

// Практические задания из правил темы. Индексы 1000 и выше: это не упражнения базы, а устные и письменные задания.
function synth(t) {
  const res = []; const rules = (t.mat.rules || []).filter((r) => !isDraft(r)).slice(0, 4);
  rules.forEach((r, ri) => {
    const ex = 1000 + ri * 10;
    res.push({ ex, i: 0, fmt: 'speak', kind: 'Устный ответ', instr: 'Ответь устно, как на уроке.', text: `Расскажи правило «${r.title}» своими словами и приведи три примера.` });
    const ch = String(r.example || '').split(/\s*;\s*|\s*,\s+/).map((x) => x.trim()).filter(Boolean);
    ch.filter((w) => w.split(/\s+/).length <= 3 && !/[:«»]/.test(w)).slice(0, 2).forEach((w, j) => res.push({ ex, i: 1 + j, fmt: 'speak', kind: 'Устный разбор', instr: 'Объясни устно, почему слово пишется именно так.', text: w }));
    res.push({ ex, i: 5, fmt: 'write', kind: 'Письменное задание', instr: 'Запиши в тетради.', text: `Придумай и запиши два предложения, где используется правило «${r.title}». Подчеркни нужные слова.` });
  });
  return res;
}

/** Задания темы: сначала те, что ученик делал неверно, затем новые, затем остальные. */
export function sessionItems(studentId, n, query = {}) {
  const s = student(studentId);
  const { topics } = docFor(s.grade);
  const t = topics.find((x) => x.n === Number(n));
  if (!t) throw notFound('Тема не найдена');
  const hist = history(studentId);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 40);
  const skip = new Set(String(query.skip ?? '').split(',').filter(Boolean));
  const per = Math.max(0, Number(query.per) || 0);
  const out = [];
  (t.mat.exercises || []).forEach((e, ex) => {
    if (isDraft(e) || e.stage === 'Рефлексия' || /оцени себя|самооценк/i.test(`${e.kind} ${e.instr}`)) return;
    const dict = /диктант/i.test(e.kind);
    (e.items || []).forEach((raw, i) => {
      const [text, teacher = ''] = String(raw).split('||');
      const ref = `ref:${s.grade}:${t.n}:${ex}:${i}`;
      if (skip.has(`${ex}:${i}`)) return;
      const h = hist.has(ref) ? hist.get(ref) : -1;
      const md = modeOf(raw, (e.answers || [])[i]);
      if (md === 'self' && query.self !== '1') return; // ученик сам себя не оценивает: только задания, которые проверяет учитель
      out.push({ ex, i, text, teacher, instr: e.instr, kind: e.kind, mode: md, fmt: formatOf(e, md), rank: ((h === 0 ? 0 : h === -1 ? 1 : 2) - (Number(query.like) === ex && h !== 0 ? 0.6 : 0)) + (dict ? 0.5 : 0) + (e.levelId === 'basic' || !e.levelId ? 0 : 0.1) });
    });
  });
  // Устные и письменные задания по правилам темы (из данных базы, без выдуманных фактов)
  (query.self === '1' ? synth(t) : []).forEach((x, k) => {
    const ref = `ref:${s.grade}:${t.n}:${x.ex}:${x.i}`;
    if (skip.has(`${x.ex}:${x.i}`)) return;
    const h = hist.has(ref) ? hist.get(ref) : -1;
    out.push({ ...x, mode: 'self', rank: (h === 0 ? 0 : h === -1 ? 1.2 : 2.2) + k * 0.001 });
  });
  out.sort((a, b) => a.rank - b.rank);
  // Практические форматы (устно, письменно, диктант) чередуются с короткими ответами; тестового формата не больше половины
  const kinds = new Map();
  const pickFrom = (arr) => { const r = []; for (const it of arr) { const c = kinds.get(it.ex) || 0; if (per && c >= per) continue; kinds.set(it.ex, c + 1); r.push(it); } return r; };
  const prac = pickFrom(out.filter((x) => x.fmt !== 'short')); const short = pickFrom(out.filter((x) => x.fmt === 'short'));
  const first = query.practice === 'more' || !query.practice ? prac : short;
  const items = [];
  for (let k = 0; items.length < limit && (k < prac.length || k < short.length); k += 1) {
    if (prac[k]) items.push(prac[k]);
    if (items.length < limit && short[k]) items.push(short[k]);
  }
  void first;
  items.forEach((it, k) => { items[k] = { ex: it.ex, i: it.i, text: it.text, teacher: it.teacher || '', instr: it.instr, kind: it.kind, mode: it.mode, fmt: it.fmt, fmtLabel: FORMAT_LABEL[it.fmt], wasWrong: it.rank < 1 }; });
  // ступени наводящих вопросов для урока «вместе»: без ответов, только вопросы по теме задания
  items.forEach((it) => { it.guide = guideSteps({ kind: it.kind, instr: it.instr, topic: t.title }); });
  return { n: t.n, title: t.title, items, left: Math.max(0, out.length - items.length) };
}

/** Проверка ответа. Ответ показывается после проверки. Для развёрнутых ответов нужна отметка преподавателя. */
export function sessionCheck(studentId, body = {}) {
  const s = student(studentId);
  const { topics } = docFor(s.grade);
  const t = topics.find((x) => x.n === Number(body.n));
  if (t && Number(body.ex) >= 1000) {
    const correct = body.verdict === 'right';
    const r = recordAttempt(studentId, { skillId: skillIdFor(t.title), source: 'lesson', correct, answer: '', note: `ref:${s.grade}:${t.n}:${Number(body.ex)}:${Number(body.i)}` });
    return { mode: 'self', key: '', correct, mastery: r.state ? Math.round(r.state.mastery) : null };
  }
  const e = t && (t.mat.exercises || [])[Number(body.ex)];
  const i = Number(body.i);
  if (!e || !(i >= 0) || i >= (e.items || []).length) throw notFound('Задание не найдено');
  const key = (e.answers || [])[i] ?? '';
  const mode = modeOf(e.items[i], key);
  const answer = String(body.answer ?? '').slice(0, 2000);
  let correct;
  if (mode === 'self' && body.verdict == null) return { mode, key, needVerdict: true };
  if (mode === 'self') correct = body.verdict === 'right';
  else { if (!answer.trim()) throw badRequest('Сначала запишите ответ'); correct = mode === 'stress' ? answer.trim() === String(key).trim() : matchAnswer(key, answer); }
  // Лестница вопросов. Попытка 1 пишется в статистику (честный первый ответ), попытки 2–3 нет.
  // Ключ скрыт, пока есть вопросы; после третьей попытки он показывается.
  const attempt = Math.max(1, Math.min(3, Number(body.attempt) || (body.retry === true ? 3 : 1)));
  const guided = body.guided === true && mode !== 'self';
  const qctx = { kind: e.kind, instr: e.instr, tags: (e.tags || []).join(' '), topic: t.title };
  if (attempt >= 2) {
    if (!correct && guided && attempt === 2) { const kind = diagnose(key, answer); return { mode, correct, retry: true, kind, question: questionFor(kind, 1, t.title, qctx) }; }
    return { mode, key, correct, retried: true, ...(correct ? {} : { restate: restateFor(qctx) }) };
  }
  const r = recordAttempt(studentId, { skillId: skillIdFor(t.title), source: 'lesson', correct, answer, note: `ref:${s.grade}:${t.n}:${Number(body.ex)}:${i}` });
  if (guided && !correct) {
    const kind = diagnose(key, answer);
    return { mode, correct, retry: true, kind, question: questionFor(kind, 0, t.title, qctx), mastery: r.state ? Math.round(r.state.mastery) : null };
  }
  return { mode, key, correct, mastery: r.state ? Math.round(r.state.mastery) : null };
}

/** Что делать после закрытия темы: сначала проседающие темы, затем очередь, затем следующая тема программы. */
export function sessionNext(studentId, body = {}) {
  const s = student(studentId);
  const { topics } = docFor(s.grade);
  const st = stats(studentId);
  const done = new Set((body.done || []).map(Number));
  const queue = (body.queue || []).map(Number).filter((n) => !done.has(n));
  const weak = topics.find((t) => !done.has(t.n) && !queue.includes(t.n) && (() => { const x = st.get(norm(t.title)); return x && x.attempts > 0 && x.mastery < 60; })());
  let pick = null; let why = '';
  if (queue.length) { pick = topics.find((t) => t.n === queue[0]); why = 'Следующая тема урока.'; }
  else if (weak) { pick = weak; why = 'Возвращаемся: эта тема проседает.'; }
  else {
    const touched = new Set(topics.filter((t) => st.get(norm(t.title))?.attempts > 0).map((t) => t.n));
    pick = topics.find((t) => !done.has(t.n) && !touched.has(t.n)); why = 'Новая тема программы.';
  }
  return pick ? { block: blockFor(pick, st), why } : { block: null, why: 'Темы закончились.' };
}

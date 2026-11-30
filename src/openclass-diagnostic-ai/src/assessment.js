import { normalizeText, levenshtein, containsPhrase, asciiDigits, tokens } from './text.js';
import { validateWork, validateSubmission, collectMisconceptions } from './validation.js';
import { ValidationError } from './errors.js';
import { resolveConfig } from './config.js';
import { SCHEMA_VERSION } from './constants.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => o != null && Object.hasOwn(o, k);

export function isEmptyAnswer(a, depth = 0) {
  if (depth > 4) return false;   // глубокие/циклические структуры не «пустые» (их отклонит проверка формата)
  if (a === undefined || a === null) return true;
  if (typeof a === 'string') return a.trim() === '';
  if (Array.isArray(a)) return a.length === 0;
  if (isObj(a)) return Object.values(a).every((x) => isEmptyAnswer(x, depth + 1));
  return false;
}

const base = (task, over) => ({
  taskId: task.id, skillId: task.skillId, type: task.type, difficulty: task.difficulty, purpose: task.purpose ?? null,
  answered: true, valid: true, correct: false, score: 0, completeness: 0,
  provisional: false, criteriaMet: [], criteriaMissed: [], errorTags: [], ...over
});

const tag = (kind, extra = {}) => ({ kind, hypothesis: false, ...extra });

function miscTag(id, miscs) {
  const m = miscs.get(id);
  return tag(m?.kind ?? 'unclassified', { misconceptionId: id });
}

const checkers = {
  single_choice(t, a, ctx) {
    if (typeof a !== 'string' || !t.options.some((o) => o.id === a)) return invalid(t);
    if (a === t.correct) return base(t, { correct: true, score: 1, completeness: 1 });
    const mid = has(t.distractorMisconceptions, a) ? t.distractorMisconceptions[a] : undefined;
    return base(t, { completeness: 1, errorTags: [mid ? miscTag(mid, ctx.miscs) : tag('unclassified')] });
  },
  multi_choice(t, a, ctx) {
    if (!Array.isArray(a) || !a.every((x) => t.options.some((o) => o.id === x))) return invalid(t);
    const picked = [...new Set(a)];
    const hits = picked.filter((x) => t.correct.includes(x)).length;
    const wrong = picked.filter((x) => !t.correct.includes(x));
    const score = Math.max(0, (hits - wrong.length) / t.correct.length);
    const correct = hits === t.correct.length && wrong.length === 0;
    const tags = [];
    if (!correct) {
      const mids = new Set(wrong.filter((w) => has(t.distractorMisconceptions, w)).map((w) => t.distractorMisconceptions[w]));
      for (const m of mids) tags.push(miscTag(m, ctx.miscs));
      if (!tags.length) tags.push(tag('unclassified'));
    }
    return base(t, { correct, score: round(score), completeness: round(hits / t.correct.length), errorTags: tags });
  },
  short_text(t, a, ctx) { return textCheck(t, a, ctx, t.matchMode ?? 'exact'); },
  error_correction(t, a, ctx) { return textCheck(t, a, ctx, t.matchMode ?? 'contains'); },
  numeric(t, a, ctx) {
    let v = a;
    if (typeof a === 'string') {
      const s = asciiDigits(a).trim().replace(/[\s\u00a0\u202f]/g, '').replace(/[\u2212\u2013\u2014]/g, '-').replace(',', '.');
      v = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) return invalid(t);
    const tol = t.tolerance ?? 0;
    const allowed = t.toleranceType === 'rel' ? tol * Math.abs(t.correct) : tol;
    if (Math.abs(v - t.correct) <= allowed + 1e-12) return base(t, { correct: true, score: 1, completeness: 1 });
    const kw = (t.knownWrong ?? []).find((k) => Math.abs(k.value - v) <= 1e-12);
    return base(t, { completeness: 1, errorTags: [kw ? miscTag(kw.misconceptionId, ctx.miscs) : tag('unclassified')] });
  },
  matching(t, a) {
    const leftIds = t.left.map((x) => x.id);
    const rightIds = new Set(t.right.map((x) => x.id));
    return mappingCheck(t, a, leftIds, rightIds);
  },
  classification(t, a) {
    return mappingCheck(t, a, t.items.map((x) => x.id), new Set(t.categories.map((x) => x.id)));
  },
  sequence(t, a) {
    const known = new Set(t.items.map((x) => x.id));
    if (!Array.isArray(a) || !a.every((x) => known.has(x)) || new Set(a).size !== a.length) return invalid(t);
    const n = t.correctOrder.length;
    const hits = a.filter((x, i) => t.correctOrder[i] === x).length;
    const correct = hits === n && a.length === n;
    return base(t, { correct, score: round(hits / n), completeness: round(a.length / n), errorTags: correct ? [] : [tag('unclassified')] });
  },
  explanation(t, a) { return rubricCheck(t, a, false); },
  extended(t, a) { return rubricCheck(t, a, true); }
};

function invalid(t) {
  return base(t, { valid: false, correct: false, score: 0, errorTags: [tag('invalid_format')] });
}

function round(x) { return Math.round(x * 1000) / 1000; }

function mappingCheck(t, a, fromIds, toSet) {
  if (!isObj(a) || !Object.entries(a).every(([k, v]) => fromIds.includes(k) && (v === '' || v === null || toSet.has(v)))) return invalid(t);
  const given = fromIds.filter((k) => a[k]);
  const hits = fromIds.filter((k) => a[k] === t.correct[k]).length;
  const correct = hits === fromIds.length;
  return base(t, { correct, score: round(hits / fromIds.length), completeness: round(given.length / fromIds.length), errorTags: correct ? [] : [tag('unclassified')] });
}

function textCheck(t, a, ctx, mode) {
  if (typeof a !== 'string') return invalid(t);
  const nopts = t.normalization ?? {};
  const n = normalizeText(a, nopts);
  const accepted = t.accepted.map((x) => normalizeText(x, nopts));
  const wrongHit = (t.knownWrong ?? []).find((k) => {
    const w = normalizeText(k.text, nopts);
    return mode === 'contains' ? containsPhrase(n, w) : n === w;
  });
  // «contains»: верное слово в короткой фразе. Отрицание перед ним («не водой») не засчитывается;
  // слишком длинный ответ (перечисление вариантов «на удачу») — тоже (maxExtraWords, по умолчанию 3).
  const NEG = new Set(['не', 'нет', 'нельзя', 'ни']);
  const nt = tokens(n);
  const extraOk = (x) => nt.length - tokens(x).length <= (t.maxExtraWords ?? 3);
  const negated = (x) => { const xt = tokens(x); for (let i = 0; i + xt.length <= nt.length; i++) if (xt.every((w, k) => nt[i + k] === w) && i > 0 && NEG.has(nt[i - 1])) return true; return false; };
  const okHit = accepted.some((x) => (mode === 'contains' ? containsPhrase(n, x) && extraOk(x) && !negated(x) : n === x));
  if (okHit && !wrongHit) return base(t, { correct: true, score: 1, completeness: 1 });
  if (wrongHit) return base(t, { completeness: 1, errorTags: [miscTag(wrongHit.misconceptionId, ctx.miscs)] });
  const sd = t.slipDistance ?? 0;
  if (sd > 0 && n.length >= 4 && n.length <= 100 && accepted.some((x) => Math.abs(x.length - n.length) <= sd && levenshtein(n, x) <= sd)) {
    const credit = t.slipCredit ?? 0;
    return base(t, { score: credit, completeness: 1, errorTags: [tag('slip', { hypothesis: true })] });
  }
  return base(t, { completeness: 1, errorTags: [tag('unclassified')] });
}

function rubricCheck(t, a, alwaysProvisional) {
  if (typeof a !== 'string') return invalid(t);
  const n = normalizeText(a);
  const total = t.criteria.reduce((s, c) => s + (c.weight ?? 1), 0);
  // Пустые после нормализации основы игнорируются (иначе подстрока '' совпала бы с любым текстом).
  const met = t.criteria.filter((c) => c.anyOf.some((stem) => { const ns = normalizeText(stem); return ns.length > 0 && n.includes(ns); }));
  const metIds = met.map((c) => c.id);
  const score = round(met.reduce((s, c) => s + (c.weight ?? 1), 0) / total);
  const requiredOk = t.criteria.filter((c) => c.required).every((c) => metIds.includes(c.id));
  const correct = score >= (t.passThreshold ?? 0.7) && requiredOk;
  // Отсутствие ключевых основ не доказывает ошибку (возможен перифраз), поэтому неполное совпадение → на проверку преподавателю.
  const provisional = alwaysProvisional || score < 1;
  return base(t, {
    correct, score, completeness: score, provisional, criteriaMet: metIds,
    criteriaMissed: t.criteria.filter((c) => !metIds.includes(c.id)).map((c) => c.id)
  });
}

// Ответ — только JSON-данные ограниченной вложенности: строки, числа, булевы, null, массивы, простые объекты.
// Функции, символы, BigInt, циклы и «глубокие» структуры считаются неверным форматом (а не падением).
function jsonSafe(a, depth = 0) {
  if (depth > 3) return false;
  if (a === null || ['string', 'number', 'boolean'].includes(typeof a)) return true;
  if (Array.isArray(a)) return a.length <= 1000 && a.every((x) => jsonSafe(x, depth + 1));
  if (isObj(a) && (Object.getPrototypeOf(a) === Object.prototype || Object.getPrototypeOf(a) === null)) return Object.keys(a).length <= 1000 && Object.values(a).every((x) => jsonSafe(x, depth + 1));
  return false;
}

function oversize(a, max) {
  if (!jsonSafe(a)) return true;
  return typeof a === 'string' && a.length > max;
}

export function checkAnswer(task, answer, ctx) {
  if (answer !== undefined && answer !== null && oversize(answer, ctx?.maxAnswerLength ?? 20000)) return invalid(task);
  if (isEmptyAnswer(answer)) {
    return base(task, { answered: false, valid: true, correct: false, score: 0, errorTags: [tag('omission')] });
  }
  return checkers[task.type](task, answer, ctx);
}

export const countsAsEvidence = (r) => r.answered && r.valid && !r.provisional;

function storedAnswer(a, max) {
  let s;
  try { s = JSON.stringify(a); } catch { s = undefined; }
  if (typeof s !== 'string') return { unserializable: true };
  return s.length > max ? { truncated: true, preview: s.slice(0, max) } : a;
}

export function evaluateSubmission(work, submission, { config = {}, catalog } = {}) {
  const cfg = resolveConfig(config);
  const wv = validateWork(work, { catalog });
  if (!wv.valid) throw new ValidationError('Некорректная диагностическая работа', wv.errors);
  const sv = validateSubmission(work, submission);
  if (!sv.valid) throw new ValidationError('Некорректная отправка ответов', sv.errors);

  const miscs = collectMisconceptions(work, catalog);
  const ctx = { miscs, maxAnswerLength: cfg.maxAnswerLength };
  const results = work.tasks.map((task) => {
    const answer = submission.answers[task.id];
    const r = checkAnswer(task, answer, ctx);
    return { ...r, answerRecord: !r.answered ? null : storedAnswer(answer, cfg.maxStoredAnswerLength) };
  });
  return {
    schemaVersion: SCHEMA_VERSION,
    workId: work.id, workTitle: work.title, teacherId: work.teacherId,
    studentId: submission.studentId, sessionId: submission.sessionId, submittedAt: submission.submittedAt,
    results,
    summary: summarize(results)
  };
}

export function summarize(results) {
  const by = (keyFn) => {
    const m = Object.create(null);
    for (const r of results) {
      const k = keyFn(r);
      m[k] ??= { tasks: 0, answered: 0, correct: 0, scoreSum: 0 };
      m[k].tasks++; if (r.answered) m[k].answered++; if (r.correct && !r.provisional) m[k].correct++;
      m[k].scoreSum = round(m[k].scoreSum + r.score);
    }
    return m;
  };
  return {
    tasks: results.length,
    answered: results.filter((r) => r.answered && r.valid).length,
    unanswered: results.filter((r) => !r.answered).length,
    invalid: results.filter((r) => !r.valid).length,
    correct: results.filter((r) => r.correct && !r.provisional).length,
    pendingTeacherReview: results.filter((r) => r.provisional && r.answered && r.valid).length,
    scoreSum: round(results.reduce((s, r) => s + r.score, 0)),
    byDifficulty: by((r) => `d${r.difficulty}`),
    byType: by((r) => r.type),
    bySkill: by((r) => r.skillId)
  };
}

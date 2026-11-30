// Ученический интерфейс. Белый список полей: всё, чего здесь нет, ученик не получает
// (правильные ответы, критерии, заблуждения, заметки, служебные поля).
import { secretShuffle } from './shuffle.js';
import { validateWork } from './validation.js';
import { ValidationError } from './errors.js';
import { collectSecrets, leakReasons } from './secrets.js';

const pick = (list, keys) => list.map((x) => Object.fromEntries(keys.filter((k) => k in x).map((k) => [k, x[k]])));

const TASK_KEYS = new Set(['id', 'type', 'prompt', 'options', 'left', 'right', 'items', 'categories', 'selectMany']);
const ITEM_KEYS = new Set(['id', 'text', 'label']);

const sameSeq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Порядок шагов sequence в ученическом виде никогда не равен правильному; перестановка зависит от СЕКРЕТА платформы.
function viewSequence(t, secret, salt) {
  const items = pick(t.items, ['id', 'text']);
  if (items.length < 2) return items;
  for (let k = 0; k < 50; k++) {
    const sh = secretShuffle(items, secret, `${salt}:${t.id}:${k}`);
    if (!sameSeq(sh.map((x) => x.id), t.correctOrder)) return sh;
  }
  return [...items.slice(1), items[0]];
}

// Правая колонка matching не должна повторять порядок, при котором строка i соответствует правильной паре.
function viewRight(t, secret, salt) {
  const right = pick(t.right, ['id', 'text']);
  const aligned = (r) => t.left.every((l, i) => r[i]?.id === t.correct[l.id]);
  if (right.length < 2) return right;
  for (let k = 0; k < 50; k++) {
    const sh = secretShuffle(right, secret, `${salt}:${t.id}:${k}`);
    if (!aligned(sh)) return sh;
  }
  return right.slice().reverse();
}

const needsOrderSecret = (work) => work.tasks.some((t) => t.type === 'sequence' || t.type === 'matching');

// opts.secret — секрет платформы (строка ≥16 символов), обязателен для работ с sequence/matching.
// opts.salt — например `${studentId}:${sessionId}`: разные ученики видят разный порядок.
export function toStudentView(work, { secret, salt = '' } = {}) {
  // Структура проверяется без справочника преподавателя (ученический контур его не имеет): ссылки на заблуждения не сверяются.
  const wv = validateWork(work, { checkRefs: false });
  if (!wv.valid) throw new ValidationError('Некорректная диагностическая работа', wv.errors);
  if (needsOrderSecret(work) && (typeof secret !== 'string' || secret.length < 16)) {
    throw new ValidationError('Для работ с sequence/matching нужен секрет платформы (opts.secret, строка ≥ 16 символов): без него порядок ответов можно восстановить', [{ path: 'secret', code: 'required', message: 'opts.secret обязателен' }]);
  }
  const base = `${work.id}:${salt}`;
  return {
    workId: work.id,
    title: work.title,
    tasks: work.tasks.map((t) => {
      const v = { id: t.id, type: t.type, prompt: t.prompt };
      if (t.options) v.options = pick(t.options, ['id', 'text']);
      if (t.left) v.left = pick(t.left, ['id', 'text']);
      if (t.right) v.right = viewRight(t, secret, base);
      if (t.type === 'sequence') v.items = viewSequence(t, secret, base);
      else if (t.items) v.items = pick(t.items, ['id', 'text']);
      if (t.categories) v.categories = pick(t.categories, ['id', 'label']);
      if (t.type === 'multi_choice') v.selectMany = true;
      return v;
    })
  };
}

// Автоматический аудит ученического вида: возвращает найденные риски раскрытия ответа.
export function auditStudentView(work, view) {
  const wv = validateWork(work, { checkRefs: false });
  if (!wv.valid) throw new ValidationError('Некорректная диагностическая работа', wv.errors);
  if (!view) throw new ValidationError('Передайте ученический вид (результат toStudentView) для аудита', [{ path: 'view', code: 'required', message: 'view обязателен' }]);
  const issues = [];
  const byId = new Map(work.tasks.map((t) => [t.id, t]));
  for (const vt of view.tasks) {
    const t = byId.get(vt.id);
    for (const k of Object.keys(vt)) if (!TASK_KEYS.has(k)) issues.push({ taskId: vt.id, code: 'forbidden_field', field: k });
    for (const k of ['options', 'left', 'right', 'items', 'categories']) {
      for (const it of vt[k] ?? []) for (const f of Object.keys(it)) if (!ITEM_KEYS.has(f)) issues.push({ taskId: vt.id, code: 'forbidden_field', field: `${k}.${f}` });
    }
    if (!t) continue;
    if (t.type === 'sequence' && vt.items.length > 1 && sameSeq(vt.items.map((x) => x.id), t.correctOrder)) issues.push({ taskId: vt.id, code: 'sequence_order_leak' });
    if (t.type === 'matching' && vt.right.length > 1 && t.left.every((l, i) => vt.right[i]?.id === t.correct[l.id])) issues.push({ taskId: vt.id, code: 'matching_alignment_leak' });
    // Ответ задания не должен читаться в тексте условия (с учётом форм слов, гомоглифов, разбивки букв).
    // Тексты вариантов не проверяются: правильный вариант там присутствует по определению.
    if (leakReasons(vt.prompt, collectSecrets([t]), { banned: false, rubrics: false, numbers: false }).includes('answer')) issues.push({ taskId: vt.id, code: 'answer_visible_in_text' });
  }
  return { ok: issues.length === 0, issues };
}

// Проверка формы ответов ученика ТОЛЬКО по ученическому виду: не использует и не раскрывает данные преподавателя.
export function validateStudentSubmission(view, submission) {
  const errors = [];
  if (!submission || typeof submission !== 'object' || Array.isArray(submission) || !submission.answers || typeof submission.answers !== 'object' || Array.isArray(submission.answers)) {
    return { valid: false, errors: [{ code: 'bad_submission' }] };
  }
  const tasks = new Map(view.tasks.map((t) => [t.id, t]));
  const ids = (list) => new Set((list ?? []).map((x) => x.id));
  for (const [id, a] of Object.entries(submission.answers)) {
    const t = tasks.get(id);
    if (!t) { errors.push({ taskId: id, code: 'unknown_task' }); continue; }
    if (a === null || a === undefined || a === '') continue;
    let ok = true;
    switch (t.type) {
      case 'single_choice': ok = typeof a === 'string' && ids(t.options).has(a); break;
      case 'multi_choice': ok = Array.isArray(a) && a.every((x) => ids(t.options).has(x)); break;
      case 'numeric': ok = (typeof a === 'number' && Number.isFinite(a)) || typeof a === 'string'; break;
      case 'matching': ok = typeof a === 'object' && !Array.isArray(a) && Object.entries(a).every(([k, v]) => ids(t.left).has(k) && (v === '' || v === null || ids(t.right).has(v))); break;
      case 'classification': ok = typeof a === 'object' && !Array.isArray(a) && Object.entries(a).every(([k, v]) => ids(t.items).has(k) && (v === '' || v === null || ids(t.categories).has(v))); break;
      case 'sequence': ok = Array.isArray(a) && new Set(a).size === a.length && a.every((x) => ids(t.items).has(x)); break;
      default: ok = typeof a === 'string';
    }
    if (!ok) errors.push({ taskId: id, code: 'bad_answer_format' });
  }
  return { valid: errors.length === 0, errors };
}

import { TASK_TYPES, PURPOSES, ERROR_KINDS, SCHEMA_VERSION } from './constants.js';
import { normalizeText, isIsoDate } from './text.js';
import { collectSecrets, leakReasons } from './secrets.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

function ids(list) { return Array.isArray(list) ? list.filter(isObj).map((x) => x.id) : []; }

function checkIdList(list, path, issues, label) {
  if (!Array.isArray(list) || list.length < 2) {
    issues.push({ path, code: 'bad_list', message: `${label}: нужен массив минимум из 2 элементов` });
    return new Set();
  }
  const seen = new Set();
  list.forEach((x, i) => {
    if (!isObj(x) || !isStr(x.id) || !isStr(x.text ?? x.label)) {
      issues.push({ path: `${path}[${i}]`, code: 'bad_item', message: 'элемент должен иметь id и text/label' });
    } else if (seen.has(x.id)) {
      issues.push({ path: `${path}[${i}]`, code: 'duplicate_id', message: `повторяющийся id: ${x.id}` });
    } else seen.add(x.id);
  });
  return seen;
}

function checkMiscRef(id, miscs, path, issues) {
  if (!isStr(id) || !miscs.has(id)) issues.push({ path, code: 'unknown_misconception', message: `неизвестное заблуждение: ${id}` });
}

const typeValidators = {
  single_choice(t, p, miscs, issues) {
    const set = checkIdList(t.options, `${p}.options`, issues, 'options');
    if (!isStr(t.correct) || !set.has(t.correct)) issues.push({ path: `${p}.correct`, code: 'bad_correct', message: 'correct должен быть id одного из options' });
    checkDistractors(t, p, set, miscs, issues, [t.correct]);
  },
  multi_choice(t, p, miscs, issues) {
    const set = checkIdList(t.options, `${p}.options`, issues, 'options');
    if (!Array.isArray(t.correct) || t.correct.length === 0 || new Set(t.correct).size !== t.correct.length || !t.correct.every((c) => set.has(c))) {
      issues.push({ path: `${p}.correct`, code: 'bad_correct', message: 'correct: непустой массив уникальных id из options' });
    }
    checkDistractors(t, p, set, miscs, issues, Array.isArray(t.correct) ? t.correct : []);
  },
  short_text(t, p, miscs, issues) { textLike(t, p, miscs, issues); },
  error_correction(t, p, miscs, issues) { textLike(t, p, miscs, issues); },
  numeric(t, p, miscs, issues) {
    if (typeof t.correct !== 'number' || !Number.isFinite(t.correct)) issues.push({ path: `${p}.correct`, code: 'bad_correct', message: 'correct: конечное число' });
    if (t.tolerance !== undefined && (typeof t.tolerance !== 'number' || !Number.isFinite(t.tolerance) || t.tolerance < 0)) issues.push({ path: `${p}.tolerance`, code: 'bad_value', message: 'tolerance: число ≥ 0' });
    if (t.toleranceType !== undefined && !['abs', 'rel'].includes(t.toleranceType)) issues.push({ path: `${p}.toleranceType`, code: 'bad_value', message: "toleranceType: 'abs' или 'rel'" });
    if (t.knownWrong !== undefined && !Array.isArray(t.knownWrong)) issues.push({ path: `${p}.knownWrong`, code: 'bad_value', message: 'knownWrong: массив' });
    (Array.isArray(t.knownWrong) ? t.knownWrong : []).forEach((k, i) => {
      if (!isObj(k) || typeof k.value !== 'number') issues.push({ path: `${p}.knownWrong[${i}]`, code: 'bad_item', message: 'нужен value (число) и misconceptionId' });
      else checkMiscRef(k.misconceptionId, miscs, `${p}.knownWrong[${i}].misconceptionId`, issues);
    });
  },
  matching(t, p, miscs, issues) {
    const l = checkIdList(t.left, `${p}.left`, issues, 'left');
    const r = checkIdList(t.right, `${p}.right`, issues, 'right');
    mapping(t.correct, l, r, `${p}.correct`, issues, 'left');
  },
  classification(t, p, miscs, issues) {
    const it = checkIdList(t.items, `${p}.items`, issues, 'items');
    const cat = checkIdList(t.categories, `${p}.categories`, issues, 'categories');
    mapping(t.correct, it, cat, `${p}.correct`, issues, 'items');
  },
  sequence(t, p, miscs, issues) {
    const set = checkIdList(t.items, `${p}.items`, issues, 'items');
    const o = t.correctOrder;
    if (!Array.isArray(o) || o.length !== set.size || new Set(o).size !== o.length || !o.every((x) => set.has(x))) {
      issues.push({ path: `${p}.correctOrder`, code: 'bad_correct', message: 'correctOrder должен быть перестановкой id из items' });
    } else if (Array.isArray(t.items) && t.items.map((x) => x.id).join('|') === o.join('|')) {
      issues.push({ path: `${p}.items`, code: 'order_leak', severity: 'warning', message: 'порядок items совпадает с правильным — ученик увидит ответ' });
    }
  },
  explanation(t, p, miscs, issues) { rubric(t, p, issues); },
  extended(t, p, miscs, issues) { rubric(t, p, issues); }
};

function checkDistractors(t, p, set, miscs, issues, correctIds) {
  if (t.distractorMisconceptions === undefined) return;
  if (!isObj(t.distractorMisconceptions)) { issues.push({ path: `${p}.distractorMisconceptions`, code: 'bad_value', message: 'нужен объект optionId → misconceptionId' }); return; }
  for (const [opt, mid] of Object.entries(t.distractorMisconceptions)) {
    if (!set.has(opt)) issues.push({ path: `${p}.distractorMisconceptions.${opt}`, code: 'unknown_option', message: 'нет такого варианта' });
    else if (correctIds.includes(opt)) issues.push({ path: `${p}.distractorMisconceptions.${opt}`, code: 'bad_value', message: 'заблуждение нельзя привязать к правильному варианту' });
    checkMiscRef(mid, miscs, `${p}.distractorMisconceptions.${opt}`, issues);
  }
}

function textLike(t, p, miscs, issues) {
  if (!Array.isArray(t.accepted) || t.accepted.length === 0 || !t.accepted.every(isStr)) issues.push({ path: `${p}.accepted`, code: 'bad_correct', message: 'accepted: непустой массив непустых строк' });
  if (t.slipDistance !== undefined && (!Number.isInteger(t.slipDistance) || t.slipDistance < 0 || t.slipDistance > 2)) issues.push({ path: `${p}.slipDistance`, code: 'bad_value', message: 'slipDistance: целое 0..2' });
  if (t.slipCredit !== undefined && !(typeof t.slipCredit === 'number' && t.slipCredit >= 0 && t.slipCredit <= 1)) issues.push({ path: `${p}.slipCredit`, code: 'bad_value', message: 'slipCredit: число 0..1' });
  if (t.matchMode !== undefined && !['exact', 'contains'].includes(t.matchMode)) issues.push({ path: `${p}.matchMode`, code: 'bad_value', message: "matchMode: 'exact' или 'contains'" });
  if (t.knownWrong !== undefined && !Array.isArray(t.knownWrong)) issues.push({ path: `${p}.knownWrong`, code: 'bad_value', message: 'knownWrong: массив' });
  if (t.normalization !== undefined && (!isObj(t.normalization) || Object.entries(t.normalization).some(([k, v]) => !['caseSensitive', 'foldYo', 'stripPunctuation'].includes(k) || typeof v !== 'boolean'))) issues.push({ path: `${p}.normalization`, code: 'bad_value', message: 'normalization: объект с булевыми caseSensitive, foldYo, stripPunctuation' });
  if (t.maxExtraWords !== undefined && (!Number.isInteger(t.maxExtraWords) || t.maxExtraWords < 0 || t.maxExtraWords > 20)) issues.push({ path: `${p}.maxExtraWords`, code: 'bad_value', message: 'maxExtraWords: целое 0..20' });
  (Array.isArray(t.knownWrong) ? t.knownWrong : []).forEach((k, i) => {
    if (!isObj(k) || !isStr(k.text)) issues.push({ path: `${p}.knownWrong[${i}]`, code: 'bad_item', message: 'нужен text и misconceptionId' });
    else checkMiscRef(k.misconceptionId, miscs, `${p}.knownWrong[${i}].misconceptionId`, issues);
  });
}

function mapping(correct, fromSet, toSet, path, issues, label) {
  if (!isObj(correct)) { issues.push({ path, code: 'bad_correct', message: 'correct: объект id → id' }); return; }
  for (const id of fromSet) {
    if (!Object.hasOwn(correct, id)) issues.push({ path, code: 'bad_correct', message: `для ${label}=${id} не задан правильный ответ` });
    else if (!toSet.has(correct[id])) issues.push({ path: `${path}.${id}`, code: 'bad_correct', message: 'ссылка на несуществующий id' });
  }
  for (const k of Object.keys(correct)) if (!fromSet.has(k)) issues.push({ path: `${path}.${k}`, code: 'bad_correct', message: 'лишний ключ' });
}

function rubric(t, p, issues) {
  if (!Array.isArray(t.criteria) || t.criteria.length === 0) { issues.push({ path: `${p}.criteria`, code: 'bad_criteria', message: 'нужен непустой массив критериев' }); return; }
  const seen = new Set();
  t.criteria.forEach((c, i) => {
    const cp = `${p}.criteria[${i}]`;
    if (!isObj(c) || !isStr(c.id) || !isStr(c.label)) { issues.push({ path: cp, code: 'bad_item', message: 'нужны id и label' }); return; }
    if (seen.has(c.id)) issues.push({ path: cp, code: 'duplicate_id', message: `повторяющийся id: ${c.id}` }); seen.add(c.id);
    if (!Array.isArray(c.anyOf) || c.anyOf.length === 0 || !c.anyOf.every(isStr)) issues.push({ path: `${cp}.anyOf`, code: 'bad_criteria', message: 'anyOf: непустой массив основ слов/фраз' });
    else {
      // Основа, пустая после нормализации (например «!!!»), совпала бы с любым текстом.
      c.anyOf.forEach((st, k) => {
        const n = normalizeText(st).length;
        if (n === 0) issues.push({ path: `${cp}.anyOf[${k}]`, code: 'empty_stem', message: 'основа пуста после нормализации' });
        else if (n < 3) issues.push({ path: `${cp}.anyOf[${k}]`, code: 'short_stem', severity: 'warning', message: 'очень короткая основа совпадёт со многими ответами' });
      });
    }
    if (c.weight !== undefined && !(typeof c.weight === 'number' && c.weight > 0)) issues.push({ path: `${cp}.weight`, code: 'bad_value', message: 'weight > 0' });
  });
  if (t.passThreshold !== undefined && !(typeof t.passThreshold === 'number' && t.passThreshold > 0 && t.passThreshold <= 1)) issues.push({ path: `${p}.passThreshold`, code: 'bad_value', message: 'passThreshold в (0,1]' });
}

export function collectMisconceptions(work, catalog) {
  const map = new Map();
  const arr = (x) => (Array.isArray(x) ? x : []);
  for (const m of [...arr(catalog?.misconceptions), ...arr(work?.misconceptions)]) if (isObj(m) && isStr(m.id)) map.set(m.id, m);
  return map;
}

export function validateCatalog(catalog) {
  const issues = [];
  if (!isObj(catalog)) return { valid: false, errors: [{ path: 'catalog', code: 'bad_type', message: 'catalog должен быть объектом' }], warnings: [] };
  const skillIds = new Set();
  (catalog.skills ?? []).forEach((s, i) => {
    if (!isObj(s) || !isStr(s.id) || !isStr(s.name)) issues.push({ path: `catalog.skills[${i}]`, code: 'bad_item', message: 'навык: id и name обязательны' });
    else if (skillIds.has(s.id)) issues.push({ path: `catalog.skills[${i}]`, code: 'duplicate_id', message: `повтор: ${s.id}` });
    else skillIds.add(s.id);
  });
  return { valid: issues.length === 0, errors: issues, warnings: [] };
}

export function validateWork(work, { catalog, checkRefs = true } = {}) {
  const errors = [];
  const warnings = [];
  const push = (issue) => (issue.severity === 'warning' ? warnings : errors).push(issue);
  if (!isObj(work)) return { valid: false, errors: [{ path: 'work', code: 'bad_type', message: 'работа должна быть объектом' }], warnings };
  for (const f of ['id', 'title', 'teacherId']) if (!isStr(work[f])) push({ path: `work.${f}`, code: 'required', message: `поле ${f} обязательно` });
  if (!Array.isArray(work.tasks) || work.tasks.length === 0) { push({ path: 'work.tasks', code: 'required', message: 'нужен непустой массив tasks' }); return { valid: false, errors, warnings }; }

  const miscs = collectMisconceptions(work, catalog);
  if (work.misconceptions !== undefined && !Array.isArray(work.misconceptions)) push({ path: 'work.misconceptions', code: 'bad_value', message: 'misconceptions: массив' });
  (Array.isArray(work.misconceptions) ? work.misconceptions : []).forEach((m, i) => {
    if (!isObj(m) || !isStr(m.id) || !isStr(m.label) || !ERROR_KINDS.includes(m.kind)) push({ path: `work.misconceptions[${i}]`, code: 'bad_item', message: `заблуждение: id, label и kind из ${ERROR_KINDS.join('|')}` });
  });
  const skillIds = new Set((Array.isArray(catalog?.skills) ? catalog.skills : []).filter(isObj).map((s) => s.id));
  const seen = new Set();
  work.tasks.forEach((t, i) => {
    const p = `work.tasks[${i}]`;
    if (!isObj(t)) { push({ path: p, code: 'bad_type', message: 'задание должно быть объектом' }); return; }
    if (!isStr(t.id)) push({ path: `${p}.id`, code: 'required', message: 'id обязателен' });
    else if (seen.has(t.id)) push({ path: `${p}.id`, code: 'duplicate_id', message: `повторяющийся id задания: ${t.id}` });
    else seen.add(t.id);
    if (!TASK_TYPES.includes(t.type)) { push({ path: `${p}.type`, code: 'bad_type', message: `неизвестный тип: ${t.type}` }); return; }
    if (!isStr(t.skillId)) push({ path: `${p}.skillId`, code: 'required', message: 'skillId обязателен' });
    else if (catalog && !skillIds.has(t.skillId)) push({ path: `${p}.skillId`, code: 'unknown_skill', message: `навык не найден в каталоге: ${t.skillId}` });
    if (![1, 2, 3].includes(t.difficulty)) push({ path: `${p}.difficulty`, code: 'bad_value', message: 'difficulty: 1, 2 или 3' });
    if (!isStr(t.prompt)) push({ path: `${p}.prompt`, code: 'required', message: 'prompt обязателен' });
    if (t.purpose !== undefined && !PURPOSES.includes(t.purpose)) push({ path: `${p}.purpose`, code: 'bad_value', message: `purpose из ${PURPOSES.join('|')}` });
    const local = [];
    typeValidators[t.type](t, p, checkRefs ? new Set(miscs.keys()) : { has: () => true }, local);
    local.forEach(push);
    // Ответ в условии (с учётом форм слов, гомоглифов, разбивки букв). Тексты вариантов не проверяются.
    if (isStr(t.prompt) && ['short_text', 'error_correction', 'single_choice', 'multi_choice'].includes(t.type) && local.length === 0) {
      if (leakReasons(t.prompt, collectSecrets([t]), { banned: false, rubrics: false, numbers: false }).includes('answer')) push({ path: `${p}.prompt`, code: 'answer_in_prompt', severity: 'warning', message: 'принимаемый ответ читается в тексте задания (ученик увидит ответ)' });
    }
  });
  return { valid: errors.length === 0, errors, warnings };
}

export function validateSubmission(work, submission) {
  const errors = [];
  if (!isObj(submission)) return { valid: false, errors: [{ path: 'submission', code: 'bad_type', message: 'отправка должна быть объектом' }] };
  for (const f of ['studentId', 'sessionId']) if (!isStr(submission[f])) errors.push({ path: `submission.${f}`, code: 'required', message: `поле ${f} обязательно` });
  if (!isIsoDate(submission.submittedAt)) errors.push({ path: 'submission.submittedAt', code: 'bad_value', message: 'submittedAt: дата ISO 8601' });
  if (!isObj(submission.answers)) errors.push({ path: 'submission.answers', code: 'required', message: 'answers: объект taskId → ответ' });
  else {
    const known = new Set(work.tasks.map((t) => t.id));
    for (const k of Object.keys(submission.answers)) if (!known.has(k)) errors.push({ path: `submission.answers.${k}`, code: 'unknown_task', message: `задания нет в работе: ${k}` });
  }
  return { valid: errors.length === 0, errors };
}

// Банк заданий: id должны быть уникальны (иначе «выдано/не выдано» определяется неверно).
export function validateBank(bank) {
  const errors = [];
  if (!Array.isArray(bank)) return { valid: false, errors: [{ path: 'bank', code: 'bad_type', message: 'bank должен быть массивом' }] };
  const seen = new Map();
  bank.forEach((t, i) => {
    if (!isObj(t) || !isStr(t.id) || !isStr(t.skillId)) { errors.push({ path: `bank[${i}]`, code: 'bad_item', message: 'задание банка: id и skillId обязательны' }); return; }
    if (seen.has(t.id)) errors.push({ path: `bank[${i}].id`, code: 'duplicate_id', message: `id задания повторяется в банке: ${t.id}` });
    seen.set(t.id, true);
  });
  return { valid: errors.length === 0, errors };
}

// Структурная проверка модели ученика (защита от мусора и неподдерживаемой версии формата).
export function validateStudentModel(model) {
  const errors = [];
  const e = (path, code, message) => errors.push({ path, code, message });
  if (!isObj(model)) return { valid: false, errors: [{ path: 'model', code: 'bad_type', message: 'модель должна быть объектом' }] };
  if (model.schemaVersion !== SCHEMA_VERSION) e('model.schemaVersion', 'unsupported_version', `поддерживается schemaVersion=${SCHEMA_VERSION}, получено ${model.schemaVersion}`);
  if (!isStr(model.studentId)) e('model.studentId', 'required', 'studentId обязателен');
  if (!isStr(model.teacherId)) e('model.teacherId', 'required', 'teacherId обязателен');
  for (const k of ['sessions', 'attempts', 'reviews']) if (!Array.isArray(model[k])) e(`model.${k}`, 'bad_type', `${k}: массив`);
  if (!errors.length) {
    const sids = new Set();
    model.sessions.forEach((s, i) => {
      if (!isObj(s) || !isStr(s.sessionId) || !isIsoDate(s.submittedAt)) e(`model.sessions[${i}]`, 'bad_item', 'sessionId и submittedAt (ISO) обязательны');
      else if (sids.has(s.sessionId)) e(`model.sessions[${i}]`, 'duplicate_session', `повтор: ${s.sessionId}`);
      else sids.add(s.sessionId);
    });
    model.attempts.forEach((a, i) => {
      if (!validAttempt(a) || !sids.has(a.sessionId)) e(`model.attempts[${i}]`, 'bad_item', 'попытка повреждена (taskId, skillId, sessionId, score 0..1, difficulty 1..3, errorTags[], submittedAt ISO, булевы поля)');
    });
    model.reviews.forEach((r, i) => { if (!isObj(r)) e(`model.reviews[${i}]`, 'bad_item', 'запись проверки должна быть объектом'); });
  }
  return { valid: errors.length === 0, errors };
}

const BOOL_FIELDS = ['answered', 'valid', 'correct', 'provisional'];
function validAttempt(a) {
  return isObj(a) && isStr(a.taskId) && isStr(a.skillId) && isStr(a.sessionId) && isIsoDate(a.submittedAt)
    && typeof a.score === 'number' && a.score >= 0 && a.score <= 1 && [1, 2, 3].includes(a.difficulty)
    && BOOL_FIELDS.every((k) => typeof a[k] === 'boolean')
    && Array.isArray(a.errorTags) && a.errorTags.every((t) => isObj(t) && isStr(t.kind) && (t.misconceptionId === undefined || isStr(t.misconceptionId)))
    && (a.criteriaMissed === undefined || (Array.isArray(a.criteriaMissed) && a.criteriaMissed.every(isStr)));
}

// Результат сессии (SessionResult) — тот же контроль структуры, что и для модели: защита от подделанных/повреждённых данных.
export function validateSessionResult(r) {
  const errors = [];
  const e = (path, message) => errors.push({ path, code: 'bad_item', message });
  if (!isObj(r)) return { valid: false, errors: [{ path: 'sessionResult', code: 'bad_type', message: 'объект ожидался' }] };
  for (const k of ['sessionId', 'studentId', 'teacherId', 'workId']) if (!isStr(r[k])) e(`sessionResult.${k}`, `${k} обязателен`);
  if (!isIsoDate(r.submittedAt)) e('sessionResult.submittedAt', 'submittedAt: ISO 8601');
  if (!Array.isArray(r.results)) e('sessionResult.results', 'results: массив');
  else {
    const seen = new Set();
    r.results.forEach((x, i) => {
      if (!validAttempt({ ...x, sessionId: r.sessionId, submittedAt: r.submittedAt })) e(`sessionResult.results[${i}]`, 'результат задания повреждён');
      else if (seen.has(x.taskId)) e(`sessionResult.results[${i}]`, `повтор taskId ${x.taskId}`);
      else seen.add(x.taskId);
    });
  }
  return { valid: errors.length === 0, errors };
}

import { resolveConfig, THRESHOLDS_STATUS } from './config.js';
import { validateStudentModel, validateSessionResult } from './validation.js';
import { isIsoDate } from './text.js';
import { OwnershipError, ValidationError } from './errors.js';
import { SCHEMA_VERSION } from './constants.js';
import { countsAsEvidence } from './assessment.js';

const DAY = 86400000;
const round2 = (x) => Math.round(x * 100) / 100;
// Уровень округляем ВНИЗ: «85%» на экране не должно означать, что порог 0.85 достигнут, когда он не достигнут.
const floor2 = (x) => Math.floor(x * 100 + 1e-9) / 100;
// Детерминированный порядок: время, затем sessionId (одинаковые отметки времени не дают зависимости от порядка добавления).
const byTime = (a, b) => (Date.parse(a.submittedAt) - Date.parse(b.submittedAt)) || (a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0);

function assertModel(model) {
  const v = validateStudentModel(model);
  if (!v.valid) throw new ValidationError('Некорректная модель ученика', v.errors);
}

// now: ISO-строка или Date; без аргумента — текущее время (тогда результат не воспроизводим).
function parseNow(now) {
  if (now === undefined) return Date.now();
  const ms = now instanceof Date ? now.getTime() : (isIsoDate(now) ? Date.parse(now) : NaN);
  if (Number.isNaN(ms)) throw new ValidationError('Некорректный параметр now', [{ path: 'now', code: 'bad_value', message: 'now: дата ISO 8601' }]);
  return ms;
}

export function createStudentModel({ studentId, teacherId }) {
  if (!studentId || !teacherId) throw new ValidationError('Нужны studentId и teacherId', [{ path: 'model', code: 'required', message: 'studentId и teacherId обязательны' }]);
  return { schemaVersion: SCHEMA_VERSION, studentId, teacherId, sessions: [], attempts: [], reviews: [] };
}

// Чистая функция: возвращает НОВУЮ модель, старую не меняет.
export function updateStudentModel(model, sessionResult) {
  assertModel(model);
  const sr = sessionResult;
  const rv = validateSessionResult(sr);
  if (!rv.valid) throw new ValidationError('Некорректный результат сессии', rv.errors);
  if (model.teacherId !== sessionResult.teacherId) throw new OwnershipError('Модель ученика принадлежит другому преподавателю');
  if (model.studentId !== sessionResult.studentId) throw new OwnershipError('Результат относится к другому ученику');
  if (model.sessions.some((s) => s.sessionId === sessionResult.sessionId)) {
    throw new ValidationError('Сессия уже добавлена', [{ path: 'sessionId', code: 'duplicate_session', message: sessionResult.sessionId }]);
  }
  const attempts = sessionResult.results.map((r) => ({
    sessionId: sessionResult.sessionId, submittedAt: sessionResult.submittedAt, workId: sessionResult.workId,
    taskId: r.taskId, skillId: r.skillId, type: r.type, difficulty: r.difficulty, purpose: r.purpose,
    answered: r.answered, valid: r.valid, correct: r.correct, score: r.score, provisional: r.provisional,
    errorTags: structuredClone(r.errorTags), criteriaMissed: [...r.criteriaMissed], answerRecord: structuredClone(r.answerRecord), reviewed: null
  }));
  return {
    ...model,
    sessions: [...model.sessions, { sessionId: sessionResult.sessionId, workId: sessionResult.workId, submittedAt: sessionResult.submittedAt }],
    attempts: [...model.attempts, ...attempts]
  };
}

// Преподаватель подтверждает/исправляет автоматический результат. Это единственный путь снять «provisional».
export function applyTeacherReview(model, { sessionId, taskId, score, correct, reviewerId, reviewedAt, note }, { config = {} } = {}) {
  assertModel(model);
  const cfg = resolveConfig(config);
  if (!(typeof score === 'number' && score >= 0 && score <= 1)) throw new ValidationError('score: число 0..1', [{ path: 'review.score', code: 'bad_value', message: 'score 0..1' }]);
  if (!reviewerId) throw new ValidationError('Нужен reviewerId', [{ path: 'review.reviewerId', code: 'required', message: 'reviewerId обязателен' }]);
  if (reviewerId !== model.teacherId) throw new OwnershipError('Проверять результаты может только преподаватель-владелец модели');
  const idx = model.attempts.findIndex((a) => a.sessionId === sessionId && a.taskId === taskId);
  if (idx < 0) throw new ValidationError('Попытка не найдена', [{ path: 'review', code: 'not_found', message: `${sessionId}/${taskId}` }]);
  const prev = model.attempts[idx];
  if (!prev.answered) throw new ValidationError('Нельзя оценить задание без ответа', [{ path: 'review', code: 'unanswered', message: `${sessionId}/${taskId}: ответа не было` }]);
  const next = {
    ...prev, score, correct: correct ?? score >= cfg.reviewPassThreshold, provisional: false, valid: true,   // преподаватель принял ответ, в т.ч. в нестандартном формате
    reviewed: { reviewerId, reviewedAt: reviewedAt ?? null, previousScore: prev.score, note: note ?? null }
  };
  const attempts = model.attempts.slice(); attempts[idx] = next;
  return { ...model, attempts, reviews: [...model.reviews, { sessionId, taskId, reviewerId, reviewedAt: reviewedAt ?? null, previousScore: prev.score, newScore: score, note: note ?? null }] };
}

export const doneTaskIds = (model) => new Set(model.attempts.filter((a) => a.answered).map((a) => a.taskId));
// «Выдано» = присутствовало в любой сессии, даже без ответа: повторно без причины не назначаем.
export const assignedTaskIds = (model) => new Set(model.attempts.map((a) => a.taskId));

function weightedLevel(evidence, cfg) {
  let w = 0, s = 0;
  for (const a of evidence) { const wi = cfg.difficultyWeights[a.difficulty] ?? 1; w += wi; s += wi * a.score; }
  return w ? s / w : null;
}

function analyzeSkill(skillId, attempts, cfg, nowMs, { skipTrend = false } = {}) {
  // Свидетельство = ПОСЛЕДНЯЯ проверяемая попытка по каждому заданию. Повторное выполнение того же
  // задания не увеличивает число свидетельств (иначе одно задание ×4 давало бы «освоено»).
  const evidenceAll = attempts.filter(countsAsEvidence).sort(byTime);
  const groups = new Map();                       // taskId → попытки по порядку (один проход, без квадратичных фильтров)
  for (const a of evidenceAll) { const g = groups.get(a.taskId); if (g) g.push(a); else groups.set(a.taskId, [a]); }
  const evidence = [...groups.values()].map((g) => g[g.length - 1]);
  const n = evidence.length;
  const level = weightedLevel(evidence, cfg);
  const contradictions = [];
  for (const [id, same] of groups) {
    if (same.length < 2) continue;
    let lo = Infinity, hi = -Infinity;
    for (const a of same) { if (a.score < lo) lo = a.score; if (a.score > hi) hi = a.score; }
    if (hi - lo >= 0.5) contradictions.push({ taskId: id, attempts: same.map((a) => ({ sessionId: a.sessionId, score: a.score })), note: 'Одно задание выполнено повторно с существенно разным результатом; в уровень входит последний.' });
  }
  const lastBasis = n > 0 ? evidence : attempts;
  let lastMs = null;
  for (const a of lastBasis) { const ms = Date.parse(a.submittedAt); if (lastMs === null || ms > lastMs) lastMs = ms; }

  // Заблуждения: считаем РАЗНЫЕ задания (одно и то же задание дважды — не повторяемость).
  const byMisc = new Map();
  for (const a of attempts) for (const t of a.errorTags) {
    if (!t.misconceptionId) continue;
    const e = byMisc.get(t.misconceptionId) ?? { misconceptionId: t.misconceptionId, kind: t.kind, tasks: new Set(), evidence: [] };
    e.tasks.add(a.taskId);
    e.evidence.push({ sessionId: a.sessionId, taskId: a.taskId, answer: a.answerRecord });
    byMisc.set(t.misconceptionId, e);
  }
  const answeredCount = attempts.filter((a) => a.answered && a.valid).length;
  const misconceptions = [...byMisc.values()].map((e) => {
    const c = e.tasks.size;
    const status = c >= cfg.misconceptionSystematicMin ? 'systematic' : c >= cfg.misconceptionRecurringMin ? 'recurring' : 'single_observation';
    return {
      misconceptionId: e.misconceptionId, kind: e.kind, status, confirmed: status !== 'single_observation',
      distinctTasks: c, share: answeredCount ? round2(c / answeredCount) : null, evidence: e.evidence
    };
  });

  const hypotheses = [];
  for (const a of attempts) for (const t of a.errorTags) {
    if (t.kind === 'slip') hypotheses.push({ type: 'possible_slip', hypothesis: true, taskId: a.taskId, sessionId: a.sessionId, note: 'Ответ близок к верному (возможная описка); не засчитывается как заблуждение.' });
  }
  const unclassifiedErrors = evidence.filter((a) => !a.correct && a.errorTags.every((t) => !t.misconceptionId && t.kind !== 'slip'));
  if (n >= cfg.minTasksForLevel && unclassifiedErrors.length === 1 && level >= 0.75 && !misconceptions.some((m) => m.confirmed)) {
    hypotheses.push({ type: 'possible_inattention', hypothesis: true, taskId: unclassifiedErrors[0].taskId, sessionId: unclassifiedErrors[0].sessionId, note: 'Единичная ошибка на фоне высокого результата по навыку; возможна невнимательность. Гипотеза, не вывод.' });
  }

  let status, statusReason = null, baseStatus = null;
  if (attempts.length === 0) status = 'not_checked';
  else if (n < cfg.minTasksForLevel) { status = 'insufficient_data'; statusReason = `проверяемых ответов ${n}, нужно не меньше ${cfg.minTasksForLevel}`; }
  else {
    const activeMisc = misconceptions.some((m) => m.confirmed);
    if (level >= cfg.masteredThreshold && n >= cfg.minTasksForMastered && !activeMisc) status = 'mastered';
    else if (level >= cfg.partialThreshold) status = 'partial';
    else status = 'forming';
    baseStatus = status;
    if (status === 'mastered' || status === 'partial') {
      if (nowMs - lastMs > cfg.recheckAfterDays * DAY) { status = 'needs_recheck'; statusReason = `последняя проверка была более ${cfg.recheckAfterDays} дн. назад`; }
    }
  }
  const nConf = Math.min(1, n / (2 * cfg.minTasksForMastered));
  return {
    skillId, status, baseStatus, statusReason,
    level: level === null ? null : floor2(level),
    confidence: round2(nConf), confidenceLabel: nConf < 0.4 ? 'низкая' : nConf < 0.75 ? 'средняя' : 'высокая',
    attempts: attempts.length, evidenceCount: n,
    correct: evidence.filter((a) => a.correct).length, incorrect: evidence.filter((a) => !a.correct).length,
    omitted: attempts.filter((a) => !a.answered).length, invalid: attempts.filter((a) => a.answered && !a.valid).length,
    pendingReview: attempts.filter((a) => a.provisional).length,
    lastCheckedAt: lastMs === null ? null : new Date(lastMs).toISOString(),
    misconceptions, hypotheses, contradictions,
    taskIds: [...new Set(attempts.map((a) => a.taskId))]
  };
}

// Анализ модели на момент now. upToSessionIndex (включительно) позволяет получить срез на прошлую сессию.
export function analyzeStudent(model, { catalog, config = {}, now, upToSessionIndex } = {}) {
  assertModel(model);
  const cfg = resolveConfig(config);
  const nowMs = parseNow(now);
  const sessions = model.sessions.slice().sort(byTime);
  if (upToSessionIndex !== undefined && !(Number.isInteger(upToSessionIndex) && upToSessionIndex >= 0 && upToSessionIndex < sessions.length)) {
    throw new ValidationError('upToSessionIndex вне диапазона', [{ path: 'upToSessionIndex', code: 'bad_value', message: `целое 0..${sessions.length - 1}` }]);
  }
  const used = upToSessionIndex === undefined ? sessions : sessions.slice(0, upToSessionIndex + 1);
  const usedIds = new Set(used.map((s) => s.sessionId));
  const attempts = model.attempts.filter((a) => usedIds.has(a.sessionId));

  const bySkill = new Map();
  for (const a of attempts) { const g = bySkill.get(a.skillId); if (g) g.push(a); else bySkill.set(a.skillId, [a]); }
  for (const s of Array.isArray(catalog?.skills) ? catalog.skills : []) if (!bySkill.has(s.id)) bySkill.set(s.id, []);
  const skills = Object.create(null);
  for (const [id, list] of bySkill) skills[id] = analyzeSkill(id, list, cfg, nowMs);

  const topics = Object.create(null);
  const skillMeta = new Map((Array.isArray(catalog?.skills) ? catalog.skills : []).map((s) => [s.id, s]));
  for (const [id, sk] of Object.entries(skills)) {
    const tid = skillMeta.get(id)?.topicId ?? 'unknown';
    topics[tid] ??= { topicId: tid, skillIds: [], skillsWithLevel: 0, _w: 0, _s: 0 };
    topics[tid].skillIds.push(id);
    if (sk.level !== null && sk.status !== 'insufficient_data') { topics[tid].skillsWithLevel++; topics[tid]._w += sk.evidenceCount; topics[tid]._s += sk.level * sk.evidenceCount; }
  }
  for (const t of Object.values(topics)) {
    t.level = t._w ? round2(t._s / t._w) : null;
    t.coverage = `${t.skillsWithLevel}/${t.skillIds.length}`;
    t.note = t.skillsWithLevel < t.skillIds.length ? 'Часть навыков темы не имеет достаточно данных; уровень темы неполный.' : null;
    delete t._w; delete t._s;
  }
  return { studentId: model.studentId, asOf: new Date(nowMs).toISOString(), sessionsUsed: used.map((s) => s.sessionId), skills, topics, config: cfg, methodology: { ...THRESHOLDS_STATUS } };
}

// Динамика: уровень каждого навыка после каждой сессии (накопительно).
export function buildHistory(model, { catalog, config = {}, now } = {}) {
  assertModel(model);
  const sessions = model.sessions.slice().sort(byTime);
  return sessions.map((s, i) => {
    const a = analyzeStudent(model, { catalog, config, now: s.submittedAt, upToSessionIndex: i });
    return { sessionId: s.sessionId, submittedAt: s.submittedAt, skills: Object.fromEntries(Object.entries(a.skills).map(([k, v]) => [k, { level: v.level, status: v.status, evidenceCount: v.evidenceCount }])) };
  });
}

// Сравнение двух последних срезов. Падение уровня ≥ dropThreshold помечается как повод для повторной проверки.
export function compareWithPrevious(model, { catalog, config = {}, now } = {}) {
  assertModel(model);
  const cfg = resolveConfig(config);
  const sessions = model.sessions.slice().sort(byTime);
  if (sessions.length < 2) return { available: false, reason: 'Нет предыдущей диагностики для сравнения.', skills: {} };
  const prev = analyzeStudent(model, { catalog, config, now, upToSessionIndex: sessions.length - 2 });
  const cur = analyzeStudent(model, { catalog, config, now, upToSessionIndex: sessions.length - 1 });
  const skills = {};
  for (const id of Object.keys(cur.skills)) {
    const p = prev.skills[id], c = cur.skills[id];
    // Сравниваем только уровни, подкреплённые достаточными данными с обеих сторон.
    const ok = (x) => x && x.level !== null && x.status !== 'insufficient_data' && x.status !== 'not_checked';
    const delta = ok(p) && ok(c) ? round2(c.level - p.level) : null;
    let trend = 'недостаточно данных для сравнения';
    if (delta !== null) trend = delta >= 0.1 ? 'улучшение' : delta <= -cfg.dropThreshold ? 'заметное снижение' : delta <= -0.1 ? 'небольшое снижение' : 'без существенных изменений';
    skills[id] = { previous: p ? { level: p.level, status: p.status, evidenceCount: p.evidenceCount } : null, current: { level: c.level, status: c.status, evidenceCount: c.evidenceCount }, delta, trend, recheckSuggested: delta !== null && delta <= -cfg.dropThreshold };
  }
  return { available: true, previousSessionId: sessions[sessions.length - 2].sessionId, currentSessionId: sessions[sessions.length - 1].sessionId, skills };
}

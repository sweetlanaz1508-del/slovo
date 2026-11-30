// Контракт данных для AI Lesson Designer (ИНТЕГРАЦИЯ НЕ ВЫПОЛНЯЕТСЯ: это только совместимый интерфейс).
// Принцип: наружу уходит минимально необходимое — без ответов учеников, правильных ответов, критериев и заметок.
// В выгрузку попадают только рекомендации, УТВЕРЖДЁННЫЕ преподавателем-владельцем.
import { SCHEMA_VERSION } from './constants.js';
import { assignedTaskIds } from './knowledge.js';
import { ValidationError } from './errors.js';
import { validateStudentModel } from './validation.js';

export const SNAPSHOT_CONTRACT = Object.freeze({ name: 'openclass.diagnostic-snapshot', version: 1 });
export const MODULE_VERSION = '0.1.1';

export function buildLessonDesignerSnapshot({ model, analysis, recommendations = [], catalog, generatedAt }) {
  const mv = validateStudentModel(model);
  if (!mv.valid) throw new ValidationError('Некорректная модель ученика', mv.errors);
  const topicOf = new Map((catalog?.skills ?? []).map((s) => [s.id, s.topicId ?? null]));
  const approved = (Array.isArray(recommendations) ? recommendations : []).filter((r) => r && r.status === 'approved' && r.teacherId === model.teacherId && r.decision?.reviewerId === model.teacherId);
  return {
    contract: { ...SNAPSHOT_CONTRACT },
    generatedAt: generatedAt ?? analysis.asOf,
    source: { module: 'openclass-diagnostic-ai', moduleVersion: MODULE_VERSION, modelSchemaVersion: SCHEMA_VERSION, sessionIds: [...analysis.sessionsUsed] },
    methodology: { ...analysis.methodology, preliminary: true },
    owner: { teacherId: model.teacherId },
    student: { studentId: model.studentId },
    skills: Object.values(analysis.skills).map((s) => ({
      skillId: s.skillId, topicId: topicOf.get(s.skillId) ?? null,
      status: s.status, level: s.level, confidence: s.confidence, evidenceCount: s.evidenceCount, lastCheckedAt: s.lastCheckedAt,
      pendingTeacherReview: s.pendingReview,
      confirmedDifficulties: s.misconceptions.filter((m) => m.confirmed).map((m) => ({ misconceptionId: m.misconceptionId, kind: m.kind, status: m.status, distinctTasks: m.distinctTasks })),
      hypotheses: s.hypotheses.map((h) => ({ type: h.type, hypothesis: true }))
    })),
    approvedRecommendations: approved.map((r) => ({ skillId: r.skillId, action: r.action, rationale: r.rationale, suggestedTaskIds: [...r.suggestedTaskIds], decidedAt: r.decision.decidedAt })),
    excludedTaskIds: [...assignedTaskIds(model)].sort(),
    notIncluded: ['ответы учеников', 'правильные ответы', 'критерии оценки', 'заметки преподавателя', 'неутверждённые рекомендации']
  };
}

// Проверка формы снимка на стороне потребителя (Lesson Designer).
export function validateLessonDesignerSnapshot(s) {
  const errors = [];
  const e = (path, message) => errors.push({ path, code: 'bad_snapshot', message });
  if (!s || typeof s !== 'object') return { valid: false, errors: [{ path: 'snapshot', code: 'bad_type', message: 'объект ожидался' }] };
  if (s.contract?.name !== SNAPSHOT_CONTRACT.name) e('contract.name', 'неверное имя контракта');
  if (s.contract?.version !== SNAPSHOT_CONTRACT.version) e('contract.version', `поддерживается версия ${SNAPSHOT_CONTRACT.version}`);
  if (!s.owner?.teacherId || !s.student?.studentId) e('owner/student', 'teacherId и studentId обязательны');
  if (!Array.isArray(s.skills)) e('skills', 'массив ожидался');
  if (!Array.isArray(s.approvedRecommendations)) e('approvedRecommendations', 'массив ожидался');
  if (s.methodology?.preliminary !== true) e('methodology.preliminary', 'флаг предварительности обязателен');
  for (const key of ['answerRecord', 'correct', 'accepted', 'criteria', 'teacherNote']) if (JSON.stringify(s).includes(`"${key}"`)) e(key, 'в снимке не должно быть закрытых полей');
  return { valid: errors.length === 0, errors };
}

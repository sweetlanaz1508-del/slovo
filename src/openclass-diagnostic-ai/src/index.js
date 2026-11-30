import * as V from './validation.js';
import * as A from './assessment.js';
import * as K from './knowledge.js';
import * as R from './recommendations.js';
import * as P from './report.js';
import * as F from './feedback.js';
import * as SV from './student-view.js';
import * as LD from './lesson-designer.js';
import * as CFG from './config.js';
import { ValidationError, OwnershipError, guarded } from './errors.js';
import { annotateWithHypotheses } from './ai-layer.js';
import { normalizeText } from './text.js';

export { DEFAULT_CONFIG, THRESHOLDS_STATUS } from './config.js';
export { TASK_TYPES, ERROR_KINDS, MASTERY_STATES, MASTERY_LABELS_RU, SCHEMA_VERSION } from './constants.js';
export { SNAPSHOT_CONTRACT, MODULE_VERSION } from './lesson-designer.js';
export { ValidationError, OwnershipError } from './errors.js';
export { annotateWithHypotheses, normalizeText };

// Все публичные функции обёрнуты guarded(): мусорный ввод даёт ValidationError, а не TypeError/RangeError.
export const resolveConfig = guarded(CFG.resolveConfig, 'resolveConfig');
export const validateWork = guarded(V.validateWork, 'validateWork');
export const validateSubmission = guarded(V.validateSubmission, 'validateSubmission');
export const validateCatalog = guarded(V.validateCatalog, 'validateCatalog');
export const validateBank = guarded(V.validateBank, 'validateBank');
export const validateStudentModel = guarded(V.validateStudentModel, 'validateStudentModel');
export const evaluateSubmission = guarded(A.evaluateSubmission, 'evaluateSubmission');
export const checkAnswer = guarded(A.checkAnswer, 'checkAnswer');
export const createStudentModel = guarded(K.createStudentModel, 'createStudentModel');
export const updateStudentModel = guarded(K.updateStudentModel, 'updateStudentModel');
export const applyTeacherReview = guarded(K.applyTeacherReview, 'applyTeacherReview');
export const analyzeStudent = guarded(K.analyzeStudent, 'analyzeStudent');
export const buildHistory = guarded(K.buildHistory, 'buildHistory');
export const compareWithPrevious = guarded(K.compareWithPrevious, 'compareWithPrevious');
export const recommendNext = guarded(R.recommendNext, 'recommendNext');
export const decideRecommendation = guarded(R.decideRecommendation, 'decideRecommendation');
export const buildLessonDesignerSnapshot = guarded(LD.buildLessonDesignerSnapshot, 'buildLessonDesignerSnapshot');
export const validateLessonDesignerSnapshot = guarded(LD.validateLessonDesignerSnapshot, 'validateLessonDesignerSnapshot');
export const buildTeacherReport = guarded(P.buildTeacherReport, 'buildTeacherReport');
export const renderTeacherReportMarkdown = guarded(P.renderTeacherReportMarkdown, 'renderTeacherReportMarkdown');
export const buildStudentFeedback = guarded(F.buildStudentFeedback, 'buildStudentFeedback');
export const screenTeacherText = guarded(F.screenTeacherText, 'screenTeacherText');
export const toStudentView = guarded(SV.toStudentView, 'toStudentView');
export const auditStudentView = guarded(SV.auditStudentView, 'auditStudentView');
export const validateStudentSubmission = guarded(SV.validateStudentSubmission, 'validateStudentSubmission');

// Сквозной вызов: проверка → модель → анализ → рекомендации → отчёты.
// Ничего не пишет на диск и не обращается к сети. Для воспроизводимости передавайте now.
export const runDiagnostic = guarded(({ work, submission, catalog, model, bank, config = {}, now, publishStudentFeedback = false, aiHypotheses = [] }) => {
  resolveConfig(config);
  const fullBank = bank ?? work.tasks;
  const bv = V.validateBank(fullBank);
  if (!bv.valid) throw new ValidationError('Некорректный банк заданий', bv.errors);
  const sessionResult = A.evaluateSubmission(work, submission, { config, catalog });
  const base = model ?? K.createStudentModel({ studentId: submission.studentId, teacherId: work.teacherId });
  const updated = K.updateStudentModel(base, sessionResult);
  const nowIso = now ?? new Date().toISOString();
  const analysis = K.analyzeStudent(updated, { catalog, config, now: nowIso });
  const comparison = K.compareWithPrevious(updated, { catalog, config, now: nowIso });
  const history = K.buildHistory(updated, { catalog, config, now: nowIso });
  const recommendations = R.recommendNext(updated, analysis, fullBank, { catalog, config, comparison });
  const teacherReport = P.buildTeacherReport({ work, sessionResult, analysis, comparison, recommendations, history, catalog, bank: fullBank, aiHypotheses });
  const studentFeedback = F.buildStudentFeedback({ analysis, sessionResult, catalog, work, bank: fullBank, publish: publishStudentFeedback });
  return { sessionResult, model: updated, analysis, comparison, history, recommendations, teacherReport, teacherReportMarkdown: P.renderTeacherReportMarkdown(teacherReport), studentFeedback };
}, 'runDiagnostic');

// Кому предназначена каждая публичная функция. «teacher» — результат содержит данные преподавателя и НЕ должен
// передаваться ученику. «student» — безопасно для ученического контура (при корректных входных данных).
// «neutral» — не содержит данных ни одной из сторон. Тест проверяет, что каждый экспорт классифицирован.
export const EXPORT_AUDIENCE = Object.freeze({
  DEFAULT_CONFIG: 'neutral', resolveConfig: 'neutral', THRESHOLDS_STATUS: 'neutral',
  TASK_TYPES: 'neutral', ERROR_KINDS: 'neutral', MASTERY_STATES: 'neutral', MASTERY_LABELS_RU: 'neutral', SCHEMA_VERSION: 'neutral',
  validateWork: 'teacher', validateSubmission: 'teacher', validateCatalog: 'teacher', validateBank: 'teacher', validateStudentModel: 'teacher',
  evaluateSubmission: 'teacher', checkAnswer: 'teacher',
  createStudentModel: 'teacher', updateStudentModel: 'teacher', applyTeacherReview: 'teacher', analyzeStudent: 'teacher',
  buildHistory: 'teacher', compareWithPrevious: 'teacher',
  recommendNext: 'teacher', decideRecommendation: 'teacher',
  buildLessonDesignerSnapshot: 'teacher', validateLessonDesignerSnapshot: 'neutral', SNAPSHOT_CONTRACT: 'neutral', MODULE_VERSION: 'neutral',
  buildTeacherReport: 'teacher', renderTeacherReportMarkdown: 'teacher',
  buildStudentFeedback: 'student', screenTeacherText: 'teacher',
  toStudentView: 'student', auditStudentView: 'teacher', validateStudentSubmission: 'student',
  annotateWithHypotheses: 'teacher', normalizeText: 'neutral',
  ValidationError: 'neutral', OwnershipError: 'neutral', runDiagnostic: 'teacher', EXPORT_AUDIENCE: 'neutral'
});

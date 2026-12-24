import { listUnknown, teach, dismissUnknown, untaught } from './unknown.js';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { networkInterfaces } from 'node:os';
import { createRouter } from './router.js';
import {
  addPayment, addReview, addSubscription, applyTemplate, closeLesson, createTask, createTemplate, deleteReview, deleteTask,
  deleteTemplate, finance, getNote, listAbsences, listReview, listTasks, listTemplates, prepBrief, resolveReview,
  restoreLesson, reviewResult, scheduleMakeup, studentFinance, studentTimeline, templateFromPlan, updateAbsence,
  updateTask, workSummary, acceptGaps, getPaymentInfo, setPaymentInfo,
} from './work.js';

import { HttpError, badRequest, requireFields } from './util.js';
import {
  dashboard,
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  listLessons,
  getLesson,
  createLesson,
  updateLesson,
  deleteLesson,
  listDiagnostics,
  createDiagnostic,
  deleteDiagnostic,
  listRoutes,
  createRoute,
  addStep,
  updateStep,
  deleteStep,
  deleteRoute,
  listMaterials,
  createMaterial, setMaterialAccess,
  updateMaterial,
  deleteMaterial,
  exportAll,
  teacherId,
} from './repo.js';
import { answerAssistant, assistantHistory } from './assistant.js';
import {
  advancePlan,
  approvePlan,
  buildLessonPlan, reviseLessonPlan,
  deletePlan,
  getPlan,
  intellectOverview,
  linkMaterial,
  linkSkills,
  linkTopicSkill,
  linkTopics,
  listMaterialLinks,
  listPlans,
  listSkillGraph,
  listTopicGraph,
  nextSteps,
  recordAttempt,
  skillGaps,
  studentSkillProfile,
  unlinkMaterial,
  unlinkSkills,
  unlinkTopicSkill,
  unlinkTopics,
  updatePlan,
} from './intellect.js';
import { openDb } from './db.js';
import { adminOverview } from './admin.js';
import { listNotes, createNote, updateNote, deleteNote, previewStudent } from './reviewNotes.js';
import { lessonSlides, lessonCheck } from './lessonPlayer.js';
import { sessionStart, sessionItems, sessionCheck, sessionNext, DONE_PCT, DONE_MIN, HIDE_RULE_AT } from './session.js';
import { editorTopic, editorSummary, editorSave, editorDelete, editorMove } from './baseEdit.js';
import { listBaseItems, createBaseItem, createBaseItemsBulk, updateBaseItem, deleteBaseItem } from './baseItems.js';
import { clearCookie, hasCode, isAuthorized, isLoopback, setCode, tryLogin } from './auth.js';
import {
  backupFile,
  createBackup,
  currentCounts,
  exportFull,
  listBackups,
  restoreFromBackup,
  restoreFromJson,
  restoreTest,
  verifyBackup,
} from './backup.js';
import {
  archiveAssignment,
  createAssignment,
  deleteAssignment,
  getAssignment,
  listAssignments,
  listSubmissionsToCheck,
  publishAssignment,
  reviewSubmission,
  updateAssignment,
  getSubmissionFile,
} from './assignments.js';
import {
  createInvite,
  deleteAccount,
  getAccountByStudent,
  listAccounts,
  listInvites,
  listSessions,
  revokeAccount,
  revokeSessions,
  setAccount,
} from './studentAuth.js';
import {
  buildIcs,
  cancelLesson,
  completeReminder,
  createReminder,
  createSeries,
  deleteSeries,
  dueReminders,
  ensureLessonReminders,
  lessonHistory,
  listReminders,
  moveLesson, lessonConflicts,
  previewSeries,
  snoozeReminder,
  weekOverview,
} from './schedule.js';
import {
  clearBoard,
  createBoard,
  deleteBoard,
  getBoard,
  listBoards,
  publishBoard,
  saveBoard,
} from './boards.js';
import {
  createSkill,
  createTopic,
  deleteSkill,
  deleteTopic,
  getMaterialFull,
  listMaterialsFull,
  listSkills,
  listTopics,
  saveMaterialVersion,
  sectionsSummary,
  updateTopic,
} from './library.js';
import { cleanupExpiredSessions, registerStudentRoutes } from './studentRoutes.js';
import { registerParentRoutes } from './parentRoutes.js';
import { listScripts, saveFamily, addFamily, resetFamily, savePersona, resetPersona, suggest } from './teacherScripts.js';
import { lintText } from './scripts.js';
import { renderParents, renderGrade, renderExam, SEO_PATHS } from './seoPages.js';
import { ownerFamilies, ownerRequests, ownerGrantPeriod, setRequestStatus } from './family.js';
import { registerStudentCabinetRoutes } from './studentCabinet.js';
import { registerBaseRoutes } from './base.js';
import { registerStudentConnectRoutes } from './studentConnect.js';
import { registerExtraRoutes, setupExtras } from './extras.js';
import { suggestLessonTopics } from './aiBridge.js';
import { variantFor } from './taskGenerator.js';
import { createPrep, deletePrep, teacherPreps, examTopics } from './prep.js';
import { reviewDraft } from './reviewHelper.js';

// Хостинг: первый код доступа можно задать переменной SLOVO_ACCESS_CODE (только если кода ещё нет).
if (process.env.SLOVO_ACCESS_CODE && !hasCode()) {
  try { setCode(process.env.SLOVO_ACCESS_CODE); console.log('Код доступа задан из переменной окружения'); } catch (e) { console.error('Код доступа не задан:', e.message); }
}
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = resolve(process.cwd(), 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

const api = createRouter();

/* --- Доступ --- */
api.get('/api/session', (req) => ({
  authorized: isLoopback(req) || isAuthorized(req),
  loopback: isLoopback(req),
  codeRequired: hasCode(),
}));

api.post('/api/login', (req, { body }) => {
  if (!hasCode()) throw badRequest('Код доступа не задан на компьютере');
  const result = tryLogin(req, body?.code);
  if (!result.ok) throw new HttpError(401, result.reason);
  return { ok: true, cookie: result.cookie };
});

api.post('/api/logout', (req, { res }) => {
  res.setHeader('set-cookie', clearCookie());
  return { ok: true };
});

api.get('/api/admin/overview', () => adminOverview());
api.get('/api/admin/families', () => ({ families: ownerFamilies(), newRequests: ownerRequests('new').length }));
api.post('/api/admin/families/:id/paid', (req, { params, body }) => ownerGrantPeriod(params.id, body ?? {}));
api.put('/api/admin/lesson-requests/:id', (req, { params, body }) => { setRequestStatus(params.id, body?.status); return { ok: true }; });
api.get('/api/admin/teacher-scripts', () => listScripts());
api.put('/api/admin/teacher-scripts/families/:id', (req, { params, body }) => saveFamily(params.id, body ?? {}));
api.post('/api/admin/teacher-scripts/families', (req, { body }) => addFamily(body ?? {}));
api.delete('/api/admin/teacher-scripts/families/:id', (req, { params }) => resetFamily(params.id));
api.put('/api/admin/teacher-scripts/personas/:id', (req, { params, body }) => savePersona(params.id, body ?? {}));
api.delete('/api/admin/teacher-scripts/personas/:id', (req, { params }) => resetPersona(params.id));
api.get('/api/admin/teacher-unknown', () => listUnknown());
api.post('/api/admin/teacher-unknown/teach', (req, { body }) => teach(body ?? {}));
api.post('/api/admin/teacher-unknown/dismiss', (req, { body }) => dismissUnknown(body?.phrase));
api.post('/api/admin/teacher-unknown/forget', (req, { body }) => untaught(String(body?.phrase || '')));
api.post('/api/admin/teacher-scripts/lint', (req, { body }) => ({ problems: lintText(body?.text, { question: !!body?.question }) }));
api.post('/api/admin/teacher-scripts/suggest', async (req, { body }) => suggest(body ?? {}));
api.get('/api/admin/review-notes', () => listNotes());
api.post('/api/admin/review-notes', (req, { body }) => createNote(body ?? {}));
api.put('/api/admin/review-notes/:id', (req, { params, body }) => updateNote(params.id, body ?? {}));
api.delete('/api/admin/review-notes/:id', (req, { params }) => deleteNote(params.id));
api.post('/api/admin/preview-student/:id', (req, { params, res }) => previewStudent(params.id, res));
api.get('/api/admin/base-edit/:grade', (req, { params }) => editorSummary(params.grade));
api.get('/api/admin/base-edit/:grade/:topic', (req, { params }) => editorTopic(params.grade, params.topic));
api.put('/api/admin/base-edit/:grade/:topic/:kind/:i', (req, { params, body }) => editorSave(params.grade, params.topic, params.kind, params.i, body));
api.delete('/api/admin/base-edit/:grade/:topic/:kind/:i', (req, { params }) => editorDelete(params.grade, params.topic, params.kind, params.i));
api.post('/api/admin/base-edit/:grade/:topic/:kind/:i/move', (req, { params, body }) => editorMove(params.grade, params.topic, params.kind, params.i, body?.dir));
api.get('/api/admin/base-items', (req, { query }) => listBaseItems({ grade: query?.grade, topic: query?.topic }));
api.post('/api/admin/base-items', (req, { body }) => createBaseItem(body ?? {}));
api.post('/api/admin/base-items/bulk', (req, { body }) => createBaseItemsBulk(body ?? {}));
api.put('/api/admin/base-items/:id', (req, { params, body }) => updateBaseItem(params.id, body ?? {}));
api.delete('/api/admin/base-items/:id', (req, { params }) => deleteBaseItem(params.id));

/* --- Сводка --- */
api.get('/api/dashboard', () => dashboard());

/* --- Ученики --- */
api.get('/api/students', (req, { query }) => listStudents(query));
api.post('/api/students', (req, { body }) => createStudent(body));
api.get('/api/submission-files/:id', (req, { params }) => getSubmissionFile(params.id, { teacherId: teacherId() }));
api.get('/api/students/:id', (req, { params }) => getStudent(params.id));
api.patch('/api/students/:id', (req, { params, body }) => updateStudent(params.id, body));
api.delete('/api/students/:id', (req, { params }) => deleteStudent(params.id));

/* --- Занятия --- */
api.get('/api/lessons', (req, { query }) => listLessons(query));
api.put('/api/materials/:id/access', (req, { params, body }) => setMaterialAccess(params.id, body ?? {}));
api.post('/api/lessons', (req, { body }) => createLesson(body));
api.get('/api/lessons/:id', (req, { params }) => getLesson(params.id));
api.patch('/api/lessons/:id', (req, { params, body }) => updateLesson(params.id, body));
api.delete('/api/lessons/:id', (req, { params }) => deleteLesson(params.id));

/* --- Диагностика --- */
api.get('/api/students/:id/diagnostics', (req, { params }) => listDiagnostics(params.id));
api.post('/api/students/:id/diagnostics', (req, { params, body }) => createDiagnostic(params.id, body));
api.delete('/api/diagnostics/:id', (req, { params }) => deleteDiagnostic(params.id));

/* --- Маршруты --- */
api.get('/api/routes', (req, { query }) => listRoutes(query.studentId));
api.post('/api/students/:id/routes', (req, { params, body }) => createRoute(params.id, body));
api.post('/api/routes/:id/steps', (req, { params, body }) => addStep(params.id, body));
api.patch('/api/steps/:id', (req, { params, body }) => updateStep(params.id, body));
api.delete('/api/steps/:id', (req, { params }) => deleteStep(params.id));
api.delete('/api/routes/:id', (req, { params }) => deleteRoute(params.id));

/* --- Библиотека --- */
api.get('/api/materials', (req, { query }) => listMaterials(query));
api.post('/api/materials', (req, { body }) => createMaterial(body));
api.patch('/api/materials/:id', (req, { params, body }) => updateMaterial(params.id, body));
api.delete('/api/materials/:id', (req, { params }) => deleteMaterial(params.id));

/* --- Интеллектуальный контур: граф методической базы --- */
api.get('/api/intellect/overview', () => intellectOverview());
api.get('/api/intellect/graph/skills', () => listSkillGraph());
api.post('/api/intellect/graph/skills', (req, { body }) => linkSkills(body ?? {}));
api.delete('/api/intellect/graph/skills/:id', (req, { params }) => unlinkSkills(params.id));
api.get('/api/intellect/graph/topics', () => listTopicGraph());
api.post('/api/intellect/graph/topics', (req, { body }) => linkTopics(body ?? {}));
api.delete('/api/intellect/graph/topics/:id', (req, { params }) => unlinkTopics(params.id));
api.post('/api/intellect/graph/topic-skills', (req, { body }) => linkTopicSkill(body ?? {}));
api.delete('/api/intellect/graph/topic-skills/:id', (req, { params }) => unlinkTopicSkill(params.id));
api.get('/api/intellect/material-links', (req, { query }) => listMaterialLinks({ materialId: query.materialId }));
api.post('/api/intellect/material-links', (req, { body }) => linkMaterial(body ?? {}));
api.delete('/api/intellect/material-links/:id', (req, { params }) => unlinkMaterial(params.id));

/* --- Профиль освоения навыков --- */
api.get('/api/students/:id/skills', (req, { params }) => studentSkillProfile(params.id));
api.get('/api/students/:id/skill-gaps', (req, { params }) => skillGaps(params.id));
api.post('/api/students/:id/attempts', (req, { params, body }) => recordAttempt(params.id, body ?? {}));
api.get('/api/students/:id/exam-prep/topics', (req, { params }) => examTopics(params.id));
api.get('/api/students/:id/exam-prep', (req, { params }) => teacherPreps(params.id));
api.post('/api/students/:id/exam-prep', (req, { params, body }) => createPrep(params.id, body ?? {}));
api.delete('/api/students/:id/exam-prep/:pid', (req, { params }) => deletePrep(params.id, params.pid));
api.get('/api/students/:id/next-steps', (req, { params }) => ({ ...nextSteps(params.id), lessonTopics: suggestLessonTopics(params.id) }));
// Тот же адрес, что у общего «Собрать вариант»: с studentId подбор персональный (регистрируется раньше базовых маршрутов — роутер берёт первый подходящий).
api.get('/api/base/variant', (req, { query }) => variantFor(query ?? {}));

/* --- Сценарии занятий --- */
api.get('/api/plans', (req, { query }) => listPlans({ studentId: query.studentId, status: query.status }));
api.post('/api/students/:id/plans', (req, { params, body }) => buildLessonPlan(params.id, body ?? {}));
api.post('/api/students/:id/session/start', (req, { params, body }) => ({ ...sessionStart(params.id, body ?? {}), rules: { donePct: DONE_PCT, doneMin: DONE_MIN, hideRuleAt: HIDE_RULE_AT } }));
api.get('/api/students/:id/session/topics/:n/items', (req, { params, query }) => sessionItems(params.id, params.n, query));
api.post('/api/students/:id/session/check', (req, { params, body }) => sessionCheck(params.id, body ?? {}));
api.post('/api/students/:id/session/next', (req, { params, body }) => sessionNext(params.id, body ?? {}));
api.get('/api/plans/:id/lesson', (req, { params }) => lessonSlides(params.id));
api.post('/api/lesson/check', (req, { body }) => lessonCheck(body ?? {}));
api.get('/api/plans/:id', (req, { params }) => getPlan(params.id));
api.patch('/api/plans/:id', (req, { params, body }) => updatePlan(params.id, body ?? {}));
api.post('/api/plans/:id/revise', (req, { params, body }) => reviseLessonPlan(params.id, body?.request));
api.post('/api/plans/:id/approve', (req, { params }) => approvePlan(params.id));
api.post('/api/plans/:id/advance', (req, { params, body }) => advancePlan(params.id, body ?? {}));
api.delete('/api/plans/:id', (req, { params }) => deletePlan(params.id));

/* --- ИИ-помощник --- */
api.get('/api/assistant/history', () => assistantHistory());
api.post('/api/assistant', (req, { body }) => {
  requireFields(body, ['message']);
  return answerAssistant(String(body.message));
});

/* --- Экспорт и здоровье --- */
api.get('/api/export', () => exportAll());
api.get('/api/backup/export', () => exportFull());

/* --- Резервные копии --- */
api.get('/api/backups', () => listBackups());
api.post('/api/backups', (req, { body }) => createBackup({ note: body?.note }));
api.post('/api/backups/:name/verify', (req, { params }) => verifyBackup(params.name));
api.post('/api/backups/:name/restore', (req, { params, body }) =>
  restoreFromBackup(params.name, { verifyFirst: body?.verifyFirst !== false }),
);
api.post('/api/backups/:name/test', (req, { params }) => restoreTest(params.name));
api.get('/api/backups/:name/db', (req, { params, res }) => {
  const file = backupFile(params.name, '.db');
  res.setHeader('content-type', 'application/vnd.sqlite3');
  res.setHeader('content-disposition', `attachment; filename="${params.name}.db"`);
  return { file };
});
api.get('/api/backups/:name/json', (req, { params, res }) => {
  const file = backupFile(params.name, '.json');
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('content-disposition', `attachment; filename="${params.name}.json"`);
  return { file };
});
api.post('/api/restore', (req, { body }) => restoreFromJson(body?.data ?? body));
api.get('/api/backups/current/counts', () => ({ counts: currentCounts() }));
api.get('/api/health', () => ({ status: 'ok', at: new Date().toISOString() }));
api.get('/api/schedule/ics', (req, { res }) => {
  res.setHeader('content-type', 'text/calendar; charset=utf-8');
  res.setHeader('content-disposition', 'attachment; filename="slovo-lessons.ics"');
  return { raw: buildIcs() };
});

/* --- Задания --- */
api.get('/api/assignments', (req, { query }) => listAssignments(teacherId(), query));
api.post('/api/assignments', (req, { body }) => createAssignment(teacherId(), body));
api.get('/api/assignments/:id', (req, { params }) => getAssignment(teacherId(), params.id));
api.patch('/api/assignments/:id', (req, { params, body }) => updateAssignment(teacherId(), params.id, body));
api.post('/api/assignments/:id/publish', (req, { params }) => publishAssignment(teacherId(), params.id));
api.post('/api/assignments/:id/archive', (req, { params }) => archiveAssignment(teacherId(), params.id));
api.delete('/api/assignments/:id', (req, { params }) => deleteAssignment(teacherId(), params.id));

/* --- Работы на проверку --- */
api.get('/api/submissions', () => listSubmissionsToCheck(teacherId()).map((sub) => ({ ...sub, helper: reviewDraft(sub) })));
api.post('/api/submissions/:id/review', (req, { params, body }) => reviewSubmission(teacherId(), params.id, body ?? {}));

/* --- Доступ учеников --- */
api.get('/api/accounts', () => listAccounts(teacherId()));
api.put('/api/students/:id/account', (req, { params, body }) => setAccount(params.id, body ?? {}));
api.get('/api/students/:id/account', (req, { params }) => getAccountByStudent(params.id));
api.post('/api/students/:id/account/revoke', (req, { params }) => revokeAccount(params.id));
api.delete('/api/students/:id/account', (req, { params }) => deleteAccount(params.id));
api.get('/api/students/:id/sessions', (req, { params }) => listSessions(params.id));
api.post('/api/students/:id/sessions/revoke', (req, { params }) => revokeSessions(params.id));
api.post('/api/students/:id/invites', (req, { params }) => createInvite(params.id));
api.get('/api/students/:id/invites', (req, { params }) => listInvites(params.id));

/* --- Расписание, серии, напоминания --- */
api.get('/api/schedule/week', (req, { query }) => weekOverview(query.anchor));
api.post('/api/schedule/preview', (req, { body }) => previewSeries(body ?? {}));
api.post('/api/schedule/series', (req, { body }) => createSeries(body ?? {}));
api.delete('/api/schedule/series/:id', (req, { params }) => deleteSeries(params.id));
api.get('/api/lessons/:id/conflicts', (req, { params, query }) => ({ conflicts: lessonConflicts(params.id, query.startsAt, query.durationMin) }));
api.post('/api/lessons/:id/move', (req, { params, body }) => moveLesson(params.id, body ?? {}));
api.post('/api/lessons/:id/cancel', (req, { params, body }) => cancelLesson(params.id, body ?? {}));
api.get('/api/lessons/:id/history', (req, { params }) => lessonHistory(params.id));
// ---- «Работа»: память, повторение, задачи, пропуски, деньги, шаблоны ----
api.get('/api/work/summary', () => workSummary());
api.get('/api/students/:id/prep', (req, { params, query }) => prepBrief(params.id, query.lessonId || null));
api.get('/api/students/:id/timeline', (req, { params }) => studentTimeline(params.id));
api.get('/api/students/:id/money', (req, { params }) => studentFinance(params.id));
api.post('/api/students/:id/accept-gaps', (req, { params, body }) => acceptGaps(params.id, body ?? {}));
api.get('/api/settings/payment', () => getPaymentInfo());
api.put('/api/settings/payment', (req, { body }) => setPaymentInfo(body ?? {}));
api.get('/api/lessons/:id/note', (req, { params }) => getNote(params.id));
api.post('/api/lessons/:id/close', (req, { params, body }) => closeLesson(params.id, body ?? {}));
api.post('/api/lessons/:id/restore', (req, { params }) => restoreLesson(params.id));
api.get('/api/review', (req, { query }) => listReview({ studentId: query.studentId, status: query.status || 'open', dueOnly: query.due === '1' }));
api.post('/api/review', (req, { body }) => addReview(body?.studentId, body?.title, { source: 'manual', days: 1 }));
api.post('/api/review/:id/result', (req, { params, body }) => reviewResult(params.id, body?.ok !== false));
api.post('/api/review/:id/resolve', (req, { params }) => resolveReview(params.id));
api.delete('/api/review/:id', (req, { params }) => deleteReview(params.id));
api.get('/api/tasks', (req, { query }) => listTasks({ status: query.status || 'open', studentId: query.studentId }));
api.post('/api/tasks', (req, { body }) => createTask(body ?? {}));
api.patch('/api/tasks/:id', (req, { params, body }) => updateTask(params.id, body ?? {}));
api.delete('/api/tasks/:id', (req, { params }) => deleteTask(params.id));
api.get('/api/absences', (req, { query }) => listAbsences({ studentId: query.studentId, pending: query.pending === '1' }));
api.patch('/api/absences/:id', (req, { params, body }) => updateAbsence(params.id, body ?? {}));
api.post('/api/absences/:id/makeup', (req, { params, body }) => scheduleMakeup(params.id, body ?? {}));
api.get('/api/finance', () => finance());
api.post('/api/payments', (req, { body }) => addPayment(body ?? {}));
api.post('/api/subscriptions', (req, { body }) => addSubscription(body ?? {}));
api.get('/api/templates', () => listTemplates());
api.post('/api/templates', (req, { body }) => createTemplate(body ?? {}));
api.post('/api/templates/:id/apply', (req, { params, body }) => applyTemplate(params.id, body ?? {}));
api.delete('/api/templates/:id', (req, { params }) => deleteTemplate(params.id));
api.post('/api/plans/:id/save-template', (req, { params, body }) => templateFromPlan(params.id, body ?? {}));

api.get('/api/reminders', (req, { query }) => listReminders({ pending: query.pending !== 'false' }));
api.post('/api/reminders', (req, { body }) => createReminder(body ?? {}));
api.post('/api/reminders/:id/done', (req, { params }) => completeReminder(params.id));
api.post('/api/reminders/:id/snooze', (req, { params, body }) => snoozeReminder(params.id, body?.minutes));
api.post('/api/reminders/ensure', () => ensureLessonReminders());
api.get('/api/reminders/due', (req, { query }) => dueReminders(query.from, query.to));

/* --- Интерактивная доска --- */
api.get('/api/boards', (req, { query }) => listBoards(query));
api.post('/api/boards', (req, { body }) => createBoard(body ?? {}));
api.get('/api/boards/:id', (req, { params }) => getBoard(params.id));
api.put('/api/boards/:id', (req, { params, body }) => saveBoard(params.id, body ?? {}));
api.post('/api/boards/:id/clear', (req, { params }) => clearBoard(params.id));
api.post('/api/boards/:id/publish', (req, { params, body }) => publishBoard(params.id, Boolean(body?.published)));
api.delete('/api/boards/:id', (req, { params }) => deleteBoard(params.id));

/* --- Методическая инфраструктура --- */
api.get('/api/skills', () => listSkills());
api.post('/api/skills', (req, { body }) => createSkill(body ?? {}));
api.delete('/api/skills/:id', (req, { params }) => deleteSkill(params.id));
api.get('/api/topics', (req, { query }) => listTopics(query));
api.post('/api/topics', (req, { body }) => createTopic(body ?? {}));
api.patch('/api/topics/:id', (req, { params, body }) => updateTopic(params.id, body ?? {}));
api.delete('/api/topics/:id', (req, { params }) => deleteTopic(params.id));
api.get('/api/library/materials', (req, { query }) => listMaterialsFull(query));
api.get('/api/library/materials/:id', (req, { params }) => getMaterialFull(params.id));
api.post('/api/library/materials/:id/version', (req, { params, body }) => saveMaterialVersion(params.id, body?.note));
api.get('/api/library/sections', () => sectionsSummary());

/* --- Маршруты ученика --- */
registerStudentRoutes(api);
registerParentRoutes(api);
registerStudentCabinetRoutes(api);
registerBaseRoutes(api);
registerStudentConnectRoutes(api);

/* --- Видеосвязь, методические первоисточники, ИИ-помощник --- */
registerExtraRoutes(api);

function sendJson(res, status, payload, extraHeaders = {}) {
  const data = JSON.stringify(payload);
  const existing = res.getHeader('set-cookie');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(data),
    'cache-control': 'no-store',
    ...(existing ? { 'set-cookie': existing } : {}),
    ...extraHeaders,
  });
  res.end(data);
}

async function readBody(req, limit = 2 * 1024 * 1024) {
  if (req.method === 'GET' || req.method === 'DELETE') return {};
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw badRequest('Слишком большой запрос');
    chunks.push(chunk);
  }
  if (!size) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw badRequest('Некорректный JSON');
  }
}

async function serveFile(pathname, res) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const target = join(PUBLIC_DIR, normalize(rel).replace(/^([/\\])+/, ''));
  if (!target.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('Forbidden');
    return true;
  }
  try {
    const info = await stat(target);
    if (!info.isFile()) return false;
    let data = await readFile(target);
    // Публичные страницы: канонический адрес и og:url, если задан адрес сайта (SLOVO_SITE_URL).
    const siteUrl = String(process.env.SLOVO_SITE_URL || '').replace(/\/+$/, '');
    const canon = { '/home.html': '/home', '/diagnostika.html': '/diagnostika', '/repetitoram.html': '/repetitoram' }[pathname];
    if (canon && /^https?:\/\//.test(siteUrl)) {
      const tags = `<link rel="canonical" href="${siteUrl}${canon}"><meta property="og:url" content="${siteUrl}${canon}">`;
      data = Buffer.from(data.toString('utf8').replace('</head>', `${tags}</head>`));
    }
    res.writeHead(200, {
      'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
      'content-length': data.length,
      'cache-control': 'no-cache',
    });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (pathname.startsWith('/api/')) {
      const matched = api.match(req.method, pathname);
      if (!matched) return sendJson(res, 404, { error: 'Метод API не найден' });

      // Всё, кроме служебных ручек доступа, требует авторизации с внешних адресов.
      // Ученический контур защищён собственной сессией, поэтому он не в общем шлюзе.
      const open = ['/api/health', '/api/session', '/api/login', '/api/logout'];
      const studentArea = pathname.startsWith('/api/student/') || pathname.startsWith('/api/parent/');
      if (!open.includes(pathname) && !studentArea && !isLoopback(req) && !isAuthorized(req)) {
        return sendJson(res, 401, { error: 'Нужен код доступа' });
      }

      const query = Object.fromEntries(url.searchParams.entries());
      const body = await readBody(req, pathname === '/api/restore' ? 64 * 1024 * 1024 : /^\/api\/student\/assignments\/[^/]+\/submit$/.test(pathname) ? 28 * 1024 * 1024 : 2 * 1024 * 1024);
      const result = await matched.handler(req, { params: matched.params, query, body, res });

      // Ответ не в JSON (например, календарь .ics)
      if (result && typeof result === 'object' && typeof result.raw === 'string') {
        res.writeHead(200, {
          'content-type': res.getHeader('content-type') || 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
        });
        res.end(result.raw);
        return;
      }

      // Вложение ученика (в памяти)
      if (result && typeof result === 'object' && Buffer.isBuffer(result.bin)) {
        res.writeHead(200, {
          'content-type': result.mime || 'application/octet-stream',
          'content-length': result.bin.length,
          'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(result.name || 'file')}`,
          'cache-control': 'private, no-store',
          'x-content-type-options': 'nosniff',
        });
        res.end(result.bin);
        return;
      }

      // Скачивание файла с диска (резервная копия)
      if (result && typeof result === 'object' && typeof result.file === 'string') {
        const data = await readFile(result.file);
        res.writeHead(200, {
          'content-type': res.getHeader('content-type') || 'application/octet-stream',
          'content-length': data.length,
          'cache-control': 'no-store',
        });
        res.end(data);
        return;
      }

      if (result && result.cookie) {
        const { cookie, ...rest } = result;
        return sendJson(res, 200, rest, { 'set-cookie': cookie });
      }
      // null — это осознанный ответ «ничего нет» (например, у ученика не выдан доступ).
      // Подменять его на {ok:true} нельзя: интерфейс примет это за существующие данные.
      if (result === undefined) return sendJson(res, 200, { ok: true });
      return sendJson(res, 200, result);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Метод не поддерживается' });
    }

    if (pathname === '/robots.txt') {
      const base = String(process.env.SLOVO_SITE_URL || '').replace(/\/+$/, '');
      const txt = await readFile(join(PUBLIC_DIR, 'robots.txt'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(/^https?:\/\//.test(base) ? `${txt.trimEnd()}\nSitemap: ${base}/sitemap.xml\n` : txt);
    }
    // Публичные страницы для поиска: «Родителям» и по странице на каждый класс (тексты из учебной базы)
    {
      const siteUrl0 = String(process.env.SLOVO_SITE_URL || '').replace(/\/+$/, '');
      const su = /^https?:\/\//.test(siteUrl0) ? siteUrl0 : '';
      const gm = /^\/russkiy-yazyk\/(\d{1,2})-klass\/?$/.exec(pathname);
      const html = pathname === '/roditelyam' ? renderParents(su) : gm ? renderGrade(gm[1], su) : renderExam(pathname, su);
      if (html) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(html); }
    }
    if (pathname === '/sitemap.xml') {
      const base = String(process.env.SLOVO_SITE_URL || '').replace(/\/+$/, '');
      if (!/^https?:\/\//.test(base)) { res.writeHead(404); return res.end(); }
      const urls = ['/home', '/roditelyam', '/diagnostika', '/repetitoram', ...SEO_PATHS.filter((p) => p !== '/roditelyam')].map((u) => `<url><loc>${base}${u}</loc></url>`).join('');
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
    }

    // Главная страница для внешних посетителей: выбор «родитель / репетитор». Владелец и локальный запуск попадают сразу в платформу.
    if ((pathname === '/' || pathname === '/home') && (pathname === '/home' || (!isLoopback(req) && !isAuthorized(req)))) {
      const shown = await serveFile('/home.html', res);
      if (shown) return;
    }

    // Страница ученика доступна по прямой ссылке: она сама просит вход.
    const isStudentPage = pathname === '/diagnostika' || pathname === '/repetitoram' || pathname === '/robots.txt' || pathname === '/roditel' || pathname === '/urok' || pathname === '/urok.js' || pathname === '/classroom.js' || pathname === '/voice.js' || pathname === '/actor-fox.js' || pathname === '/actor-orb.js' || pathname === '/classroom.css' || pathname === '/roditel.js' || pathname === '/llms.txt' || pathname === '/site.css' || pathname === '/site.js' || pathname.startsWith('/call/') || pathname === '/call.js' || pathname === '/video-call.js' || pathname === '/call.html' || pathname === '/theme.css' || pathname === '/student' || pathname === '/student.html' || pathname === '/student.js' || pathname.startsWith('/d/') || pathname.startsWith('/r/') || pathname === '/report.js' || pathname === '/diag.js' || pathname === '/diag.css' || pathname.startsWith('/diag/');

    // Файлы оформления и скриптов (без данных) отдаются всем: нужны страницам ученика и входа. Сами данные закрыты API.
    const isAsset = /\.(js|css|svg|png|jpg|jpeg|webp|ico|webmanifest|woff2?)$/i.test(pathname) && pathname !== '/login.html';
    // Рабочее место закрыто для внешних адресов до ввода кода
    if (!isStudentPage && !isAsset && !isLoopback(req) && !isAuthorized(req)) {
      const served = await serveFile('/login.html', res);
      if (!served) res.writeHead(500).end('Страница входа недоступна');
      return;
    }

    const served = await serveFile(pathname === '/diagnostika' ? '/diagnostika.html' : pathname === '/repetitoram' ? '/repetitoram.html' : pathname === '/home' ? '/home.html' : pathname === '/roditel' ? '/roditel.html' : pathname === '/urok' ? '/urok.html' : pathname === '/student' ? '/student.html' : pathname.startsWith('/call/') ? '/call.html' : pathname.startsWith('/d/') ? '/diag.html' : pathname.startsWith('/r/') ? '/report.html' : pathname, res);
    if (served) return;

    // SPA-фолбэк только для навигационных запросов
    const wantsHtml = (req.headers.accept || '').includes('text/html');
    if (wantsHtml) {
      const ok = await serveFile('/index.html', res);
      if (ok) return;
    }
    return sendJson(res, 404, { error: 'Не найдено' });
  } catch (error) {
    if (error instanceof HttpError) {
      return sendJson(res, error.status, { error: error.message, details: error.details });
    }
    console.error('[slovo] ошибка запроса:', error);
    return sendJson(res, 500, { error: 'Внутренняя ошибка сервера' });
  }
});

function lanAddresses() {
  const result = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) result.push(net.address);
    }
  }
  return result;
}

openDb();
setupExtras();
server.listen(PORT, HOST, () => {
  console.log(`Платформа «Слово» запущена: http://127.0.0.1:${PORT}`);
  for (const address of lanAddresses()) {
    console.log(`С телефона в той же сети: http://${address}:${PORT}`);
  }
});

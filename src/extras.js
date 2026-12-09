// Подключение модулей, добавленных после основной версии сайта:
// видеосвязь, методическая библиотека первоисточников, импорт пакетов.
// Права: маршруты преподавателя закрыты общим шлюзом server.js, ученика — сессией.
import { requireStudent } from './studentRoutes.js';
import { createHmac } from 'node:crypto';
import { badRequest } from './util.js';
import {
  cleanupVideoRooms,
  closeVideoRoom,
  createVideoRoom,
  ensureVideoSchema,
  getStudentVideoRoomForLesson,
  joinVideoRoomAsStudent,
  leaveVideoRoomAsStudent,
  listStudentVideoSignals,
  listTeacherVideoSignals,
  sendStudentVideoSignal,
  sendTeacherVideoSignal,
} from './video.js';
import {
  approveMethodicFragment,
  archiveMethodicFragment,
  archiveMethodicSource,
  createMethodicFragment,
  createMethodicSource,
  ensureMethodicSourcesSchema,
  findApprovedMethodicFragments,
  getMethodicFragment,
  getMethodicSource,
  listMethodicFragments,
  listMethodicSources,
  rejectMethodicFragment,
  updateMethodicFragment,
  updateMethodicSource,
  verifyMethodicFragment,
} from './methodicSources.js';
import {
  answerCall, dismissCall, ensureCallSchema, getCallLink, listRinging, saveCallLink,
  studentCallInfo, studentCallStatus, studentCancel, studentRing,
} from './calls.js';
import { curriculumPreview, loadCurriculum, openGradeTopics } from './curriculum.js';
import { getShowDrafts, setShowDrafts } from './practice.js';
import { METHOD_FRAMES, aiStatus, analyzeStudent, copilot, designLessonDraft } from './aiBridge.js';
import { importMethodicSourcePackageToDb, previewMethodicSourcePackageInDb } from './methodicImportDb.js';
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'content', 'methodic-packages');
function packageFiles() {
  try { return readdirSync(PACKAGES_DIR).filter((n) => /^[\w.-]+\.json$/.test(n)).sort(); } catch { return []; }
}

// Связь двух браузеров. STUN помогает им найти друг друга; TURN передаёт видео, когда напрямую не получается
// (строгие домашние сети, мобильный интернет). TURN поднимается на вашем сервере (coturn), пароль выдаётся на 1 сутки.
const DEFAULT_ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
function iceServers() {
  try {
    if (process.env.SLOVO_ICE_SERVERS) {
      const parsed = JSON.parse(process.env.SLOVO_ICE_SERVERS);
      return Array.isArray(parsed) ? parsed : DEFAULT_ICE;
    }
    const host = process.env.SLOVO_TURN_HOST; const secret = process.env.SLOVO_TURN_SECRET;
    if (host && secret) {
      const user = String(Math.floor(Date.now() / 1000) + 24 * 3600);
      const credential = createHmac('sha1', secret).update(user).digest('base64');
      return [
        { urls: [`stun:${host}:3478`] },
        { urls: [`turn:${host}:3478?transport=udp`, `turn:${host}:3478?transport=tcp`], username: user, credential },
      ];
    }
    return DEFAULT_ICE;
  } catch {
    return DEFAULT_ICE;
  }
}

import { ensureDiagSchema, registerDiagRoutes } from './diagLive.js';
import { registerReportRoutes } from './reports.js';

export function setupExtras() {
  ensureDiagSchema();
  ensureVideoSchema();
  ensureCallSchema();
  ensureMethodicSourcesSchema();
  cleanupVideoRooms();
  const timer = setInterval(() => {
    try { cleanupVideoRooms(); } catch (e) { console.error('[slovo] очистка видеокомнат:', e.message); }
  }, 10 * 60 * 1000);
  timer.unref?.();
}

/* Публичный адрес: его пишет скрипт запуска (туннель) или вы вручную. По нему строятся ссылки для учеников и родителей. */
const ADDR_FILE = join(process.cwd(), 'data', 'public-url.txt');
export function getPublicUrl() {
  try {
    const v = readFileSync(ADDR_FILE, 'utf8').trim();
    return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v) ? v : '';
  } catch { return ''; }
}
function setPublicUrl(raw) {
  const v = String(raw ?? '').trim().replace(/\/+$/, '');
  if (v && !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(v)) throw badRequest('Адрес должен начинаться с https:// и быть без пути, например https://abc.trycloudflare.com');
  mkdirSync(dirname(ADDR_FILE), { recursive: true });
  writeFileSync(ADDR_FILE, v);
  return { url: v };
}

export function registerExtraRoutes(api) {
  api.get('/api/public-url', () => ({ url: getPublicUrl() }));
  api.put('/api/public-url', (req, { body }) => setPublicUrl(body?.url));
  registerDiagRoutes(api);
  registerReportRoutes(api);
  api.get('/api/methodic/curriculum', () => curriculumPreview());
  api.post('/api/methodic/curriculum/load', () => loadCurriculum());
  api.get('/api/base/practice-visibility', () => ({ showDrafts: getShowDrafts() }));
  api.put('/api/base/practice-visibility', (req, { body }) => setShowDrafts(Boolean(body?.showDrafts)));
  api.post('/api/base/plan/:grade/open-topics', (req, { params }) => openGradeTopics(params.grade));
  /* --- Звонок ученика без регистрации --- */
  api.get('/api/students/:id/call-link', (req, { params }) => getCallLink(params.id));
  api.put('/api/students/:id/call-link', (req, { params, body }) => saveCallLink(params.id, body ?? {}));
  api.get('/api/calls/ringing', () => listRinging());
  api.post('/api/calls/:id/answer', (req, { params, body }) => answerCall(params.id, body ?? {}));
  api.post('/api/calls/:id/dismiss', (req, { params }) => dismissCall(params.id));
  api.get('/api/student/call/:token', (req, { params }) => studentCallInfo(params.token));
  api.post('/api/student/call/:token/ring', (req, { params }) => studentRing(params.token));
  api.get('/api/student/call/:token/status/:callId', (req, { params, res }) => studentCallStatus(params.token, params.callId, res));
  api.post('/api/student/call/:token/cancel/:callId', (req, { params }) => studentCancel(params.token, params.callId));

  /* --- Видеосвязь: преподаватель --- */
  api.get('/api/video/config', () => ({ iceServers: iceServers() }));
  api.get('/api/student/video/config', (req) => { requireStudent(req); return { iceServers: iceServers() }; });
  api.post('/api/lessons/:id/video-room', (req, { params }) => createVideoRoom(params.id));
  api.get('/api/video/rooms/:id/signals', (req, { params, query }) => ({
    signals: listTeacherVideoSignals(params.id, query),
  }));
  api.post('/api/video/rooms/:id/signals', (req, { params, body }) => sendTeacherVideoSignal(params.id, body ?? {}));
  api.post('/api/video/rooms/:id/close', (req, { params }) => closeVideoRoom(params.id));

  /* --- Видеосвязь: ученик (id ученика берётся только из сессии) --- */
  api.get('/api/student/lessons/:id/video-room', (req, { params }) =>
    getStudentVideoRoomForLesson(params.id, requireStudent(req)));
  api.post('/api/student/video/rooms/:id/join', (req, { params }) =>
    joinVideoRoomAsStudent(params.id, requireStudent(req)));
  api.get('/api/student/video/rooms/:id/signals', (req, { params, query }) => ({
    signals: listStudentVideoSignals(params.id, requireStudent(req), query),
  }));
  api.post('/api/student/video/rooms/:id/signals', (req, { params, body }) =>
    sendStudentVideoSignal(params.id, requireStudent(req), body ?? {}));
  api.post('/api/student/video/rooms/:id/leave', (req, { params }) =>
    leaveVideoRoomAsStudent(params.id, requireStudent(req)));

  /* --- Методические первоисточники (только преподаватель) --- */
  api.get('/api/methodic/sources', (req, { query }) => listMethodicSources(query));
  api.post('/api/methodic/sources', (req, { body }) => createMethodicSource(body ?? {}));
  api.get('/api/methodic/sources/:id', (req, { params }) => getMethodicSource(params.id));
  api.patch('/api/methodic/sources/:id', (req, { params, body }) => updateMethodicSource(params.id, body ?? {}));
  api.post('/api/methodic/sources/:id/archive', (req, { params }) => archiveMethodicSource(params.id));
  api.get('/api/methodic/sources/:id/fragments', (req, { params, query }) =>
    listMethodicFragments({ ...query, sourceId: params.id, reviewStatus: query.reviewStatus || 'all' }));
  api.post('/api/methodic/sources/:id/fragments', (req, { params, body }) =>
    createMethodicFragment(params.id, body ?? {}));
  api.get('/api/methodic/fragments', (req, { query }) => listMethodicFragments(query));
  api.get('/api/methodic/approved', (req, { query }) => findApprovedMethodicFragments(query));
  api.get('/api/methodic/fragments/:id', (req, { params }) => getMethodicFragment(params.id));
  api.patch('/api/methodic/fragments/:id', (req, { params, body }) => updateMethodicFragment(params.id, body ?? {}));
  api.post('/api/methodic/fragments/:id/verify', (req, { params, body }) =>
    verifyMethodicFragment(params.id, body ?? {}));
  api.post('/api/methodic/fragments/:id/approve', (req, { params, body }) =>
    approveMethodicFragment(params.id, body ?? {}));
  api.post('/api/methodic/fragments/:id/reject', (req, { params, body }) =>
    rejectMethodicFragment(params.id, body ?? {}));
  api.post('/api/methodic/fragments/:id/archive', (req, { params }) => archiveMethodicFragment(params.id));
  // Ошибки пакета (дубль издания, неверный формат) — это ошибка запроса, а не сбоя сервера.
  const importGuard = (fn) => (req, { body }) => {
    try { return fn(body ?? {}); } catch (e) {
      if (String(e?.code ?? '').startsWith('METHODIC_IMPORT')) {
        throw badRequest(e.code === 'METHODIC_IMPORT_SOURCE_EXISTS' ? 'Это издание уже есть в библиотеке. Повторная загрузка не нужна.' : e.message);
      }
      throw e;
    }
  };
  api.post('/api/methodic/import/preview', importGuard(previewMethodicSourcePackageInDb));
  api.post('/api/methodic/import', importGuard(importMethodicSourcePackageToDb));
  // Готовые пакеты, поставляемые вместе с платформой (черновики методики; проверка остаётся за преподавателем).
  api.get('/api/methodic/packages', () => packageFiles().map((name) => {
    try {
      const pkg = JSON.parse(readFileSync(join(PACKAGES_DIR, name), 'utf8'));
      let already = false;
      try { already = previewMethodicSourcePackageInDb(pkg)?.matchingSource != null; } catch { /* предпросмотр недоступен */ }
      return { name, title: pkg.source?.title ?? name, fragments: pkg.fragments?.length ?? 0, gradeMin: pkg.source?.gradeMin, gradeMax: pkg.source?.gradeMax, already };
    } catch { return { name, title: name, fragments: 0, broken: true }; }
  }));
  api.post('/api/methodic/packages/:name/import', (req, { params }) => {
    if (!packageFiles().includes(params.name)) throw badRequest('Такого пакета нет');
    const pkg = JSON.parse(readFileSync(join(PACKAGES_DIR, params.name), 'utf8'));
    return importGuard(importMethodicSourcePackageToDb)(req, { body: pkg });
  });

  /* --- ИИ-помощник преподавателя: анализ, черновик занятия, подсказки --- */
  api.get('/api/ai/status', () => ({ ...aiStatus(), frames: METHOD_FRAMES }));
  api.get('/api/students/:id/ai/analysis', (req, { params, query }) => analyzeStudent(params.id, query));
  api.post('/api/students/:id/ai/lesson', (req, { params, body }) => designLessonDraft(params.id, body ?? {}));
  api.post('/api/students/:id/ai/copilot/:phase', (req, { params, body }) => copilot(params.id, params.phase, body ?? {}));
}

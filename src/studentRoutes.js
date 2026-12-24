import { assessExplanation } from './explain.js';
import { getDb } from './db.js';
import { pickStyle, recordStyleOutcome } from './learn.js';
import { materialsDoc } from './base.js';
import { HttpError, badRequest, notFound, now } from './util.js';
import { teacherId } from './repo.js';
import {
  issueStudentSession,
  logoutStudent,
  readStudentSession,
  setAccount,
  studentLogin,
} from './studentAuth.js';
import {
  studentAssignment,
  studentAssignments,
  submitWork,
  getSubmissionFile,
} from './assignments.js';
import { sessionStart, sessionItems, sessionCheck, sessionNext, DONE_PCT, DONE_MIN, HIDE_RULE_AT } from './session.js';
import { activePreps, prepTopicNs } from './prep.js';
import { callTutor } from './callTutor.js';
import { subscriptionState } from './family.js';
import { teacherReply, teacherHistory, chooseTeacher } from './teacher.js';
import { studentBoard, studentBoards, studentSaveBoard } from './boards.js';

// Маршруты ученика: всё под /api/student, доступ по сессионной куке.
// Преподавательские данные сюда не попадают.

export function requireStudent(req) {
  const session = readStudentSession(req);
  if (!session) throw new HttpError(401, 'Нужно войти');
  return session.studentId;
}

function studentProfile(studentId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.id, s.full_name, s.grade, s.goals, s.status, t.full_name AS teacher_name, t.subject
       FROM students s JOIN teachers t ON t.id = s.teacher_id WHERE s.id = ?`,
    )
    .get(studentId);
  if (!row) throw notFound('Ученик не найден');
  return {
    id: row.id,
    fullName: row.full_name,
    grade: row.grade,
    goals: row.goals,
    status: row.status,
    teacherName: row.teacher_name,
    subject: row.subject,
  };
}

export function registerStudentRoutes(api) {
  api.post('/api/student/login', (req, { body }) => {
    const result = studentLogin({
      login: body?.login,
      password: body?.password,
      invite: body?.invite || body?.code,
    });
    if (result.needsSetup) {
      return { needsSetup: true, studentId: result.studentId };
    }
    const session = issueStudentSession(result.studentId);
    return { ok: true, cookie: session.cookie, profile: studentProfile(result.studentId) };
  });

  // Первый вход по приглашению: ученик задаёт свой логин и пароль.
  api.post('/api/student/setup', (req, { body }) => {
    const db = getDb();
    if (!body?.invite) throw badRequest('Нужен код приглашения');
    const result = studentLogin({ invite: body.invite });
    if (!result.needsSetup) throw badRequest('Доступ уже настроен, войдите с логином и паролем');
    setAccount(result.studentId, { login: body.login, password: body.password });
    const session = issueStudentSession(result.studentId);
    return { ok: true, cookie: session.cookie, profile: studentProfile(result.studentId) };
  });

  api.get('/api/student/session', (req) => {
    const session = readStudentSession(req);
    if (!session) return { authorized: false };
    return { authorized: true, profile: studentProfile(session.studentId) };
  });

  // Правило дня: берём из учебной базы класса ученика, по одному на дату; если правил нет — null (ничего не выдумываем)
  api.get('/api/student/rule-of-day', (req) => {
    const studentId = requireStudent(req);
    const g = Number(studentProfile(studentId).grade);
    const d = materialsDoc(g);
    const all = [];
    for (const t of (d && d.topics) || []) for (const r of t.rules || []) if (r.title && r.text && r.text.length <= 600) all.push(r);
    for (const r of (d && d.manual) || []) if (r.isRule && r.text && r.text.length <= 600) all.push(r);
    if (!all.length) return null;
    const day = Math.floor(Date.now() / 86400000);
    const r = all[(day * 7 + g) % all.length];
    return { title: r.title, text: r.text, example: r.example || '', verified: !!(r.verbatim || r.manual), src: r.manual ? '' : r.src || '' };
  });

  api.post('/api/student/logout', (req) => {
    const result = logoutStudent(req);
    return { ok: true, cookie: result.cookie };
  });

  api.get('/api/student/overview', (req) => {
    const studentId = requireStudent(req);
    const db = getDb();
    const assignments = studentAssignments(studentId);
    const lessons = db
      .prepare(
        `SELECT l.id, l.starts_at, l.duration_min, l.topic, l.status, l.format, l.meeting_url, l.objective,
                l.notes, l.board_id
         FROM lessons l WHERE l.student_id = ? AND l.status != 'cancelled' AND l.starts_at >= ?
         ORDER BY l.starts_at LIMIT 5`,
      )
      .all(studentId, new Date(Date.now() - 3600 * 1000).toISOString())
      .map((r) => ({
        id: r.id,
        startsAt: r.starts_at,
        durationMin: r.duration_min,
        topic: r.topic,
        status: r.status,
        format: r.format,
        meetingUrl: r.meeting_url,
        objective: r.objective,
        boardId: r.board_id,
      }));
    const boards = studentBoards(studentId);
    const open = assignments.filter((a) => a.status === 'published' || a.status === 'returned');
    return {
      profile: studentProfile(studentId),
      assignments,
      openCount: open.length,
      upcomingLessons: lessons,
      preps: activePreps(studentId),
      boards,
      payment: (() => {
        const r = db.prepare('SELECT s.default_rate AS rate, t.pay_info AS info, t.pay_link AS link, t.pay_qr AS qr FROM students s JOIN teachers t ON t.id = s.teacher_id WHERE s.id = ?').get(studentId);
        return r && (r.rate || r.info || r.link || r.qr) ? { rate: r.rate || 0, text: r.info || '', link: r.link || '', qr: r.qr || '' } : null;
      })(),
    };
  });

  api.get('/api/student/assignments', (req) => {
    const studentId = requireStudent(req);
    return studentAssignments(studentId);
  });

  api.get('/api/student/assignments/:id', (req, { params }) => {
    const studentId = requireStudent(req);
    return studentAssignment(studentId, params.id);
  });

  api.get('/api/student/files/:id', (req, { params }) => {
    const studentId = requireStudent(req);
    return getSubmissionFile(params.id, { studentId });
  });

  api.post('/api/student/assignments/:id/submit', (req, { params, body }) => {
    const studentId = requireStudent(req);
    return submitWork(studentId, params.id, body ?? {});
  });

  api.get('/api/student/boards', (req) => {
    const studentId = requireStudent(req);
    return studentBoards(studentId);
  });

  api.get('/api/student/boards/:id', (req, { params }) => {
    const studentId = requireStudent(req);
    return studentBoard(studentId, params.id);
  });

  api.put('/api/student/boards/:id', (req, { params, body }) => {
    const studentId = requireStudent(req);
    return studentSaveBoard(studentId, params.id, body ?? {});
  });

  api.get('/api/student/lessons', (req) => {
    const studentId = requireStudent(req);
    const db = getDb();
    return db
      .prepare(
        `SELECT id, starts_at, duration_min, topic, status, format, meeting_url, objective
         FROM lessons WHERE student_id = ? ORDER BY starts_at DESC LIMIT 300`,
      )
      .all(studentId)
      .map((r) => ({
        id: r.id,
        startsAt: r.starts_at,
        durationMin: r.duration_min,
        topic: r.topic,
        status: r.status,
        format: r.format,
        meetingUrl: r.meeting_url,
        objective: r.objective,
      }));
  });


  // Самостоятельный урок ребёнка: тот же движок, что у репетитора, но без пометок «для преподавателя».
  // Если ребёнок добавлен родителем, нужна действующая подписка (пробный период тоже считается).
  const requireLearner = (req) => {
    const studentId = requireStudent(req);
    const fam = getDb().prepare('SELECT parent_id FROM family_children WHERE student_id = ?').get(studentId);
    if (fam && !['trial', 'active'].includes(subscriptionState(fam.parent_id).state)) {
      throw new HttpError(402, 'Подписка закончилась. Попросите родителя продлить доступ.');
    }
    return studentId;
  };
  api.post('/api/student/session/start', (req, { body }) => ({
    ...(() => {
      const sid = requireLearner(req);
      return body?.prep ? sessionStart(sid, { topicNs: prepTopicNs(sid, String(body.prep)) }) : sessionStart(sid, { topics: body?.topics ?? '' });
    })(),
    rules: { donePct: DONE_PCT, doneMin: DONE_MIN, hideRuleAt: HIDE_RULE_AT },
  }));
  api.get('/api/student/session/topics/:n/items', (req, { params, query }) => {
    const out = sessionItems(requireLearner(req), params.n, query);
    return { ...out, items: out.items.map((it) => ({ ...it, teacher: '' })) };
  });
  api.post('/api/student/session/check', (req, { body }) => sessionCheck(requireLearner(req), body ?? {}));
  api.post('/api/student/session/next', (req, { body }) => sessionNext(requireLearner(req), body ?? {}));

  api.post('/api/student/call-tutor', (req, { body }) => callTutor(requireLearner(req), { topic: body?.topic }));
  api.post('/api/student/tutor/message', async (req, { body }) => teacherReply(requireLearner(req), body ?? {}));
  api.post('/api/student/tutor/choose', (req, { body }) => chooseTeacher(requireLearner(req), String(body?.character || '')));
  api.post('/api/student/learn/explain', (req, { body }) => { requireLearner(req); const rules = Array.isArray(body?.rules) ? body.rules.slice(0, 3).map((r) => ({ title: String(r?.title || '').slice(0, 160), text: String(r?.text || '').slice(0, 1500) })) : []; return assessExplanation(String(body?.text || ''), rules, String(body?.topic || '').slice(0, 160)); });
  api.get('/api/student/learn/style', (req) => pickStyle(requireLearner(req), new URL(req.url, 'http://x').searchParams.get('kind')));
  api.post('/api/student/learn/outcome', (req, { body }) => { requireLearner(req); return recordStyleOutcome(String(body?.context || ''), String(body?.style || ''), !!body?.success); });
  api.get('/api/student/tutor/history', (req) => teacherHistory(requireLearner(req)));

  api.get('/api/student/materials', (req) => {
    const studentId = requireStudent(req);
    const db = getDb();
    // Ученик видит только готовые материалы своего класса.
    const grade = db.prepare('SELECT grade FROM students WHERE id = ?').get(studentId)?.grade ?? 0;
    return db
      .prepare(
        `SELECT id, title, kind, body, url, tags FROM materials
         WHERE teacher_id = ? AND status = 'ready' AND publish_ok = 1 AND grade_min <= ? AND grade_max >= ?
         ORDER BY updated_at DESC LIMIT 100`,
      )
      .all(teacherId(), grade, grade)
      .map((r) => ({
        id: r.id,
        title: r.title,
        kind: r.kind,
        body: r.body,
        url: r.url,
        tags: r.tags ? r.tags.split(',').map((t) => t.trim()) : [],
      }));
  });
}

export function cleanupExpiredSessions() {
  const db = getDb();
  db.prepare('DELETE FROM student_sessions WHERE expires_at < ?').run(now());
}

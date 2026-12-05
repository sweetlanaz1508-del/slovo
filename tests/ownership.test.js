import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-owner-'));
process.env.SLOVO_DB = join(dir, 'ownership.db');

const { openDb, getDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const assignments = await import('../src/assignments.js');
const studentAuth = await import('../src/studentAuth.js');
let db;

after(() => {
  try { db?.close(); } catch { /* База могла не открыться при ошибке теста. */ }
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

function assertNotFound(action, message) {
  assert.throws(action, (error) => {
    assert.equal(error?.status, 404, message);
    return true;
  }, message);
}

test('диагностика, маршруты и занятия не раскрывают данные чужого преподавателя', () => {
  db = openDb();
  const ownTeacher = repo.ensureTeacher();
  const ownStudent = repo.createStudent({ fullName: 'Свой ученик', grade: 8 });
  const ownDiagnostic = repo.createDiagnostic(ownStudent.id, {
    title: 'Своя диагностика',
    sections: [{ skill: 'Пунктуация', score: 70 }],
  });
  const ownRoute = repo.createRoute(ownStudent.id, {
    title: 'Свой маршрут',
    steps: [{ title: 'Свой шаг' }],
  });
  const ownStep = ownRoute.steps[0];
  const ownLesson = repo.createLesson({
    studentId: ownStudent.id,
    startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    topic: 'Свое занятие',
  });
  const ownMaterial = repo.createMaterial({ title: 'Свой материал', kind: 'exercise', gradeMin: 8, gradeMax: 8 });

  const foreignTeacherId = 'tch_foreign_owner_test';
  const foreignStudentId = 'stu_foreign_owner_test';
  const foreignDiagnosticId = 'dia_foreign_owner_test';
  const foreignRouteId = 'rte_foreign_owner_test';
  const foreignStepId = 'stp_foreign_owner_test';
  const foreignLessonId = 'les_foreign_owner_test';
  const foreignMaterialId = 'mat_foreign_owner_test';
  const timestamp = new Date().toISOString();

  db.prepare(
    'INSERT INTO teachers (id, full_name, subject, created_at) VALUES (?, ?, ?, ?)',
  ).run(foreignTeacherId, 'Другой преподаватель', 'Русский язык', timestamp);
  db.prepare(
    `INSERT INTO students (id, teacher_id, full_name, grade, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(foreignStudentId, foreignTeacherId, 'Чужой ученик', 7, timestamp, timestamp);
  db.prepare(
    `INSERT INTO diagnostics (id, student_id, taken_at, title, sections, overall, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignDiagnosticId, foreignStudentId, timestamp, 'Чужая диагностика', '[]', 0, '', timestamp);
  db.prepare(
    `INSERT INTO learning_routes (id, student_id, title, goal, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignRouteId, foreignStudentId, 'Чужой маршрут', '', 'active', timestamp, timestamp);
  db.prepare(
    `INSERT INTO route_steps (id, route_id, position, title, description, skill, status, due_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignStepId, foreignRouteId, 1, 'Чужой шаг', '', '', 'todo', null, timestamp);
  db.prepare(
    `INSERT INTO lessons (id, teacher_id, student_id, starts_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(foreignLessonId, foreignTeacherId, foreignStudentId, timestamp, timestamp, timestamp);
  db.prepare(
    `INSERT INTO materials (id, teacher_id, title, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(foreignMaterialId, foreignTeacherId, 'Чужой материал', timestamp, timestamp);

  assert.ok(ownTeacher.id);
  assert.equal(repo.listDiagnostics(ownStudent.id).length, 1);
  assert.equal(repo.listDiagnostics(ownStudent.id)[0].id, ownDiagnostic.id);
  assert.equal(repo.listRoutes(ownStudent.id).length, 1);
  assert.equal(repo.addStep(ownRoute.id, { title: 'Ещё свой шаг' }).steps.length, 2);
  assert.equal(repo.updateStep(ownStep.id, { status: 'done' }).progress, 50);

  const ownAssignment = assignments.createAssignment(ownTeacher.id, {
    studentId: ownStudent.id,
    lessonId: ownLesson.id,
    materialId: ownMaterial.id,
    routeStepId: ownStep.id,
    title: 'Своё задание',
  });
  assert.equal(ownAssignment.studentId, ownStudent.id);
  assert.equal(ownAssignment.studentName, 'Свой ученик');
  const ownAccount = studentAuth.setAccount(ownStudent.id, { login: 'ownstudent', password: 'Test-Pass-123' });
  assert.equal(ownAccount.studentId, ownStudent.id);
  assert.equal(studentAuth.getAccountByStudent(ownStudent.id).login, 'ownstudent');
  assert.ok(studentAuth.createInvite(ownStudent.id).code);
  assert.ok(Array.isArray(studentAuth.listInvites(ownStudent.id)));
  assert.deepEqual(studentAuth.listSessions(ownStudent.id), []);

  assertNotFound(() => repo.listDiagnostics(foreignStudentId), 'нельзя читать диагностику чужого ученика');
  assertNotFound(
    () => repo.createDiagnostic(foreignStudentId, { title: 'Попытка записи' }),
    'нельзя создавать диагностику чужому ученику',
  );
  assertNotFound(() => repo.deleteDiagnostic(foreignDiagnosticId), 'нельзя удалять чужую диагностику');
  assertNotFound(() => repo.listRoutes(foreignStudentId), 'нельзя читать маршруты чужого ученика');
  assertNotFound(
    () => repo.createRoute(foreignStudentId, { title: 'Попытка маршрута' }),
    'нельзя создавать маршрут чужому ученику',
  );
  assertNotFound(
    () => repo.addStep(foreignRouteId, { title: 'Попытка шага' }),
    'нельзя добавлять шаг в чужой маршрут',
  );
  assertNotFound(
    () => repo.updateStep(foreignStepId, { status: 'done' }),
    'нельзя изменять шаг чужого маршрута',
  );
  assertNotFound(
    () => repo.deleteStep(foreignStepId),
    'нельзя удалять шаг чужого маршрута',
  );
  assertNotFound(
    () => repo.deleteRoute(foreignRouteId),
    'нельзя удалять чужой маршрут',
  );
  assertNotFound(
    () => repo.createLesson({
      studentId: foreignStudentId,
      startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    }),
    'нельзя привязывать чужого ученика к своему занятию',
  );
  assertNotFound(
    () => repo.updateLesson(ownLesson.id, { studentId: foreignStudentId }),
    'нельзя перепривязать занятие к чужому ученику',
  );

  assertNotFound(
    () => assignments.createAssignment(ownTeacher.id, { studentId: foreignStudentId, title: 'Чужому ученику' }),
    'нельзя создать задание чужому ученику',
  );
  assertNotFound(
    () => assignments.createAssignment(ownTeacher.id, { studentId: ownStudent.id, lessonId: foreignLessonId, title: 'С чужим занятием' }),
    'нельзя прикрепить чужое занятие к заданию',
  );
  assertNotFound(
    () => assignments.createAssignment(ownTeacher.id, { studentId: ownStudent.id, materialId: foreignMaterialId, title: 'С чужим материалом' }),
    'нельзя прикрепить чужой материал к заданию',
  );
  assertNotFound(
    () => assignments.createAssignment(ownTeacher.id, { studentId: ownStudent.id, routeStepId: foreignStepId, title: 'С чужим шагом' }),
    'нельзя прикрепить чужой шаг маршрута к заданию',
  );
  assertNotFound(
    () => assignments.updateAssignment(ownTeacher.id, ownAssignment.id, { studentId: foreignStudentId }),
    'нельзя перепривязать задание к чужому ученику',
  );
  assertNotFound(
    () => assignments.updateAssignment(ownTeacher.id, ownAssignment.id, { lessonId: foreignLessonId }),
    'нельзя перепривязать задание к чужому занятию',
  );
  assertNotFound(
    () => assignments.updateAssignment(ownTeacher.id, ownAssignment.id, { materialId: foreignMaterialId }),
    'нельзя перепривязать задание к чужому материалу',
  );
  assertNotFound(
    () => assignments.updateAssignment(ownTeacher.id, ownAssignment.id, { routeStepId: foreignStepId }),
    'нельзя перепривязать задание к чужому шагу маршрута',
  );
  assertNotFound(() => studentAuth.getAccountByStudent(foreignStudentId), 'нельзя читать аккаунт чужого ученика');
  assertNotFound(
    () => studentAuth.setAccount(foreignStudentId, { login: 'foreignuser', password: 'Test-Pass-123' }),
    'нельзя создавать аккаунт чужому ученику',
  );
  assertNotFound(() => studentAuth.revokeAccount(foreignStudentId), 'нельзя отзывать доступ чужого ученика');
  assertNotFound(() => studentAuth.deleteAccount(foreignStudentId), 'нельзя удалять аккаунт чужого ученика');
  assertNotFound(() => studentAuth.createInvite(foreignStudentId), 'нельзя создавать приглашение чужому ученику');
  assertNotFound(() => studentAuth.listInvites(foreignStudentId), 'нельзя читать приглашения чужого ученика');
  assertNotFound(() => studentAuth.listSessions(foreignStudentId), 'нельзя читать сессии чужого ученика');
  assertNotFound(() => studentAuth.revokeSessions(foreignStudentId), 'нельзя отзывать сессии чужого ученика');

  assert.equal(db.prepare('SELECT 1 FROM diagnostics WHERE id = ?').get(foreignDiagnosticId) !== undefined, true);
  assert.equal(db.prepare('SELECT 1 FROM learning_routes WHERE id = ?').get(foreignRouteId) !== undefined, true);
  assert.equal(db.prepare('SELECT student_id FROM lessons WHERE id = ?').get(ownLesson.id).student_id, ownStudent.id);
});

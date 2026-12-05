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
const work = await import('../src/work.js');
const schedule = await import('../src/schedule.js');
const boards = await import('../src/boards.js');
const reviewNotes = await import('../src/reviewNotes.js');
const library = await import('../src/library.js');
const base = await import('../src/base.js');
const intellect = await import('../src/intellect.js');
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
  const ownTopic = library.createTopic({ name: 'Своя тема', gradeMin: 8, gradeMax: 8 });
  const ownSkill = library.createSkill({ name: 'Свой навык', area: 'Грамматика' });
  const anotherOwnStudent = repo.createStudent({ fullName: 'Второй свой ученик', grade: 8 });
  const anotherOwnLesson = repo.createLesson({
    studentId: anotherOwnStudent.id,
    startsAt: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    topic: 'Занятие второго ученика',
  });

  const foreignTeacherId = 'tch_foreign_owner_test';
  const foreignStudentId = 'stu_foreign_owner_test';
  const foreignDiagnosticId = 'dia_foreign_owner_test';
  const foreignRouteId = 'rte_foreign_owner_test';
  const foreignStepId = 'stp_foreign_owner_test';
  const foreignLessonId = 'les_foreign_owner_test';
  const foreignMaterialId = 'mat_foreign_owner_test';
  const foreignTopicId = 'tpc_foreign_owner_test';
  const foreignSkillId = 'skl_foreign_owner_test';
  const foreignReminderId = 'rem_foreign_link_test';
  const foreignAbsenceId = 'abs_foreign_link_test';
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
  db.prepare(
    `INSERT INTO topics (id, teacher_id, name, area, grade_min, grade_max, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignTopicId, foreignTeacherId, 'Чужая тема', '', 7, 7, timestamp);
  db.prepare(
    `INSERT INTO skills (id, teacher_id, name, area, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(foreignSkillId, foreignTeacherId, 'Чужой навык', '', timestamp);
  db.prepare(
    `INSERT INTO topic_skills (id, teacher_id, topic_id, skill_id, weight, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run('tsk_cross_owner_link', ownTeacher.id, ownTopic.id, foreignSkillId, 1, timestamp);
  db.prepare(
    `INSERT INTO skill_edges (id, teacher_id, from_skill_id, to_skill_id, kind, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run('edge_cross_owner_test', ownTeacher.id, foreignSkillId, ownSkill.id, 'prerequisite', '', timestamp);
  db.prepare(
    `INSERT INTO topic_edges (id, teacher_id, from_topic_id, to_topic_id, kind, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run('topic_edge_cross_owner_test', ownTeacher.id, foreignTopicId, ownTopic.id, 'prerequisite', '', timestamp);
  db.prepare(
    `INSERT INTO material_links (id, teacher_id, material_id, skill_id, topic_id, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run('material_link_cross_owner_test', ownTeacher.id, ownMaterial.id, foreignSkillId, foreignTopicId, 'explain', timestamp);
  db.prepare(
    `INSERT INTO student_skill_state (id, student_id, skill_id, updated_at)
     VALUES (?, ?, ?, ?)`,
  ).run('state_cross_owner_test', ownStudent.id, foreignSkillId, timestamp);
  // Повреждённые/унаследованные связи проверяют, что JOIN не раскрывает чужие имена и темы.
  db.prepare(
    `INSERT INTO reminders (id, teacher_id, lesson_id, due_at, text, kind, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignReminderId, ownTeacher.id, foreignLessonId, timestamp, 'Тестовая запись', 'lesson', timestamp);
  db.prepare(
    `INSERT INTO absences (id, teacher_id, lesson_id, student_id, kind, initiator, reason, makeup, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignAbsenceId, ownTeacher.id, foreignLessonId, foreignStudentId, 'missed', 'student', '', 'needed', timestamp);
  const foreignBoardId = 'brd_foreign_link_test';
  db.prepare(
    `INSERT INTO boards (id, teacher_id, student_id, lesson_id, title, data, published, revision, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(foreignBoardId, ownTeacher.id, foreignStudentId, foreignLessonId, 'Чужая доска', JSON.stringify({ pages: [{ title: 'x', items: [] }], index: 0 }), 1, 1, timestamp, timestamp);

  assert.ok(ownTeacher.id);
  assert.equal(repo.listDiagnostics(ownStudent.id).length, 1);
  assert.equal(repo.listDiagnostics(ownStudent.id)[0].id, ownDiagnostic.id);
  assert.equal(repo.listRoutes(ownStudent.id).length, 1);
  assert.equal(repo.addStep(ownRoute.id, { title: 'Ещё свой шаг' }).steps.length, 2);
  assert.equal(repo.updateStep(ownStep.id, { status: 'done' }).progress, 50);
  assert.deepEqual(base.baseItem('topic', ownTopic.id).skills, [], 'тема не подтягивает навык другого владельца');
  assertNotFound(
    () => library.createTopic({ name: 'Тема с чужим родителем', gradeMin: 8, gradeMax: 8, parentId: foreignTopicId }),
    'нельзя привязать тему к родителю другого преподавателя',
  );
  assertNotFound(
    () => library.updateTopic(ownTopic.id, { parentId: foreignTopicId }),
    'нельзя перепривязать тему к чужому родителю',
  );
  assert.equal(library.updateTopic(ownTopic.id, { name: 'Своя обновлённая тема' }).ok, true);
  assert.equal(intellect.listSkillGraph().edges.some((edge) => edge.id === 'edge_cross_owner_test'), false);
  assert.equal(intellect.listTopicGraph().edges.some((edge) => edge.id === 'topic_edge_cross_owner_test'), false);
  assert.equal(intellect.listTopicGraph().topicSkills.some((link) => link.id === 'tsk_cross_owner_link'), false);
  const foreignMaterialLink = intellect.listMaterialLinks({ materialId: ownMaterial.id })
    .find((link) => link.id === 'material_link_cross_owner_test');
  assert.equal(foreignMaterialLink.skill, null);
  assert.equal(foreignMaterialLink.topic, null);
  assert.equal(intellect.studentSkillProfile(ownStudent.id).skills.some((skill) => skill.skillId === foreignSkillId), false);
  assert.throws(
    () => intellect.buildLessonPlan(ownStudent.id, { lessonId: foreignLessonId }),
    (error) => error?.status === 404,
    'сценарий занятия не должен ссылаться на чужое занятие',
  );
  assert.throws(
    () => intellect.buildLessonPlan(ownStudent.id, { lessonId: anotherOwnLesson.id }),
    (error) => error?.status === 400,
    'сценарий не должен связывать ученика с уроком другого ученика',
  );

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
  const ownBoard = boards.createBoard({
    title: 'Своя доска',
    studentId: ownStudent.id,
    lessonId: ownLesson.id,
  });
  assert.equal(ownBoard.studentId, ownStudent.id);
  boards.publishBoard(ownBoard.id, true);
  assert.equal(boards.studentBoards(ownStudent.id).some((item) => item.id === ownBoard.id), true);
  assert.equal(boards.studentBoard(ownStudent.id, ownBoard.id).title, 'Своя доска');
  const previewHeaders = {};
  assert.equal(reviewNotes.previewStudent(ownStudent.id, { setHeader: (key, value) => { previewHeaders[key] = value; } }).ok, true);
  assert.match(previewHeaders['set-cookie'], /slovo_student=/);

  const ownTask = work.createTask({
    title: 'Своя задача',
    studentId: ownStudent.id,
    lessonId: ownLesson.id,
  });
  assert.equal(ownTask.studentId, ownStudent.id);
  assert.equal(ownTask.lessonId, ownLesson.id);
  assert.throws(
    () => work.createTask({ title: 'Не та пара', studentId: ownStudent.id, lessonId: anotherOwnLesson.id }),
    (error) => error?.status === 400,
    'задача не должна связывать ученика с чужим для него занятием',
  );
  assert.throws(
    () => work.createTask({ title: 'Чужое занятие', studentId: ownStudent.id, lessonId: foreignLessonId }),
    (error) => error?.status === 404,
  );
  assertNotFound(() => work.getNote(foreignLessonId), 'нельзя читать заметку к чужому занятию');
  assertNotFound(() => schedule.lessonHistory(foreignLessonId), 'нельзя читать историю чужого занятия');
  assertNotFound(
    () => schedule.createReminder({ lessonId: foreignLessonId, dueAt: timestamp, text: 'Чужое напоминание' }),
    'нельзя привязать напоминание к чужому занятию',
  );
  const badReminder = schedule.listReminders({ pending: false }).find((item) => item.id === foreignReminderId);
  assert.equal(badReminder.lessonTopic, null, 'напоминание не подтягивает тему чужого занятия');
  assert.equal(badReminder.studentName, null, 'напоминание не раскрывает имя чужого ученика');
  const badAbsence = work.listAbsences().find((item) => item.id === foreignAbsenceId);
  assert.equal(badAbsence.lessonTopic, '', 'пропуск не подтягивает тему чужого занятия');
  assert.equal(badAbsence.studentName, null, 'пропуск не раскрывает имя чужого ученика');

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
  assertNotFound(() => boards.createBoard({ studentId: foreignStudentId, title: 'Чужая доска' }), 'нельзя создать доску чужому ученику');
  assertNotFound(() => boards.createBoard({ lessonId: foreignLessonId, title: 'Доска чужого урока' }), 'нельзя привязать доску к чужому уроку');
  assert.throws(
    () => boards.createBoard({ studentId: ownStudent.id, lessonId: anotherOwnLesson.id }),
    (error) => error?.status === 400,
    'доска не должна связывать ученика с занятием другого ученика',
  );
  assert.equal(boards.studentBoards(foreignStudentId).some((item) => item.id === foreignBoardId), false);
  assertNotFound(() => boards.studentBoard(foreignStudentId, foreignBoardId), 'чужой кабинет не открывает доску другого преподавателя');
  assertNotFound(
    () => boards.studentSaveBoard(foreignStudentId, foreignBoardId, { data: { pages: [{ items: [] }], index: 0 } }),
    'чужой кабинет не изменяет доску другого преподавателя',
  );
  assertNotFound(
    () => reviewNotes.previewStudent(foreignStudentId, { setHeader() {} }),
    'нельзя выпустить сессию предпросмотра для чужого ученика',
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

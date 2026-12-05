import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-teacher-auth-'));
process.env.SLOVO_DB = join(dir, 'teachers.db');

const { openDb } = await import('../src/db.js');
const repo = await import('../src/repo.js');
const tenant = await import('../src/tenantContext.js');
const auth = await import('../src/teacherAuth.js');
let db;

after(() => {
  try { db?.close(); } catch { /* База могла не открыться при ошибке теста. */ }
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('персональные входы преподавателей изолируют кабинеты в конкурентных async-запросах', async () => {
  db = openDb();

  const first = auth.createDefaultTeacherAccount({
    login: 'teacher.one',
    password: 'First-Secure-2026',
  });
  const second = auth.createTenantTeacherAccount({
    fullName: 'Второй преподаватель',
    subject: 'Русский язык',
    login: 'teacher.two',
    password: 'Second-Secure-2026',
  });

  assert.notEqual(first.teacherId, second.teacherId);
  assert.throws(
    () => auth.createDefaultTeacherAccount({ login: 'another.login', password: 'Another-Secure-2026' }),
    (error) => error?.status === 409,
    'у основного кабинета может быть один персональный вход',
  );

  const firstStudent = await tenant.runWithTeacherId(first.teacherId, () =>
    repo.createStudent({ fullName: 'Ученик первого кабинета', grade: 5 }),
  );
  const secondStudent = await tenant.runWithTeacherId(second.teacherId, () =>
    repo.createStudent({ fullName: 'Ученик второго кабинета', grade: 8 }),
  );

  const [firstRows, secondRows] = await Promise.all([
    tenant.runWithTeacherId(first.teacherId, async () => {
      await new Promise((resolve) => setTimeout(resolve, 12));
      return repo.listStudents();
    }),
    tenant.runWithTeacherId(second.teacherId, async () => {
      await new Promise((resolve) => setTimeout(resolve, 4));
      return repo.listStudents();
    }),
  ]);

  assert.deepEqual(firstRows.map((row) => row.id), [firstStudent.id]);
  assert.deepEqual(secondRows.map((row) => row.id), [secondStudent.id]);

  const expectedFirstName = db.prepare('SELECT full_name FROM teachers WHERE id = ?').get(first.teacherId).full_name;
  const expectedSecondName = db.prepare('SELECT full_name FROM teachers WHERE id = ?').get(second.teacherId).full_name;
  const [firstDashboard, secondDashboard] = await Promise.all([
    tenant.runWithTeacherId(first.teacherId, () => repo.dashboard()),
    tenant.runWithTeacherId(second.teacherId, () => repo.dashboard()),
  ]);
  assert.equal(firstDashboard.teacher, expectedFirstName);
  assert.equal(secondDashboard.teacher, expectedSecondName);

  const request = { headers: {}, socket: { remoteAddress: '127.0.0.1' } };
  const login = auth.loginTeacher(request, {
    login: ' TEACHER.ONE ',
    password: 'First-Secure-2026',
  });
  const cookiePair = login.cookie.split(';')[0];
  const sessionRequest = { headers: { cookie: cookiePair } };

  assert.equal(login.teacherId, first.teacherId);
  assert.equal(auth.resolveTeacherSession(sessionRequest), first.teacherId);
  assert.equal(auth.isTeacherSessionAuthorized(sessionRequest), true);

  await assert.rejects(
    async () => auth.loginTeacher(request, { login: 'teacher.one', password: 'Wrong-Secure-2026' }),
    (error) => error?.status === 401,
  );

  auth.logoutTeacher(sessionRequest);
  assert.equal(auth.resolveTeacherSession(sessionRequest), null);
  assert.equal(auth.isTeacherSessionAuthorized(sessionRequest), false);
});

// Isolated checks for SLOVO's WebRTC signalling service. No media is stored in SQLite.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'slovo-video-'));
process.env.SLOVO_DB = join(dir, 'video-test.db');
let db;
let pass = 0;
let fail = 0;
const check = (label, fn) => {
  try { fn(); pass += 1; console.log(`  ✓ ${label}`); }
  catch (error) { fail += 1; console.error(`  ✗ ${label}: ${error.stack || error}`); }
};
const expectThrows = (fn, pattern) => assert.throws(fn, pattern);

try {
  const { getDb } = await import('../src/db.js');
  const { teacherId } = await import('../src/repo.js');
  const video = await import('../src/video.js');
  db = getDb();
  const tid = teacherId();
  const stamp = new Date().toISOString();
  const studentId = 'video_student';
  const otherStudentId = 'video_other_student';
  const secondTeacherId = 'video_second_teacher';
  const mainLessonId = 'video_lesson_main';
  const offlineLessonId = 'video_lesson_offline';
  const cancelledLessonId = 'video_lesson_cancelled';
  const noStudentLessonId = 'video_lesson_no_student';
  const otherTeacherLessonId = 'video_lesson_other_teacher';

  db.prepare('INSERT INTO teachers (id, full_name, subject, created_at) VALUES (?, ?, ?, ?)')
    .run(secondTeacherId, 'Другой преподаватель', 'Русский язык', stamp);
  db.prepare('INSERT INTO students (id, teacher_id, full_name, grade, default_rate, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(studentId, tid, 'Тестовый ученик', 8, 1500, stamp, stamp);
  db.prepare('INSERT INTO students (id, teacher_id, full_name, grade, default_rate, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(otherStudentId, secondTeacherId, 'Чужой ученик', 8, 1500, stamp, stamp);
  const insertLesson = db.prepare(
    `INSERT INTO lessons (id, teacher_id, student_id, starts_at, duration_min, topic, format, status, notes, paid, price, created_at, updated_at)
     VALUES (?, ?, ?, ?, 60, 'Тестовый урок', ?, ?, '', 0, 1500, ?, ?)`,
  );
  insertLesson.run(mainLessonId, tid, studentId, '2026-12-01T12:00:00.000Z', 'online', 'planned', stamp, stamp);
  insertLesson.run(offlineLessonId, tid, studentId, '2026-12-02T12:00:00.000Z', 'offline', 'planned', stamp, stamp);
  insertLesson.run(cancelledLessonId, tid, studentId, '2026-12-03T12:00:00.000Z', 'online', 'cancelled', stamp, stamp);
  insertLesson.run(noStudentLessonId, tid, null, '2026-12-04T12:00:00.000Z', 'online', 'planned', stamp, stamp);
  insertLesson.run(otherTeacherLessonId, secondTeacherId, otherStudentId, '2026-12-05T12:00:00.000Z', 'online', 'planned', stamp, stamp);

  console.log('=== Видеосвязь SLOVO — сигнализация WebRTC, временная БД ===');
  check('создание и повторный вызов схемы безопасны', () => {
    video.ensureVideoSchema();
    video.ensureVideoSchema();
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='video_rooms'").get());
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='video_signals'").get());
  });

  let room;
  check('преподаватель создаёт комнату для онлайн-урока', () => {
    room = video.createVideoRoom(mainLessonId);
    assert.equal(room.lessonId, mainLessonId);
    assert.equal(room.studentId, studentId);
    assert.equal(room.status, 'waiting');
    assert.ok(room.expiresAt);
  });
  check('повторный запрос возвращает ту же активную комнату', () => {
    const again = video.createVideoRoom(mainLessonId);
    assert.equal(again.id, room.id);
  });
  check('ученик видит только комнату своего занятия', () => {
    assert.equal(video.getStudentVideoRoomForLesson(mainLessonId, studentId).id, room.id);
    assert.equal(video.getStudentVideoRoomForLesson(mainLessonId, otherStudentId), null);
    expectThrows(() => video.joinVideoRoomAsStudent(room.id, otherStudentId), /не найдена/);
  });
  check('ученик входит в комнату, состояние становится active', () => {
    const joined = video.joinVideoRoomAsStudent(room.id, studentId);
    assert.equal(joined.status, 'active');
  });
  check('сигнал offer преподавателя доступен только ученику', () => {
    video.sendTeacherVideoSignal(room.id, { type: 'offer', payload: { type: 'offer', sdp: 'v=0\r\n' } });
    const messages = video.listStudentVideoSignals(room.id, studentId);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].type, 'offer');
    assert.equal(messages[0].senderRole, 'teacher');
    assert.equal(video.listTeacherVideoSignals(room.id).length, 0);
  });
  check('ответ и ICE-кандидат ученика поступают преподавателю', () => {
    video.sendStudentVideoSignal(room.id, studentId, { type: 'answer', payload: { type: 'answer', sdp: 'v=0\r\n' } });
    video.sendStudentVideoSignal(room.id, studentId, { type: 'ice-candidate', payload: { candidate: 'candidate:1 1 UDP 1 192.168.1.2 5000 typ host' } });
    const messages = video.listTeacherVideoSignals(room.id);
    assert.deepEqual(messages.map((message) => message.type), ['answer', 'ice-candidate']);
    assert.equal(video.listStudentVideoSignals(room.id, studentId).length, 1);
  });
  check('проверяются тип, структура и размер сигнала', () => {
    expectThrows(() => video.sendTeacherVideoSignal(room.id, { type: 'unknown', payload: {} }), /Недопустимый тип/);
    expectThrows(() => video.sendTeacherVideoSignal(room.id, { type: 'offer', payload: 'not an object' }), /объектом/);
    expectThrows(() => video.sendTeacherVideoSignal(room.id, { type: 'offer', payload: { sdp: 'x'.repeat(70 * 1024) } }), /слишком большой/);
  });
  check('проверяются курсор и размер страницы при опросе', () => {
    expectThrows(() => video.listTeacherVideoSignals(room.id, { after: -1 }), /after/);
    expectThrows(() => video.listTeacherVideoSignals(room.id, { limit: 101 }), /Лимит/);
  });
  check('чужой преподаватель не может читать комнату', () => {
    expectThrows(() => video.createVideoRoom(otherTeacherLessonId), /Занятие не найдено/);
  });
  check('нельзя открыть комнату для offline, cancelled или занятия без ученика', () => {
    expectThrows(() => video.createVideoRoom(offlineLessonId), /только для онлайн/);
    expectThrows(() => video.createVideoRoom(cancelledLessonId), /отменённого/);
    expectThrows(() => video.createVideoRoom(noStudentLessonId), /должен быть выбран ученик/);
  });
  check('ученик может выйти, не закрывая комнату преподавателя', () => {
    assert.deepEqual(video.leaveVideoRoomAsStudent(room.id, studentId), { ok: true, alreadyClosed: false });
    assert.equal(video.listTeacherVideoSignals(room.id).at(-1).type, 'hangup');
    assert.equal(db.prepare('SELECT status FROM video_rooms WHERE id = ?').get(room.id).status, 'active');
  });
  check('преподаватель закрывает комнату и отправляет hangup', () => {
    const closed = video.closeVideoRoom(room.id);
    assert.equal(closed.status, 'closed');
    assert.equal(video.listStudentVideoSignals(room.id, studentId).at(-1).type, 'hangup');
    expectThrows(() => video.sendStudentVideoSignal(room.id, studentId, { type: 'ice-candidate', payload: {} }), /уже закрыта/);
  });
  check('комнаты других учеников изолированы по studentId', () => {
    expectThrows(() => video.listStudentVideoSignals(room.id, otherStudentId), /не найдена/);
  });
  check('истёкшая комната автоматически закрывается при обращении', () => {
    const expiring = video.createVideoRoom(mainLessonId);
    db.prepare("UPDATE video_rooms SET expires_at = ? WHERE id = ?").run('2000-01-01T00:00:00.000Z', expiring.id);
    assert.equal(video.getStudentVideoRoomForLesson(mainLessonId, studentId), null);
    assert.equal(db.prepare('SELECT status FROM video_rooms WHERE id = ?').get(expiring.id).status, 'expired');
  });
  check('очистка удаляет устаревшие SDP/ICE-сообщения, но сохраняет комнаты', () => {
    const oldClosedAt = '2000-01-01T00:00:00.000Z';
    db.prepare('UPDATE video_rooms SET closed_at = ?, status = ? WHERE id = ?').run(oldClosedAt, 'closed', room.id);
    const result = video.cleanupVideoRooms({ at: '2026-12-01T00:00:00.000Z' });
    assert.ok(result.deletedSignals >= 1);
    assert.ok(db.prepare('SELECT id FROM video_rooms WHERE id = ?').get(room.id));
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM video_signals WHERE room_id = ?').get(room.id).n, 0);
  });
} catch (error) {
  fail += 1;
  console.error(`  ✗ Ошибка подготовки тестов: ${error.stack || error}`);
} finally {
  try { db?.close(); } catch { /* database may not have opened */ }
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* Windows may release SQLite a moment later */ }
}
console.log(`\nИТОГ: успешно ${pass}, ошибок ${fail}`);
if (fail) process.exitCode = 1;

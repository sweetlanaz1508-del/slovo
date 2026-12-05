import { getDb } from './db.js';
import { HttpError, badRequest, clampInt, id, notFound, now } from './util.js';
import { createLesson, getLesson, hooks, listLessons, teacherId, updateLesson } from './repo.js';

// Расписание: серии занятий, переносы, напоминания.
// Никаких внешних сервисов — всё считается на месте.

const MAX_SERIES = 52;

function addDays(iso, days) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function previewSeries({ startsAt, weeks, weekdays }) {
  if (!startsAt) throw badRequest('Нужна дата первого занятия');
  const total = clampInt(weeks, 1, MAX_SERIES, 1);
  const days = Array.isArray(weekdays) && weekdays.length ? weekdays.map(Number) : [new Date(startsAt).getDay()];
  const result = [];
  for (let w = 0; w < total; w += 1) {
    for (const day of days) {
      const base = new Date(startsAt);
      const current = new Date(base);
      const shift = (day - base.getDay() + 7) % 7;
      current.setDate(base.getDate() + shift + w * 7);
      if (current < base) continue;
      result.push(current.toISOString());
    }
  }
  return result.sort();
}

export function createSeries(body) {
  const db = getDb();
  const dates = previewSeries(body);
  if (!dates.length) throw badRequest('Не удалось построить расписание');
  if (dates.length > MAX_SERIES * 7) throw badRequest('Слишком много занятий в серии');
  const seriesId = id('ser');
  const created = [];
  for (const startsAt of dates) {
    const lesson = createLesson({
      studentId: body.studentId,
      startsAt,
      durationMin: body.durationMin ?? 60,
      topic: body.topic ?? '',
      format: body.format ?? 'online',
      meetingUrl: body.meetingUrl ?? '',
      objective: body.objective ?? '',
      notes: body.notes ?? '',
    });
    db.prepare('UPDATE lessons SET series_id = ?, recurrence = ? WHERE id = ? AND teacher_id = ?')
      .run(seriesId, `weekly:${(body.weekdays || []).join(',')}`, lesson.id, teacherId());
    created.push(lesson.id);
    if (body.remindMinutes) {
      createReminder({ lessonId: lesson.id, minutesBefore: body.remindMinutes, text: body.topic || 'Занятие' });
    }
  }
  return { seriesId, count: created.length, lessonIds: created };
}

export function deleteSeries(seriesId) {
  const db = getDb();
  const rows = db.prepare('SELECT id FROM lessons WHERE series_id = ? AND teacher_id = ?').all(seriesId, teacherId());
  if (!rows.length) throw notFound('Серия не найдена');
  for (const row of rows) {
    db.prepare('DELETE FROM reminders WHERE lesson_id = ? AND teacher_id = ?').run(row.id, teacherId());
    db.prepare('DELETE FROM lessons WHERE id = ? AND teacher_id = ?').run(row.id, teacherId());
  }
  return { ok: true, removed: rows.length };
}

// Пересечения: другие живые занятия, которые накладываются по времени.
export function lessonConflicts(lessonId, startsAt, durationMin) {
  const lesson = getLesson(lessonId);
  const from = new Date(startsAt).getTime();
  if (Number.isNaN(from)) throw badRequest('Неверная дата');
  const to = from + (Number(durationMin) || lesson.durationMin || 60) * 60000;
  return listLessons({})
    .filter((l) => l.id !== lessonId && !['cancelled', 'moved'].includes(l.status))
    .filter((l) => {
      const a = new Date(l.startsAt).getTime();
      const b = a + (l.durationMin || 60) * 60000;
      return a < to && b > from;
    })
    .map((l) => ({ id: l.id, startsAt: l.startsAt, durationMin: l.durationMin, studentName: l.studentName || '', topic: l.topic || '' }));
}

export function moveLesson(lessonId, { startsAt, reason, initiator, force }) {
  const db = getDb();
  const lesson = getLesson(lessonId);
  if (!startsAt) throw badRequest('Нужна новая дата');
  if (!force) {
    const clash = lessonConflicts(lessonId, startsAt);
    if (clash.length) throw new HttpError(409, 'На это время уже есть занятие', { conflicts: clash });
  }
  const updated = updateLesson(lessonId, { startsAt, status: 'planned' });
  db.prepare('INSERT INTO lesson_changes (id, lesson_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id('chg'), lessonId, 'moved', String(reason ?? '').trim() || `${lesson.startsAt} → ${startsAt}`, now());
  db.prepare("UPDATE reminders SET due_at = ?, done_at = NULL WHERE lesson_id = ? AND teacher_id = ? AND done_at IS NULL")
    .run(new Date(new Date(startsAt).getTime() - 30 * 60000).toISOString(), lessonId, teacherId());
  try { hooks.afterLessonChange?.(lesson, 'moved', { reason, initiator, to: startsAt }); } catch (e) { console.error('[slovo] после переноса:', e.message); }
  return updated;
}

export function cancelLesson(lessonId, { reason, initiator }) {
  const db = getDb();
  const lesson = getLesson(lessonId);
  const updated = updateLesson(lessonId, { status: 'cancelled' });
  db.prepare('INSERT INTO lesson_changes (id, lesson_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(id('chg'), lessonId, 'cancelled', String(reason ?? '').trim() || lesson.topic || 'без причины', now());
  db.prepare('UPDATE reminders SET done_at = ? WHERE lesson_id = ? AND teacher_id = ? AND done_at IS NULL').run(now(), lessonId, teacherId());
  try { hooks.afterLessonChange?.(lesson, 'cancelled', { reason, initiator }); } catch (e) { console.error('[slovo] после отмены:', e.message); }
  return updated;
}

export function lessonHistory(lessonId) {
  getLesson(lessonId);
  const db = getDb();
  return db
    .prepare('SELECT * FROM lesson_changes WHERE lesson_id = ? ORDER BY created_at DESC')
    .all(lessonId)
    .map((r) => ({ id: r.id, kind: r.kind, detail: r.detail, createdAt: r.created_at }));
}

/* ---------- Напоминания ---------- */

export function createReminder({ lessonId, minutesBefore, text, dueAt: explicit }) {
  const db = getDb();
  const lesson = lessonId ? getLesson(lessonId) : null;
  let dueAt = explicit;
  if (!dueAt && lesson) {
    const minutes = clampInt(minutesBefore, 5, 7 * 24 * 60, 30);
    dueAt = new Date(new Date(lesson.startsAt).getTime() - minutes * 60000).toISOString();
  }
  if (!dueAt) throw badRequest('Нужно время напоминания');
  const rowId = id('rem');
  db.prepare(
    'INSERT INTO reminders (id, teacher_id, lesson_id, due_at, text, kind, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(rowId, teacherId(), lessonId || null, dueAt, String(text ?? '').trim(), lessonId ? 'lesson' : 'custom', now());
  return { id: rowId, dueAt, lessonId: lessonId || null, text: String(text ?? '').trim() };
}

export function listReminders({ pending = true, limit = 50 } = {}) {
  const db = getDb();
  const where = ['r.teacher_id = ?'];
  if (pending) where.push('r.done_at IS NULL');
  return db
    .prepare(
      `SELECT r.*, l.topic AS lesson_topic, l.starts_at AS lesson_starts_at, s.full_name AS student_name
       FROM reminders r
       LEFT JOIN lessons l ON l.id = r.lesson_id AND l.teacher_id = r.teacher_id
       LEFT JOIN students s ON s.id = l.student_id AND s.teacher_id = l.teacher_id
       WHERE ${where.join(' AND ')} ORDER BY r.due_at LIMIT ?`,
    )
    .all(teacherId(), clampInt(limit, 1, 200, 50))
    .map((r) => ({
      id: r.id,
      lessonId: r.lesson_id,
      dueAt: r.due_at,
      text: r.text,
      kind: r.kind,
      doneAt: r.done_at,
      lessonTopic: r.lesson_topic,
      lessonStartsAt: r.lesson_starts_at,
      studentName: r.student_name,
    }));
}

export function dueReminders(fromIso = new Date(0).toISOString(), toIso = now()) {
  const db = getDb();
  return db
    .prepare(
      `SELECT r.*, l.topic AS lesson_topic, l.starts_at AS lesson_starts_at, l.meeting_url,
              s.full_name AS student_name
       FROM reminders r
       LEFT JOIN lessons l ON l.id = r.lesson_id AND l.teacher_id = r.teacher_id
       LEFT JOIN students s ON s.id = l.student_id AND s.teacher_id = l.teacher_id
       WHERE r.teacher_id = ? AND r.done_at IS NULL AND r.due_at >= ? AND r.due_at <= ?
       ORDER BY r.due_at`,
    )
    .all(teacherId(), fromIso, toIso)
    .map((r) => ({
      id: r.id,
      lessonId: r.lesson_id,
      dueAt: r.due_at,
      text: r.text,
      kind: r.kind,
      lessonTopic: r.lesson_topic,
      lessonStartsAt: r.lesson_starts_at,
      meetingUrl: r.meeting_url,
      studentName: r.student_name,
    }));
}

export function completeReminder(reminderId) {
  const db = getDb();
  const result = db
    .prepare('UPDATE reminders SET done_at = ? WHERE id = ? AND teacher_id = ?')
    .run(now(), reminderId, teacherId());
  if (result.changes === 0) throw notFound('Напоминание не найдено');
  return { ok: true };
}

export function snoozeReminder(reminderId, minutes = 15) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM reminders WHERE id = ? AND teacher_id = ?').get(reminderId, teacherId());
  if (!row) throw notFound('Напоминание не найдено');
  const dueAt = new Date(Date.now() + clampInt(minutes, 1, 24 * 60, 15) * 60000).toISOString();
  db.prepare('UPDATE reminders SET due_at = ?, done_at = NULL WHERE id = ? AND teacher_id = ?').run(dueAt, reminderId, teacherId());
  return { ok: true, dueAt };
}

export function ensureLessonReminders() {
  const db = getDb();
  const upcoming = listLessons({
    from: new Date().toISOString(),
    to: addDays(new Date().toISOString(), 21),
    status: 'planned',
  });
  let created = 0;
  for (const lesson of upcoming) {
    const exists = db.prepare('SELECT 1 FROM reminders WHERE lesson_id = ?').get(lesson.id);
    if (exists) continue;
    createReminder({ lessonId: lesson.id, minutesBefore: 30, text: lesson.topic || 'Занятие' });
    created += 1;
  }
  return { created };
}

/* ---------- Календарь в формате iCalendar ---------- */

function icsDate(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function icsEscape(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildIcs() {
  const lessons = listLessons({});
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Slovo//Platform//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Слово — занятия',
  ];
  for (const lesson of lessons) {
    const start = new Date(lesson.startsAt);
    const end = new Date(start.getTime() + lesson.durationMin * 60000);
    const summary = lesson.studentName ? `${lesson.studentName}: ${lesson.topic || 'занятие'}` : lesson.topic || 'Занятие';
    const description = [
      lesson.objective ? `Цель: ${lesson.objective}` : '',
      lesson.meetingUrl ? `Ссылка: ${lesson.meetingUrl}` : '',
      lesson.notes || '',
    ]
      .filter(Boolean)
      .join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${lesson.id}@slovo.local`,
      `DTSTAMP:${icsDate(now())}`,
      `DTSTART:${icsDate(start.toISOString())}`,
      `DTEND:${icsDate(end.toISOString())}`,
      `SUMMARY:${icsEscape(summary)}`,
      description ? `DESCRIPTION:${icsEscape(description)}` : '',
      lesson.status === 'cancelled' ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n');
}

/* ---------- Сводка по неделе ---------- */

export function weekOverview(anchorIso) {
  const base = anchorIso ? new Date(anchorIso) : new Date();
  const monday = new Date(base);
  const shift = (base.getDay() + 6) % 7;
  monday.setDate(base.getDate() - shift);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 7);
  const lessons = listLessons({ from: monday.toISOString(), to: sunday.toISOString() });
  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    days.push({
      date: key,
      lessons: lessons.filter((l) => l.startsAt.slice(0, 10) === key),
    });
  }
  const minutes = lessons
    .filter((l) => l.status !== 'cancelled')
    .reduce((acc, l) => acc + l.durationMin, 0);
  return { from: monday.toISOString(), to: sunday.toISOString(), days, totalLessons: lessons.length, totalMinutes: minutes };
}

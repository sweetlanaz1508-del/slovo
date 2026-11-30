import { getDb } from './db.js';
import { badRequest, clampInt, id, notFound, now, parseJson } from './util.js';
import { teacherId } from './repo.js';

// Интерактивная доска.
// Хранится как компактный JSON: страницы с объектами. Без внешних библиотек.
// Синхронизация — по номеру ревизии, чтобы не затирать чужие правки.

const MAX_BYTES = 900 * 1024;

const EMPTY = { pages: [{ title: 'Страница 1', items: [] }], index: 0 };

function normalizeStroke(item) {
  const points = Array.isArray(item.points) ? item.points : [];
  if (points.length < 2) return null;
  return {
    type: 'stroke',
    color: typeof item.color === 'string' ? item.color.slice(0, 24) : '#1d2433',
    width: clampInt(item.width, 1, 24, 3),
    points: points
      .slice(0, 2000)
      .map((p) => [Number(p[0]) || 0, Number(p[1]) || 0].map((v) => Math.round(v * 10) / 10)),
  };
}

function normalizeItem(item) {
  if (!item || typeof item !== 'object') return null;
  switch (item.type) {
    case 'stroke':
      return normalizeStroke(item);
    case 'text': {
      const text = String(item.text ?? '').slice(0, 2000);
      if (!text.trim()) return null;
      return {
        type: 'text',
        x: Number(item.x) || 0,
        y: Number(item.y) || 0,
        size: clampInt(item.size, 10, 96, 22),
        color: typeof item.color === 'string' ? item.color.slice(0, 24) : '#1d2433',
        text,
      };
    }
    case 'rect': {
      return {
        type: 'rect',
        x: Number(item.x) || 0,
        y: Number(item.y) || 0,
        w: Number(item.w) || 0,
        h: Number(item.h) || 0,
        color: typeof item.color === 'string' ? item.color.slice(0, 24) : '#3b6ef6',
      };
    }
    case 'note': {
      const text = String(item.text ?? '').slice(0, 500);
      if (!text.trim()) return null;
      return {
        type: 'note',
        x: Number(item.x) || 0,
        y: Number(item.y) || 0,
        text,
        color: typeof item.color === 'string' ? item.color.slice(0, 24) : '#ffd76e',
      };
    }
    default:
      return null;
  }
}

export function normalizeBoard(raw) {
  const source = parseJson(typeof raw === 'string' ? raw : JSON.stringify(raw ?? {}), EMPTY) || EMPTY;
  const pages = (Array.isArray(source.pages) ? source.pages : []).slice(0, 30).map((page, i) => ({
    title: String(page?.title ?? `Страница ${i + 1}`).slice(0, 80),
    items: (Array.isArray(page?.items) ? page.items : [])
      .slice(0, 400)
      .map(normalizeItem)
      .filter(Boolean),
  }));
  if (!pages.length) pages.push({ title: 'Страница 1', items: [] });
  const index = clampInt(source.index, 0, pages.length - 1, 0);
  return { pages, index };
}

function mapBoard(row, withData = true) {
  if (!row) return null;
  const board = {
    id: row.id,
    title: row.title,
    studentId: row.student_id,
    lessonId: row.lesson_id,
    published: Boolean(row.published),
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (withData) board.data = normalizeBoard(row.data);
  return board;
}

export function listBoards({ studentId, lessonId } = {}) {
  const db = getDb();
  const where = ['b.teacher_id = ?'];
  const args = [teacherId()];
  if (studentId) {
    where.push('b.student_id = ?');
    args.push(studentId);
  }
  if (lessonId) {
    where.push('b.lesson_id = ?');
    args.push(lessonId);
  }
  return db
    .prepare(
      `SELECT b.*, s.full_name AS student_name,
              (SELECT COUNT(*) FROM json_each(b.data, '$.pages') ) AS page_count
       FROM boards b LEFT JOIN students s ON s.id = b.student_id
       WHERE ${where.join(' AND ')} ORDER BY b.updated_at DESC`,
    )
    .all(...args)
    .map((row) => ({ ...mapBoard(row, false), studentName: row.student_name }));
}

export function getBoard(boardId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM boards WHERE id = ? AND teacher_id = ?').get(boardId, teacherId());
  if (!row) throw notFound('Доска не найдена');
  return mapBoard(row);
}

export function createBoard(body = {}) {
  const db = getDb();
  const title = String(body.title ?? '').trim() || 'Доска';
  const boardId = id('brd');
  const data = body.data ? normalizeBoard(body.data) : EMPTY;
  db.prepare(
    `INSERT INTO boards (id, teacher_id, student_id, lesson_id, title, data, published, revision, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`,
  ).run(
    boardId,
    teacherId(),
    body.studentId || null,
    body.lessonId || null,
    title,
    JSON.stringify(data),
    now(),
    now(),
  );
  if (body.lessonId) {
    db.prepare('UPDATE lessons SET board_id = ? WHERE id = ? AND teacher_id = ?').run(boardId, body.lessonId, teacherId());
  }
  return getBoard(boardId);
}

export function saveBoard(boardId, { data, expectedRevision, title }) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM boards WHERE id = ? AND teacher_id = ?').get(boardId, teacherId());
  if (!row) throw notFound('Доска не найдена');
  if (expectedRevision !== undefined && expectedRevision !== null && Number(expectedRevision) !== row.revision) {
    // Не затираем чужие правки: отдаём актуальное состояние.
    return { conflict: true, board: mapBoard(row) };
  }
  const next = data !== undefined ? normalizeBoard(data) : normalizeBoard(row.data);
  const serialized = JSON.stringify(next);
  if (Buffer.byteLength(serialized) > MAX_BYTES) {
    throw badRequest('Доска слишком большая — удалите лишние объекты');
  }
  db.prepare('UPDATE boards SET data = ?, title = ?, revision = revision + 1, updated_at = ? WHERE id = ?')
    .run(serialized, title !== undefined ? String(title).trim() || row.title : row.title, now(), boardId);
  return { conflict: false, board: getBoard(boardId) };
}

export function clearBoard(boardId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM boards WHERE id = ? AND teacher_id = ?').get(boardId, teacherId());
  if (!row) throw notFound('Доска не найдена');
  db.prepare('UPDATE boards SET data = ?, revision = revision + 1, updated_at = ? WHERE id = ?')
    .run(JSON.stringify(EMPTY), now(), boardId);
  return getBoard(boardId);
}

export function publishBoard(boardId, published) {
  const db = getDb();
  const result = db
    .prepare('UPDATE boards SET published = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND teacher_id = ?')
    .run(published ? 1 : 0, now(), boardId, teacherId());
  if (result.changes === 0) throw notFound('Доска не найдена');
  return getBoard(boardId);
}

export function deleteBoard(boardId) {
  const db = getDb();
  const result = db.prepare('DELETE FROM boards WHERE id = ? AND teacher_id = ?').run(boardId, teacherId());
  if (result.changes === 0) throw notFound('Доска не найдена');
  return { ok: true };
}

/* ---------- Сторона ученика ---------- */

export function studentBoards(studentId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT b.*, l.topic AS lesson_topic, l.starts_at AS lesson_starts_at
       FROM boards b LEFT JOIN lessons l ON l.id = b.lesson_id
       WHERE b.student_id = ? AND b.published = 1
       ORDER BY b.updated_at DESC`,
    )
    .all(studentId)
    .map((row) => ({
      ...mapBoard(row, false),
      lessonTopic: row.lesson_topic,
      lessonStartsAt: row.lesson_starts_at,
    }));
}

export function studentBoard(studentId, boardId) {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM boards WHERE id = ? AND student_id = ? AND published = 1')
    .get(boardId, studentId);
  if (!row) throw notFound('Доска не найдена');
  return mapBoard(row);
}

export function studentSaveBoard(studentId, boardId, { data, expectedRevision }) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM boards WHERE id = ? AND student_id = ? AND published = 1').get(boardId, studentId);
  if (!row) throw notFound('Доска не найдена');
  if (expectedRevision !== undefined && Number(expectedRevision) !== row.revision) {
    return { conflict: true, board: mapBoard(row) };
  }
  const next = normalizeBoard(data);
  const serialized = JSON.stringify(next);
  if (Buffer.byteLength(serialized) > MAX_BYTES) throw badRequest('Доска слишком большая');
  db.prepare('UPDATE boards SET data = ?, revision = revision + 1, updated_at = ? WHERE id = ?')
    .run(serialized, now(), boardId);
  return { conflict: false, board: mapBoard(db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId)) };
}

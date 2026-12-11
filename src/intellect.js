import { getDb } from './db.js';
import { badRequest, clampInt, id, notFound, now, parseJson } from './util.js';
import { teacherId } from './repo.js';
import { materialsDoc } from './base.js';
import { listBaseItems } from './baseItems.js';

// Интеллектуальный контур: граф методической базы, профиль освоения навыков,
// история попыток, гипотезы о причинах ошибок и проектирование сценария занятия.
// Все выводы — предложения для преподавателя, а не решения за него.

export const EDGE_KINDS = ['prerequisite', 'related', 'part_of'];
export const ERROR_KINDS = [
  'none',
  'rule_misapplied',
  'rule_forgotten',
  'inattention',
  'guessing',
  'task_misread',
  'insufficient_practice',
  'unclassified',
];
export const ERROR_LABELS = {
  none: 'Ошибки нет',
  rule_misapplied: 'Правило применено неверно',
  rule_forgotten: 'Правило забыто',
  inattention: 'Невнимательность',
  guessing: 'Угадывание',
  task_misread: 'Задание понято неверно',
  insufficient_practice: 'Недостаточно практики',
  unclassified: 'Причина не определена',
};
export const MATERIAL_ROLES = ['explain', 'practice', 'test', 'example', 'reference'];

/* ---------- Вспомогательное ---------- */

function addDaysIso(days) {
  return new Date(Date.now() + days * 86400000).toISOString();
}

function skillRowByName(name) {
  const clean = String(name ?? '').trim();
  if (!clean) return null;
  return getDb()
    .prepare('SELECT * FROM skills WHERE teacher_id = ? AND name = ?')
    .get(teacherId(), clean);
}

/** Навык ищется по id, а если передан текст — по названию. Возвращает строку или null. */
export function resolveSkill(value) {
  if (!value) return null;
  const db = getDb();
  const byId = db.prepare('SELECT * FROM skills WHERE id = ? AND teacher_id = ?').get(String(value), teacherId());
  if (byId) return byId;
  return skillRowByName(value);
}

function requireSkill(value) {
  const row = resolveSkill(value);
  if (!row) throw badRequest('Навык не найден', { skill: value });
  return row;
}

/* ---------- Граф: рёбра и связи ---------- */

export function listSkillGraph() {
  const db = getDb();
  const skills = db
    .prepare('SELECT id, name, area FROM skills WHERE teacher_id = ? ORDER BY area, name')
    .all(teacherId());
  const edges = db
    .prepare(
      `SELECT e.id, e.kind, e.note, e.from_skill_id, e.to_skill_id,
              f.name AS from_name, t.name AS to_name
       FROM skill_edges e
       JOIN skills f ON f.id = e.from_skill_id
       JOIN skills t ON t.id = e.to_skill_id
       WHERE e.teacher_id = ? ORDER BY t.name, f.name`,
    )
    .all(teacherId())
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      note: r.note,
      fromId: r.from_skill_id,
      toId: r.to_skill_id,
      from: r.from_name,
      to: r.to_name,
    }));
  return { skills, edges };
}

export function linkSkills(body) {
  const from = requireSkill(body.fromSkillId ?? body.from);
  const to = requireSkill(body.toSkillId ?? body.to);
  if (from.id === to.id) throw badRequest('Навык не может быть предпосылкой сам для себя');
  const kind = EDGE_KINDS.includes(body.kind) ? body.kind : 'prerequisite';
  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM skill_edges WHERE teacher_id = ? AND from_skill_id = ? AND to_skill_id = ? AND kind = ?')
    .get(teacherId(), from.id, to.id, kind);
  if (existing) return { id: existing.id, from: from.name, to: to.name, kind };
  const rowId = id('ske');
  db.prepare(
    'INSERT INTO skill_edges (id, teacher_id, from_skill_id, to_skill_id, kind, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(rowId, teacherId(), from.id, to.id, kind, String(body.note ?? '').trim(), now());
  return { id: rowId, from: from.name, to: to.name, kind };
}

export function unlinkSkills(edgeId) {
  const db = getDb();
  const res = db.prepare('DELETE FROM skill_edges WHERE id = ? AND teacher_id = ?').run(edgeId, teacherId());
  if (res.changes === 0) throw notFound('Связь не найдена');
  return { ok: true };
}

export function listTopicGraph() {
  const db = getDb();
  const topics = db
    .prepare('SELECT id, name, area, grade_min, grade_max, parent_id FROM topics WHERE teacher_id = ? ORDER BY grade_min, name')
    .all(teacherId())
    .map((r) => ({
      id: r.id,
      name: r.name,
      area: r.area,
      gradeMin: r.grade_min,
      gradeMax: r.grade_max,
      parentId: r.parent_id,
    }));
  const edges = db
    .prepare(
      `SELECT e.id, e.kind, e.note, e.from_topic_id, e.to_topic_id,
              f.name AS from_name, t.name AS to_name
       FROM topic_edges e
       JOIN topics f ON f.id = e.from_topic_id
       JOIN topics t ON t.id = e.to_topic_id
       WHERE e.teacher_id = ? ORDER BY t.name`,
    )
    .all(teacherId())
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      note: r.note,
      fromId: r.from_topic_id,
      toId: r.to_topic_id,
      from: r.from_name,
      to: r.to_name,
    }));
  const topicSkills = db
    .prepare(
      `SELECT ts.id, ts.topic_id, ts.skill_id, ts.weight, s.name AS skill_name, t.name AS topic_name
       FROM topic_skills ts JOIN skills s ON s.id = ts.skill_id JOIN topics t ON t.id = ts.topic_id
       WHERE ts.teacher_id = ? ORDER BY t.name, s.name`,
    )
    .all(teacherId())
    .map((r) => ({
      id: r.id,
      topicId: r.topic_id,
      skillId: r.skill_id,
      topic: r.topic_name,
      skill: r.skill_name,
      weight: r.weight,
    }));
  return { topics, edges, topicSkills };
}

export function linkTopics(body) {
  const db = getDb();
  const from = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(body.fromTopicId, teacherId());
  const to = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(body.toTopicId, teacherId());
  if (!from || !to) throw notFound('Тема не найдена');
  if (from.id === to.id) throw badRequest('Тема не может быть предпосылкой сама для себя');
  const kind = EDGE_KINDS.includes(body.kind) ? body.kind : 'prerequisite';
  const existing = db
    .prepare('SELECT id FROM topic_edges WHERE teacher_id = ? AND from_topic_id = ? AND to_topic_id = ? AND kind = ?')
    .get(teacherId(), from.id, to.id, kind);
  if (existing) return { id: existing.id };
  const rowId = id('tpe');
  db.prepare(
    'INSERT INTO topic_edges (id, teacher_id, from_topic_id, to_topic_id, kind, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(rowId, teacherId(), from.id, to.id, kind, String(body.note ?? '').trim(), now());
  return { id: rowId, from: from.name, to: to.name, kind };
}

export function unlinkTopics(edgeId) {
  const db = getDb();
  const res = db.prepare('DELETE FROM topic_edges WHERE id = ? AND teacher_id = ?').run(edgeId, teacherId());
  if (res.changes === 0) throw notFound('Связь не найдена');
  return { ok: true };
}

export function linkTopicSkill(body) {
  const db = getDb();
  const topic = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(body.topicId, teacherId());
  if (!topic) throw notFound('Тема не найдена');
  const skill = requireSkill(body.skillId ?? body.skill);
  const weight = clampInt(body.weight, 1, 5, 1);
  const existing = db
    .prepare('SELECT id FROM topic_skills WHERE topic_id = ? AND skill_id = ?')
    .get(topic.id, skill.id);
  if (existing) {
    db.prepare('UPDATE topic_skills SET weight = ? WHERE id = ?').run(weight, existing.id);
    return { id: existing.id, topic: topic.name, skill: skill.name, weight };
  }
  const rowId = id('tps');
  db.prepare(
    'INSERT INTO topic_skills (id, teacher_id, topic_id, skill_id, weight, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(rowId, teacherId(), topic.id, skill.id, weight, now());
  return { id: rowId, topic: topic.name, skill: skill.name, weight };
}

export function unlinkTopicSkill(linkId) {
  const db = getDb();
  const res = db.prepare('DELETE FROM topic_skills WHERE id = ? AND teacher_id = ?').run(linkId, teacherId());
  if (res.changes === 0) throw notFound('Связь не найдена');
  return { ok: true };
}

export function listMaterialLinks({ materialId } = {}) {
  const db = getDb();
  const where = ['ml.teacher_id = ?'];
  const args = [teacherId()];
  if (materialId) {
    where.push('ml.material_id = ?');
    args.push(materialId);
  }
  return db
    .prepare(
      `SELECT ml.id, ml.material_id, ml.role, ml.skill_id, ml.topic_id,
              m.title AS material_title, s.name AS skill_name, t.name AS topic_name
       FROM material_links ml
       JOIN materials m ON m.id = ml.material_id
       LEFT JOIN skills s ON s.id = ml.skill_id
       LEFT JOIN topics t ON t.id = ml.topic_id
       WHERE ${where.join(' AND ')} ORDER BY m.title`,
    )
    .all(...args)
    .map((r) => ({
      id: r.id,
      materialId: r.material_id,
      material: r.material_title,
      role: r.role,
      skillId: r.skill_id,
      skill: r.skill_name,
      topicId: r.topic_id,
      topic: r.topic_name,
    }));
}

export function linkMaterial(body) {
  if (!body.materialId) throw badRequest('Нужен материал');
  const db = getDb();
  const material = db
    .prepare('SELECT * FROM materials WHERE id = ? AND teacher_id = ?')
    .get(body.materialId, teacherId());
  if (!material) throw notFound('Материал не найден');
  const skill = body.skillId || body.skill ? requireSkill(body.skillId ?? body.skill) : null;
  let topic = null;
  if (body.topicId) {
    topic = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(body.topicId, teacherId());
    if (!topic) throw notFound('Тема не найдена');
  }
  if (!skill && !topic) throw badRequest('Нужен навык или тема');
  const role = MATERIAL_ROLES.includes(body.role) ? body.role : 'explain';
  const rowId = id('mlk');
  db.prepare(
    'INSERT INTO material_links (id, teacher_id, material_id, skill_id, topic_id, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(rowId, teacherId(), material.id, skill?.id ?? null, topic?.id ?? null, role, now());
  return {
    id: rowId,
    material: material.title,
    skill: skill?.name ?? null,
    topic: topic?.name ?? null,
    role,
  };
}

export function unlinkMaterial(linkId) {
  const db = getDb();
  const res = db.prepare('DELETE FROM material_links WHERE id = ? AND teacher_id = ?').run(linkId, teacherId());
  if (res.changes === 0) throw notFound('Связь не найдена');
  return { ok: true };
}

/** Предпосылки навыка, которых у ученика ещё нет или они слабые. */
export function skillGaps(studentId) {
  const db = getDb();
  const student = db
    .prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!student) throw notFound('Ученик не найден');
  return db
    .prepare(
      `SELECT s.id AS skill_id, s.name AS skill, s.area, e.kind,
              f.id AS prerequisite_id, f.name AS prerequisite,
              COALESCE(st.mastery, 0) AS mastery, st.due_at
       FROM skill_edges e
       JOIN skills s ON s.id = e.to_skill_id
       JOIN skills f ON f.id = e.from_skill_id
       LEFT JOIN student_skill_state st ON st.skill_id = f.id AND st.student_id = ?
       WHERE e.teacher_id = ? AND e.kind IN ('prerequisite', 'part_of')
         AND COALESCE(st.mastery, 0) < 60
       ORDER BY mastery, f.name`,
    )
    .all(studentId, teacherId())
    .map((r) => ({
      skillId: r.skill_id,
      skill: r.skill,
      area: r.area,
      kind: r.kind,
      prerequisiteId: r.prerequisite_id,
      prerequisite: r.prerequisite,
      mastery: r.mastery,
      dueAt: r.due_at,
    }));
}

/* ---------- Профиль освоения ---------- */

function ensureState(studentId, skillId) {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM student_skill_state WHERE student_id = ? AND skill_id = ?')
    .get(studentId, skillId);
  if (row) return row;
  const rowId = id('sst');
  db.prepare(
    `INSERT INTO student_skill_state (id, student_id, skill_id, mastery, attempts, correct, streak, lapses, hints_used, ease, interval_days, last_practice_at, due_at, updated_at)
     VALUES (?, ?, ?, 0, 0, 0, 0, 0, 0, 2.5, 0, NULL, NULL, ?)`,
  ).run(rowId, studentId, skillId, now());
  return db.prepare('SELECT * FROM student_skill_state WHERE id = ?').get(rowId);
}

export function studentSkillProfile(studentId) {
  const db = getDb();
  const student = db
    .prepare('SELECT id, full_name, grade FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!student) throw notFound('Ученик не найден');
  const rows = db
    .prepare(
      `SELECT st.*, s.name AS skill_name, s.area
       FROM student_skill_state st JOIN skills s ON s.id = st.skill_id
       WHERE st.student_id = ? ORDER BY st.mastery, s.name`,
    )
    .all(studentId)
    .map((r) => ({
      skillId: r.skill_id,
      skill: r.skill_name,
      area: r.area,
      mastery: r.mastery,
      attempts: r.attempts,
      correct: r.correct,
      accuracy: r.attempts ? Math.round((r.correct / r.attempts) * 100) : 0,
      streak: r.streak,
      lapses: r.lapses,
      hintsUsed: r.hints_used,
      intervalDays: r.interval_days,
      lastPracticeAt: r.last_practice_at,
      dueAt: r.due_at,
      isDue: Boolean(r.due_at && r.due_at <= now()),
    }));
  const recent = db
    .prepare(
      `SELECT a.id, a.correct, a.hints_used, a.error_kind, a.seconds, a.created_at,
              s.name AS skill_name, t.name AS topic_name
       FROM practice_attempts a
       LEFT JOIN skills s ON s.id = a.skill_id
       LEFT JOIN topics t ON t.id = a.topic_id
       WHERE a.student_id = ? ORDER BY a.created_at DESC LIMIT 20`,
    )
    .all(studentId)
    .map((r) => ({
      id: r.id,
      correct: Boolean(r.correct),
      hintsUsed: r.hints_used,
      errorKind: r.error_kind,
      errorLabel: ERROR_LABELS[r.error_kind] ?? r.error_kind,
      seconds: r.seconds,
      skill: r.skill_name,
      topic: r.topic_name,
      createdAt: r.created_at,
    }));
  const allSkills = db.prepare('SELECT COUNT(*) AS c FROM skills WHERE teacher_id = ?').get(teacherId()).c;
  return {
    student: { id: student.id, fullName: student.full_name, grade: student.grade },
    skills: rows,
    recentAttempts: recent,
    coverage: allSkills ? Math.round((rows.length / allSkills) * 100) : 0,
    gaps: skillGaps(studentId),
    totalSkills: allSkills,
  };
}

/**
 * Пересчёт состояния навыка после попытки.
 * Простая и объяснимая модель: mastery 0..100, интервал растёт по серии верных ответов.
 */
function nextState(prev, { correct, hintsUsed }) {
  const mastery = prev.mastery;
  let streak = prev.streak;
  let lapses = prev.lapses;
  let ease = prev.ease || 2.5;
  let interval = prev.interval_days;
  let newMastery;

  if (correct) {
    streak += 1;
    // Подсказка снижает прирост: навык ещё не самостоятельный.
    const penalty = Math.min(0.6, hintsUsed * 0.15);
    const gain = Math.round((100 - mastery) * (0.28 - penalty));
    newMastery = Math.min(100, mastery + Math.max(3, gain));
    if (streak === 1) interval = 1;
    else if (streak === 2) interval = 3;
    else if (streak === 3) interval = 7;
    else if (streak === 4) interval = 16;
    else if (streak === 5) interval = 35;
    else interval = Math.min(180, Math.round((interval || 35) * ease));
    ease = Math.min(3.0, ease + 0.05);
  } else {
    streak = 0;
    lapses += 1;
    newMastery = Math.max(0, mastery - Math.max(8, Math.round(mastery * 0.25)));
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
  }

  return {
    mastery: newMastery,
    streak,
    lapses,
    ease,
    intervalDays: interval,
    dueAt: addDaysIso(interval),
  };
}

export function recordAttempt(studentId, body = {}) {
  const db = getDb();
  const student = db
    .prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!student) throw notFound('Ученик не найден');

  const skill = body.skillId || body.skill ? requireSkill(body.skillId ?? body.skill) : null;
  let topic = null;
  if (body.topicId) {
    topic = db.prepare('SELECT * FROM topics WHERE id = ? AND teacher_id = ?').get(body.topicId, teacherId());
  }
  const correct = body.correct === true || body.correct === 1 || body.correct === '1';
  const hintsUsed = clampInt(body.hintsUsed, 0, 10, 0);
  const errorKind = !correct && ERROR_KINDS.includes(body.errorKind) ? body.errorKind : correct ? 'none' : 'unclassified';
  const attemptId = id('att');

  db.prepare(
    `INSERT INTO practice_attempts (id, teacher_id, student_id, skill_id, topic_id, assignment_id, question_id,
      source, correct, hints_used, hint_level, error_kind, seconds, answer, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    attemptId,
    teacherId(),
    studentId,
    skill?.id ?? null,
    topic?.id ?? null,
    body.assignmentId || null,
    body.questionId || null,
    String(body.source ?? 'manual').trim() || 'manual',
    correct ? 1 : 0,
    hintsUsed,
    clampInt(body.hintLevel, 0, 5, 0),
    errorKind,
    clampInt(body.seconds, 0, 36000, 0),
    String(body.answer ?? '').slice(0, 4000),
    String(body.note ?? '').slice(0, 2000),
    now(),
  );

  let state = null;
  if (skill) {
    const prev = ensureState(studentId, skill.id);
    const next = nextState(prev, { correct, hintsUsed });
    db.prepare(
      `UPDATE student_skill_state
       SET mastery = ?, attempts = attempts + 1, correct = correct + ?, streak = ?, lapses = ?,
           hints_used = hints_used + ?, ease = ?, interval_days = ?, last_practice_at = ?, due_at = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      next.mastery,
      correct ? 1 : 0,
      next.streak,
      next.lapses,
      hintsUsed,
      next.ease,
      next.intervalDays,
      now(),
      next.dueAt,
      now(),
      prev.id,
    );
    state = db.prepare('SELECT * FROM student_skill_state WHERE id = ?').get(prev.id);
  }

  return {
    id: attemptId,
    correct,
    errorKind,
    errorLabel: ERROR_LABELS[errorKind] ?? errorKind,
    skill: skill?.name ?? null,
    state: state
      ? {
          mastery: state.mastery,
          streak: state.streak,
          lapses: state.lapses,
          intervalDays: state.interval_days,
          dueAt: state.due_at,
        }
      : null,
    hypotheses: suggestHypotheses({ studentId, skill, correct, hintsUsed, errorKind, seconds: clampInt(body.seconds, 0, 36000, 0) }),
  };
}

/* ---------- Гипотезы о причинах ошибок ---------- */

/**
 * Не «диагноз», а список проверяемых версий для преподавателя.
 * Строится по истории попыток: свежесть навыка, доля подсказок, скорость, повторы ошибки.
 */
export function suggestHypotheses({ studentId, skill, correct, hintsUsed, errorKind, seconds }) {
  const out = [];
  if (correct) {
    if (hintsUsed >= 2) {
      out.push({
        code: 'hint_dependency',
        hypothesis: 'Ответ верный, но получен с подсказками — самостоятельность пока не сформирована.',
        action: 'Дать похожее задание без подсказок и сравнить результат.',
      });
    }
    return out;
  }
  const db = getDb();
  const skillId = skill?.id ?? null;
  const stats = skillId
    ? db
        .prepare(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN correct = 1 THEN 1 ELSE 0 END) AS good,
                  SUM(hints_used) AS hints
           FROM practice_attempts WHERE student_id = ? AND skill_id = ?`,
        )
        .get(studentId, skillId)
    : null;
  const prereqWeak = skillId
    ? db
        .prepare(
          `SELECT f.name AS name, COALESCE(st.mastery, 0) AS mastery
           FROM skill_edges e JOIN skills f ON f.id = e.from_skill_id
           LEFT JOIN student_skill_state st ON st.skill_id = f.id AND st.student_id = ?
           WHERE e.to_skill_id = ? AND e.teacher_id = ? AND e.kind IN ('prerequisite','part_of')
             AND COALESCE(st.mastery, 0) < 60
           ORDER BY mastery LIMIT 3`,
        )
        .all(studentId, skillId, teacherId())
    : [];

  if (prereqWeak.length) {
    out.push({
      code: 'missing_prerequisite',
      hypothesis: `Похоже, не хватает предпосылки: ${prereqWeak.map((p) => p.name).join(', ')}.`,
      action: 'Вернуться к предпосылочному навыку коротким упражнением, затем повторить текущий.',
    });
  }
  const total = stats?.total ?? 0;
  const good = stats?.good ?? 0;
  if (total >= 3 && good / total < 0.5) {
    out.push({
      code: 'insufficient_practice',
      hypothesis: 'Навык ещё не автоматизирован: верных ответов меньше половины.',
      action: 'Дать серию коротких однотипных заданий с постепенным снятием опоры.',
    });
  }
  if (errorKind === 'rule_forgotten') {
    out.push({
      code: 'rule_forgotten',
      hypothesis: 'Правило не удерживается в памяти.',
      action: 'Короткое повторение правила перед практикой и возврат через 1–3 дня.',
    });
  }
  if (errorKind === 'rule_misapplied') {
    out.push({
      code: 'rule_misapplied',
      hypothesis: 'Правило известно, но применяется в неподходящем случае.',
      action: 'Дать пары контрастных примеров: где правило работает и где нет.',
    });
  }
  if (errorKind === 'task_misread') {
    out.push({
      code: 'task_misread',
      hypothesis: 'Задание понято неверно, а не правило.',
      action: 'Проверить понимание формулировки до разбора ошибки по существу.',
    });
  }
  if (seconds > 0 && seconds < 8) {
    out.push({
      code: 'guessing',
      hypothesis: 'Очень быстрый ответ — вероятно, угадывание.',
      action: 'Попросить объяснить ход решения вслух.',
    });
  }
  if (!out.length) {
    out.push({
      code: 'unclassified',
      hypothesis: 'Причина по данным не определяется однозначно.',
      action: 'Разобрать ошибку вместе с учеником и отметить причину вручную.',
    });
  }
  return out;
}

/* ---------- Сценарий занятия ---------- */

function dueSkillsFor(studentId, limit = 5) {
  const db = getDb();
  return db
    .prepare(
      `SELECT st.*, s.name AS skill_name, s.area
       FROM student_skill_state st JOIN skills s ON s.id = st.skill_id
       WHERE st.student_id = ? AND st.due_at IS NOT NULL AND st.due_at <= ?
       ORDER BY st.due_at LIMIT ?`,
    )
    .all(studentId, now(), limit)
    .map((r) => ({ skillId: r.skill_id, skill: r.skill_name, mastery: r.mastery, dueAt: r.due_at }));
}

function weakSkillsFor(studentId, limit = 3) {
  const db = getDb();
  return db
    .prepare(
      `SELECT st.skill_id, s.name AS skill_name, st.mastery
       FROM student_skill_state st JOIN skills s ON s.id = st.skill_id
       WHERE st.student_id = ? AND st.mastery < 60
       ORDER BY st.mastery LIMIT ?`,
    )
    .all(studentId, limit)
    .map((r) => ({ skillId: r.skill_id, skill: r.skill_name, mastery: r.mastery }));
}

function materialsForSkill(skillId, role) {
  const db = getDb();
  return db
    .prepare(
      `SELECT m.id, m.title, m.kind, m.status, ml.role
       FROM material_links ml JOIN materials m ON m.id = ml.material_id
       WHERE ml.skill_id = ? AND ml.teacher_id = ? AND m.status = 'ready' AND m.ai_allowed = 1
         AND (? = '' OR ml.role = ?)
       ORDER BY m.updated_at DESC LIMIT 3`,
    )
    .all(skillId, teacherId(), role ?? '', role ?? '')
    .map((r) => ({ id: r.id, title: r.title, kind: r.kind, role: r.role }));
}

const PROFILE_NAME = { weak: 'слабый', mid: 'средний', strong: 'сильный' };
const LEVEL_FOR = { weak: 'basic', mid: 'mid', strong: 'hard' };

/** Сила ученика по накопленным данным: средний балл освоения умений. Нет данных — «средний». */
function studentProfile(studentId, forced) {
  if (PROFILE_NAME[forced]) return { key: forced, why: 'выбран преподавателем' };
  const r = getDb().prepare('SELECT AVG(mastery) AS m, COUNT(*) AS n FROM student_skill_state WHERE student_id = ?').get(studentId);
  if (!r || !r.n) return { key: 'mid', why: 'данных об освоении пока нет, принят средний уровень' };
  const key = r.m < 40 ? 'weak' : r.m >= 70 ? 'strong' : 'mid';
  return { key, why: `среднее освоение умений ${Math.round(r.m)}%` };
}

/** Загруженные вручную материалы базы под класс и силу ученика (только опубликованные). */
function baseMaterials(grade, profileKey, kinds, limit = 3) {
  const want = LEVEL_FOR[profileKey];
  const rows = listBaseItems({ grade, profile: profileKey }).filter((x) => x.published && kinds.includes(x.kind));
  rows.sort((a, b) => (b.difficulty === want) - (a.difficulty === want) || (a.difficulty === '') - (b.difficulty === ''));
  return rows.filter((x) => !x.difficulty || x.difficulty === want || rows.length <= limit).slice(0, limit)
    .map((x) => ({ id: x.id, title: x.title || x.kindName, kind: 'base', role: x.kind }));
}


const LEVELS_FOR = { weak: ['basic'], mid: ['basic', 'advanced'], strong: ['advanced', 'olympiad'] };
const LEVEL_RU = { basic: 'базовый', advanced: 'усложнённый', olympiad: 'олимпиадный' };
const stems = (t) => String(t || '').toLowerCase().replace(/[^а-яё\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 5));

/** Тема файловой базы под цель занятия: по номеру из запроса или по совпадению слов цели/умений с названием темы и правил. */
function pickTopic(doc, hint, forcedTopic) {
  if (!doc || !doc.topics) return null;
  if (forcedTopic != null) return doc.topics.find((t) => t.n === Number(forcedTopic)) || null;
  const hs = new Set(stems(hint));
  if (!hs.size) return null;
  let best = null; let bestScore = 0;
  for (const t of doc.topics) {
    if (!(t.rules || []).length && !(t.exercises || []).length) continue;
    const words = stems([t.title, ...(t.rules || []).map((r) => r.title), ...(t.exercises || []).map((e) => e.kind)].join(' '));
    const score = words.filter((w) => hs.has(w)).length;
    if (score > bestScore) { best = t; bestScore = score; }
  }
  return best;
}

/** Методическая цепочка занятия: этап урока → этапы заданий базы. */
const STAGE_FOR = { warmup: ['Повторение'], review: ['Повторение', 'Смешанная практика'], explain: ['Наблюдение'], practice: ['Тренажёр', 'Анализ ошибок'], transfer: ['Применение', 'Творческое', 'Контроль'], reflection: ['Рефлексия'] };

/** Правила, памятки, фишки и упражнения из файловой базы: по этапу занятия и силе ученика. */
function fileMaterials(doc, topic, profileKey, stepKind, limit = 3, hint = '') {
  if (!topic) return { items: [], trick: '' };
  const g = doc.grade ?? '';
  const mk = (kind, n, i, title, role) => ({ id: `file:${g}:${n}:${kind}:${i}`, title, kind: 'base', role });
  const items = []; let trick = '';
  if (stepKind === 'explain') {
    const memos = topic.memos || [];
    memos.slice(0, 1).forEach((m, i) => items.push(mk('m', topic.n, i, `Памятка: ${m.title}`, 'rule')));
    const rules = (topic.rules || []).map((r, idx) => ({ r, idx })).sort((a, b) => !!b.r.trick - !!a.r.trick).slice(0, 2);
    rules.forEach(({ r, idx }) => items.push(mk('r', topic.n, idx, `Правило: ${r.title}`, 'rule')));
    trick = (rules.map((x) => x.r).find((r) => r.trick) || {}).trick || '';
  }
  const stages = STAGE_FOR[stepKind] || ['Тренажёр'];
  const levels = LEVELS_FOR[profileKey] || LEVELS_FOR.mid;
  const leveled = (e) => !e.levelId || levels.includes(e.levelId) || ['Наблюдение', 'Рефлексия', 'Повторение'].includes(e.stage);
  const all = (topic.exercises || []);
  let pool = all.filter((e) => stages.includes(e.stage) && leveled(e));
  if (!pool.length) pool = all.filter((e) => leveled(e) && (stepKind === 'transfer' ? ['advanced', 'olympiad'].includes(e.levelId) : true));
  // Сначала упражнения, которые ближе всего к цели урока (по словам в названии, задании и метках)
  const toks = (t) => String(t).toLowerCase().replace(/ё/g, 'е').split(/[^а-яa-z]+/).filter((w) => w && !['и', 'в', 'во', 'на', 'с', 'со', 'к', 'по', 'у', 'а', 'о'].includes(w)).map((w) => (w.length > 4 ? w.slice(0, 4) : w));
  const hs = new Set(toks(hint));
  const rel = (e) => (hs.size ? toks([e.kind, e.instr, ...(e.tags || [])].join(' ')).filter((w) => hs.has(w)).length : 0);
  pool = pool.map((e, i) => ({ e, i, sc: rel(e) })).sort((a, b) => b.sc - a.sc || a.i - b.i).map((x) => x.e);
  const seen = new Set();
  for (const e of pool) {
    if (items.length >= limit) break;
    const k = e.kind.replace(/\s*\(серия.*$/, '');
    if (seen.has(k)) continue; seen.add(k);
    items.push(mk('e', topic.n, all.indexOf(e), `${k} · ${e.stage ? e.stage.toLowerCase() : ''}${e.levelId ? ', ' + (LEVEL_RU[e.levelId] || '') : ''}`, 'exercise'));
  }
  return { items: items.slice(0, Math.max(limit, 0)), trick };
}

/**
 * Проектирование сценария: повторение по сроку, разминка на слабом навыке,
 * новая тема, вариативная практика, перенос, рефлексия.
 * Возвращает черновик — преподаватель утверждает или правит.
 */
export function buildLessonPlan(studentId, body = {}) {
  const db = getDb();
  const student = db
    .prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?')
    .get(studentId, teacherId());
  if (!student) throw notFound('Ученик не найден');

  const duration = clampInt(body.durationMin, 20, 180, 60);
  // Свои темы преподавателя: по одной в строке (или через запятую, точку с запятой), до 5 штук
  const userTopics = (Array.isArray(body.topics) ? body.topics : String(body.topics ?? '').split(/[\n;]+/))
    .map((t) => String(t).trim()).filter(Boolean).slice(0, 5);
  const objective = String(body.objective ?? '').trim()
    || (userTopics.length ? `Темы занятия: ${userTopics.join('; ')}` : `Занятие по цели ученика: ${student.goals || 'уточнить цель'}`);
  const focusIds = Array.isArray(body.focusSkillIds) ? body.focusSkillIds.filter(Boolean) : [];
  const focus = focusIds.length
    ? focusIds.map((v) => resolveSkill(v)).filter(Boolean).map((s) => ({ skillId: s.id, skill: s.name, mastery: 0 }))
    : weakSkillsFor(studentId, 2);

  const due = dueSkillsFor(studentId, 4);
  const steps = [];
  let minute = 0;
  const skip = new Set(Array.isArray(body.skipKinds) ? body.skipKinds : []);
  const push = (step) => {
    if (skip.has(step.kind)) return;
    steps.push({ position: steps.length, ...step });
    minute += step.minutes;
  };

  if (due.length) {
    push({
      kind: 'review',
      title: 'Повторение по сроку',
      minutes: 7,
      skillIds: due.map((d) => d.skillId),
      skills: due.map((d) => d.skill),
      description: `Вернуться к: ${due.map((d) => d.skill).join(', ')}. Короткие задания, без разбора теории.`,
      materials: due.flatMap((d) => materialsForSkill(d.skillId, 'practice')).slice(0, 3),
      branch: {
        ifStrong: 'Если всё верно — сократить до 3 минут и перейти к цели.',
        ifWeak: 'Если ошибки — вернуться к правилу и дать 2 задания с опорой.',
      },
    });
  }

  push({
    kind: 'warmup',
    title: 'Разминка и проверка понимания',
    minutes: 5,
    skillIds: focus.map((f) => f.skillId),
    skills: focus.map((f) => f.skill),
    description: 'Один короткий вопрос на понимание цели занятия: что сегодня должно получиться.',
    materials: [],
    branch: { ifWeak: 'Если цель не сформулирована — сузить до одного конкретного умения.' },
  });

  for (const f of (userTopics.length ? [] : focus)) {
    const explain = materialsForSkill(f.skillId, 'explain');
    const practice = materialsForSkill(f.skillId, 'practice');
    push({
      kind: 'explain',
      title: `Разбор: ${f.skill}`,
      minutes: 10,
      skillIds: [f.skillId],
      skills: [f.skill],
      description: explain.length
        ? `Опереться на материал: ${explain.map((m) => m.title).join('; ')}.`
        : 'Материал не привязан — завести объяснение в библиотеке и связать с навыком.',
      materials: explain,
      branch: {
        ifStrong: 'Если ученик объясняет сам — сократить разбор и перейти к практике.',
        ifWeak: 'Если не объясняет — вернуться на шаг назад к предпосылке.',
      },
    });
    push({
      kind: 'practice',
      title: `Практика: ${f.skill}`,
      minutes: 12,
      skillIds: [f.skillId],
      skills: [f.skill],
      description: practice.length
        ? 'Вариативные задания из ваших материалов: сначала с опорой, затем без. Отмечать подсказки и причину ошибки.'
        : 'Проверенных заданий по этому умению в библиотеке нет. Платформа упражнений не сочиняет: подберите задание из учебника и добавьте его в «Библиотеку».',
      materials: practice,
      branch: {
        ifStrong: 'Если 3 верных подряд — снять опору и дать задание на перенос.',
        ifWeak: 'Если ошибки — вернуть опору и уменьшить шаг.',
      },
    });
  }

  if (userTopics.length) {
    let doc0 = null;
    try { doc0 = materialsDoc(student.grade); if (doc0) doc0.grade = student.grade; } catch { doc0 = null; }
    const pk = studentProfile(studentId, body.profile).key;
    const used0 = new Set();
    for (const t of userTopics) {
      const bt = pickTopic(doc0, t, null);
      const ex = bt ? fileMaterials(doc0, bt, pk, 'explain', 3, t) : { items: [], trick: '' };
      const pr = bt ? fileMaterials(doc0, bt, pk, 'practice', 3, t) : { items: [], trick: '' };
      const exItems = ex.items.filter((x) => !used0.has(x.id)); exItems.forEach((x) => used0.add(x.id));
      const prItems = pr.items.filter((x) => !used0.has(x.id)); prItems.forEach((x) => used0.add(x.id));
      const found = bt ? `Нашёл в учебной базе (тема № ${bt.n}): правил ${(bt.rules || []).length}, упражнений ${(bt.exercises || []).length}.` : 'Этой темы пока нет в учебной базе: откройте «Учебная база» и добавьте правило и упражнения (кнопка «Править правила и упражнения»), либо проведите этап по своим материалам.';
      push({
        kind: 'explain', title: `Разбор: ${t}`, minutes: 10, skillIds: [], skills: [],
        description: `${found}${ex.trick ? ` Как запомнить: ${ex.trick}` : ''}`,
        own: true, materials: exItems, branch: { ifStrong: 'Если ученик объясняет сам — сократить разбор.', ifWeak: 'Если не объясняет — больше примеров и образец.' },
      });
      push({
        kind: 'practice', title: `Практика: ${t}`, minutes: 12, skillIds: [], skills: [],
        description: prItems.length ? 'Задания из базы: сначала с опорой, затем без. Отмечать подсказки и причину ошибки.' : 'Заданий по теме в базе нет, подберите их или добавьте в учебную базу.',
        own: true, materials: prItems, branch: { ifStrong: 'Если 3 верных подряд — снять опору.', ifWeak: 'Если ошибки — вернуть опору и уменьшить шаг.' },
      });
    }
  }

  if (body.extraPractice) {
    for (const f of focus) {
      const more = materialsForSkill(f.skillId, 'practice');
      push({
        kind: 'practice',
        title: `Ещё практика: ${f.skill}`,
        minutes: 8,
        skillIds: [f.skillId],
        skills: [f.skill],
        description: more.length ? 'Закрепление другими заданиями из ваших материалов.' : 'Дополнительных проверенных заданий нет — подберите из учебника.',
        materials: more,
        branch: { ifWeak: 'Если снова ошибки — проверить предпосылочное умение, а не повторять то же задание.' },
      });
    }
  }
  if (body.withControl) {
    push({
      kind: 'control',
      title: 'Короткий контроль',
      minutes: 8,
      skillIds: focus.map((f) => f.skillId),
      skills: focus.map((f) => f.skill),
      description: 'Короткая проверка без подсказок. Результат — факт для профиля умений, решение о статусе за вами.',
      materials: focus.flatMap((f) => materialsForSkill(f.skillId, 'practice')).slice(0, 2),
      branch: {},
    });
  }

  push({
    kind: 'transfer',
    title: 'Перенос',
    minutes: 8,
    skillIds: focus.map((f) => f.skillId),
    skills: focus.map((f) => f.skill),
    description: 'Задание в новом контексте: то же умение, но другая формулировка или материал.',
    materials: focus.flatMap((f) => materialsForSkill(f.skillId, 'example')).slice(0, 2),
    branch: { ifWeak: 'Если перенос не удался — это не ошибка, а сигнал: навык ещё не автоматизирован.' },
  });

  const rest = Math.max(0, duration - steps.reduce((s, x) => s + x.minutes, 0));
  push({
    kind: 'reflection',
    title: 'Итог и следующий шаг',
    minutes: Math.min(7, Math.max(3, rest || 5)),
    skillIds: [],
    skills: [],
    description: 'Что получилось, что нет, что задаём на интервал. Отметить освоение в профиле навыков.',
    materials: [],
    branch: {},
  });

  // Автоподбор по силе ученика и по материалам базы
  const prof = studentProfile(studentId, body.profile);
  let fdoc = null; let ftopic = null;
  try { fdoc = materialsDoc(student.grade); if (fdoc) fdoc.grade = student.grade; ftopic = pickTopic(fdoc, [objective, ...focus.map((f) => f.skill)].join(' '), body.topic); } catch { fdoc = null; ftopic = null; }
  const usedIds = new Set();
  const addBase = (step, kinds) => {
    if (step.materials.length || step.own) return;
    // Если тема урока найдена в базе, берём упражнения только по ней, а не общие из других тем
    let m = ftopic ? [] : baseMaterials(student.grade, prof.key, kinds);
    let trick = '';
    if (ftopic) {
      const f = fileMaterials(fdoc, ftopic, prof.key, step.kind, step.kind === 'explain' ? 3 : 3 - Math.min(m.length, 2), [objective, ...focus.map((f) => f.skill)].join(' '));
      const fresh = f.items.filter((x) => !usedIds.has(x.id));
      m = m.concat(fresh.length ? fresh : f.items); trick = f.trick;
    }
    if (m.length) {
      m.forEach((x) => usedIds.add(x.id));
      step.materials = m; step.description += ` Из базы: ${m.map((x) => x.title).join('; ')}.`;
      if (trick) step.description += ` Фишка для запоминания: ${trick}`;
    }
  };
  for (const st of steps) {
    if (st.kind === 'warmup' || st.kind === 'reflection') addBase(st, []);
    else if (st.kind === 'explain') addBase(st, ['rule']);
    else if (st.kind === 'practice' || st.kind === 'review') addBase(st, ['exercise', 'dictation']);
    else if (st.kind === 'transfer') addBase(st, ['text', 'dictation', 'exercise']);
  }
  if (!steps.some((x) => x.kind === 'explain' || x.kind === 'practice')) {
    const at = Math.max(0, steps.length - 2);
    const ex = { position: 0, kind: 'explain', title: 'Объяснение новой темы', minutes: 10, skillIds: [], skills: [], description: 'Объяснить правило на 1–2 примерах и разобрать образец.', materials: [], branch: {} };
    const pr = { position: 0, kind: 'practice', title: 'Практика с опорой', minutes: 12, skillIds: [], skills: [], description: 'Несколько заданий: сначала с опорой на образец, затем без.', materials: [], branch: {} };
    addBase(ex, ['rule']); addBase(pr, ['exercise', 'dictation']);
    steps.splice(at, 0, ...[ex, pr].filter((x) => !skip.has(x.kind)));
  }
  if (prof.key === 'weak') {
    for (const st of steps) {
      if (st.kind === 'explain') { st.minutes += 3; st.description += ' Слабый профиль: меньше терминов, больше примеров, образец перед заданием.'; }
      if (st.kind === 'practice') { st.minutes += 3; st.description += ' Давать подсказки и образец, хвалить за каждый верный шаг.'; }
    }
  } else if (prof.key === 'strong') {
    for (const st of steps) {
      if (st.kind === 'explain') { st.minutes = Math.max(5, st.minutes - 4); st.description += ' Сильный профиль: коротко, пусть ученик сам сформулирует правило.'; }
    }
    const ext = { position: 0, kind: 'transfer', title: 'Творческое задание повышенной сложности', minutes: 8, skillIds: [], skills: [], description: 'Мини-проект или текст «со звёздочкой»: ученик сам придумывает примеры или анализирует сложный случай.', materials: [], branch: {} };
    addBase(ext, ['text', 'exercise']);
    steps.splice(Math.max(0, steps.length - 1), 0, ext);
  }
  // Уложиться в длительность занятия
  const sum = () => steps.reduce((a, x) => a + x.minutes, 0);
  if (sum() > duration) {
    const k = duration / sum();
    for (const st of steps) st.minutes = Math.max(3, Math.round(st.minutes * k));
    for (let g = 0; sum() > duration && g < 60; g += 1) { const big = steps.reduce((m, x) => (x.minutes > m.minutes ? x : m), steps[0]); if (big.minutes <= 3) break; big.minutes -= 1; }
  }
  steps.forEach((st, i) => { st.position = i; });

  const rowId = id('pln');
  db.prepare(
    `INSERT INTO lesson_plans (id, teacher_id, lesson_id, student_id, objective, status, steps, current_step, log, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'draft', ?, 0, ?, ?, ?)`,
  ).run(
    rowId,
    teacherId(),
    body.lessonId || null,
    studentId,
    objective,
    JSON.stringify(steps),
    JSON.stringify([{ at: now(), event: `Сценарий собран автоматически: ученик — ${PROFILE_NAME[prof.key]} (${prof.why})` }]),
    now(),
    now(),
  );

  return getPlan(rowId);
}

const stem = (w) => String(w).toLowerCase().replace(/ё/g, 'е').slice(0, 5);

/**
 * Перестроить сценарий по пожеланию преподавателя, написанному обычными словами.
 * Сценарий пересобирается целиком; что именно учтено — возвращается списком.
 * Упражнения не сочиняются: берутся только материалы, которые вы разрешили.
 */
export function reviseLessonPlan(planId, text) {
  const db = getDb();
  const old = getPlan(planId);
  const wish = String(text ?? '').trim();
  if (!wish) throw badRequest('Напишите пожелание к уроку');
  const low = wish.toLowerCase().replace(/ё/g, 'е');
  const changes = [];
  const total = old.steps.reduce((s, x) => s + (x.minutes || 0), 0) || 60;
  const opts = { lessonId: old.lessonId, objective: old.objective, durationMin: total };

  const mins = low.match(/(\d{2,3})\s*мин/);
  if (mins) { opts.durationMin = Math.max(20, Math.min(180, Number(mins[1]))); changes.push(`длительность ${opts.durationMin} мин`); }
  else if (/короче|быстр|сократ|меньше времени/.test(low)) { opts.durationMin = Math.max(20, Math.round(total * 0.7)); changes.push(`сокращено до ${opts.durationMin} мин`); }
  else if (/длинн|дольше|подробн/.test(low)) { opts.durationMin = Math.min(180, Math.round(total * 1.3)); changes.push(`увеличено до ${opts.durationMin} мин`); }
  if (/без теори|не объясня|без объяснен|только практик/.test(low)) { opts.skipKinds = ['explain']; changes.push('убран теоретический разбор'); }
  if (/больше практик|потренир|закрепи|больше задани|еще задани/.test(low)) { opts.extraPractice = true; changes.push('добавлена дополнительная практика'); }
  if (/контрол|проверочн|срез|проверить усвоен/.test(low)) { opts.withControl = true; changes.push('добавлен короткий контроль'); }
  const goal = wish.match(/цель[:\-—]\s*(.+)$/i);
  if (goal) { opts.objective = goal[1].trim(); changes.push('изменена цель урока'); }
  else if (!changes.length) { opts.objective = `${old.objective}. Пожелание: ${wish}`.slice(0, 400); changes.push('пожелание записано в цель урока'); }

  const words = low.split(/[^а-я]+/).filter((w) => w.length >= 5).map(stem);
  if (words.length) {
    const hit = db.prepare('SELECT id, name FROM skills WHERE teacher_id = ?').all(teacherId())
      .filter((sk) => words.some((w) => sk.name.toLowerCase().replace(/ё/g, 'е').includes(w)))
      .slice(0, 2);
    if (hit.length) { opts.focusSkillIds = hit.map((h) => h.id); changes.push(`в фокусе: ${hit.map((h) => h.name).join(', ')}`); }
  }

  const next = buildLessonPlan(old.studentId, opts);
  if (old.status === 'draft') db.prepare('DELETE FROM lesson_plans WHERE id = ?').run(old.id);
  return { plan: next, changes, replacedDraft: old.status === 'draft' };
}

function mapPlan(row) {
  if (!row) return null;
  const db = getDb();
  const student = db.prepare('SELECT full_name, grade FROM students WHERE id = ?').get(row.student_id);
  return {
    id: row.id,
    lessonId: row.lesson_id,
    studentId: row.student_id,
    student: student?.full_name ?? '',
    grade: student?.grade ?? null,
    objective: row.objective,
    status: row.status,
    steps: parseJson(row.steps, []),
    currentStep: row.current_step,
    log: parseJson(row.log, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at,
    finishedAt: row.finished_at,
  };
}

export function getPlan(planId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lesson_plans WHERE id = ? AND teacher_id = ?').get(planId, teacherId());
  if (!row) throw notFound('Сценарий не найден');
  return mapPlan(row);
}

export function listPlans({ studentId, status } = {}) {
  const db = getDb();
  const where = ['teacher_id = ?'];
  const args = [teacherId()];
  if (studentId) {
    where.push('student_id = ?');
    args.push(studentId);
  }
  if (status) {
    where.push('status = ?');
    args.push(status);
  }
  return db
    .prepare(`SELECT * FROM lesson_plans WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 50`)
    .all(...args)
    .map(mapPlan);
}

function appendLog(db, row, entry) {
  const log = parseJson(row.log, []);
  log.push({ at: now(), ...entry });
  return JSON.stringify(log.slice(-200));
}

/** Продвижение по сценарию: отметить шаг выполненным и записать, что реально произошло. */
export function advancePlan(planId, body = {}) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lesson_plans WHERE id = ? AND teacher_id = ?').get(planId, teacherId());
  if (!row) throw notFound('Сценарий не найден');
  if (row.status === 'finished') throw badRequest('Сценарий уже завершён');
  const steps = parseJson(row.steps, []);
  const outcome = ['done', 'skipped', 'failed', 'partial'].includes(body.outcome) ? body.outcome : 'done';
  const index = clampInt(body.step ?? row.current_step, 0, Math.max(0, steps.length - 1), 0);

  const log = appendLog(db, row, {
    step: index,
    title: steps[index]?.title ?? '',
    outcome,
    note: String(body.note ?? '').slice(0, 1000),
  });

  const nextIndex = Math.min(steps.length, index + 1);
  const finished = nextIndex >= steps.length;
  db.prepare(
    'UPDATE lesson_plans SET current_step = ?, log = ?, status = ?, updated_at = ?, finished_at = ? WHERE id = ?',
  ).run(
    nextIndex,
    log,
    finished ? 'finished' : row.status === 'draft' ? 'draft' : 'running',
    now(),
    finished ? now() : row.finished_at,
    planId,
  );
  return getPlan(planId);
}

export function approvePlan(planId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lesson_plans WHERE id = ? AND teacher_id = ?').get(planId, teacherId());
  if (!row) throw notFound('Сценарий не найден');
  db.prepare("UPDATE lesson_plans SET status = 'approved', approved_at = ?, updated_at = ? WHERE id = ?").run(
    now(),
    now(),
    planId,
  );
  return getPlan(planId);
}

export function updatePlan(planId, body = {}) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM lesson_plans WHERE id = ? AND teacher_id = ?').get(planId, teacherId());
  if (!row) throw notFound('Сценарий не найден');
  const steps = Array.isArray(body.steps) ? body.steps : parseJson(row.steps, []);
  const normalized = steps.map((s, i) => ({
    position: i,
    kind: String(s.kind ?? 'custom'),
    title: String(s.title ?? '').slice(0, 200),
    minutes: clampInt(s.minutes, 1, 180, 10),
    description: String(s.description ?? '').slice(0, 2000),
    skillIds: Array.isArray(s.skillIds) ? s.skillIds : [],
    skills: Array.isArray(s.skills) ? s.skills : [],
    materials: Array.isArray(s.materials) ? s.materials : [],
    branch: s.branch && typeof s.branch === 'object' ? s.branch : {},
  }));
  db.prepare('UPDATE lesson_plans SET objective = ?, steps = ?, updated_at = ? WHERE id = ?').run(
    body.objective !== undefined ? String(body.objective).slice(0, 500) : row.objective,
    JSON.stringify(normalized),
    now(),
    planId,
  );
  return getPlan(planId);
}

export function deletePlan(planId) {
  const db = getDb();
  const res = db.prepare('DELETE FROM lesson_plans WHERE id = ? AND teacher_id = ?').run(planId, teacherId());
  if (res.changes === 0) throw notFound('Сценарий не найден');
  return { ok: true };
}

/* ---------- Следующие шаги и аналитика ---------- */

export function nextSteps(studentId) {
  const db = getDb();
  const student = db.prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!student) throw notFound('Ученик не найден');
  const due = dueSkillsFor(studentId, 5);
  const weak = weakSkillsFor(studentId, 3);
  const gaps = skillGaps(studentId).slice(0, 5);
  const steps = [];
  if (due.length) {
    steps.push({
      kind: 'review',
      text: `Пора повторить: ${due.map((d) => d.skill).join(', ')}.`,
      reason: 'Срок интервального повторения наступил.',
    });
  }
  if (gaps.length) {
    steps.push({
      kind: 'prerequisite',
      text: `Проверить предпосылку: ${gaps.map((g) => g.prerequisite).join(', ')}.`,
      reason: 'Без неё следующий навык будет даваться тяжело.',
    });
  }
  for (const w of weak) {
    steps.push({
      kind: 'practice',
      text: `Короткая практика: ${w.skill}.`,
      reason: `Освоение ${w.mastery}% — навык ещё не устойчив.`,
    });
  }
  if (!steps.length) {
    steps.push({
      kind: 'diagnostic',
      text: 'Данных мало: проведите короткую диагностику или отметьте попытки.',
      reason: 'Профиль навыков пока пуст.',
    });
  }
  return { studentId, steps };
}

export function intellectOverview() {
  const db = getDb();
  const tid = teacherId();
  const skills = db.prepare('SELECT COUNT(*) AS c FROM skills WHERE teacher_id = ?').get(tid).c;
  const topics = db.prepare('SELECT COUNT(*) AS c FROM topics WHERE teacher_id = ?').get(tid).c;
  const edges = db.prepare('SELECT COUNT(*) AS c FROM skill_edges WHERE teacher_id = ?').get(tid).c;
  const links = db.prepare('SELECT COUNT(*) AS c FROM material_links WHERE teacher_id = ?').get(tid).c;
  const states = db.prepare('SELECT COUNT(*) AS c FROM student_skill_state').get().c;
  const attempts = db.prepare('SELECT COUNT(*) AS c FROM practice_attempts').get().c;
  const plans = db.prepare('SELECT COUNT(*) AS c FROM lesson_plans WHERE teacher_id = ?').get(tid).c;
  const due = db.prepare('SELECT COUNT(*) AS c FROM student_skill_state WHERE due_at IS NOT NULL AND due_at <= ?').get(now()).c;
  const untested = db.prepare('SELECT COUNT(*) AS c FROM skills WHERE teacher_id = ? AND id NOT IN (SELECT skill_id FROM student_skill_state)').get(tid).c;
  return {
    skills,
    topics,
    skillEdges: edges,
    materialLinks: links,
    trackedSkills: states,
    attempts,
    plans,
    dueStates: due,
    skillsWithoutData: untested,
  };
}

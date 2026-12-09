import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getDb } from './db.js';
import { id, now, badRequest } from './util.js';
import { teacherId } from './repo.js';
import { planDoc } from './base.js';

// Каркас тем 4–11 по русскому языку. Это только названия тем и привязка к умениям:
// объяснения и упражнения сюда не входят и берутся лишь из проверенных фрагментов («Методика»).

const FILE = resolve(process.cwd(), 'content', 'curriculum-ru.json');

function readFrame() {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return { note: 'Тематическое планирование будет передано отдельным проверенным пакетом.', items: [] }; }
}

export function curriculumPreview() {
  const frame = readFrame();
  const byGrade = {};
  for (const it of frame.items) byGrade[it.grade] = (byGrade[it.grade] ?? 0) + 1;
  const have = new Set(getDb().prepare(`SELECT name || '|' || grade_min AS k FROM topics WHERE teacher_id = ?`).all(teacherId()).map((r) => r.k));
  const missing = frame.items.filter((it) => !have.has(`${it.topic}|${it.grade}`)).length;
  return { note: frame.note, total: frame.items.length, byGrade, missing };
}

export function loadCurriculum() {
  const frame = readFrame();
  const db = getDb();
  const tid = teacherId();
  let topics = 0; let skills = 0; let links = 0;
  db.exec('BEGIN');
  try {
    for (const it of frame.items) {
      let topic = db.prepare('SELECT id FROM topics WHERE teacher_id = ? AND name = ? AND grade_min = ?').get(tid, it.topic, it.grade);
      if (!topic) {
        const topicId = id('tpc');
        db.prepare('INSERT INTO topics (id, teacher_id, name, area, grade_min, grade_max, parent_id, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)')
          .run(topicId, tid, it.topic, it.section, it.grade, it.grade, now());
        topic = { id: topicId }; topics += 1;
      }
      for (const sk of it.skills) {
        let skill = db.prepare('SELECT id FROM skills WHERE teacher_id = ? AND name = ?').get(tid, sk.name);
        if (!skill) {
          const skillId = id('skl');
          db.prepare('INSERT INTO skills (id, teacher_id, name, area, created_at) VALUES (?, ?, ?, ?, ?)').run(skillId, tid, sk.name, sk.area, now());
          skill = { id: skillId }; skills += 1;
        }
        const has = db.prepare('SELECT id FROM topic_skills WHERE topic_id = ? AND skill_id = ?').get(topic.id, skill.id);
        if (!has) {
          db.prepare('INSERT INTO topic_skills (id, teacher_id, topic_id, skill_id, weight, created_at) VALUES (?, ?, ?, ?, 1, ?)')
            .run(id('tps'), tid, topic.id, skill.id, now());
          links += 1;
        }
      }
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* исходная ошибка важнее */ } throw e; }
  return { ok: true, topicsAdded: topics, skillsAdded: skills, linksAdded: links };
}

// Открыть ученикам темы класса из тематического плана (content/curriculum/grade-NN.json).
// Повторный вызов ничего не дублирует. Часов и дат нет: порядок и темп остаются за преподавателем.
export function openGradeTopics(grade) {
  const g = Number(grade);
  const doc = planDoc(g);
  if (!doc || !Array.isArray(doc.topics) || !doc.topics.length) throw badRequest('Для этого класса нет тематического плана');
  const db = getDb(); const tid = teacherId();
  let added = 0;
  db.exec('BEGIN');
  try {
    for (const t of doc.topics) {
      const name = String(t.title || '').trim();
      if (!name) continue;
      const has = db.prepare('SELECT id FROM topics WHERE teacher_id = ? AND name = ? AND grade_min = ?').get(tid, name, g);
      if (has) continue;
      db.prepare('INSERT INTO topics (id, teacher_id, name, area, grade_min, grade_max, parent_id, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)')
        .run(id('tpc'), tid, name, `Тематический план, ${g} класс`, g, g, now());
      added += 1;
    }
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* важнее исходная ошибка */ } throw e; }
  const total = db.prepare('SELECT COUNT(*) AS c FROM topics WHERE teacher_id = ? AND grade_min <= ? AND grade_max >= ?').get(tid, g, g).c;
  return { ok: true, added, total };
}

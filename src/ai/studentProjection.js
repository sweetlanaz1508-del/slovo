// Ученическая проекция строится по allow-list и никогда не копирует teacher-only структуры.
const OUTCOME_LABEL = { correct: 'верно', incorrect: 'есть ошибка', partial: 'ответ на проверке у преподавателя', pending_review: 'ответ на проверке у преподавателя', skipped: 'ответ не получен' };
export const STUDENT_ALLOW = ['taskRef', 'outcomeLabel', 'message'];
const TEACHER_ONLY_KEYS = /^(hypotheses?|probes?|recommendations?|evidencerefs|confidence\w*|alternatives|limitations|privatenote|teachernote|notes?|skillref|skillstate|studentref|facts|independencelevel|whatwoulddisconfirm)$/i;
const EVALUATIVE = /(диагноз|гипотез|не понима|невнимательн|ленив|спешк|угадыва|слабый ученик|способност)/i;

export function filterFeedback(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'empty' };
  if (EVALUATIVE.test(text)) return { ok: false, reason: 'evaluative_or_internal_language' };
  return { ok: true, text: text.trim() };
}

export function projectForStudent(observations, { teacherApprovedFeedback = {} } = {}) {
  const items = []; const omittedFeedback = [];
  for (const o of observations) {
    const item = { taskRef: o.taskRef, outcomeLabel: OUTCOME_LABEL[o.outcome] ?? 'ответ на проверке у преподавателя' };
    const fb = teacherApprovedFeedback[o.taskRef];
    if (fb !== undefined) {
      const f = filterFeedback(fb);
      if (f.ok) item.message = f.text; else omittedFeedback.push({ taskRef: o.taskRef, reason: f.reason });
    }
    items.push(item);
  }
  const projection = { projection: 'student', schemaVersion: '1.0', items };
  assertStudentSafe(projection);
  return { projection, omittedFeedback };
}

export function assertStudentSafe(obj) {
  (function walk(v, p) {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, c] of Object.entries(v)) {
      if (TEACHER_ONLY_KEYS.test(k)) throw new Error(`teacher-only поле в ученической структуре: ${p}.${k}`);
      walk(c, `${p}.${k}`);
    }
  })(obj, '$');
  return true;
}

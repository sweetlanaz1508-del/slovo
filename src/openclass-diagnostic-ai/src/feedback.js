import { collectSecrets, leakReasons } from './secrets.js';
import { ValidationError } from './errors.js';

// Обратная связь ученику. Публикуется только если преподаватель разрешил (publish: true).
// Строки строятся из шаблонов; единственные «чужие» фрагменты — тексты преподавателя (название навыка, studentHint).
// Они проверяются на ярлыки и раскрытие правильных ответов/критериев ВСЕХ известных заданий (src/secrets.js).
// Это консервативный фильтр, а не гарантия (см. docs/LIMITATIONS.md). Тексты преподавателя ОБЯЗАТЕЛЬНО просматривает человек.
export const screenTeacherText = (raw, secrets, opts) => leakReasons(raw, secrets, opts);

export function buildStudentFeedback({ analysis, sessionResult, catalog, work, bank = [], publish = false } = {}) {
  if (publish !== true) return { published: false, reason: 'Публикация не разрешена преподавателем.', lines: [] };
  if (!work || !Array.isArray(work.tasks)) {
    throw new ValidationError('Для публикации обратной связи нужна работа (work): без неё нельзя проверить раскрытие ответов', [{ path: 'work', code: 'required', message: 'work обязателен при publish: true' }]);
  }
  const secrets = collectSecrets([...(Array.isArray(bank) ? bank : []), ...work.tasks]);
  const dropped = [];
  const name = new Map((catalog?.skills ?? []).map((s) => [s.id, s.name]));
  const safeName = (id) => {
    const nm = name.get(id) ?? id;
    const r = leakReasons(nm, secrets, { numbers: false, rubrics: false });
    if (r.length) { dropped.push({ part: 'skillName', reasons: r }); return 'один из навыков'; }
    return nm;
  };
  const hints = new Map();
  for (const m of [...(catalog?.misconceptions ?? []), ...(Array.isArray(work.misconceptions) ? work.misconceptions : [])]) if (typeof m.studentHint === 'string' && m.studentHint.trim()) hints.set(m.id, m.studentHint.trim());

  // Хорошо — только статус «освоено» (а не просто высокий уровень): иначе ученик услышит «хорошо» при подтверждённом затруднении.
  const good = [], few = [], practice = [];
  for (const id of [...new Set(sessionResult.results.map((r) => r.skillId))]) {
    const sk = analysis.skills[id];
    if (!sk || sk.status === 'insufficient_data' || sk.status === 'not_checked') few.push(safeName(id));
    else if (sk.status === 'mastered') good.push(safeName(id));
    else practice.push({ label: safeName(id), sk });
  }
  const lines = [`Ты выполнил(а) ${sessionResult.summary.answered} из ${sessionResult.summary.tasks} заданий. Спасибо за работу!`];
  if (good.length) lines.push(`Хорошо получается: ${good.join('; ')}.`);
  for (const { label, sk } of practice) {
    lines.push(`Стоит ещё потренировать: ${label}.`);
    for (const m of sk.misconceptions.filter((x) => x.confirmed)) {
      const h = hints.get(m.misconceptionId);
      if (!h) continue;
      const r = leakReasons(h, secrets);
      if (r.length) dropped.push({ part: 'hint', reasons: r }); else lines.push(`Подсказка: ${h}`);
    }
  }
  if (few.length) lines.push(`По темам «${few.join('», «')}» заданий пока мало, поэтому выводов мы не делаем — это нормально.`);
  if (sessionResult.summary.pendingTeacherReview) lines.push('Некоторые развёрнутые ответы преподаватель посмотрит сам и расскажет, что получилось.');
  return { published: true, lines, safetyDroppedParts: dropped.length, safetyReport: dropped };
}

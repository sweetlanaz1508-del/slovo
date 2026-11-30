// Уровень B (необязательный). Ядро (уровень A) никогда от него не зависит.
// Провайдер — любая функция (локальная модель, API и т.д.): async ({task, answer, result}) => [{ text, confidence }].
// Правила: вывод провайдера ТОЛЬКО гипотезы; оценки/статусы не меняются; при ошибке провайдера — базовая диагностика как есть.

export async function annotateWithHypotheses(sessionResult, work, provider, { allowExternal = false, providerIsExternal = false } = {}) {
  if (typeof provider !== 'function') return { sessionResult, hypotheses: [], aiStatus: 'disabled' };
  if (providerIsExternal && !allowExternal) return { sessionResult, hypotheses: [], aiStatus: 'blocked_external_provider' };
  const tasks = new Map(work.tasks.map((t) => [t.id, t]));
  const hypotheses = [];
  let failed = 0;
  for (const r of sessionResult.results) {
    if (!r.answered || !r.valid || r.correct) continue;
    try {
      // Провайдер получает КОПИИ (он не может изменить работу/результат). Задание содержит ключ ответа: поэтому внешний провайдер блокируется.
      const out = await provider({ task: structuredClone(tasks.get(r.taskId)), answer: structuredClone(r.answerRecord), result: structuredClone(r) });
      for (const h of Array.isArray(out) ? out : []) {
        if (typeof h?.text !== 'string' || !h.text.trim()) continue;
        hypotheses.push({
          taskId: r.taskId, kind: 'hypothesis', source: 'ai', text: h.text.slice(0, 500),
          confidence: typeof h.confidence === 'number' ? Math.min(1, Math.max(0, h.confidence)) : null,
          changesScores: false, requiresTeacherReview: true
        });
      }
    } catch { failed++; }
  }
  // sessionResult возвращается без изменений (тот же объект): ИИ-слой не может менять оценки.
  return { sessionResult, hypotheses, aiStatus: failed ? `partial_failure(${failed})` : 'ok' };
}

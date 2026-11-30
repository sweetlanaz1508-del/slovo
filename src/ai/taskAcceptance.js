// Автоматическая приёмка сгенерированного задания: неоднозначный ответ или неверный ключ => отклонение.
const norm = (s) => String(s).trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');

export function validateGeneratedTask(task, { verifier } = {}) {
  const issues = [];
  if (!task || typeof task !== 'object') return { accepted: false, issues: ['NOT_AN_OBJECT'] };
  if (!task.prompt) issues.push('NO_PROMPT');
  if (task.type === 'choice') {
    const opts = task.options || [];
    if (opts.length < 2) issues.push('TOO_FEW_OPTIONS');
    const texts = opts.map((o) => norm(o.text));
    if (new Set(texts).size !== texts.length) issues.push('DUPLICATE_OPTIONS');
    const keys = task.keyIds || [];
    if (keys.length !== 1) issues.push('KEY_COUNT_NOT_ONE');
    if (keys.some((k) => !opts.some((o) => o.id === k))) issues.push('KEY_NOT_IN_OPTIONS');
    if (typeof verifier === 'function') {
      const correct = opts.filter((o) => verifier(o));
      if (correct.length !== 1) issues.push('AMBIGUOUS_ANSWER');
      else if (keys.length === 1 && correct[0].id !== keys[0]) issues.push('KEY_CONTRADICTS_VERIFIER');
    } else issues.push('NO_INDEPENDENT_VERIFIER');
  } else if (task.type === 'short_text') {
    const a = (task.acceptedAnswers || []).map(norm);
    if (!a.length) issues.push('NO_ACCEPTED_ANSWERS');
    if (typeof verifier === 'function') { if (!a.every((x) => verifier({ text: x }))) issues.push('KEY_CONTRADICTS_VERIFIER'); }
    else issues.push('NO_INDEPENDENT_VERIFIER');
  } else issues.push('UNSUPPORTED_TASK_TYPE');
  return { accepted: issues.length === 0, issues };
}

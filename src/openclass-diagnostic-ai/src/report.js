import { MASTERY_LABELS_RU } from './constants.js';
import { ACTION_RU } from './recommendations.js';

// Данные учеников и преподавателя — недоверенный текст: экранируем для Markdown-таблиц/списков.
const e = (x) => String(x ?? '').replace(/[\\|`<>\[\]\n\r]/g, (ch) => ({ '\\': '\\\\', '|': '\\|', '`': '\\`', '<': '&lt;', '>': '&gt;', '[': '\\[', ']': '\\]', '\n': ' ', '\r': ' ' }[ch]));

// Структурированный отчёт преподавателя (п. 9 ТЗ). Содержит правильные ответы и критерии — ТОЛЬКО для преподавателя.
export function buildTeacherReport({ work, sessionResult, analysis, comparison, recommendations, history, catalog, bank = [], aiHypotheses = [] }) {
  const name = new Map((catalog?.skills ?? []).map((s) => [s.id, s.name]));
  const topicName = new Map((catalog?.topics ?? []).map((t) => [t.id, t.name]));
  // Задания прошлых сессий ищем в банке: выводы могут опираться на ответы из других работ.
  const taskById = new Map([...bank, ...work.tasks].map((t) => [t.id, t]));
  const skills = Object.values(analysis.skills);
  const inSession = new Set(sessionResult.results.map((r) => r.skillId));

  const expected = (t) => t?.accepted ?? t?.correct ?? t?.correctOrder ?? (t?.criteria ? t.criteria.map((c) => c.label) : null);
  const traced = (sessionId, taskId) => {
    const r = sessionId === sessionResult.sessionId ? sessionResult.results.find((x) => x.taskId === taskId) : null;
    const t = taskById.get(taskId);
    return { sessionId, taskId, prompt: t?.prompt ?? null, studentAnswer: r?.answerRecord ?? null, expected: expected(t) ?? 'задание не найдено в банке', score: r?.score ?? null };
  };

  const confirmed = [], suspected = [], recurring = [];
  for (const sk of skills) {
    for (const m of sk.misconceptions) {
      const entry = { skillId: sk.skillId, skillName: name.get(sk.skillId) ?? sk.skillId, misconceptionId: m.misconceptionId, kind: m.kind, status: m.status, distinctTasks: m.distinctTasks, evidence: m.evidence.map((e) => ({ ...traced(e.sessionId, e.taskId), studentAnswer: e.answer })) };
      if (m.confirmed) { confirmed.push(entry); recurring.push(entry); }
      else suspected.push({ ...entry, note: 'Единичное наблюдение: недостаточно данных, чтобы считать это устойчивым заблуждением.' });
    }
    for (const h of sk.hypotheses) suspected.push({ skillId: sk.skillId, skillName: name.get(sk.skillId) ?? sk.skillId, hypothesis: true, type: h.type, note: h.note, evidence: [traced(h.sessionId, h.taskId)] });
    if (sk.status === 'insufficient_data') suspected.push({ skillId: sk.skillId, skillName: name.get(sk.skillId) ?? sk.skillId, hypothesis: false, type: 'insufficient_data', note: sk.statusReason, evidence: [] });
  }

  const strengths = skills.filter((s) => s.status === 'mastered' && s.evidenceCount >= 1)
    .map((s) => ({ skillId: s.skillId, skillName: name.get(s.skillId) ?? s.skillId, level: s.level, evidenceCount: s.evidenceCount }));

  return {
    reportVersion: 1,
    audience: 'teacher',
    methodology: analysis.methodology,
    generatedAt: analysis.asOf,
    work: { id: work.id, title: work.title },
    student: { id: sessionResult.studentId },
    session: { id: sessionResult.sessionId, submittedAt: sessionResult.submittedAt },
    overall: {
      ...sessionResult.summary,
      note: 'Единого процента нет намеренно: смотрите разрезы по сложности, типам заданий и навыкам. Ответы «ждут проверки» не входят в уровни навыков.'
    },
    topics: Object.values(analysis.topics).map((t) => ({ ...t, topicName: topicName.get(t.topicId) ?? t.topicId })),
    skills: skills.filter((s) => inSession.has(s.skillId) || s.attempts > 0).map((s) => ({
      skillId: s.skillId, skillName: name.get(s.skillId) ?? s.skillId, status: s.status, statusLabel: MASTERY_LABELS_RU[s.status],
      statusReason: s.statusReason, level: s.level, confidence: s.confidence, confidenceLabel: s.confidenceLabel,
      evidenceCount: s.evidenceCount, correct: s.correct, incorrect: s.incorrect, omitted: s.omitted, invalid: s.invalid, pendingReview: s.pendingReview,
      lastCheckedAt: s.lastCheckedAt, taskIds: s.taskIds
    })),
    strengths,
    contradictions: skills.flatMap((s) => s.contradictions.map((c) => ({ skillId: s.skillId, ...c }))),
    confirmedDifficulties: confirmed,
    suspectedDifficulties: suspected,
    recurringErrors: recurring,
    pendingTeacherReview: sessionResult.results.filter((r) => r.provisional && r.answered && r.valid).map((r) => ({ taskId: r.taskId, preliminaryScore: r.score, criteriaMet: r.criteriaMet, criteriaMissed: r.criteriaMissed, studentAnswer: r.answerRecord })),
    comparison,
    history,
    recommendations,
    aiHypotheses: aiHypotheses.map((h) => ({ ...h, label: 'ГИПОТЕЗА ИИ — не факт' })),
    evidenceTasks: sessionResult.results.map((r) => ({ taskId: r.taskId, skillId: r.skillId, type: r.type, difficulty: r.difficulty, answered: r.answered, valid: r.valid, correct: r.correct, provisional: r.provisional, score: r.score }))
  };
}

const pct = (x) => (x === null || x === undefined ? '—' : `${Math.floor(x * 100 + 1e-9)}%`);   // вниз: 84.6% не показываем как 85%

export function renderTeacherReportMarkdown(r) {
  const L = [];
  L.push(`# Отчёт диагностики: ${e(r.work.title)}`);
  L.push(`> **Предварительные пороги.** ${e(r.methodology?.note)} Выводы — для проверки и решения преподавателя.`, '');
  L.push(`Ученик: \`${e(r.student.id)}\` · сессия \`${e(r.session.id)}\` · ${e(r.session.submittedAt)} · отчёт на ${r.generatedAt}`, '');
  L.push('## 1. Общий результат');
  const o = r.overall;
  L.push(`- Заданий: ${o.tasks}; с ответом: ${o.answered}; без ответа: ${o.unanswered}; неверный формат: ${o.invalid}`);
  L.push(`- Полностью верно (подтверждено): ${o.correct}; ждут проверки преподавателем: ${o.pendingTeacherReview}; сумма баллов: ${o.scoreSum}`);
  L.push(`- По сложности: ${Object.entries(o.byDifficulty).map(([k, v]) => `${k}: ${v.correct}/${v.tasks}`).join(', ')}`);
  L.push(`- ${o.note}`, '');
  L.push('## 2. Уровень освоения навыков');
  L.push('| Навык | Статус | Уровень | Уверенность | Проверяемых ответов | Ждут проверки |', '|---|---|---|---|---|---|');
  for (const s of r.skills) L.push(`| ${e(s.skillName)} | ${s.statusLabel}${s.statusReason ? ` (${e(s.statusReason)})` : ''} | ${pct(s.level)} | ${s.confidenceLabel} | ${s.evidenceCount} | ${s.pendingReview} |`);
  L.push('', '### Темы');
  for (const t of r.topics) L.push(`- ${e(t.topicName)}: уровень ${pct(t.level)}, охват навыков ${t.coverage}${t.note ? ` — ${t.note}` : ''}`);
  L.push('', '## 3. Сильные стороны');
  L.push(r.strengths.length ? r.strengths.map((s) => `- ${e(s.skillName)}: ${pct(s.level)} (${s.evidenceCount} заданий)`).join('\n') : '- Подтверждённых сильных сторон пока нет (недостаточно данных).');
  L.push('', '## 4. Подтверждённые затруднения (≥ порога повторяемости)');
  L.push(r.confirmedDifficulties.length ? r.confirmedDifficulties.map(fmtDifficulty).join('\n') : '- Нет.');
  L.push('', '## 5. Предполагаемые затруднения и гипотезы (данных недостаточно)');
  L.push(r.suspectedDifficulties.length ? r.suspectedDifficulties.map((d) => `- **${e(d.skillName)}** — ${e(d.type ?? d.misconceptionId)}${d.hypothesis ? ' [гипотеза]' : ''}: ${e(d.note)}`).join('\n') : '- Нет.');
  if (r.aiHypotheses.length) L.push('', '### Гипотезы ИИ-слоя', ...r.aiHypotheses.map((h) => `- [${e(h.taskId)}] ${h.label}: ${e(h.text)}`));
  L.push('', '## 6. Повторяющиеся ошибки');
  L.push(r.recurringErrors.length ? r.recurringErrors.map((d) => `- ${e(d.skillName)}: «${e(d.misconceptionId)}» — в ${d.distinctTasks} разных заданиях`).join('\n') : '- Нет.');
  L.push('', '## 7. Сравнение с предыдущей диагностикой');
  if (!r.comparison?.available) L.push(`- ${r.comparison?.reason ?? 'Нет данных.'}`);
  else for (const [id, c] of Object.entries(r.comparison.skills)) L.push(`- ${e(id)}: ${pct(c.previous?.level)} → ${pct(c.current.level)} (${c.trend})${c.recheckSuggested ? ' ⚠ рекомендуется повторная проверка' : ''}`);
  if (r.contradictions?.length) { L.push('', '### Противоречивые повторные данные'); for (const c of r.contradictions) L.push(`- ${e(c.skillId)} / ${e(c.taskId)}: ${e(c.note)}`); }
  L.push('', '## 8. Рекомендации (требуют решения преподавателя)');
  L.push(r.recommendations.length ? r.recommendations.map((x) => `- **${e(x.skillName)}**: ${ACTION_RU[x.action]}. Основание: ${e(x.rationale)} Задания: ${e(x.suggestedTaskIds.join(', ')) || 'нет в банке'}${x.note ? ` (${e(x.note)})` : ''} _[предварительно, требует решения преподавателя]_`).join('\n') : '- Нет.');
  if (r.pendingTeacherReview.length) {
    L.push('', '## 9. Ответы, ожидающие проверки преподавателем');
    for (const p of r.pendingTeacherReview) L.push(`- ${e(p.taskId)}: предварительно ${pct(p.preliminaryScore)}; найдено: ${e(p.criteriaMet.join(', ')) || '—'}; не найдено: ${e(p.criteriaMissed.join(', ')) || '—'}`);
  }
  L.push('', '## 10. Задания, на которых основаны выводы');
  L.push('| Задание | Навык | Тип | Сложн. | Ответ | Верно | Баллы |', '|---|---|---|---|---|---|---|');
  for (const t of r.evidenceTasks) L.push(`| ${e(t.taskId)} | ${e(t.skillId)} | ${t.type} | ${t.difficulty} | ${t.answered ? (t.valid ? 'да' : 'формат!') : 'нет'} | ${t.provisional ? 'на проверке' : t.correct ? 'да' : 'нет'} | ${t.score} |`);
  return L.join('\n') + '\n';
}

const esc = e;
function fmtDifficulty(d) {
  const evs = d.evidence.map((ev) => `    - ${esc(ev.taskId)}: ответ ученика ${esc(JSON.stringify(ev.studentAnswer))}; ожидалось ${esc(JSON.stringify(ev.expected))}`).join('\n');
  return `- **${e(d.skillName)}**: «${e(d.misconceptionId)}» (${d.kind}, ${d.status}, заданий: ${d.distinctTasks})\n${evs}`;
}

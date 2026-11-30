import { resolveConfig } from './config.js';
import { assignedTaskIds } from './knowledge.js';
import { validateBank, validateStudentModel } from './validation.js';
import { ValidationError } from './errors.js';

// action → какие purpose заданий предпочтительны
const ACTION_PURPOSE = {
  collect_more_data: ['basic', 'application'],
  repeat_rule: ['basic'],
  easier_task: ['basic'],
  application_task: ['application'],
  discrimination_task: ['discrimination'],
  explain_in_own_words: ['explanation'],
  transfer_check: ['transfer', 'application'],
  recheck: ['basic', 'application'],
  teacher_review: []
};

const ACTION_RU = {
  collect_more_data: 'Собрать больше данных по навыку',
  repeat_rule: 'Повторить правило',
  easier_task: 'Дать более простое задание',
  application_task: 'Дать задание на применение',
  discrimination_task: 'Дать задание на различение похожих понятий',
  explain_in_own_words: 'Попросить объяснить своими словами',
  transfer_check: 'Проверить перенос навыка в новую ситуацию',
  recheck: 'Повторная проверка / возврат к теме',
  teacher_review: 'Преподавателю: проверить ответы, ожидающие оценки'
};

const KIND_TO_ACTION = {
  concept_confusion: 'discrimination_task',
  rule_misapplied: 'application_task',
  rule_not_understood: 'repeat_rule',
  term_unknown: 'repeat_rule',
  systematic_misconception: 'repeat_rule'
};

export function recommendNext(model, analysis, bank, { catalog, config = {}, comparison } = {}) {
  const cfg = resolveConfig(config);
  const mv = validateStudentModel(model);
  if (!mv.valid) throw new ValidationError('Некорректная модель ученика', mv.errors);
  const bv = validateBank(bank);
  if (!bv.valid) throw new ValidationError('Некорректный банк заданий', bv.errors);
  const assigned = assignedTaskIds(model);
  const unused = bank.filter((t) => !assigned.has(t.id));
  const skillName = new Map((catalog?.skills ?? []).map((s) => [s.id, s.name]));
  const recs = [];

  for (const sk of Object.values(analysis.skills)) {
    const items = [];
    const evidenceRefs = (arr) => arr.map((e) => ({ sessionId: e.sessionId, taskId: e.taskId }));
    const push = (action, rationale, evidence, difficultyHint) => items.push({ action, rationale, evidence, difficultyHint });

    if (sk.status === 'not_checked') {
      push('collect_more_data', 'Навык ещё не проверялся.', [], 'any');
    } else if (sk.status === 'insufficient_data') {
      push('collect_more_data', `Данных мало (${sk.evidenceCount} из ${cfg.minTasksForLevel} проверяемых ответов); выводы о навыке преждевременны.`, sk.taskIds.map((taskId) => ({ taskId })), 'any');
    } else {
      for (const m of sk.misconceptions.filter((x) => x.confirmed)) {
        const action = KIND_TO_ACTION[m.kind] ?? 'repeat_rule';
        push(action, `Подтверждённое повторяющееся затруднение «${m.misconceptionId}» (в ${m.distinctTasks} разных заданиях).`, evidenceRefs(m.evidence), 'easy');
      }
      if (sk.status === 'forming') push('easier_task', `Уровень ${sk.level} ниже порога; навык формируется.`, sk.taskIds.map((taskId) => ({ taskId })), 'easy');
      if (sk.status === 'partial' && !items.length) push('application_task', `Освоено частично (уровень ${sk.level}).`, sk.taskIds.map((taskId) => ({ taskId })), 'same');
      if (sk.status === 'mastered') push('transfer_check', `Уровень ${sk.level} по ${sk.evidenceCount} заданиям; можно проверить перенос на новый материал.`, sk.taskIds.map((taskId) => ({ taskId })), 'harder');
      if (sk.status === 'needs_recheck') push('recheck', sk.statusReason ?? 'Нужна повторная проверка.', sk.taskIds.map((taskId) => ({ taskId })), 'same');
    }
    if (comparison?.skills?.[sk.skillId]?.recheckSuggested) push('recheck', `Уровень заметно снизился по сравнению с прошлой диагностикой (${comparison.skills[sk.skillId].delta}).`, sk.taskIds.map((taskId) => ({ taskId })), 'same');
    if (sk.pendingReview > 0) push('teacher_review', `${sk.pendingReview} ответ(ов) ждут проверки преподавателем; до проверки они не влияют на уровень навыка.`, [], 'any');

    const seen = new Set();
    // Ограничение числа рекомендаций не должно «съедать» напоминание о проверке преподавателем.
    const review = items.filter((it) => it.action === 'teacher_review').slice(0, 1);
    const uniq = [...items.filter((it) => it.action !== 'teacher_review' && (seen.has(it.action) ? false : (seen.add(it.action), true))).slice(0, cfg.maxRecommendationsPerSkill), ...review];
    for (const it of uniq) {
      const prefs = ACTION_PURPOSE[it.action];
      const cands = unused.filter((t) => t.skillId === sk.skillId)
        .map((t) => ({ t, p: prefs.includes(t.purpose) ? 0 : 1, d: difficultyDistance(t.difficulty, it.difficultyHint) }))
        .sort((a, b) => a.p - b.p || a.d - b.d || a.t.id.localeCompare(b.t.id));
      const suggested = it.action === 'teacher_review' ? [] : cands.slice(0, 2).map((c) => c.t.id);
      recs.push({
        teacherId: model.teacherId, skillId: sk.skillId, skillName: skillName.get(sk.skillId) ?? sk.skillId,
        action: it.action, actionLabel: ACTION_RU[it.action], rationale: it.rationale, evidence: it.evidence,
        suggestedTaskIds: suggested,
        note: suggested.length || it.action === 'teacher_review' ? null : 'В банке нет неиспользованных заданий по этому навыку — преподавателю нужно добавить новые (выполненные не предлагаются повторно).',
        status: 'proposed', requiresTeacherApproval: true, preliminary: true
      });
    }
  }
  return recs;
}

function difficultyDistance(d, hint) {
  if (hint === 'easy') return d - 1;
  if (hint === 'harder') return 3 - d;
  if (hint === 'same') return Math.abs(d - 2);
  return 0;
}
export { ACTION_RU };

// Решение преподавателя по рекомендации. Чистая функция: возвращает новую рекомендацию.
// Владелец берётся из самой рекомендации (rec.teacherId, проставлен из модели ученика), а не из аргументов вызывающего:
// только reviewerId === rec.teacherId может утвердить/изменить/отклонить.
// ВАЖНО: модуль не подписывает решения. Подлинность reviewerId (аутентификацию) обеспечивает платформа.
export function decideRecommendation(rec, { decision, reviewerId, decidedAt, edit, note } = {}) {
  if (!rec || typeof rec !== 'object' || typeof rec.teacherId !== 'string') throw new ValidationError('Некорректная рекомендация (нет teacherId)', [{ path: 'recommendation', code: 'bad_type', message: 'рекомендация должна быть получена из recommendNext' }]);
  if (!['approved', 'rejected', 'edited'].includes(decision)) throw new ValidationError('decision: approved | rejected | edited', [{ path: 'decision', code: 'bad_value', message: String(decision) }]);
  if (!reviewerId || reviewerId !== rec.teacherId) throw new ValidationError('Решение может принять только преподаватель-владелец', [{ path: 'reviewerId', code: 'forbidden', message: 'reviewerId должен совпадать с владельцем рекомендации' }]);
  const next = { ...rec, ...(decision === 'edited' && edit ? { suggestedTaskIds: Array.isArray(edit.suggestedTaskIds) ? [...edit.suggestedTaskIds] : rec.suggestedTaskIds, action: edit.action ?? rec.action } : {}) };
  next.status = decision === 'edited' ? 'approved' : decision;
  next.decision = { decision, reviewerId, decidedAt: decidedAt ?? null, note: note ?? null };
  return next;
}

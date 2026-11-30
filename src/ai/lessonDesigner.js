// Lesson Designer: детерминированный конструктор черновика индивидуального занятия.
// Содержимое заданий и нормативные утверждения НЕ придумываются: поле contentSource указывает, откуда его нужно взять.
import { LESSON_CONTRACT } from './contracts.js';
import { analyzeDetailed } from './analyzer.js';
import { filterMaterials } from './privacy.js';
import { sha256, toIso } from './util.js';

export const DESIGNER_COMPONENT = Object.freeze({ name: 'slovo-lesson-designer', version: '0.1.0' });
const SRC = 'teacher_or_approved_methodology';

// Каждый шаблон — разная педагогическая логика, а не смена числа/имени.
const PATTERNS = {
  diagnose_first: [
    ['diagnostic_probe', 'Короткая диагностика', 25, 'low', 'Снять неопределённость: ошибка единичная, затруднение или недопонятая формулировка.', 'Одно-два задания на целевое умение в знакомом формате + просьба пересказать задание и объяснить ход.'],
    ['teacher_explanation', 'Объяснение по результату диагностики', 20, 'high', 'Дать объяснение под выявленную причину (если подтвердилась).', 'Краткое объяснение выбранным способом; если затруднения нет — перейти сразу к переносу (см. альтернативный ход).'],
    ['guided_practice', 'Практика с опорой', 20, 'medium', 'Закрепить умение с опорой на образец.', 'Задания с образцом, опора снимается по ходу.'],
    ['independent_application', 'Самостоятельное применение', 20, 'none', 'Проверить самостоятельное выполнение без подсказок.', 'Новое задание целевого умения без подсказок.'],
    ['understanding_check', 'Проверка понимания', 10, 'none', 'Убедиться, что ученик может объяснить ход решения.', 'Ученик объясняет решение своими словами.'],
    ['reflection', 'Рефлексия', 5, 'none', 'Зафиксировать, что получилось и что остаётся неясным.', 'Короткий разговор; запись итога делает преподаватель.'],
  ],
  reteach_scaffolded: [
    ['teacher_explanation', 'Иной способ объяснения', 25, 'high', 'Прежнее объяснение не привело к самостоятельному результату — сменить представление.', 'Объяснить другим способом (схема, пример-контрпример, пошаговый алгоритм).'],
    ['guided_practice', 'Пошаговая практика с опорой', 30, 'high', 'Ввести умение через сопровождаемое выполнение.', 'Задания с пошаговой опорой, ученик называет каждый шаг.'],
    ['faded_practice', 'Постепенное снятие опоры', 15, 'medium', 'Перейти от опоры к самостоятельности.', 'Те же задания: опора убирается шаг за шагом.'],
    ['independent_application', 'Самостоятельное применение', 15, 'none', 'Проверить результат без опоры.', 'Одно-два новых задания без опоры.'],
    ['understanding_check', 'Проверка понимания', 10, 'none', 'Проверить объяснение хода решения.', 'Ученик объясняет решение.'],
    ['reflection', 'Рефлексия', 5, 'none', 'Назвать, какая опора помогла.', 'Короткая рефлексия.'],
  ],
  fade_support: [
    ['warmup_recall', 'Разминка: вспомнить способ', 10, 'medium', 'Актуализировать способ, который ученик применял с помощью.', 'Ученик вспоминает прежний пример и свои шаги.'],
    ['faded_practice', 'Лестница снятия подсказок', 30, 'medium', 'Отделить помощь от самостоятельного выполнения.', 'Задания с уменьшающимся уровнем подсказки; фиксируется уровень помощи.'],
    ['independent_application', 'Самостоятельное применение', 25, 'none', 'Получить наблюдение без подсказок.', 'Новое задание без подсказок.'],
    ['transfer', 'Перенос на новый материал', 20, 'none', 'Проверить перенос.', 'Задание на новом материале.'],
    ['understanding_check', 'Проверка понимания', 10, 'none', 'Проверить объяснение.', 'Ученик объясняет решение.'],
    ['reflection', 'Рефлексия', 5, 'none', 'Сравнить с подсказкой и без.', 'Короткая рефлексия.'],
  ],
  transfer_extend: [
    ['warmup_recall', 'Короткое повторение', 10, 'low', 'Не тратить время на уже самостоятельно выполненное.', 'Одно напоминающее задание.'],
    ['transfer', 'Перенос на новый материал', 30, 'none', 'Подтвердить устойчивость результата на новом материале.', 'Задания в незнакомом формате.'],
    ['own_text_application', 'Применение в собственном тексте или объяснении', 25, 'none', 'Применить умение в продуктивной задаче.', 'Ученик создаёт или объясняет собственный пример.'],
    ['extension', 'Углубление', 15, 'low', 'Расширить применение умения.', 'Задание повышенной сложности по выбору преподавателя.'],
    ['understanding_check', 'Проверка понимания', 15, 'none', 'Проверить объяснение.', 'Ученик объясняет выбор способа.'],
    ['reflection', 'Рефлексия', 5, 'none', 'Назвать следующий шаг.', 'Короткая рефлексия.'],
  ],
};
const STATE_TO_PATTERN = {
  unconfirmed_error: 'diagnose_first', conflict: 'diagnose_first', needs_review: 'diagnose_first', unstable: 'diagnose_first',
  repeated_error: 'reteach_scaffolded', hint_dependent: 'fade_support', single_independent_success: 'transfer_extend', consistent_independent_success: 'transfer_extend',
};
const PRIORITY = ['conflict', 'repeated_error', 'unstable', 'unconfirmed_error', 'needs_review', 'hint_dependent', 'skipped_only', 'single_independent_success', 'consistent_independent_success'];

function splitMinutes(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const mins = weights.map((w) => Math.max(1, Math.round((total * w) / sum)));
  let diff = total - mins.reduce((a, b) => a + b, 0);
  let i = 0;
  while (diff !== 0 && i < 100) { const idx = diff > 0 ? i % mins.length : mins.indexOf(Math.max(...mins)); if (diff > 0) { mins[idx]++; diff--; } else if (mins[idx] > 1) { mins[idx]--; diff++; } i++; }
  return mins;
}

export function designLesson({ goal, grade = null, topic = '', durationMin, observations = [], materials = [], teacherRef, now = new Date(), version = 1, previousFingerprint = null } = {}) {
  const limitations = [];
  if (!goal?.statement) return { status: 'needs_goal', message: 'Не указана цель занятия. Уточните цель — выдумывать её система не будет.', teacherQuestions: ['Какого результата вы хотите достичь на этом занятии?'] };
  if (!Number.isInteger(durationMin) || durationMin < 15) return { status: 'needs_duration', message: 'Укажите длительность занятия (целое число минут, от 15).', teacherQuestions: ['Сколько минут длится занятие?'] };
  const skillRefs = goal.skillRefs ?? [];
  const { output: analysis, bySkill } = analyzeDetailed(observations, { now });
  const targetSkills = skillRefs.length ? skillRefs : Object.keys(bySkill);
  const withData = targetSkills.filter((s) => bySkill[s] && bySkill[s].state !== 'no_data');
  if (!withData.length) {
    return {
      status: 'needs_data',
      message: 'По целевому умению нет подтверждённых наблюдений. Сценарий не составляется на выдуманных фактах: предложена короткая диагностика.',
      probes: [{ purpose: 'Получить первые наблюдения по целевому умению.', prompt: 'Дать 1–2 коротких задания целевого умения в знакомом формате и попросить объяснить ход решения.', distinguishes: [] }],
      teacherQuestions: ['Есть ли записи прошлых занятий по этому умению, которые можно добавить?', 'Подтверждаете ли вы цель занятия или хотите её уточнить?'],
    };
  }
  const worst = PRIORITY.find((p) => withData.some((s) => bySkill[s].state === p)) ?? bySkill[withData[0]].state;
  const patternName = STATE_TO_PATTERN[worst] ?? 'diagnose_first';
  if (!STATE_TO_PATTERN[worst]) limitations.push('Данные по умению ограничены пропусками: сценарий начинается с диагностики.');
  const pattern = PATTERNS[patternName];
  const mins = splitMinutes(durationMin, pattern.map((p) => p[2]));
  const mat = filterMaterials(materials, { teacherRef });
  if (mat.unverified.length) limitations.push(`Материалы с непроверенными правами (${mat.unverified.map((m) => m.id).join(', ')}) не использованы как основа и не публикуются ученику.`);
  const matBasis = mat.basis.map((m) => ({ type: 'material', ref: m.id }));
  const obsRefs = withData.flatMap((s) => bySkill[s].refs);
  const goalBasis = { type: 'goal', ref: goal.statement };
  const stateBasis = withData.map((s) => ({ type: 'skill_state', ref: `${s}:${bySkill[s].state}` }));

  const stages = pattern.map(([kind, title, , support, purpose, activity], i) => ({
    id: `st-${i + 1}`, kind, title, minutes: mins[i], purpose, activity: topic ? `${activity} Тема: «${topic}».` : activity,
    teacherPrompts: kind === 'understanding_check' || kind === 'reflection' ? ['Что ты делал сначала, что потом, почему?'] : kind === 'diagnostic_probe' ? ['Как ты понял задание? Расскажи своими словами.'] : [],
    supportLevel: support,
    basis: [goalBasis, ...stateBasis, ...obsRefs.slice(0, 3).map((r) => ({ type: 'observation', ref: r })), ...(['guided_practice', 'faded_practice', 'transfer', 'own_text_application', 'extension'].includes(kind) ? matBasis : [])],
    contentSource: SRC,
  }));
  const measurable = Boolean(goal.successCriterion);
  if (!measurable) limitations.push('У цели нет критерия достижения: предложите критерий — иначе оценить результат занятия нельзя.');
  limitations.push('Содержание заданий и нормативные основания в сценарии не заданы: их предоставляет преподаватель или утверждённая методика (зона GPT №1).');

  const alt = patternName === 'diagnose_first'
    ? [{ when: 'Диагностика не выявила затруднения', then: 'Сократить объяснение и перейти к самостоятельному применению и переносу.' }, { when: 'Диагностика подтвердила затруднение', then: 'Увеличить время практики с опорой; решение об откате к предпосылкам принимает преподаватель.' }]
    : patternName === 'reteach_scaffolded' ? [{ when: 'Пошаговая практика не даёт самостоятельного результата', then: 'Преподаватель решает, нужно ли вернуться к предпосылкам умения.' }]
    : patternName === 'fade_support' ? [{ when: 'Без подсказок ученик не справляется', then: 'Вернуть последний уровень подсказки и зафиксировать, какой помощью достигается результат.' }]
    : [{ when: 'Перенос прошёл без затруднений', then: 'Перейти к углублению или следующей цели.' }, { when: 'Перенос не удался', then: 'Вернуться к практике с опорой; зафиксировать наблюдение как неподтверждённое освоение.' }];
  const checkpoints = stages.filter((s) => ['understanding_check', 'independent_application', 'transfer', 'diagnostic_probe'].includes(s.kind)).map((s) => ({ stageId: s.id, kind: s.kind, whatToObserve: s.purpose }));

  const lesson = {
    contract: { ...LESSON_CONTRACT }, status: 'draft', version, previousFingerprint, generatedAt: toIso(now),
    goal: { statement: goal.statement, skillRefs, successCriterion: goal.successCriterion ?? null, measurable },
    grade, topic, durationMin,
    learnerState: { pattern: patternName, bySkill: Object.fromEntries(withData.map((s) => [s, bySkill[s].state])), analysisFingerprint: analysis.inputFingerprint },
    stages, alternativePath: alt, checkpoints, limitations,
    requiresTeacherApproval: true, approval: null,
  };
  lesson.planFingerprint = sha256({ ...lesson, generatedAt: null, approval: null, status: null, version: null });
  return { status: 'draft_ready', lesson, analysis };
}

export function validateLessonPlan(lesson, { goal, durationMin } = {}) {
  const issues = [];
  if (goal && (lesson.goal?.statement !== goal.statement || JSON.stringify(lesson.goal?.skillRefs ?? []) !== JSON.stringify(goal.skillRefs ?? []))) issues.push({ code: 'GOAL_MISMATCH', message: 'Цель сценария не совпадает с целью преподавателя.' });
  const kinds = (lesson.stages || []).map((s) => s.kind);
  if (!kinds.includes('understanding_check')) issues.push({ code: 'NO_UNDERSTANDING_CHECK', message: 'Нет проверки понимания.' });
  if (!kinds.some((k) => ['independent_application', 'transfer', 'own_text_application'].includes(k))) issues.push({ code: 'NO_INDEPENDENT_TRANSFER', message: 'Нет самостоятельного применения или переноса.' });
  const total = (lesson.stages || []).reduce((a, s) => a + s.minutes, 0);
  if (durationMin !== undefined && total !== durationMin) issues.push({ code: 'TIME_MISMATCH', message: `Сумма времени этапов ${total} ≠ ${durationMin}.` });
  (lesson.stages || []).forEach((s) => { if (!s.basis?.length) issues.push({ code: 'STAGE_WITHOUT_BASIS', message: `Этап ${s.id} без основания.` }); });
  if (!lesson.goal?.measurable) issues.push({ code: 'GOAL_NOT_MEASURABLE', message: 'Цель без критерия достижения.' });
  return { ok: issues.length === 0, issues };
}

// Версионирование: утверждённый план не меняется автоматически.
export function createPlanHistory(lesson) { return { versions: [lesson], approvedVersion: null }; }
export function proposeRevision(history, newLesson) {
  const last = history.versions[history.versions.length - 1];
  const rev = { ...newLesson, status: 'draft', approval: null, version: last.version + 1, previousFingerprint: last.planFingerprint };
  return { versions: [...history.versions, rev], approvedVersion: history.approvedVersion };
}
export function approvePlan(history, version, { teacherRef, approvedAt }) {
  if (!teacherRef) throw new Error('Утверждение требует подтверждённого действия преподавателя.');
  const versions = history.versions.map((l) => (l.version === version ? { ...l, status: 'approved', approval: { teacherRef, approvedAt } } : l));
  if (!versions.some((l) => l.version === version)) throw new Error('Нет такой версии.');
  return { versions, approvedVersion: version };
}
export function rollbackPlan(history, toVersion) {
  const target = history.versions.find((l) => l.version === toVersion);
  if (!target || target.status !== 'approved') throw new Error('Откат возможен только к ранее утверждённой версии.');
  return { versions: history.versions, approvedVersion: toVersion };
}
export const currentApproved = (h) => h.versions.find((l) => l.version === h.approvedVersion) ?? null;

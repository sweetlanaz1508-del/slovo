// Copilot до / во время / после занятия. Только предложения; факты, гипотезы и решения преподавателя разнесены.
// Не использует аудио/видео и не анализирует личность ребёнка.
import { COPILOT_CONTRACT } from './contracts.js';
import { analyzeDetailed } from './analyzer.js';
import { toIso } from './util.js';

const ALT_EXPLANATIONS = ['Схема или таблица вместо словесного правила.', 'Пример и контрпример рядом.', 'Пошаговый алгоритм с вопросом на каждом шаге.', 'Объяснение ученика «для другого» своими словами.'];
const head = (stage, now, analysis) => ({ contract: { ...COPILOT_CONTRACT }, stage, generatedAt: toIso(now), sourceFingerprint: analysis.inputFingerprint, latestObservedAt: analysis.latestObservedAt });

export function beforeLesson({ observations, goal = null, now = new Date() }) {
  const { output: a, bySkill } = analyzeDetailed(observations, { now });
  const warnings = [];
  if (!observations.length) warnings.push('Данных по ученику нет: бриф построен только на цели занятия.');
  for (const [s, v] of Object.entries(bySkill)) if (['conflict', 'skipped_only', 'needs_review'].includes(v.state)) warnings.push(`Умение ${s}: данные неоднозначны (${v.state}).`);
  return { ...head('before', now, a), goal, knownFacts: a.facts, openQuestions: a.hypotheses.map((h) => ({ hypothesisId: h.id, question: h.whatWouldDisconfirm })), suggestedProbes: a.probes, dataWarnings: warnings, limitations: a.limitations, requiresTeacherApproval: true };
}

export function duringLesson({ observations, latestObservationId, now = new Date() }) {
  const latest = observations.find((o) => o.observationId === latestObservationId);
  if (!latest) return { ok: false, error: 'LATEST_NOT_FOUND' };
  const { output: a, bySkill } = analyzeDetailed(observations, { now });
  const st = bySkill[latest.skillRef];
  const relatedH = a.hypotheses.filter((h) => h.id.startsWith(`h-${latest.skillRef}-`));
  const probes = a.probes.filter((p) => p.distinguishes.some((d) => relatedH.some((h) => h.id === d)) || p.distinguishes.length === 0);
  return {
    ...head('during', now, a), skillRef: latest.skillRef, observedState: st?.state ?? 'no_data',
    nextQuestionSuggestions: probes.map((p) => p.prompt),
    alternativeExplanations: ['unconfirmed_error', 'repeated_error', 'unstable', 'hint_dependent'].includes(st?.state) ? ALT_EXPLANATIONS : [],
    hypotheses: relatedH, note: 'Подсказка основана только на уже внесённых наблюдениях; наблюдения за ребёнком вне платформы не ведутся.', requiresTeacherApproval: true,
  };
}

// decisions: [{ targetId, decision: 'confirmed'|'rejected'|'not_confirmed', platformConfirmed: true, decidedAt }]
export function afterLesson({ observations, decisions = [], now = new Date() }) {
  const { output: a } = analyzeDetailed(observations, { now });
  const accepted = []; const ignored = [];
  for (const d of decisions) (d.platformConfirmed === true && d.targetId && d.decision ? accepted : ignored).push(d);
  const decided = new Map(accepted.map((d) => [d.targetId, d.decision]));
  const hypothesesView = a.hypotheses.map((h) => ({ ...h, displayStatus: decided.get(h.id) ?? 'proposed' }));
  const rejectedRecs = new Set(accepted.filter((d) => d.decision === 'rejected').map((d) => d.targetId));
  return {
    ...head('after', now, a),
    facts: a.facts,                         // подтверждённые наблюдения платформы
    hypotheses: hypothesesView,             // не факты
    teacherDecisions: accepted,             // отдельная запись, исходные факты не переписываются
    ignoredDecisions: ignored.map((d) => ({ targetId: d.targetId ?? null, reason: 'нет подтверждённого действия платформы' })),
    nextStepSuggestions: a.recommendations.filter((r) => !rejectedRecs.has(r.id)),
    rejectedRecommendationIds: [...rejectedRecs],
    limitations: a.limitations, requiresTeacherApproval: true,
  };
}

// Мост между платформой и ИИ-ядром (src/ai). ИИ ничего не пишет в данные ученика сам:
// он читает попытки, строит анализ и ЧЕРНОВИК занятия; утверждает и правит преподаватель.
// Личность и права берутся только отсюда (teacherId() сервера), а не из запроса.
import { getDb } from './db.js';
import { badRequest, notFound } from './util.js';
import { id as newId, now as nowIso } from './util.js';
import { teacherId } from './repo.js';
import { Orchestrator } from './ai/orchestrator.js';
import { ModelGateway } from './ai/gateway.js';
import { findApprovedMethodicFragments } from './methodicSources.js';
import { materialsDoc } from './base.js';
import { studentProfile, pickTopic, fileMaterials } from './intellect.js';

/* ---- Необязательная локальная модель (LM Studio / Ollama, только этот компьютер) ---- */
function localOpenAiProvider() {
  const base = process.env.SLOVO_LLM_URL; // например http://127.0.0.1:1234/v1/chat/completions
  if (!base) return null;
  const url = new URL(base);
  if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(url.hostname)) {
    console.error('[slovo] SLOVO_LLM_URL должен быть адресом этого компьютера; локальная модель не включена');
    return null;
  }
  const model = process.env.SLOVO_LLM_MODEL || 'local';
  return {
    name: 'local-openai', kind: 'local', modelId: model,
    async complete(req, { signal }) {
      const res = await fetch(url, {
        method: 'POST', signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: 'user', content: req.prompt }] }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { text: String(data?.choices?.[0]?.message?.content ?? '') };
    },
  };
}
const provider = localOpenAiProvider();
const orchestrator = new Orchestrator({
  gateway: provider ? new ModelGateway({ providers: [provider], timeoutMs: 60000 }) : null,
});
export const aiStatus = () => ({ mode: provider ? 'rules+local-model' : 'rules', localModel: Boolean(provider) });

/* ---- Данные платформы → наблюдения ---- */
function loadStudent(studentId) {
  const s = getDb().prepare('SELECT * FROM students WHERE id = ? AND teacher_id = ?').get(studentId, teacherId());
  if (!s) throw notFound('Ученик не найден');
  return s;
}
const trustedFor = (studentId) => ({ role: 'teacher', teacherRef: teacherId(), studentRef: studentId });

export function observationsFor(studentId, { skillId } = {}) {
  const rows = getDb().prepare(
    `SELECT a.*, s.name AS skill_name FROM practice_attempts a LEFT JOIN skills s ON s.id = a.skill_id
     WHERE a.student_id = ? AND a.teacher_id = ? AND a.skill_id IS NOT NULL AND (? IS NULL OR a.skill_id = ?)
     ORDER BY a.created_at ASC LIMIT 500`,
  ).all(studentId, teacherId(), skillId ?? null, skillId ?? null);
  return rows.map((a) => ({
    schemaVersion: '1.0',
    observationId: a.id,
    studentRef: studentId,
    taskRef: a.question_id || a.assignment_id || a.id,
    skillRef: a.skill_id,
    attemptRef: a.id,
    sessionRef: String(a.created_at).slice(0, 10),
    observedAt: a.created_at,
    taskType: 'familiar',
    outcome: a.correct ? 'correct' : 'incorrect',
    independenceLevel: a.hints_used > 0 || a.hint_level > 0 ? 'prompted' : 'independent',
    hintUsage: { used: a.hints_used > 0, hintRefs: a.hints_used > 0 ? [`hint-${a.hint_level || 1}`] : [] },
    answerRevealed: false,
    // Текст ответа ребёнка в ИИ-контекст не передаём.
    response: { kind: 'text', value: '' },
    qualityFlags: [],
    provenance: { source: 'platform', version: 'practice_attempts' },
  }));
}

function skillNames(ids) {
  const db = getDb();
  const out = {};
  for (const id of ids) out[id] = db.prepare('SELECT name FROM skills WHERE id = ?').get(id)?.name ?? id;
  return out;
}

async function run(studentId, type, payload, options) {
  const res = await orchestrator.handle({ type, trusted: trustedFor(studentId), payload, options });
  if (!res.ok) throw badRequest(`${res.error.message}${res.error.details ? ' ' + JSON.stringify(res.error.details).slice(0, 300) : ''}`);
  return res.result;
}

/* ---- Анализ ---- */
export async function analyzeStudent(studentId, { skillId } = {}) {
  loadStudent(studentId);
  const observations = observationsFor(studentId, { skillId });
  const result = await run(studentId, 'analyze_answer', { observations }, { useLlm: Boolean(provider) });
  const names = skillNames([...new Set(observations.map((o) => o.skillRef))]);
  // В тексте вывода идентификаторы навыков заменяем на названия: преподавателю нужны слова, не коды.
  const humanize = (v) => {
    if (typeof v === 'string') return Object.entries(names).reduce((t, [k, n]) => t.replaceAll(k, `«${n}»`), v);
    if (Array.isArray(v)) return v.map(humanize);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, humanize(x)]));
    return v;
  };
  const analysis = result.analysis ? { ...result.analysis, summary: humanize(result.analysis.summary), facts: humanize(result.analysis.facts), hypotheses: humanize(result.analysis.hypotheses), probes: humanize(result.analysis.probes), recommendations: humanize(result.analysis.recommendations), limitations: humanize(result.analysis.limitations) } : result.analysis;
  return { ...result, analysis, skillNames: names, observationCount: observations.length, ai: aiStatus() };
}

/* ---- Методическая рамка урока (по документам методической базы, черновик) ----
   Русский язык: наблюдение → сопоставление → правило → алгоритм → комментированное действие → самостоятельное → перенос → повторение.
   Литература: целостное восприятие → факты → эпизод → образ/язык → интерпретация с опорой на текст → выразительное исполнение → самостоятельное читательское действие. */
const FRAMES = {
  russian_rule: {
    label: 'Русский язык: от наблюдения к правилу и переносу',
    source: 'Методическая база, док. 04 §5 (синтез по Ладыженской и др.); статус: черновик, не утверждён преподавателем',
    steps: {
      diagnostic_probe: 'Входная микродиагностика: наблюдение материала',
      warmup_recall: 'Повторение: вспомнить правило и способ',
      teacher_explanation: 'Наблюдение → сопоставление → формулирование закономерности',
      guided_practice: 'Алгоритм и комментированное действие',
      faded_practice: 'Комментированное действие с постепенным снятием опоры',
      independent_application: 'Самостоятельное действие',
      transfer: 'Перенос на новый материал',
      own_text_application: 'Применение в собственном тексте',
      extension: 'Углубление',
      understanding_check: 'Проверка понимания: ученик объясняет ход рассуждения',
      reflection: 'Самоконтроль и план повторения',
    },
  },
  literature_reading: {
    label: 'Литература: от целостного восприятия к интерпретации',
    source: 'Методическая база, док. 04 §6 и §12; статус: черновик, не утверждён преподавателем',
    steps: {
      diagnostic_probe: 'Входная проверка: целостное восприятие и уточнение фактов',
      warmup_recall: 'Возвращение к тексту: что уже известно',
      teacher_explanation: 'Целостное восприятие и уточнение фактов текста',
      guided_practice: 'Работа с эпизодом: анализ образа и языка с опорой на текст',
      faded_practice: 'Анализ образа и языка с постепенным снятием опоры',
      independent_application: 'Интерпретация с опорой на текст',
      transfer: 'Самостоятельное читательское действие на новом тексте',
      own_text_application: 'Собственное высказывание по тексту',
      extension: 'Углубление',
      understanding_check: 'Проверка понимания: обоснование выводов текстом',
      reflection: 'Итог: что понято, что остаётся вопросом',
    },
  },
};
export const METHOD_FRAMES = Object.fromEntries(Object.entries(FRAMES).map(([k, v]) => [k, { label: v.label, source: v.source }]));

function pickFrame(requested, topicHint) {
  if (requested && FRAMES[requested]) return requested;
  return /литератур|произведен|рассказ|стих|басн|повест|чтени/i.test(String(topicHint ?? '')) ? 'literature_reading' : 'russian_rule';
}

/* ---- Черновик занятия ---- */
const STEP_KIND = {
  diagnostic_probe: 'diagnostic', warmup_recall: 'warmup', teacher_explanation: 'explain', guided_practice: 'practice',
  faded_practice: 'practice', independent_application: 'practice', transfer: 'transfer', own_text_application: 'transfer',
  extension: 'practice', understanding_check: 'practice', reflection: 'reflection',
};

export async function designLessonDraft(studentId, body = {}) {
  const student = loadStudent(studentId);
  const durationMin = Number.parseInt(body.durationMin, 10) || 45;
  const goalText = String(body.goal ?? '').trim() || String(student.goals ?? '').trim();
  const observations = observationsFor(studentId);
  const skillRefs = Array.isArray(body.skillIds) ? body.skillIds.filter(Boolean) : [];
  const topic = String(body.topic ?? '').trim();
  const goal = {
    statement: goalText,
    skillRefs,
    successCriterion: String(body.successCriterion ?? '').trim() || undefined,
  };

  // Точные фрагменты из методической библиотеки (только сверенные и разрешённые).
  const approved = findApprovedMethodicFragments({ grade: student.grade, topic: topic || undefined, limit: 8 });
  const materials = approved.map((f) => ({
    id: f.id, title: f.title ?? f.topic ?? 'фрагмент', kind: 'methodic',
    ownerTeacherRef: teacherId(), rights: { verified: true }, studentPublishAllowed: false,
  }));

  const designed = await run(studentId, 'design_lesson', { goal, grade: student.grade, topic, durationMin, observations, materials });
  if (designed.status !== 'draft_ready') {
    // Недостаточно данных/цели: возвращаем вопросы преподавателю, ничего не выдумывая.
    // Новому ученику без записей всё равно нужна опора: из базы берём правило и задания для первой диагностики.
    const probeSteps = [{ ai: { stageKind: 'teacher_explanation' }, description: '', materials: [] }, { ai: { stageKind: 'diagnostic_probe' }, description: '', materials: [] }];
    let firstLesson = null;
    if (designed.status === 'needs_data' && (topic || body.topicN)) {
      const bi = attachBaseMaterials(student, studentId, probeSteps, { hint: [topic, goalText].filter(Boolean).join(' '), topicN: body.topicN, profile: body.profile });
      if (bi.found) firstLesson = { topicN: bi.topicN, topicTitle: bi.topicTitle, rules: probeSteps[0].materials, tasks: probeSteps[1].materials, note: 'Записей об ученике по этому умению пока нет. Вот что из учебной базы можно дать для первой диагностики; сценарий построится после первых ответов.' };
    }
    return { status: designed.status, message: designed.message, probes: designed.probes ?? [], teacherQuestions: designed.teacherQuestions ?? [], firstLesson };
  }

  const lesson = designed.lesson;
  const frameKey = pickFrame(body.frame, topic || goalText);
  const frame = FRAMES[frameKey];
  const names = skillNames([...new Set(lesson.goal.skillRefs.concat(Object.keys(lesson.learnerState.bySkill)))]);
  const sources = approved.map((f) => ({ fragmentId: f.id, citation: f.citation, excerpt: String(f.content).slice(0, 600) }));

  const steps = lesson.stages.map((st, i) => ({
    position: i,
    kind: STEP_KIND[st.kind] ?? 'custom',
    title: frame.steps[st.kind] ?? st.title,
    minutes: st.minutes,
    skillIds: Object.keys(lesson.learnerState.bySkill),
    skills: Object.keys(lesson.learnerState.bySkill).map((k) => names[k] ?? k),
    description: [st.purpose, st.activity, st.teacherPrompts.length ? `Спросить: ${st.teacherPrompts.join(' ')}` : ''].filter(Boolean).join(' '),
    materials: [],
    sources: ['guided_practice', 'faded_practice', 'transfer', 'own_text_application', 'teacher_explanation'].includes(st.kind) ? sources.slice(0, 3) : [],
    branch: {
      ifStrong: lesson.alternativePath[0] ? `${lesson.alternativePath[0].when}: ${lesson.alternativePath[0].then}` : '',
      ifWeak: lesson.alternativePath[1] ? `${lesson.alternativePath[1].when}: ${lesson.alternativePath[1].then}` : '',
    },
    ai: { stageKind: st.kind, supportLevel: st.supportLevel, basis: st.basis, contentSource: st.contentSource },
  }));

  const baseInfo = attachBaseMaterials(student, studentId, steps, {
    hint: [topic, goalText, ...Object.values(names)].filter(Boolean).join(' '),
    topicN: body.topicN, profile: body.profile,
  });

  const objective = goal.statement + (goal.successCriterion ? ` Критерий: ${goal.successCriterion}` : '');
  const db = getDb();
  const planId = newId('pln');
  db.prepare(
    `INSERT INTO lesson_plans (id, teacher_id, lesson_id, student_id, objective, status, steps, current_step, log, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'draft', ?, 0, ?, ?, ?)`,
  ).run(planId, teacherId(), body.lessonId || null, studentId, objective, JSON.stringify(steps),
    JSON.stringify([{ at: nowIso(), event: 'ИИ-черновик создан', pattern: lesson.learnerState.pattern, frame: frameKey, base: { topicN: baseInfo.topicN, profile: baseInfo.profile.key, attached: baseInfo.attached } }]), nowIso(), nowIso());

  return {
    status: 'draft_ready',
    planId,
    pattern: lesson.learnerState.pattern,
    frame: { key: frameKey, label: frame.label, source: frame.source },
    learnerState: lesson.learnerState,
    steps,
    alternativePath: lesson.alternativePath,
    checkpoints: lesson.checkpoints,
    sources,
    base: baseInfo,
    limitations: [
      ...lesson.limitations.filter((l) => !(baseInfo.attached && l.startsWith('Содержание заданий и нормативные основания'))),
      'Это черновик: утвердите или измените его на странице сценариев. Ничего не опубликовано ученику.',
      ...(baseInfo.note ? [baseInfo.note] : []),
      ...(baseInfo.found ? [`Правила и упражнения подобраны из учебной базы (тема № ${baseInfo.topicN}) под уровень «${baseInfo.profile.label}» (${baseInfo.profile.why}). Проверьте подбор и замените при необходимости.`] : []),
      ...(!baseInfo.attached && !sources.length ? ['Сверенных фрагментов первоисточников по теме нет: упражнения и правила нужно взять из вашей методической базы вручную.'] : []),
    ],
    qualityIssues: designed.qualityIssues ?? [],
  };
}

/* ---- Подбор правил и упражнений из учебной базы под этапы черновика ----
   Берём те же функции, что и обычный сценарий (intellect.js): тема по цели, сила ученика, этап занятия.
   Ничего не сочиняем: если темы в базе нет, материалы остаются пустыми и преподаватель получает об этом пометку. */
const PROFILE_RU = { weak: 'слабый', mid: 'средний', strong: 'сильный' };
const BASE_STEP = {
  diagnostic_probe: 'warmup', warmup_recall: 'warmup', teacher_explanation: 'explain',
  guided_practice: 'practice', faded_practice: 'practice', independent_application: 'practice', extension: 'practice',
  transfer: 'transfer', own_text_application: 'transfer',
};

function attachBaseMaterials(student, studentId, steps, { hint, topicN, profile }) {
  const grade = Number(student.grade);
  const prof = studentProfile(studentId, profile);
  const info = { found: false, topicN: null, topicTitle: '', attached: 0, profile: { key: prof.key, label: PROFILE_RU[prof.key], why: prof.why } };
  if (!(grade >= 1 && grade <= 11)) return { ...info, note: 'У ученика не указан класс: материалы из учебной базы не подобраны.' };
  let doc = null;
  try { doc = materialsDoc(grade); if (doc) doc.grade = grade; } catch { doc = null; }
  const topic = pickTopic(doc, hint, topicN ?? null);
  if (!topic) return { ...info, note: 'Подходящей темы в учебной базе не нашлось: откройте «Учебную базу» и добавьте правило и упражнения, либо укажите тему точнее.' };
  info.found = true; info.topicN = topic.n; info.topicTitle = topic.title || topic.rules?.[0]?.title || '';
  const used = new Set();
  steps.forEach((s) => {
    const baseKind = BASE_STEP[s.ai?.stageKind];
    if (!baseKind) return;
    const want = baseKind === 'explain' ? 3 : 2;
    // Берём с запасом, чтобы после отсева уже использованных на других этапах хватило свежих материалов.
    const { items, trick } = fileMaterials(doc, topic, prof.key, baseKind, 10, hint);
    const fresh = items.filter((m) => !used.has(m.id)).slice(0, want);
    fresh.forEach((m) => used.add(m.id));
    s.materials = fresh;
    if (trick && baseKind === 'explain') s.description = `${s.description} Как запомнить: ${trick}`.trim();
    info.attached += fresh.length;
  });
  return info;
}

/* ---- Тема следующего занятия по данным ученика ----
   Сигналы: последняя диагностика (разделы ниже 60%) и освоение навыков (ниже 60%).
   Чем слабее — тем выше. Каждый слабый навык сопоставляется с темой учебной базы; если темы нет, это сказано прямо.
   Это предложение: выбирает и решает преподаватель. Ничего не записывается. */
const WEAK_BELOW = 60;

export function suggestLessonTopics(studentId, { limit = 3 } = {}) {
  const student = loadStudent(studentId);
  const db = getDb();
  const signals = new Map(); // название навыка → { skill, skillId, score, reasons[] }
  const put = (skill, skillId, score, reason) => {
    const key = String(skill).trim().toLowerCase();
    if (!key) return;
    const cur = signals.get(key) ?? { skill: String(skill).trim(), skillId: null, score: 100, reasons: [] };
    cur.score = Math.min(cur.score, score);
    cur.skillId = cur.skillId ?? skillId ?? null;
    cur.reasons.push(reason);
    signals.set(key, cur);
  };

  const diag = db.prepare('SELECT * FROM diagnostics WHERE student_id = ? ORDER BY taken_at DESC LIMIT 1').get(studentId);
  if (diag) {
    let sections = [];
    try { sections = JSON.parse(diag.sections); } catch { sections = []; }
    for (const s of sections) {
      if (Number(s.score) < WEAK_BELOW) put(s.skill, null, Number(s.score), `диагностика «${diag.title || 'Диагностика'}»: ${Math.round(Number(s.score))}%`);
    }
  }
  const weak = db.prepare(
    `SELECT st.skill_id, s.name AS skill_name, st.mastery FROM student_skill_state st JOIN skills s ON s.id = st.skill_id
     WHERE st.student_id = ? AND st.mastery < ? ORDER BY st.mastery LIMIT 10`,
  ).all(studentId, WEAK_BELOW);
  for (const w of weak) put(w.skill_name, w.skill_id, Number(w.mastery), `освоение навыка ${Math.round(Number(w.mastery))}%`);
  // Навык из диагностики, совпавший по названию с навыком платформы, получает его id (для подбора умения в диалоге).
  for (const c of signals.values()) {
    if (!c.skillId) c.skillId = db.prepare('SELECT id FROM skills WHERE teacher_id = ? AND name = ?').get(teacherId(), c.skill)?.id ?? null;
  }

  const ranked = [...signals.values()].sort((a, b) => a.score - b.score);
  if (!ranked.length) {
    return { studentId, suggestions: [], note: 'Слабых мест по данным пока не видно: нет диагностики или попыток ниже 60%. Проведите диагностику или отметьте попытки ученика.' };
  }

  const grade = Number(student.grade);
  let doc = null;
  if (grade >= 1 && grade <= 11) { try { doc = materialsDoc(grade); if (doc) doc.grade = grade; } catch { doc = null; } }
  const out = []; const seenTopics = new Set();
  for (const c of ranked) {
    const topic = doc ? pickTopic(doc, c.skill, null) : null;
    if (topic && seenTopics.has(topic.n)) continue;
    if (topic) seenTopics.add(topic.n);
    out.push({
      skill: c.skill, skillId: c.skillId, score: Math.round(c.score), reason: c.reasons.join('; '),
      inBase: Boolean(topic), topicN: topic?.n ?? null, topicTitle: topic ? (topic.title || topic.rules?.[0]?.title || '') : '',
      note: topic ? '' : 'Темы под этот навык в учебной базе нет: добавьте материалы или проведите занятие по своим.',
    });
    if (out.length >= limit) break;
  }
  return { studentId, suggestions: out, note: '' };
}

/* ---- Подсказки до / во время / после занятия ---- */
export async function copilot(studentId, phase, body = {}) {
  const student = loadStudent(studentId);
  const observations = observationsFor(studentId);
  const goal = { statement: String(body.goal ?? student.goals ?? '').trim() || null };
  const type = { before: 'copilot_before', during: 'copilot_during', after: 'copilot_after' }[phase];
  if (!type) throw badRequest('Фаза: before, during или after');
  const latest = body.latestObservationId || observations.at(-1)?.observationId;
  if (phase === 'during' && !latest) return { stage: 'during', note: 'Наблюдений пока нет: внесите первую попытку ученика.' };
  const payload = phase === 'before' ? { observations, goal }
    : phase === 'during' ? { observations, latestObservationId: latest }
    : { observations, decisions: [] }; // решения преподавателя вносятся только отдельным подтверждённым действием
  const result = await run(studentId, type, payload);
  return { ...result, ai: aiStatus() };
}

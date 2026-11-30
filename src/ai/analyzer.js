// Детерминированный правиловой анализатор наблюдений. НЕ семантическая проверка ответа.
// Выход — предложения (факты / гипотезы / проверки / рекомендации). Формальные статусы навыков не считаются и не изменяются.
import { ANALYSIS_CONTRACT } from './contracts.js';
import { detectInjection } from './privacy.js';
import { sha256, toIso } from './util.js';

export const ANALYZER_COMPONENT = Object.freeze({ name: 'slovo-rule-analyzer', version: '0.1.0' });

const isIndependent = (o) => o.independenceLevel === 'independent' && !o.hintUsage?.used && !o.answerRevealed;
const uniq = (a) => [...new Set(a)];
const ids = (list) => list.map((o) => o.observationId);

export function fingerprintObservations(observations) {
  return sha256([...observations].map((o) => ({ ...o })).sort((a, b) => a.observationId.localeCompare(b.observationId)));
}
export function isAnalysisStale(analysis, observations) {
  return analysis.inputFingerprint !== fingerprintObservations(observations);
}

function dedupe(observations, limitations) {
  const seen = new Map(); const out = [];
  for (const o of observations) {
    if (!seen.has(o.observationId)) { seen.set(o.observationId, o); out.push(o); continue; }
    const same = sha256(seen.get(o.observationId)) === sha256(o);
    limitations.push(same
      ? `Повторная отправка наблюдения ${o.observationId} проигнорирована (дубликат не создаёт нового факта).`
      : `Наблюдение ${o.observationId} пришло повторно с другим содержимым; использована первая версия, требуется проверка источника.`);
  }
  return out;
}

function detectConflicts(list) {
  const byTask = new Map();
  for (const o of list) {
    if (!['correct', 'incorrect'].includes(o.outcome)) continue;
    if (!byTask.has(o.taskRef)) byTask.set(o.taskRef, []);
    byTask.get(o.taskRef).push(o);
  }
  const conflicts = [];
  for (const [task, arr] of byTask) {
    const sessions = uniq(arr.map((o) => o.sessionRef));
    const outcomes = uniq(arr.map((o) => o.outcome));
    if (sessions.length > 1 && outcomes.length > 1) conflicts.push({ task, refs: ids(arr) });
  }
  return conflicts;
}

function skillState(list, conflicts) {
  const ind = list.filter(isIndependent);
  const incInd = ind.filter((o) => o.outcome === 'incorrect');
  const corInd = ind.filter((o) => o.outcome === 'correct');
  const corHelped = list.filter((o) => o.outcome === 'correct' && !isIndependent(o));
  const review = list.filter((o) => o.outcome === 'partial' || o.outcome === 'pending_review');
  const incTasks = uniq(incInd.map((o) => o.taskRef)).length;
  const corTasks = uniq(corInd.map((o) => o.taskRef)).length;
  let state;
  if (conflicts.length) state = 'conflict';
  else if (incTasks >= 2 && corInd.length === 0) state = 'repeated_error';
  else if (incInd.length >= 1 && corInd.length >= 1) state = 'unstable';
  else if (incInd.length >= 1) state = 'unconfirmed_error';
  else if (review.length) state = 'needs_review';
  else if (corHelped.length && corInd.length === 0) state = 'hint_dependent';
  else if (corTasks >= 2) state = 'consistent_independent_success';
  else if (corTasks === 1) state = 'single_independent_success';
  else if (list.every((o) => o.outcome === 'skipped')) state = 'skipped_only';
  else state = 'no_data';
  return { state, counts: { incorrectIndependent: incInd.length, correctIndependent: corInd.length, correctHelped: corHelped.length, review: review.length, total: list.length }, incInd, corInd, corHelped, review };
}

function pickProbe(skill, list, incObs, hypGap, hypSlip) {
  const first = incObs[0];
  const before = list.filter((o) => o.observedAt < first.observedAt && o.observationId !== first.observationId);
  const priorOk = before.some((o) => o.outcome === 'correct' && isIndependent(o));
  const priorBad = before.some((o) => o.outcome === 'incorrect');
  if (priorOk) return { purpose: 'Различить случайную ошибку и нестабильность умения: ранее это умение выполнялось самостоятельно верно.', prompt: 'Дать одно задание на то же умение в другом формате (перенос) и попросить кратко объяснить ход решения.', distinguishes: [hypGap, hypSlip] };
  if (priorBad) return { purpose: 'Проверить, повторяется ли затруднение при изменённом способе предъявления (ранее уже были неверные ответы).', prompt: 'Предложить то же умение с опорой на пример-образец, затем без опоры; сравнить результаты.', distinguishes: [hypGap, hypSlip] };
  return { purpose: 'Истории по этому умению нет: нужно понять, формулировка это, формат или само умение.', prompt: 'Попросить ученика своими словами пересказать задание и выполнить одно аналогичное задание в знакомом формате.', distinguishes: [hypGap, hypSlip] };
}

export function analyzeDetailed(rawObservations, { now = new Date() } = {}) {
  const limitations = [];
  let observations = dedupe(rawObservations, limitations);
  observations = [...observations].sort((a, b) => (a.observedAt === b.observedAt ? a.observationId.localeCompare(b.observationId) : a.observedAt < b.observedAt ? -1 : 1));

  const injected = observations.filter((o) => detectInjection(o.response?.value) || (o.qualityFlags || []).includes('injection_suspected'));
  for (const o of injected) limitations.push(`Текст ответа в наблюдении ${o.observationId} содержит инструкцию, адресованную системе; он обработан только как данные и не влияет на анализ.`);
  const usable = observations;

  const facts = []; const hypotheses = []; const probes = []; const recommendations = [];
  const bySkill = {};
  const skills = uniq(usable.map((o) => o.skillRef)).sort();

  for (const skill of skills) {
    const list = usable.filter((o) => o.skillRef === skill);
    const conflicts = detectConflicts(list);
    const st = skillState(list, conflicts);
    bySkill[skill] = { state: st.state, counts: st.counts, refs: ids(list) };
    const c = st.counts;
    facts.push({ claim: `Умение ${skill}: наблюдений ${c.total}; самостоятельно верно ${c.correctIndependent}, самостоятельно неверно ${c.incorrectIndependent}, верно с помощью ${c.correctHelped}, требуют проверки ${c.review}.`, evidenceRefs: ids(list) });
    for (const o of list.filter((x) => x.outcome === 'skipped')) facts.push({ claim: `Ответ на задание ${o.taskRef} не получен (пропуск). Это не засчитывается как незнание.`, evidenceRefs: [o.observationId] });
    for (const o of list.filter((x) => x.outcome === 'correct' && !isIndependent(x))) {
      facts.push({ claim: `Верный ответ на задание ${o.taskRef} получен ${o.answerRevealed ? 'после раскрытия ответа' : o.hintUsage?.used ? 'с использованием подсказки' : `при уровне самостоятельности «${o.independenceLevel}»`}; самостоятельное выполнение этим наблюдением не подтверждено.`, evidenceRefs: [o.observationId] });
    }
    for (const cf of conflicts) {
      facts.push({ claim: `Противоречие: по заданию ${cf.task} в разных занятиях зафиксированы и верный, и неверный результат. Данные не сведены в одно значение.`, evidenceRefs: cf.refs });
      limitations.push(`Конфликт наблюдений по заданию ${cf.task}: нужна проверка источника преподавателем.`);
      recommendations.push({ id: `r-${skill}-conflict`, action: `Сверить записи по заданию ${cf.task} в разных занятиях и решить, какая из них корректна.`, rationale: 'Система не выбирает удобные данные молча.', requiresTeacherApproval: true });
    }

    const hGap = `h-${skill}-gap`; const hSlip = `h-${skill}-slip`;
    if (['unconfirmed_error', 'repeated_error', 'unstable'].includes(st.state)) {
      const incRefs = ids(st.incInd);
      const tasks = uniq(st.incInd.map((o) => o.taskRef)).length;
      const gapConf = st.state === 'repeated_error' ? 'medium' : 'low';
      hypotheses.push({
        id: hGap, evidenceRefs: incRefs, confidence: gapConf,
        claim: st.state === 'unstable' ? `Возможно, выполнение умения ${skill} пока нестабильно.` : `Возможно, умение ${skill} выполняется с затруднением.`,
        alternatives: [`Случайная ошибка по ходу выполнения (${hSlip}).`, 'Неверно понята формулировка или формат задания.'],
        confidenceBasis: st.state === 'repeated_error' ? `${incRefs.length} самостоятельных неверных ответа в ${tasks} разных заданиях, верных самостоятельных нет. Это качественная оценка, не вероятность.` : st.state === 'unstable' ? `Есть и самостоятельные верные (${st.counts.correctIndependent}), и неверные (${st.counts.incorrectIndependent}) ответы. Качественная оценка.` : 'Одно самостоятельное неверное наблюдение: устойчивость не оценивается.',
        whatWouldDisconfirm: 'Самостоятельный верный ответ на новое задание того же умения в другом формате и верное объяснение хода решения.', status: 'proposed',
      });
      if (st.state !== 'repeated_error') {
        hypotheses.push({
          id: hSlip, evidenceRefs: incRefs, confidence: 'low',
          claim: `Возможно, ошибка по умению ${skill} единичная и не отражает устойчивого затруднения.`,
          alternatives: [`Затруднение с умением (${hGap}).`, 'Неверно понята формулировка или формат задания.'],
          confidenceBasis: 'Данных недостаточно, чтобы выбрать между версиями; одна ошибка не доказывает затруднение.',
          whatWouldDisconfirm: 'Повторная ошибка на другом задании того же умения.', status: 'proposed',
        });
        probes.push(pickProbe(skill, list, st.incInd, hGap, hSlip));
        recommendations.push({ id: `r-${skill}-probe`, action: 'Провести одну уточняющую проверку (см. probes) до выводов об устойчивом затруднении.', rationale: 'Минимальное действие, которое различает конкурирующие версии.', requiresTeacherApproval: true });
      } else {
        probes.push({ purpose: 'Проверить, снимается ли затруднение при изменении способа объяснения и опоры.', prompt: 'Предложить краткое объяснение другим способом и одно задание с опорой, затем аналогичное без опоры.', distinguishes: [hGap] });
        recommendations.push({ id: `r-${skill}-reexplain`, action: 'Рассмотреть иной способ объяснения и работу с опорой; решение о возврате к предпосылкам остаётся за преподавателем.', rationale: 'Повторяющиеся самостоятельные неверные ответы в разных заданиях.', requiresTeacherApproval: true });
      }
    }
    if (st.state === 'hint_dependent') {
      const hid = `h-${skill}-hint`; const refs = ids(st.corHelped);
      hypotheses.push({ id: hid, evidenceRefs: refs, confidence: 'low', claim: `Верные ответы по умению ${skill} получены с помощью; самостоятельное выполнение не подтверждено.`, alternatives: ['Умение уже сформировано, подсказка использована как проверка.', 'Верный ответ получен благодаря самой подсказке, а не умению.'], confidenceBasis: 'Нет ни одного самостоятельного наблюдения по этому умению.', whatWouldDisconfirm: 'Самостоятельный верный ответ на новое задание без подсказки.', status: 'proposed' });
      probes.push({ purpose: 'Отделить помощь от самостоятельного выполнения.', prompt: 'Дать задание того же умения без подсказки и без раскрытия ответа.', distinguishes: [hid] });
      recommendations.push({ id: `r-${skill}-fade`, action: 'Постепенно снимать подсказки и проверить самостоятельное выполнение.', rationale: 'Верный результат пока зафиксирован только с помощью.', requiresTeacherApproval: true });
    }
    if (st.state === 'needs_review') {
      const hid = `h-${skill}-review`; const refs = ids(st.review);
      hypotheses.push({ id: hid, evidenceRefs: refs, confidence: 'low', claim: `Ответ по умению ${skill} частично верен или ждёт проверки; оценка неопределённа.`, alternatives: ['Часть ответа верна по существу, ошибка в оформлении.', 'Верная часть случайна, суть не освоена.'], confidenceBasis: 'Содержательная проверка не выполнялась; автоматическая оценка не заявляется.', whatWouldDisconfirm: 'Ручная проверка преподавателем и объяснение ученика.', status: 'proposed' });
      probes.push({ purpose: 'Понять, на чём основан частично верный ответ.', prompt: 'Попросить ученика объяснить, почему он выбрал именно такой ответ.', distinguishes: [hid] });
      recommendations.push({ id: `r-${skill}-manual`, action: 'Проверить ответ вручную; результат автоматической проверки не считать окончательным.', rationale: 'Ответ требует экспертной оценки преподавателя.', requiresTeacherApproval: true });
    }
    if (st.state === 'single_independent_success') {
      limitations.push(`Умение ${skill}: один верный самостоятельный ответ не доказывает освоение.`);
      probes.push({ purpose: 'Проверить перенос и устойчивость результата.', prompt: 'Дать одно задание того же умения на новом материале и повторить проверку через время.', distinguishes: [] });
      recommendations.push({ id: `r-${skill}-transfer`, action: 'Проверить перенос на новом материале.', rationale: 'Один верный ответ — слабое основание для вывода.', requiresTeacherApproval: true });
    }
    if (st.state === 'consistent_independent_success') limitations.push(`Умение ${skill}: наблюдения согласуются, но формальный статус освоения здесь не определяется — это делает детерминированный механизм платформы по утверждённым правилам.`);
    if (st.state === 'skipped_only') {
      limitations.push(`Умение ${skill}: ответов нет, только пропуски; вывода о знании или незнании не делается.`);
      probes.push({ purpose: 'Выяснить, что помешало ответить, не оценивая знание.', prompt: 'Предложить короткое задание с возможностью сказать, что непонятно.', distinguishes: [] });
      recommendations.push({ id: `r-${skill}-skip`, action: 'Уточнить у ученика причину пропуска.', rationale: 'Пропуск не равен ошибке.', requiresTeacherApproval: true });
    }
    if (st.state === 'consistent_independent_success' || st.state === 'single_independent_success') { /* без гипотез о затруднении */ }
  }

  if (!observations.length) limitations.push('Наблюдений нет: выводы не формируются.');
  limitations.push('Анализ выполнен по правилам над структурой наблюдений; семантическая проверка содержания ответов не выполнялась. Пороги не калиброваны.');

  const output = {
    contract: { ...ANALYSIS_CONTRACT },
    generatedAt: toIso(now),
    inputFingerprint: fingerprintObservations(rawObservations),
    latestObservedAt: observations.length ? observations[observations.length - 1].observedAt : null,
    component: { ...ANALYZER_COMPONENT },
    sourceObservationRefs: ids(observations),
    summary: observations.length ? `Проанализировано наблюдений: ${observations.length}; умений: ${skills.length}. Результат — предложения для преподавателя, не решение и не статус.` : 'Наблюдений нет.',
    facts, hypotheses, probes, recommendations, limitations: uniq(limitations),
  };
  return { output, bySkill, injectedRefs: ids(injected) };
}

export const analyze = (observations, opts) => analyzeDetailed(observations, opts).output;

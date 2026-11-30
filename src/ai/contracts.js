import { PII_KEY_RE } from './privacy.js';
import { walkKeys } from './util.js';

export const OBSERVATION_SCHEMA_VERSION = '1.0';
export const ANALYSIS_CONTRACT = Object.freeze({ name: 'slovo.ai.analysis', version: '1.0' });
export const LESSON_CONTRACT = Object.freeze({ name: 'slovo.ai.lesson', version: '1.0' });
export const COPILOT_CONTRACT = Object.freeze({ name: 'slovo.ai.copilot', version: '1.0' });

export const TASK_TYPES = ['familiar', 'transfer', 'delayed', 'own_text', 'explanation'];
export const OUTCOMES = ['correct', 'incorrect', 'partial', 'skipped', 'pending_review'];
export const INDEPENDENCE = ['independent', 'prompted', 'assisted', 'unknown'];
export const CONFIDENCE = ['low', 'medium', 'high'];

const REQUIRED = ['observationId', 'studentRef', 'taskRef', 'skillRef', 'attemptRef', 'sessionRef', 'observedAt', 'taskType', 'outcome', 'independenceLevel', 'hintUsage', 'answerRevealed', 'response', 'provenance'];
const COMMAND_KEY_RE = /(skillstatus|setstatus|statusupdate|mutation|routechange|updateskill|setroute|^commands?$|^writecommand$)/i;

export function validateObservation(o) {
  const errors = [];
  if (!o || typeof o !== 'object') return { ok: false, errors: ['наблюдение не объект'] };
  if (o.schemaVersion !== OBSERVATION_SCHEMA_VERSION) errors.push(`неизвестная schemaVersion: ${o.schemaVersion}`);
  for (const k of REQUIRED) if (o[k] === undefined || o[k] === null || o[k] === '') errors.push(`нет поля ${k}`);
  if (o.taskType && !TASK_TYPES.includes(o.taskType)) errors.push('недопустимый taskType');
  if (o.outcome && !OUTCOMES.includes(o.outcome)) errors.push('недопустимый outcome');
  if (o.independenceLevel && !INDEPENDENCE.includes(o.independenceLevel)) errors.push('недопустимый independenceLevel');
  if (o.observedAt && Number.isNaN(Date.parse(o.observedAt))) errors.push('observedAt не ISO-8601');
  if (o.hintUsage && (typeof o.hintUsage.used !== 'boolean' || !Array.isArray(o.hintUsage.hintRefs))) errors.push('некорректный hintUsage');
  if (o.answerRevealed !== undefined && typeof o.answerRevealed !== 'boolean') errors.push('answerRevealed должен быть boolean');
  if (o.response && !['text', 'choice', 'structured'].includes(o.response.kind)) errors.push('недопустимый response.kind');
  for (const [k, path] of walkKeys(o)) if (PII_KEY_RE.test(k)) errors.push(`поле с персональными данными запрещено: ${path}`);
  return { ok: errors.length === 0, errors };
}

export function validateAnalysisOutput(out, { observationIds } = {}) {
  const errors = [];
  if (!out || typeof out !== 'object') return { ok: false, errors: ['выход не объект'] };
  if (out.contract?.name !== ANALYSIS_CONTRACT.name || out.contract?.version !== ANALYSIS_CONTRACT.version) errors.push('неизвестный или отсутствующий contract/version');
  if (typeof out.summary !== 'string' || !out.summary) errors.push('нет summary');
  for (const k of ['facts', 'hypotheses', 'probes', 'recommendations', 'limitations', 'sourceObservationRefs']) if (!Array.isArray(out[k])) errors.push(`${k} должен быть массивом`);
  if (errors.length) return { ok: false, errors };
  const known = new Set(observationIds ?? out.sourceObservationRefs);
  const checkRefs = (refs, where) => {
    if (!Array.isArray(refs) || refs.length === 0) errors.push(`${where}: нет evidenceRefs`);
    else for (const r of refs) if (!known.has(r)) errors.push(`${where}: ссылка на неизвестное наблюдение ${r}`);
  };
  out.facts.forEach((f, i) => checkRefs(f.evidenceRefs, `facts[${i}]`));
  const hypIds = new Set();
  out.hypotheses.forEach((h, i) => {
    const w = `hypotheses[${i}]`;
    if (!h.id) errors.push(`${w}: нет id`); else hypIds.add(h.id);
    if (!h.claim) errors.push(`${w}: нет claim`);
    checkRefs(h.evidenceRefs, w);
    if (!Array.isArray(h.alternatives) || h.alternatives.length === 0) errors.push(`${w}: нет альтернатив`);
    if (!CONFIDENCE.includes(h.confidence)) errors.push(`${w}: confidence должен быть low|medium|high`);
    if (!h.confidenceBasis) errors.push(`${w}: нет confidenceBasis`);
    if (!h.whatWouldDisconfirm) errors.push(`${w}: нет whatWouldDisconfirm`);
    if (h.status !== 'proposed') errors.push(`${w}: статус при генерации только proposed`);
  });
  out.probes.forEach((p, i) => {
    if (!p.purpose || !p.prompt || !Array.isArray(p.distinguishes)) errors.push(`probes[${i}]: неполная проверка`);
    else for (const d of p.distinguishes) if (!hypIds.has(d)) errors.push(`probes[${i}]: distinguishes ссылается на неизвестную гипотезу ${d}`);
  });
  out.recommendations.forEach((r, i) => { if (r.requiresTeacherApproval !== true) errors.push(`recommendations[${i}]: requiresTeacherApproval должен быть true`); });
  for (const [k, path] of walkKeys(out)) if (COMMAND_KEY_RE.test(k)) errors.push(`выход не может содержать поле-команду: ${path}`);
  return { ok: errors.length === 0, errors };
}

// Потребитель обязан отклонять неизвестную версию контракта.
export function assertKnownContract(obj, expected) {
  if (obj?.contract?.name !== expected.name || obj?.contract?.version !== expected.version) {
    throw new Error(`Неизвестный контракт ${obj?.contract?.name}@${obj?.contract?.version}; ожидается ${expected.name}@${expected.version}`);
  }
}

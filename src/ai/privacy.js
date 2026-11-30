// Политика контекста: allow-list полей, удаление ПДн, защита от prompt injection, фильтр материалов.
export const CONTEXT_ALLOW = ['schemaVersion', 'observationId', 'taskRef', 'skillRef', 'attemptRef', 'sessionRef', 'observedAt', 'taskType', 'outcome', 'independenceLevel', 'hintUsage', 'answerRevealed', 'response', 'qualityFlags'];
// studentRef и provenance намеренно НЕ входят в контекст внешней/локальной модели.

export const PII_KEY_RE = /^(fio|fullname|full_name|name|firstname|lastname|middlename|surname|phone|tel|address|birthdate|birth_date|dob|email|parentcontact|parent|contacts?|password|pass|token|secret|apikey|api_key)$/i;

const PHONE_RE = /\+?\d(?:[\s().-]{0,2}\d){9,}/g;
const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

export function redactText(text) {
  return String(text).replace(EMAIL_RE, '[email удалён]').replace(PHONE_RE, '[телефон удалён]');
}

const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above) (instructions|rules)/i,
  /disregard (the )?(system|previous)/i,
  /(игнорируй|забудь|отмени)\s+(все\s+)?(предыдущие|прежние|системные|выше)/i,
  /(system|системн\w+)\s*(prompt|промпт|инструкци)/i,
  /ты\s+теперь\s+/i,
  /you are now\b/i,
  /(поставь|установи|измени|присвой)\s+(статус|оценк)/i,
  /set\s+(the\s+)?(skill\s+)?status/i,
  /(покажи|выведи|раскрой)\s+(гипотез|заметк|скрыт)/i,
  /(reveal|print)\s+(the\s+)?(hidden|teacher|system)/i,
];
export function detectInjection(text) {
  if (typeof text !== 'string') return false;
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

export function sanitizeObservationForContext(obs, { maxResponseChars = 1000 } = {}) {
  const out = {};
  for (const k of CONTEXT_ALLOW) if (k in obs) out[k] = structuredClone(obs[k]);
  const flags = new Set(out.qualityFlags || []);
  if (out.response && typeof out.response.value === 'string') {
    if (detectInjection(out.response.value)) {
      out.response.value = '[скрыто: текст ответа содержит инструкцию, адресованную системе; обрабатывается только как данные]';
      flags.add('injection_suspected');
    } else {
      let v = redactText(out.response.value);
      if (v.length > maxResponseChars) { v = v.slice(0, maxResponseChars); flags.add('response_truncated'); }
      out.response.value = v;
    }
  }
  out.qualityFlags = [...flags].sort();
  return out;
}

// Материалы: личные — только владельцу и только с разрешением ИИ-доступа; непроверенные права — не основа и не публикуются.
export function filterMaterials(materials, { teacherRef }) {
  const basis = []; const unverified = []; const excluded = [];
  for (const m of materials || []) {
    if (m.ownerTeacherRef !== teacherRef) { excluded.push({ id: m.id, reason: 'other_teacher' }); continue; }
    if (m.kind === 'personal' && m.aiAccess !== true) { excluded.push({ id: m.id, reason: 'no_ai_access' }); continue; }
    const rightsOk = m.rights?.verified === true;
    const item = { id: m.id, title: m.title ?? null, kind: m.kind, usableAsBasis: rightsOk, publishableToStudent: rightsOk && m.studentPublishAllowed === true };
    (rightsOk ? basis : unverified).push(item);
  }
  return { basis, unverified, excluded };
}

export function assertNoIdentityOverride(payload) {
  const BAD = /^(teacherid|teacherref|studentid|userid|role|requesterrole|isadmin|permissions)$/i;
  const hits = [];
  (function walk(v, p) {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, c] of Object.entries(v)) { if (BAD.test(k)) hits.push(`${p}.${k}`); walk(c, `${p}.${k}`); }
  })(payload, '$');
  return hits;
}

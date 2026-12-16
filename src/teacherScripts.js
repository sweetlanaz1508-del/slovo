// Экран «Учитель: фразы и вопросы» для владельца: смотреть, править, проверять, предлагать варианты, возвращать исходный текст.
import { readOverrides, writeOverrides, lintText } from './scripts.js';
import { families } from './socratic.js';
import { personasFull, llmReply } from './teacher.js';
import { badRequest, notFound } from './util.js';

const LINE_KEYS = ['right', 'wrong', 'ask', 'tired', 'end'];
const clean = (v, n = 240) => String(v ?? '').trim().slice(0, n);

export function listScripts() {
  return {
    families: families().map((f) => ({ id: f.id, name: f.name, match: f.match, q0: f.q0, q1: f.q1, restate: f.restate, edited: !!f.edited, custom: !!f.custom })),
    personas: personasFull().map((p) => ({ id: p.id, name: p.name, voice: p.voice || {}, hello: p.current.hello, lines: p.current.lines, defaults: p.defaults, edited: !!readOverrides().personas[p.id] })),
    llm: !!(process.env.SLOVO_LLM_URL && process.env.SLOVO_LLM_KEY && process.env.SLOVO_LLM_MODEL),
  };
}

function checked(f) {
  const out = { q0: clean(f.q0), q1: clean(f.q1), restate: clean(f.restate) };
  const problems = [...lintText(out.q0, { question: true }).map((x) => `Первый вопрос: ${x}`), ...lintText(out.q1, { question: true }).map((x) => `Второй вопрос: ${x}`), ...lintText(out.restate).map((x) => `Вопрос «скажи своими словами»: ${x}`)];
  if (problems.length) throw badRequest(problems.join(' '));
  return out;
}

export function saveFamily(id, body = {}) {
  const o = readOverrides();
  const custom = (o.custom || []).find((f) => f.id === id);
  if (!custom && !families().some((f) => f.id === id)) throw notFound('Не найдено');
  const v = checked(body);
  if (custom) Object.assign(custom, v, body.name ? { name: clean(body.name, 80) } : {}, body.match ? { match: clean(body.match, 300) } : {});
  else o.families[id] = v;
  writeOverrides(o); return { ok: true };
}
export function addFamily(body = {}) {
  const name = clean(body.name, 80); const match = clean(body.match, 300);
  if (!name || !match) throw badRequest('Нужны название и слова, по которым подбирать задания (через |).');
  try { new RegExp(match, 'i'); } catch { throw badRequest('Слова для подбора записаны неверно. Пример: приставк|суффикс'); }
  const v = checked(body); const o = readOverrides();
  const id = `my-${Date.now().toString(36)}`;
  o.custom = [...(o.custom || []), { id, name, match, ...v }]; writeOverrides(o); return { ok: true, id };
}
export function resetFamily(id) {
  const o = readOverrides();
  if ((o.custom || []).some((f) => f.id === id)) o.custom = o.custom.filter((f) => f.id !== id); else delete o.families[id];
  writeOverrides(o); return { ok: true };
}

export function savePersona(id, body = {}) {
  const p = personasFull().find((x) => x.id === id); if (!p) throw notFound('Не найдено');
  const lines = {}; const problems = [];
  for (const k of LINE_KEYS) {
    const arr = (Array.isArray(body.lines?.[k]) ? body.lines[k] : []).map((x) => clean(x)).filter(Boolean).slice(0, 12);
    arr.forEach((t) => lintText(t, { question: k === 'ask' }).forEach((x) => problems.push(`«${t.slice(0, 30)}…»: ${x}`)));
    if (arr.length) lines[k] = arr;
  }
  const hello = clean(body.hello, 400); lintText(hello).forEach((x) => problems.push(`Приветствие: ${x}`));
  if (problems.length) throw badRequest(problems.slice(0, 4).join(' '));
  const o = readOverrides(); o.personas[id] = { hello, lines }; writeOverrides(o); return { ok: true };
}
export function resetPersona(id) { const o = readOverrides(); delete o.personas[id]; writeOverrides(o); return { ok: true }; }

/** Варианты формулировки. С нейросетью — новые вопросы; без неё только честные перефразировки начала. Все проходят проверку. */
export async function suggest(body = {}) {
  const base = clean(body.text); const bad0 = lintText(base); if (bad0.length) throw badRequest(bad0.join(' '));
  let out = []; let source = 'шаблон';
  const prompt = [
    { role: 'system', content: 'Ты помощник репетитора по русскому языку. Предложи 3 варианта вопроса учителя ребёнку. Правила: только вопрос, ответ и правило не называть, не диктовать написание, 1–2 коротких предложения, тёплый тон, без оценки личности ребёнка. Каждый вариант на новой строке, без нумерации.' },
    { role: 'user', content: `Тема: ${clean(body.topic, 120) || 'русский язык'}. Нынешний вопрос: ${base}\nНапиши 3 других варианта.` },
  ];
  const r = await llmReply(prompt).catch(() => null);
  if (r) { out = r.split(/\n+/).map((x) => x.replace(/^[-*\d.)\s]+/, '').trim()).filter(Boolean); source = 'нейросеть'; }
  else {
    const first = base.split(/(?<=[.?!])\s+/)[0];
    out = [`Остановись на секунду. ${base}`, `Давай подумаем вместе. ${base}`, `${first}`];
  }
  const ok = [...new Set(out)].filter((t) => lintText(t).length === 0).slice(0, 3);
  return { source, variants: ok };
}

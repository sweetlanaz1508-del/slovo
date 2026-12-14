import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { getDb } from './db.js';
import { badRequest, notFound } from './util.js';
import { activeMemory, logMessage, recentMessages } from './family.js';

// Цифровой учитель. Источник знаний: проверенная база SLOVO. Нейросеть только ведёт диалог.
// Модель подключается настройками (переменные среды) и заменяется без правок кода.
//   SLOVO_LLM_URL   адрес API, совместимого с OpenAI (…/v1)
//   SLOVO_LLM_KEY   ключ
//   SLOVO_LLM_MODEL название модели
// Без настроек работает «сценарный» учитель: правила и подсказки без нейросети.

const PERSONAS_PATH = join(process.cwd(), 'content', 'teacher', 'personas.json');
let personaCache = null;
function loadPersonas() {
  if (!personaCache) {
    try { personaCache = JSON.parse(readFileSync(PERSONAS_PATH, 'utf8')); } catch { personaCache = { personas: [], default: '' }; }
  }
  return personaCache;
}
export const personaList = () => loadPersonas().personas.map(({ id, name, card, palette }) => ({ id, name, card, palette }));
export const isPersona = (id) => loadPersonas().personas.some((p) => p.id === id);
// Старые значения (сова, лис, кот, пусто) = учитель по умолчанию, пока ребёнок не выбрал личность.
export function persona(id) {
  const d = loadPersonas();
  return d.personas.find((p) => p.id === id) || d.personas.find((p) => p.id === d.default) || { id: '', name: 'Учитель SLOVO', hello: 'Привет! Я цифровой учитель SLOVO. Давай разберёмся вместе.', style: '', lines: {}, palette: null };
}

const STYLE_PATH = join(process.cwd(), 'content', 'teacher', 'style.md');
export const styleText = () => (existsSync(STYLE_PATH) ? readFileSync(STYLE_PATH, 'utf8') : '');

// Из сообщений ребёнка убираем телефоны, почту и ссылки: в модель уходит минимум данных.
export function redact(text) {
  return String(text || '')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[почта]')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, '[номер]')
    .replace(/https?:\/\/\S+/gi, '[ссылка]')
    .slice(0, 800);
}

function childContext(studentId) {
  const row = getDb().prepare(`SELECT s.grade, c.alias, c.character FROM students s
    LEFT JOIN family_children c ON c.student_id = s.id WHERE s.id = ?`).get(studentId);
  if (!row) throw notFound('Ученик не найден');
  return { grade: row.grade, alias: row.alias || 'ученик', character: row.character || '' };
}

function ageBand(grade) {
  const g = Number(grade) || 5;
  if (g <= 2) return '1–2 класс: очень простые слова, короткие фразы, один шаг за раз, больше примеров, без академических терминов.';
  if (g <= 4) return '3–4 класс: простые слова, термины вводить постепенно, короткие объяснения с примером.';
  if (g <= 6) return '5–6 класс: ясно и по делу, допустимы термины с пояснением, больше самостоятельных попыток.';
  if (g <= 8) return '7–8 класс: уважительный тон старшего подростка, без детских оборотов, требуй обоснования.';
  return '9–11 класс: говори как со взрослым, точными формулировками, без инфантильности; учитывай подготовку к экзаменам.';
}

export function buildSystemPrompt(ctx, memory, task) {
  const ch = persona(ctx.character);
  const mem = memory.length ? memory.map((m) => `- (${m.kind === 'fact' ? 'факт' : 'гипотеза'}) ${m.text}`).join('\n') : '- пока нет записей';
  return [
    `Ты — цифровой учитель русского языка SLOVO. Тебя зовут ${ch.name}. Ты не человек и не выдаёшь себя за человека.`,
    `Ученик: ${ctx.alias}, ${ctx.grade} класс. Говори просто, по возрасту, на «ты», тепло и спокойно.`,
    'Правила работы:',
    '- Пиши коротко: 1–3 предложения, одна мысль за раз.',
    '- Не называй правильный ответ сразу. Сначала задай наводящий вопрос, затем дай подсказку, затем разбери.',
    '- Опирайся только на правило и задание, которые даны ниже. Если их нет или ты не уверен, скажи об этом и предложи спросить репетитора.',
    '- Не выдумывай правил и примеров, которых не знаешь наверняка.',
    '- Не пиши за ребёнка сочинения и не решай всё целиком.',
    '- Не спрашивай и не повторяй личные данные ребёнка.',
    '- Хвали за конкретные действия, ошибку называй спокойно.',
    'Что известно о ребёнке (факт — подтверждено, гипотеза — предположение):',
    mem,
    task ? `Сейчас ребёнок работает над темой «${task.topic || ''}». Задание: «${task.text || ''}». Инструкция: «${task.instr || ''}».` : 'Конкретного задания сейчас нет.',
    'Единый стандарт для всех учителей SLOVO: личность меняет только форму общения, но не правильность содержания, критерии проверки и правила безопасности. Не хвали за неверное решение и не упрощай требования ради приятного разговора.',
    `Возраст: ${ageBand(ctx.grade)}`,
    'Границы: ты цифровой учитель, а не друг, психолог или врач. Не ставь диагнозов и не давай ярлыков («ленивый», «невнимательный»). Не формируй привязанность, не говори, что только ты понимаешь ребёнка, не проси хранить секреты от родителей, не изображай обиду и не вызывай чувство вины, если ребёнок не хочет заниматься. При неуверенности честно скажи об этом и предложи обсудить с родителем или репетитором.',
    `Личность «${ch.name}»: ${ch.style || 'спокойный и доброжелательный'}`,
    'Манера речи:',
    styleText(),
  ].join('\n');
}

// Сценарный учитель: работает без нейросети. Не даёт ответ, подсказывает и возвращает к заданию.
export function scriptReply(text, task, ctx) {
  const t = String(text || '').toLowerCase();
  const ch = persona(ctx.character);
  if (/привет|здравств|добрый/.test(t)) return ch.hello;
  if (/ответ|скажи|подскажи|не знаю|не понима|помоги/.test(t)) {
    const hints = ch.lines && ch.lines.hint;
    return task && task.text
      ? (hints && hints.length ? hints[Math.floor(Math.random() * hints.length)] + ' Правило рядом с заданием, можно открыть его.' : 'Давай по шагам. Сначала прочитай задание ещё раз и найди слово, в котором сомневаешься. Что ты уже знаешь про это правило? Открой правило слева, оно рядом с заданием.')
      : 'Давай начнём с урока: нажми «Начать урок», и я помогу с первым заданием.';
  }
  if (/спасибо/.test(t)) return 'Пожалуйста! Продолжим?';
  return task && task.text
    ? 'Хорошо. Попробуй сам, а потом расскажи, как ты рассуждал. Мне важно понять твою мысль.'
    : 'Расскажи, что у тебя получается хуже всего, и я предложу, с чего начать.';
}

async function llmReply(messages) {
  const url = String(process.env.SLOVO_LLM_URL || '').replace(/\/+$/, '');
  const key = process.env.SLOVO_LLM_KEY;
  const model = process.env.SLOVO_LLM_MODEL;
  if (!url || !key || !model) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(`${url}/chat/completions`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 300 }),
    });
    if (!r.ok) throw new Error(`LLM ${r.status}`);
    const d = await r.json();
    const out = String(d?.choices?.[0]?.message?.content || '').trim();
    return out || null;
  } catch (e) {
    console.error('[slovo] нейросеть недоступна, работает сценарный учитель:', e.message);
    return null;
  } finally { clearTimeout(timer); }
}

export async function teacherReply(studentId, body = {}) {
  const text = redact(body.text).trim();
  if (!text) throw badRequest('Напишите сообщение');
  const ctx = childContext(studentId);
  const task = body.task && typeof body.task === 'object'
    ? { topic: String(body.task.topic || '').slice(0, 120), text: String(body.task.text || '').slice(0, 400), instr: String(body.task.instr || '').slice(0, 200) } : null;
  const history = recentMessages(studentId, 8).filter((m) => m.role !== 'system');
  const messages = [
    { role: 'system', content: buildSystemPrompt(ctx, activeMemory(studentId), task) },
    ...history.map((m) => ({ role: m.role === 'child' ? 'user' : 'assistant', content: m.text })),
    { role: 'user', content: text },
  ];
  logMessage(studentId, 'child', text);
  const viaModel = await llmReply(messages);
  const reply = viaModel || scriptReply(text, task, ctx);
  logMessage(studentId, 'teacher', reply);
  return { reply, name: persona(ctx.character).name, engine: viaModel ? 'model' : 'script' };
}

export function teacherHistory(studentId) {
  const ctx = childContext(studentId);
  const ch = persona(ctx.character);
  return { name: ch.name, hello: ch.hello, character: ctx.character || '', chosen: isPersona(ctx.character), lines: ch.lines || {}, palette: ch.palette || null, personas: personaList(), messages: recentMessages(studentId, 30).filter((m) => m.role !== 'system').map((m) => ({ role: m.role, text: m.text })) };
}

export function chooseTeacher(studentId, id) {
  if (!isPersona(id)) throw badRequest('Такого учителя нет');
  childContext(studentId);
  getDb().prepare('UPDATE family_children SET character = ? WHERE student_id = ?').run(id, studentId);
  return teacherHistory(studentId);
}

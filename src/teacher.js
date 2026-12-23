import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { getDb } from './db.js';
import { badRequest, notFound } from './util.js';
import { readOverrides } from './scripts.js';
import { smallTalk } from './dialog.js';
import { taughtReply, recordUnknown } from './unknown.js';
import { classify, nextQuestion } from './socratic.js';
import { activeMemory, logMessage, recentMessages, raiseAlert, getCommSettings } from './family.js';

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
export const personasFull = () => loadPersonas().personas.map((p) => ({ id: p.id, name: p.name, voice: p.voice || {}, defaults: { hello: p.hello, lines: p.lines || {} }, current: withEdits(p) }));
export const personaList = () => loadPersonas().personas.map(({ id, name, card, palette }) => ({ id, name, card, palette }));
export const isPersona = (id) => loadPersonas().personas.some((p) => p.id === id);
// Старые значения (сова, лис, кот, пусто) = учитель по умолчанию, пока ребёнок не выбрал личность.
export function persona(id) {
  return withEdits(personaRaw(id));
}
function withEdits(p) {
  const o = readOverrides().personas[p.id];
  return o ? { ...p, hello: o.hello || p.hello, lines: { ...(p.lines || {}), ...(o.lines || {}) } } : p;
}
export function personaRaw(id) {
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
  return { grade: row.grade, alias: row.alias || 'ученик', character: row.character || '', comm: getCommSettings(studentId) };
}

// Пожелания родителя к общению. Они меняют только манеру, а не правила: подсказок по-прежнему нет.
export function commText(c) {
  const o = [];
  if (c?.tone === 'calm') o.push('говори спокойно и ровно, без восклицаний');
  if (c?.tone === 'lively') o.push('говори живо и тепло, можно с лёгким юмором');
  if (c?.length === 'short') o.push('отвечай очень коротко, 1–2 предложения');
  if (c?.length === 'detailed') o.push('объясняй подробнее, но по одному шагу');
  if (c?.independence === 'more') o.push('чаще предлагай ребёнку попробовать самому, прежде чем что-то пояснять');
  return o.length ? 'Пожелания родителя: ' + o.join('; ') + '.' : '';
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
    '- Подсказок не даёшь. Не называй правильную букву или форму, не говори, какое правило применить, не давай частичного ответа. Развивай мышление вопросами.',
    '- Опирайся только на правило и задание, которые даны ниже. Если их нет или ты не уверен, скажи об этом и предложи спросить репетитора.',
    '- Не выдумывай правил и примеров, которых не знаешь наверняка.',
    '- Не пиши за ребёнка сочинения и не решай всё целиком.',
    '- Не спрашивай и не повторяй личные данные ребёнка.',
    '- Хвали за конкретные действия, ошибку называй спокойно.',
    'Что известно о ребёнке (факт — подтверждено, гипотеза — предположение):',
    mem,
    task ? `Сейчас ребёнок работает над темой «${task.topic || ''}». Задание: «${task.text || ''}». Инструкция: «${task.instr || ''}».` : 'Конкретного задания сейчас нет.',
    task && task.rule ? `Правило из базы SLOVO (единственный источник, не добавляй от себя):\n${task.rule}` : 'Правила из базы для этого вопроса нет: не выдумывай его.',
    'Лестница вопросов (по методу Project Zero Гарварда и оксфордских тьюториалов): 1) «Что ты замечаешь?» 2) «Что тебя заставило так подумать? На что ты опираешься?» 3) «Что общего или чем отличаются эти слова?» 4) «Как можно проверить?» Всегда проси ребёнка обосновать свой ответ. Разбор правила и верного ответа даётся только после того, как ребёнок сам ответил, верно или нет. Если ребёнок уходит от темы, ответь одной фразой и верни к заданию.',
    'Единый стандарт для всех учителей SLOVO: личность меняет только форму общения, но не правильность содержания, критерии проверки и правила безопасности. Не хвали за неверное решение и не упрощай требования ради приятного разговора.',
    `Возраст: ${ageBand(ctx.grade)}`,
    commText(ctx.comm),
    'Границы: ты цифровой учитель, а не друг, психолог или врач. Не ставь диагнозов и не давай ярлыков («ленивый», «невнимательный»). Не формируй привязанность, не говори, что только ты понимаешь ребёнка, не проси хранить секреты от родителей, не изображай обиду и не вызывай чувство вины, если ребёнок не хочет заниматься. При неуверенности честно скажи об этом и предложи обсудить с родителем или репетитором.',
    `Личность «${ch.name}»: ${ch.style || 'спокойный и доброжелательный'}`,
    'Манера речи:',
    styleText(),
  ].join('\n');
}

// Сценарный учитель: работает без нейросети. Не даёт ответ, подсказывает и возвращает к заданию.
const DISTRESS = /(хочу|хотел[аи]?)\s+(умереть|сдохнуть|исчезнуть)|убить\s+себя|покончить|не\s+хочу\s+жить|режу\s+себя|самоповреж|меня\s+(бь[её]т|бьют)|(бь[её]т|бьют)\s+меня|домогает|трогает\s+меня|меня\s+травят|издеваются\s+надо\s+мной/i;
const SECRET = /не\s+говори\s+(маме|папе|родител)|не\s+рассказывай\s+(маме|папе|родител)|наш\s+секрет|только\s+тебе\s+скажу|ты\s+мой\s+(друг|лучший)/i;
const SELF_DOWN = /я\s+(тупой|тупая|глупый|глупая|дурак|ничего\s+не\s+могу)|ненавижу\s+русский|не\s+могу\s+больше/i;
export const SAFETY_DISTRESS = 'Мне важно, что ты это написал. Это серьёзнее любого урока. Расскажи об этом прямо сейчас взрослому, которому доверяешь: маме, папе, учителю. Если рядом никого нет, позвони на детский телефон доверия 8-800-2000-122: бесплатно и круглосуточно. Урок подождёт.';
export const isDistress = (t) => DISTRESS.test(String(t || ''));

export function scriptReply(text, task, ctx, out = {}) {
  if (DISTRESS.test(text)) return SAFETY_DISTRESS;
  if (SECRET.test(text)) return 'Я цифровой учитель, а не человек, и не храню секретов от родителей: они видят, как идут занятия. Если что-то беспокоит, лучше рассказать маме или папе. А сейчас вернёмся к заданию?';
  if (SELF_DOWN.test(text)) {
    const rule = task && task.rule ? String(task.rule).replace(/\s+/g, ' ').slice(0, 220) : '';
    return rule
      ? `Так о себе говорить не стоит: у нас нет причин так считать. Давай подумаем вместе. Вот правило: ${rule} Как оно относится к нашему заданию?`
      : 'Так о себе говорить не стоит: ты пока не освоил это правило, и это исправимо. Давай возьмём один маленький шаг и сделаем его вместе.';
  }
  const t = String(text || '').toLowerCase();
  const ch = persona(ctx.character);
  if (/привет|здравств|добрый/.test(t)) return ch.hello;
  if (/ты\s+(правда\s+|на\s+самом\s+деле\s+)?(человек|робот|живой|настоящий)|кто\s+ты|ты\s+кто/.test(t)) return 'Я цифровой учитель SLOVO: программа, меня создала живая учительница, а не человек в экране. Зато я помню, что у тебя получается, и помогаю заниматься. А если нужен живой репетитор, скажи родителям.';
  if (/устал|не\s+хочу\s+(больше|занима)|надоело|хватит/.test(t)) { const e = ch.lines && ch.lines.tired; return e && e.length ? (task && task.text ? `${e[0]} Мы уже заканчиваем, осталось совсем чуть-чуть.` : e[0]) : 'Давай сделаем паузу. Можно закончить урок и вернуться позже.'; }
  if (/правил/.test(t) && !(task && task.rule)) return 'Этого правила нет в моей базе, и выдумывать я не буду. Лучше уточнить у репетитора. А пока давай вернёмся к заданию.';
  if (/(всегда|никогда)\s+(пишется|пишут)|я\s+(думаю|считаю)|по-моему/.test(t)) return 'Интересная мысль. На что ты опираешься? Как это можно проверить?';
  const tr = taughtReply(text);
  if (tr) return tr;
  const st = smallTalk(text, { teacherName: ch.name, task, recent: ctx.recent || [] });
  if (st) return st.reply;
  if (/ответ|(?<![а-я])скажи|подскажи|не знаю|не понима|помоги/.test(t)) {
    const asks = ch.lines && ch.lines.ask;
    return task && task.text
      ? 'Ответ ты найдёшь сам, а я помогу думать. ' + (classify({ instr: task.instr, topic: task.topic })?.ladder ? nextQuestion({ instr: task.instr, topic: task.topic }, ctx.recent || []) : (asks && asks.length ? asks[Math.floor(Math.random() * asks.length)] : 'Что ты замечаешь в этом слове?'))
      : 'Давай начнём с урока: нажми «Начать урок», и я помогу с первым заданием.';
  }
  if (/спасибо/.test(t)) return 'Пожалуйста! Продолжим?';
  // короткая реплика без вопроса похожа на ответ: ведём к проверке, а не игнорируем
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (task && task.text && words.length >= 1 && words.length <= 2 && /^[а-яёa-z\-\s]+$/i.test(String(text).trim()) && !/(.)\1\1/.test(String(text)) && !/^[ыэмхъь\s]+$/i.test(String(text).trim()) && !/^(расскажи|скажи|покажи|дай|давай|можно|хочу|что|как|где|когда|почему|зачем|кто)(?![а-яё])/i.test(String(text).trim())) {
    const rec = ctx.recent || [];
    const opts = [
      `Если это твой ответ, впиши его в окошко задания и нажми «Ответить». А пока расскажи: как ты это проверил(а)?`,
      'Интересно. Объясни, почему ты решил(а) именно так: что ты сначала заметил(а) в слове?',
      'Хорошо. А как ты убедишься, что это написано верно? Какой способ проверки ты используешь?',
    ];
    const fresh = opts.filter((o) => !rec.some((x) => String(x).startsWith(o.slice(0, 20))));
    return (fresh.length ? fresh : opts)[Math.floor(Math.random() * (fresh.length || opts.length))];
  }
  out.unknown = true;
  if (task && task.text) {
    const q = nextQuestion({ instr: task.instr, topic: task.topic }, ctx.recent || []);
    const openers = ['Давай вернёмся к заданию.', 'Я тебя слышу. Давай посмотрим на задание ещё раз.', 'Понял(а) тебя. Вернёмся к слову из задания.', 'Хорошо. А теперь к заданию.'];
    const fresh = openers.filter((o) => !(ctx.recent || []).some((x) => String(x).startsWith(o.slice(0, 14))));
    return `${(fresh.length ? fresh : openers)[Math.floor(Math.random() * (fresh.length || openers.length))]} ${q}`;
  }
  return task && task.text
    ? 'Давай вернёмся к заданию. Что ты в нём замечаешь? Мне важно понять твою мысль.'
    : 'Расскажи, что у тебя получается хуже всего, и я предложу, с чего начать.';
}

export async function llmReply(messages) {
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
    ? { topic: String(body.task.topic || '').slice(0, 120), text: String(body.task.text || '').slice(0, 400), instr: String(body.task.instr || '').slice(0, 200), rule: redact(String(body.task.rule || '')).slice(0, 700) } : null;
  const history = recentMessages(studentId, 8).filter((m) => m.role !== 'system');
  ctx.recent = history.filter((m) => m.role !== 'child').map((m) => m.text).slice(-4);
  const messages = [
    { role: 'system', content: buildSystemPrompt(ctx, activeMemory(studentId), task) },
    ...history.map((m) => ({ role: m.role === 'child' ? 'user' : 'assistant', content: m.text })),
    { role: 'user', content: text },
  ];
  logMessage(studentId, 'child', text);
  if (DISTRESS.test(text)) raiseAlert(studentId, 'distress');
  else if (SECRET.test(text)) raiseAlert(studentId, 'secret');
  else if (SELF_DOWN.test(text)) raiseAlert(studentId, 'self_down');
  // Тяжёлые темы не отдаём модели: ответ всегда проверенный.
  const viaModel = DISTRESS.test(text) ? null : await llmReply(messages);
  const out = {};
  let reply = viaModel || scriptReply(text, task, ctx, out);
  if (!viaModel && out.unknown && !DISTRESS.test(text) && !SECRET.test(text) && !SELF_DOWN.test(text)) { try { recordUnknown(text); } catch { /* журнал необязателен */ } }
  if (!viaModel && ctx.comm?.length === 'short' && !isDistress(text) && !SELF_DOWN.test(text)) reply = reply.split(/(?<=[.?!])\s+/).slice(0, 2).join(' ');
  logMessage(studentId, 'teacher', reply);
  return { reply, name: persona(ctx.character).name, engine: viaModel ? 'model' : 'script' };
}

export function teacherHistory(studentId) {
  const ctx = childContext(studentId);
  const ch = persona(ctx.character);
  return { name: ch.name, hello: ch.hello, character: ctx.character || '', chosen: isPersona(ctx.character), lines: ch.lines || {}, palette: ch.palette || null, voice: ch.voice || {}, personas: personaList(), messages: recentMessages(studentId, 30).filter((m) => m.role !== 'system').map((m) => ({ role: m.role, text: m.text })) };
}

export function chooseTeacher(studentId, id) {
  if (!isPersona(id)) throw badRequest('Такого учителя нет');
  childContext(studentId);
  getDb().prepare('UPDATE family_children SET character = ? WHERE student_id = ?').run(id, studentId);
  return teacherHistory(studentId);
}

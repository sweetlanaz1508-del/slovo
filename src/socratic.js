// Запрограммированный разбор ошибки без нейросети: по ответу ребёнка и ключу определяем вид ошибки
// и задаём вопрос, который заставляет думать. Ответ и правило здесь не раскрываются никогда.
const norm = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е').trim();
const letters = (s) => norm(s).replace(/[^a-zа-я0-9]/g, '');
const words = (s) => norm(s).split(/[^a-zа-я0-9-]+/).filter(Boolean);

function editDistance(a, b) {
  const m = a.length; const n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Вид ошибки: empty | form (регистр, знаки, ё) | spacing (слитно/раздельно) | letter (одна буква) | count (не хватает или лишние слова) | other. */
export function diagnose(key, answer) {
  const k = String(key ?? ''); const a = String(answer ?? '');
  if (!a.trim()) return 'empty';
  if (letters(k) === letters(a)) return letters(k) === letters(a) && (words(k).length !== words(a).length || words(k).join('') !== words(a).join('')) ? 'spacing' : 'form';
  if (words(k).length !== words(a).length) return 'count';
  if (letters(k).length >= 3 && editDistance(letters(k), letters(a)) === 1) return 'letter';
  return 'other';
}

// Вопросы по ступеням: 0 «что замечаешь», 1 «на что опираешься», 2 «как проверить». Ни один не содержит ответа.
const Q = {
  empty: ['Что в задании ты видишь в первую очередь?', 'С чего ты начнёшь, если разобьёшь задание на части?'],
  form: ['Перечитай свой ответ. Всё ли оформлено так, как просит задание: заглавные, знаки, точки?', 'Какие знаки или буквы в твоём ответе ты проверил(а) последними, а какие пропустил(а)?'],
  spacing: ['Посмотри, как ты записал(а) слова: слитно или раздельно. На что ты опираешься, выбирая?', 'Какой вопрос можно задать к этому слову, чтобы понять, одно оно или два?'],
  letter: ['Ты почти справился(лась). Найди в своём ответе слово, в котором ты сомневался(лась). Какая в нём часть слова вызывает вопрос?', 'Как проверить эту букву? Подумай, какое слово или форма могут помочь, и попробуй проверить.'],
  count: ['Сравни число слов в задании и в твоём ответе. Что ты замечаешь?', 'Все ли слова из задания ты учёл(а)? Ничего ли не потерял(а) и не добавил(а) лишнего?'],
  other: ['Что ты замечаешь в задании? О чём оно, что тут надо определить?', 'На какое правило ты опираешься, давая этот ответ? Что в слове или предложении тебя убедило?'],
};

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readOverrides } from './scripts.js';

let baseCache = null;
const baseFamilies = () => (baseCache ||= (() => { try { return JSON.parse(readFileSync(join(process.cwd(), 'content', 'teacher', 'questions.json'), 'utf8')).families; } catch { return []; } })());
const rx = new Map();
const re = (src) => { if (!rx.has(src)) { try { rx.set(src, new RegExp(src, 'i')); } catch { rx.set(src, /$^/); } } return rx.get(src); };

/** Все семьи вопросов с учётом правок владельца: своя правка заменяет базовый текст, свои семьи идут первыми. */
export function families() {
  const o = readOverrides();
  const base = baseFamilies().map((f) => ({ ...f, ...(o.families[f.id] || {}), edited: !!o.families[f.id], custom: false }));
  const mine = (o.custom || []).map((f) => ({ ...f, edited: false, custom: true }));
  return [...mine, ...base];
}

/** Какая семья вопросов подходит заданию: сначала по названию и инструкции, затем по теме и меткам. */
export function classify(ctx = {}) {
  // семьи с отметкой fallback берутся только если не подошла ни одна основная
  const all = families();
  const first = `${ctx.kind || ''} ${ctx.instr || ''}`; const second = `${ctx.tags || ''} ${ctx.topic || ''}`;
  const pick = (fs) => fs.find((f) => re(f.match).test(first)) || fs.find((f) => re(f.match).test(second)) || null;
  return pick(all.filter((f) => !f.fallback)) || pick(all.filter((f) => f.fallback));
}

export function questionFor(kind, level = 0, topic = '', ctx = null) {
  const fam = ctx ? classify(ctx) : null;
  const generic = Q[kind] || Q.other;
  const pickGeneric = generic[Math.max(0, Math.min(generic.length - 1, Number(level) || 0))];
  const precise = ['empty', 'form', 'spacing', 'count'].includes(kind);
  // лестница наводящих вопросов: 0 «что видишь», 1 «какой признак», 2 «как проверить», 3 «что из этого следует»
  const lad = Array.isArray(fam?.ladder) && fam.ladder.length ? fam.ladder : null;
  const step = lad ? lad[Math.min(lad.length - 1, level >= 1 ? level + 1 : 0)] : null;
  const q = precise && level < 1 ? pickGeneric : (step || (level >= 1 ? (fam?.q1 || pickGeneric) : (precise ? pickGeneric : (fam?.q0 || pickGeneric))));
  // вторая ступень привязана к теме урока: напоминает, где искать опору, но правило не называет
  return level >= 1 && topic ? `Мы сейчас в теме «${topic}». ${q}` : q;
}
export const restateFor = (ctx) => classify(ctx)?.restate || 'Скажи правило своими словами. От чего зависит выбор?';
export const ERROR_KINDS = Object.keys(Q);

/** Следующий наводящий вопрос в свободном разговоре: берём ту ступень лестницы, которую учитель ещё не задавал. */
export function nextQuestion(ctx = {}, recent = []) {
  const fam = classify(ctx);
  const steps = (Array.isArray(fam?.ladder) && fam.ladder.length ? fam.ladder : [fam?.q0, fam?.q1]).filter(Boolean);
  if (!steps.length) return 'Что ты замечаешь в этом слове?';
  const said = (st) => recent.some((x) => String(x).includes(String(st).slice(0, 30)));
  const next = steps.find((st) => !said(st));
  if (next) return next;
  // лестница пройдена, а мысль не сложилась: живой учитель меняет ход, а не повторяет вопрос
  const stuck = [
    'Мы прошли несколько шагов, а ответ пока не складывается. Это нормально. Посмотри на правило на доске: какое слово из него есть и в нашем задании?',
    'Давай рискнём: ответь так, как тебе кажется, и нажми «Ответить». Ошибка не страшна, мы её разберём вместе и ещё раз вернёмся к этому слову.',
    'Давай возьмём паузу и вдохнём. Прочитай слово ещё раз вслух, медленно. Что ты слышишь и что видишь?',
    'Бывает, что задание не поддаётся с первого раза. Придумай своё слово на это же правило: получится ли у тебя с ним?',
    'Запиши ответ, как ты его слышишь, и нажми «Ответить». Если будет ошибка, я помогу её разобрать, это тоже учёба.',
  ];
  return stuck.find((st) => !said(st)) || ''; // всё уже сказано: лучше помолчать, чем повторять
}

/** Все ступени наводящих вопросов для задания (для режима «делаем вместе»). */
export function guideSteps(ctx = {}) {
  const fam = classify(ctx);
  return (Array.isArray(fam?.ladder) && fam.ladder.length ? fam.ladder : [fam?.q0, fam?.q1]).filter(Boolean);
}

// Поиск раскрытия ответов в ТЕКСТЕ преподавателя (подсказки, названия навыков, условия заданий).
// Консервативный фильтр, а не гарантия: ограничения перечислены в docs/LIMITATIONS.md.
import { BANNED_FEEDBACK_STEMS } from './constants.js';
import { normalizeText, containsPhrase, skeleton, tokens, asciiDigits } from './text.js';

const NUMERALS = {
  ноль: 0, один: 1, одна: 1, одно: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10,
  одиннадцать: 11, двенадцать: 12, тринадцать: 13, четырнадцать: 14, пятнадцать: 15, шестнадцать: 16, семнадцать: 17, восемнадцать: 18, девятнадцать: 19,
  двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90,
  сто: 100, двести: 200, триста: 300, четыреста: 400, пятьсот: 500, шестьсот: 600, семьсот: 700, восемьсот: 800, девятьсот: 900,
  тысяча: 1000, тысячи: 1000, половина: 0.5, четверть: 0.25, полтора: 1.5
};
const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const romanValue = (s) => { let v = 0; for (let i = 0; i < s.length; i++) { const a = ROMAN[s[i]], b = ROMAN[s[i + 1]]; v += b > a ? -a : a; } return v; };

const hasStem = (toks, stem) => toks.some((w) => w.startsWith(stem));
const textOf = (list, id) => { const x = list?.find((y) => y.id === id); return x?.text ?? x?.label ?? ''; };

export function collectSecrets(tasks) {
  const S = { phrases: new Set(), rubrics: [], pairs: [], numbers: [] };
  const add = (a) => { const n = skeleton(a); if (n.length >= 2) S.phrases.add(n); };
  for (const t of tasks) {
    for (const a of Array.isArray(t.accepted) ? t.accepted : []) add(a);
    if (Array.isArray(t.criteria)) S.rubrics.push(t.criteria.map((c) => (Array.isArray(c.anyOf) ? c.anyOf : []).map((st) => normalizeText(st)).filter((x) => x.length >= 3)));
    if (t.type === 'single_choice') add(textOf(t.options, t.correct));
    if (t.type === 'multi_choice') for (const id of t.correct ?? []) add(textOf(t.options, id));
    if (t.type === 'numeric') S.numbers.push({ value: Math.abs(t.correct), tol: t.toleranceType === 'rel' ? (t.tolerance ?? 0) * Math.abs(t.correct) : (t.tolerance ?? 0) });
    if (t.type === 'matching') for (const l of t.left ?? []) S.pairs.push([skeleton(l.text ?? l.label), skeleton(textOf(t.right, t.correct?.[l.id]))]);
    if (t.type === 'classification') for (const i of t.items ?? []) S.pairs.push([skeleton(i.text ?? i.label), skeleton(textOf(t.categories, t.correct?.[i.id]))]);
    if (t.type === 'sequence') for (let k = 0; k + 1 < (t.correctOrder ?? []).length; k++) S.pairs.push([skeleton(textOf(t.items, t.correctOrder[k])), skeleton(textOf(t.items, t.correctOrder[k + 1]))]);
  }
  S.pairs = S.pairs.filter(([a, b]) => a.length >= 2 && b.length >= 2);
  return S;
}

// Все числа, которые читатель может извлечь из текста: цифры любых систем, дроби, прописью, римские; знак игнорируется.
export function numbersIn(raw) {
  const t = asciiDigits(raw).replace(/(\d)[\s  ](?=\d{3}(?!\d))/g, '$1');
  const nums = [];
  for (const m of t.matchAll(/(\d+)\s*\/\s*(\d+)/g)) if (Number(m[2]) !== 0) nums.push(Number(m[1]) / Number(m[2]));
  for (const m of t.matchAll(/\d+(?:[.,]\d+)?|[.,]\d+/g)) {
    nums.push(Number(m[0].replace(',', '.')));
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(m[0])) nums.push(Number(m[0].replace(/[.,]/g, '')));   // «1.000» / «1,000» как тысяча
  }
  for (const m of t.matchAll(/(?<![A-Za-zА-Яа-я])[IVXLCDM]{1,8}(?![A-Za-zА-Яа-я])/g)) nums.push(romanValue(m[0]));
  const toks = tokens(normalizeText(t));
  let acc = 0, run = [];
  const flush = () => { if (run.length) nums.push(...run, acc); acc = 0; run = []; };
  for (const w of toks) {
    if (Object.hasOwn(NUMERALS, w)) { const v = NUMERALS[w]; if (v === 1000 && acc > 0 && acc < 1000) acc *= 1000; else acc += v; run.push(v); } else flush();
  }
  flush();
  return nums.filter(Number.isFinite).map(Math.abs);
}

// Возвращает коды причин (без самих секретов).
export function leakReasons(raw, secrets, { numbers = true, rubrics = true, banned = true } = {}) {
  const reasons = [];
  const n = skeleton(raw);
  const toks = tokens(n);
  if (banned && BANNED_FEEDBACK_STEMS.some((s) => hasStem(toks, normalizeText(s)))) reasons.push('banned_label');
  const squashed = n.replace(/\s/g, '');
  for (const p of secrets.phrases) {
    if (p.includes(' ')) {
      if (containsPhrase(n, p) || (p.replace(/\s/g, '').length >= 5 && squashed.includes(p.replace(/\s/g, '')))) { reasons.push('answer'); break; }
      continue;
    }
    // однословный ответ: слово или его форма по основе (от 4 букв — без последней буквы); короткие (2–3 буквы) — только точное слово
    const stem = p.length >= 4 ? p.slice(0, Math.max(3, p.length - (p.length >= 7 ? 2 : 1))) : p;
    if (toks.some((w) => (p.length >= 4 ? w.startsWith(stem) : w === p)) || (p.length >= 5 && squashed.includes(stem))) { reasons.push('answer'); break; }
  }
  // Критерии: общие слова предметной области — не утечка. Утечка — основы минимум двух критериев одного задания
  // (или единственного критерия, если он один).
  if (rubrics && secrets.rubrics.some((rub) => rub.filter((stems) => stems.some((st) => hasStem(toks, st))).length >= Math.min(2, rub.length))) reasons.push('criteria');
  if (secrets.pairs.some(([a, b]) => n.includes(a) && n.includes(b))) reasons.push('relation');
  if (numbers) {
    const nums = numbersIn(raw);
    if (nums.some((x) => secrets.numbers.some((s) => Math.abs(x - s.value) <= s.tol + 1e-9))) reasons.push('numeric_answer');
  }
  return [...new Set(reasons)];
}

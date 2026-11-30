// Нормализация текста и расстояние Левенштейна. Без внешних зависимостей.

export const DEFAULT_NORMALIZATION = Object.freeze({
  caseSensitive: false,
  foldYo: true,            // ё = е
  stripPunctuation: true
});

export function normalizeText(value, opts = {}) {
  const o = { ...DEFAULT_NORMALIZATION, ...opts };
  let s = String(value ?? '').normalize('NFKC').replace(/[­​‌‍﻿]/g, '');
  if (!o.caseSensitive) s = s.toLowerCase();
  if (o.foldYo) s = s.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  if (o.stripPunctuation) s = s.replace(/[^\p{L}\p{N}\s-]/gu, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// Целое слово/фраза внутри нормализованного текста.
export function containsPhrase(haystack, needle) {
  if (!needle) return false;
  return (` ${haystack} `).includes(` ${needle} `);
}

// Слова нормализованного текста.
export const tokens = (s) => (s ? s.split(' ') : []);

// Детерминированный генератор (mulberry32) и хэш строки — для воспроизводимого перемешивания в ученическом виде.
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seededShuffle(list, seedStr) {
  let a = hashString(seedStr) || 1;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = list.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

// Строгая проверка даты ISO 8601 (Date.parse принимает «5», «Oct 5» и т.п.).
const ISO = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
export const isIsoDate = (s) => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(s));

// Любые десятичные цифры Unicode (арабско-индийские, деванагари, полной ширины…) → ASCII.
export function asciiDigits(str) {
  return String(str).normalize('NFKC').replace(/\p{Nd}/gu, (ch) => {
    let cp = ch.codePointAt(0), start = cp;
    while (/\p{Nd}/u.test(String.fromCodePoint(start - 1))) start--;
    return String((cp - start) % 10);
  });
}

// Похожие латинские буквы → кириллица. Используется ТОЛЬКО при поиске утечек в тексте преподавателя.
const HOMOGLYPH = { a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н' };

// «Скелет» текста: невидимые символы убраны, гомоглифы → кириллица, дефисы/точки/подчёркивания как пробелы,
// подряд идущие одиночные буквы («в о д ы», «в-о-д-ы») склеены в слово.
export function skeleton(value) {
  let n = normalizeText(String(value ?? '').replace(/[​-‏⁠-⁤‪-‮­﻿́]/g, '').replace(/[-‐-―_.*]/g, ' '));
  n = n.replace(/[a-z]/g, (ch) => HOMOGLYPH[ch] ?? ch);
  const out = []; let run = '';
  for (const w of n.split(' ')) {
    if (w.length === 1 && /\p{L}/u.test(w)) run += w;
    else { if (run) { out.push(run); run = ''; } if (w) out.push(w); }
  }
  if (run) out.push(run);
  return out.join(' ');
}

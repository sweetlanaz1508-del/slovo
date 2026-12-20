// Сверка ключей упражнений: ищет в ответах то, чего в русской орфографии быть не может, и несходство ключа с заданием.
// Запуск: node scripts/audit-keys.mjs [--json] [--grade=5]
// Это САМОПРОВЕРКА БЕЗ СЛОВАРЯ: она ловит явные ошибки, но не доказывает правильность. Орфографию слов проверяет человек или словарь.
import { readFileSync, readdirSync } from 'node:fs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const only = args.find((a) => a.startsWith('--grade='))?.split('=')[1];

const V = 'аеёиоуыэюя';
const WORD = /[а-яё-]+/gi;
// Исключения: заимствования и редкие слова, где «невозможное» сочетание существует.
const EXC_ZHSHYU = /(брошюр|парашют|жюри|жюль|пшю)/;

// Невозможное в слове русского языка. code → [шаблон, пояснение]
const IMPOSSIBLE = [
  ['sign-after-vowel', new RegExp(`[${V}][ъь]`), 'ъ или ь после гласной'],
  ['sign-at-start', /^[ъь]/, 'ъ или ь в начале слова'],
  ['hard-sign-before', /ъ(?![еёюя])/, 'ъ не перед е, ё, ю, я'],
  ['soft-sign-before', /ь[ауыэ]/, 'ь перед а, у, ы, э'],
  ['zhshchsh-y', /[жшчщ]ы/, 'ы после ж, ш, ч, щ'],
  ['chsch-ya-yu', /[чщ][яю]/, 'я или ю после ч, щ'],
  ['zhsh-yu', /[жш]ю/, 'ю после ж, ш (кроме брошюра, парашют, жюри)'],
];

const bad = [];
const note = (g, t, exIdx, i, e, item, key, code, why) => bad.push({ grade: g, topic: t.n, ex: exIdx, i, kind: e.kind, levelId: e.levelId, item, key, code, why });

function checkWord(word) {
  const w = word.toLowerCase().replace(/-/g, '');
  if (w.length < 3) return null; // ответ-буква («ь», «ъ», «и») — не слово
  for (const [code, re, why] of IMPOSSIBLE) {
    if (code === 'zhsh-yu' && EXC_ZHSHYU.test(w)) continue;
    if (re.test(w)) return { code, why: `${why}: «${word}»` };
  }
  return null;
}

for (const f of readdirSync('content/materials').filter((x) => /^grade-\d+\.json$/.test(x)).sort()) {
  const grade = Number(f.match(/\d+/)[0]);
  if (only && Number(only) !== grade) continue;
  const doc = JSON.parse(readFileSync(`content/materials/${f}`, 'utf-8'));
  for (const t of doc.topics || []) {
    (t.exercises || []).forEach((e, exIdx) => {
      const items = e.items || []; const answers = e.answers || [];
      if (items.length !== answers.length) { note(grade, t, exIdx, -1, e, '', '', 'length', `заданий ${items.length}, ответов ${answers.length}`); return; }
      const seen = new Map();
      items.forEach((rawItem, i) => {
        const item = String(rawItem).split('||')[0].trim(); const key = String(answers[i] ?? '').trim();
        if (seen.has(item)) note(grade, t, exIdx, i, e, item, key, 'duplicate', 'задание повторяется в этом упражнении');
        seen.set(item, true);
        if (!key) { note(grade, t, exIdx, i, e, item, key, 'empty-key', 'пустой ответ'); return; }

        // Невозможные сочетания в самом ответе (до скобок с пояснением берём слова ключа целиком).
        for (const w of key.match(WORD) || []) { const r = checkWord(w); if (r) { note(grade, t, exIdx, i, e, item, key, r.code, r.why); break; } }

        // Пропуск в слове: подставленный вариант не должен давать невозможное сочетание и обязан совпасть с заданием.
        if (item.includes('_') && !/\s/.test(item) && !/[()/,;:]/.test(key)) {
          const pre = item.split('_')[0].toLowerCase(); const suf = item.split('_').at(-1).toLowerCase();
          const k = key.toLowerCase().split(/\s[—–-]\s/)[0].trim();
          const filler = (item.startsWith('_') || item.endsWith('_')) && !k.startsWith(pre);
          if (k.length > 2 && !filler) {
            if (!k.startsWith(pre) || !k.endsWith(suf)) note(grade, t, exIdx, i, e, item, key, 'gap-mismatch', `слово «${key}» не подходит к «${item}» по началу или концу`);
          } else if (k !== '-' && k !== '—' && k !== 'нет' || (k.length > 2 && filler)) {
            const full = pre + k + suf; const r = checkWord(full);
            if (r) note(grade, t, exIdx, i, e, item, key, `gap-${r.code}`, `с этой буквой выходит «${full}»: ${r.why.split(':')[0]}`);
          }
        }
        // Выбор из двух: ответ обязан содержать один из вариантов (варианты бывают в скобках внутри предложения).
        if (/\s\/\s/.test(item) && !/[()]/.test(key) || /\(([^()]*\s\/\s[^()]*)\)/.test(item)) {
          const tail = (x) => x.trim().toLowerCase().replace(/[.!?…]+$/, '');
          const group = item.match(/\(([^()]*\s\/\s[^()]*)\)/)?.[1] ?? item;
          const opts = group.split(/\s\/\s/).map(tail);
          const k = tail(key);
          if (!opts.some((o) => k === o || k.split(/\s+/).includes(o) || k.includes(o))) note(grade, t, exIdx, i, e, item, key, 'choice-mismatch', 'ответа нет среди предложенных вариантов');
        }
        // «Верно или неверно»: только да или нет.
        if (/^Верно или неверно/.test(e.kind) && !/^(да|нет|верно|неверно)(?![а-яё])/i.test(key)) note(grade, t, exIdx, i, e, item, key, 'yes-no', 'ожидалось «да», «нет», «Верно» или «Неверно»');
      });
    });
  }
}

if (asJson) { console.log(JSON.stringify(bad, null, 1)); process.exit(0); }
const byCode = {};
for (const b of bad) byCode[b.code] = (byCode[b.code] || 0) + 1;
console.log(`Найдено замечаний: ${bad.length}`);
for (const [c, n] of Object.entries(byCode).sort((a, b) => b[1] - a[1])) console.log(`  ${c}: ${n}`);
for (const b of bad.slice(0, 60)) console.log(`${b.grade} кл., тема ${b.topic}, упр. ${b.ex + 1}, п. ${b.i + 1} [${b.code}] «${b.item}» → «${b.key}» — ${b.why}`);
if (bad.length > 60) console.log(`… и ещё ${bad.length - 60} (полный список: --json)`);
process.exit(bad.length ? 1 : 0);

// Журнал непонятого: короткие фразы ребёнка, на которые у учителя не нашлось реакции.
// Хранится в файле рядом с базой (не в таблице). Без имени ученика, без контактов, не более 60 знаков.
// Владелец учит учителя: к фразе добавляется ответ, и дальше учитель отвечает на неё и похожие.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { sideFile, readOverrides, writeOverrides, lintText } from './scripts.js';
import { stem, sameStem } from './ru.js';
import { badRequest } from './util.js';

const file = () => sideFile('teacher-unknown.json');
const MAX = 200;
const load = () => { try { return existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : []; } catch { return []; } };
const save = (a) => { mkdirSync(dirname(file()), { recursive: true }); writeFileSync(file(), JSON.stringify(a, null, 1)); };

/** Нормализация: без цифр, ссылок и слов с заглавной буквы не в начале (возможные имена). */
export function normalizePhrase(text) {
  const words = String(text || '').replace(/https?:\/\/\S+|\S+@\S+/g, ' ').replace(/[0-9]+/g, ' ').split(/\s+/).filter(Boolean);
  const kept = words.filter((w, i) => i === 0 || !/^[А-ЯЁA-Z][а-яёa-z]/.test(w));
  return kept.join(' ').toLowerCase().replace(/ё/g, 'е').replace(/[^а-я\s-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function recordUnknown(text) {
  const phrase = normalizePhrase(text);
  if (phrase.split(' ').length < 2 || phrase.length < 6) return false;
  const all = load(); const hit = all.find((x) => x.phrase === phrase);
  if (hit) { hit.count += 1; hit.last = new Date().toISOString().slice(0, 10); }
  else { all.push({ phrase, count: 1, last: new Date().toISOString().slice(0, 10) }); }
  all.sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
  save(all.slice(0, MAX)); return true;
}
export const listUnknown = () => ({ items: load(), taught: readOverrides().taught || [] });
export function dismissUnknown(phrase) { save(load().filter((x) => x.phrase !== normalizePhrase(phrase))); return { ok: true }; }

export function teach({ phrase, reply }) {
  const ph = normalizePhrase(phrase); const r = String(reply || '').trim();
  if (ph.length < 4) throw badRequest('Фраза слишком короткая');
  const bad = lintText(r, {}); if (bad.length) throw badRequest(bad.join(' '));
  const o = readOverrides(); o.taught = (o.taught || []).filter((x) => x.phrase !== ph); o.taught.push({ phrase: ph, reply: r });
  writeOverrides(o); dismissUnknown(ph); return { ok: true };
}
export function untaught(phrase) { const o = readOverrides(); o.taught = (o.taught || []).filter((x) => x.phrase !== phrase); writeOverrides(o); return { ok: true }; }

/** Выученный ответ: все слова выученной фразы (с опечатками и в любой форме) есть в реплике ребёнка. */
export function taughtReply(text) {
  const ts = String(text || '').toLowerCase().replace(/ё/g, 'е').split(/[^а-я]+/).filter(Boolean).map(stem);
  for (const t of readOverrides().taught || []) {
    const ps = t.phrase.split(' ').filter((w) => w.length >= 3).map(stem);
    if (ps.length && ps.every((p) => ts.some((x) => x === p || sameStem(x, p) || (p.length >= 5 && x.length >= 5 && x.slice(0, 5) === p.slice(0, 5))))) return t.reply;
  }
  return null;
}

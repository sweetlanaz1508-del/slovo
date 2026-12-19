// Фразы и вопросы учителя, которые владелец правит на платформе. Базовые тексты лежат в content/teacher,
// правки владельца в отдельном файле рядом с базой данных (не попадают в Git, можно вернуть исходный текст).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

const overridePath = () => process.env.SLOVO_TEACHER_SCRIPTS
  || resolve(process.env.SLOVO_DB ? dirname(process.env.SLOVO_DB) : join(process.cwd(), 'data'), 'teacher-scripts.json');
export const sideFile = (name) => resolve(process.env.SLOVO_DB ? dirname(process.env.SLOVO_DB) : join(process.cwd(), 'data'), name);
const EMPTY = () => ({ families: {}, custom: [], personas: {}, taught: [] });

let cache = { path: '', mtime: -1, data: EMPTY() };
export function readOverrides() {
  const p = overridePath();
  const m = existsSync(p) ? statSync(p).mtimeMs : 0;
  if (cache.path === p && cache.mtime === m) return cache.data;
  let data = EMPTY();
  if (m) { try { data = { ...EMPTY(), ...JSON.parse(readFileSync(p, 'utf8')) }; } catch { data = EMPTY(); } }
  cache = { path: p, mtime: m, data }; return data;
}
export function writeOverrides(data) {
  const p = overridePath(); mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(data, null, 1)); cache = { path: '', mtime: -1, data: EMPTY() };
}

/** Проверка текста: учитель не раскрывает ответ и не диктует. Возвращает список замечаний (пусто = можно сохранять). */
export function lintText(text, { question = false } = {}) {
  const t = String(text ?? '').trim(); const bad = [];
  if (!t) bad.push('Текст пустой.');
  if (t.length > 240) bad.push('Слишком длинно: ребёнок не дочитает. Сократи до 1–2 предложений.');
  if (/правильн\w*\s+ответ|ответ\s*[:—-]|надо\s+писать|нужно\s+писать|пишется\s+так|напиши\s+«|запиши\s+«/i.test(t)) bad.push('Нельзя называть ответ или диктовать написание. Задай вопрос.');
  if (/(?<![а-яё])(тупой|глупый|ленивый|бестолков)/i.test(t)) bad.push('Нельзя оценивать ребёнка. Оценивай действие, а не человека.');
  if (question && !/\?/.test(t)) bad.push('Это должен быть вопрос: добавь вопросительный знак.');
  return bad;
}

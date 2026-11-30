// Загружает пакеты из content/methodic-packages/*.json в работающую платформу.
// Запуск: node scripts/import-methodic.mjs [--preview] [--base http://127.0.0.1:4173] [--code 1234]
// Фрагменты попадают в библиотеку как «не проверено»: ИИ их не использует, пока вы не допустите их вручную.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const base = opt('--base', process.env.SLOVO_BASE ?? 'http://127.0.0.1:4173');
const preview = args.includes('--preview');
let cookie = '';
const call = async (path, body) => {
  const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${path}: ${j.error ?? r.status}`); return j;
};
const code = opt('--code', process.env.SLOVO_CODE);
if (code) await call('/api/login', { code });
const dir = join(import.meta.dirname, '..', 'content', 'methodic-packages');
for (const f of (await readdir(dir)).filter((x) => x.endsWith('.json')).sort()) {
  const pkg = JSON.parse(await readFile(join(dir, f), 'utf8'));
  // Коды вида RU5-GEN — предложенные, в базе платформы навыков с такими ID ещё нет: сохраняем их как метку.
  for (const fr of pkg.fragments) if (fr.skillId) { const t = `навык:${fr.skillId}`.slice(0, 80); fr.tags = [...new Set([...(fr.tags ?? []), t])].slice(0, 30); delete fr.skillId; }
  try {
    const r = await call(preview ? '/api/methodic/import/preview' : '/api/methodic/import', pkg);
    console.log(f, preview ? 'проверка' : 'загружено', JSON.stringify(r.summary ?? r).slice(0, 200));
  } catch (e) { console.log(f, 'ошибка:', e.message); }
}

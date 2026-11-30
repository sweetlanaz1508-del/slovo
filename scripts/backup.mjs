// Резервная копия базы и полная JSON-выгрузка.
// Запуск: npm run backup → data/backups/slovo-<дата>.db, .json и .manifest.json
// Копия проверяется сразу: целостность SQLite и количество строк по таблицам.
import { createBackup, verifyBackup } from '../src/backup.js';
import { openDb } from '../src/db.js';

openDb();

const manifest = createBackup({ note: 'из командной строки' });
console.log('Копия:', manifest.name);
console.log('Файл базы:', manifest.dbFile);
console.log('Выгрузка:', manifest.jsonFile);
console.log('Строк всего:', manifest.totalRows);
console.log(
  'По таблицам:',
  Object.entries(manifest.counts)
    .filter(([, n]) => n)
    .map(([t, n]) => `${t}=${n}`)
    .join(', '),
);

const check = verifyBackup(manifest.name);
console.log(check.ok ? 'Проверка копии: OK —' : 'Проверка копии: ОШИБКИ —', check.manifest.verifyDetail);
if (!check.ok) process.exit(1);

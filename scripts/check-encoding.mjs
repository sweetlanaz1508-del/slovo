// Проверка кодировки: находит файлы, которые не читаются как UTF-8.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const roots = ['src', 'public', 'scripts', 'tests'];
const bad = [];

function walk(dir) {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(js|mjs|html|css|md|json)$/.test(name)) {
      const buf = readFileSync(p);
      try {
        new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch {
        // Похоже на cp1251: пробуем прочитать и найти характерные пары
        const decoded = new TextDecoder('windows-1251').decode(buf);
        bad.push({ file: p, preview: decoded.slice(0, 70).replace(/\s+/g, ' ') });
      }
    }
  }
}

for (const r of roots) walk(r);

if (!bad.length) console.log('Все файлы в UTF-8');
else {
  console.log(`Файлов не в UTF-8: ${bad.length}`);
  for (const b of bad) console.log(`  ${b.file}\n    ${b.preview}`);
}

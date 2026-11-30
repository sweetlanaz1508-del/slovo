import { readFileSync, writeFileSync } from 'node:fs';

const path = 'public/index.html';
let s = readFileSync(path, 'utf8');
const before = s;

s = s.replace(
  /<button class="nav-btn" data-route="lessons">[\s\S]*?<\/button>/,
  `<button class="nav-btn" data-route="calendar"><span class="nav-icon">▤</span><span class="nav-text">Расписание</span></button>
      <button class="nav-btn" data-route="assignments"><span class="nav-icon">✎</span><span class="nav-text">Задания</span></button>`,
);

s = s.replace(
  /<button class="nav-btn" data-route="assistant">/,
  `<button class="nav-btn" data-route="boards"><span class="nav-icon">▦</span><span class="nav-text">Доска</span></button>
      <button class="nav-btn" data-route="assistant">`,
);

writeFileSync(path, s);
console.log('changed:', before !== s);
console.log(s.match(/data-route="[a-z]+"/g).join(' '));

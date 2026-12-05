import { createInterface, emitKeypressEvents } from 'node:readline';
import { stdin, stdout } from 'node:process';
import { openDb } from '../src/db.js';
import { createDefaultTeacherAccount, createTenantTeacherAccount } from '../src/teacherAuth.js';

const mode = process.argv[2] || 'default';
if (!['default', 'new'].includes(mode)) {
  console.error('Использование: node scripts/create-teacher-account.mjs [default|new]');
  process.exit(2);
}

const rl = createInterface({ input: stdin, output: stdout });
const ask = (question) => rl.question(question);

async function askSecret(question) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    const value = process.env.SLOVO_TEACHER_PASSWORD;
    if (!value) throw new Error('Для неинтерактивного запуска задайте SLOVO_TEACHER_PASSWORD');
    return value;
  }

  stdout.write(question);
  emitKeypressEvents(stdin);
  const wasRaw = stdin.isRaw;
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const cleanup = () => {
      stdin.off('keypress', onKeypress);
      stdin.setRawMode(Boolean(wasRaw));
      stdout.write('\n');
    };
    const onKeypress = (chunk, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        cleanup();
        reject(new Error('Отменено'));
        return;
      }
      if (key.name === 'return' || key.name === 'enter') {
        cleanup();
        resolve(value);
        return;
      }
      if (key.name === 'backspace') {
        value = value.slice(0, -1);
        stdout.write('\b \b');
        return;
      }
      if (chunk && !key.ctrl && !key.meta) {
        value += chunk;
        stdout.write('*');
      }
    };
    stdin.on('keypress', onKeypress);
  });
}

let db;
try {
  db = openDb();
  const login = (await ask('Логин (3–32 символа, a-z, 0-9, . _ -): ')).trim();
  let fullName = '';
  let subject = 'Русский язык и литература';
  if (mode === 'new') {
    fullName = (await ask('Имя преподавателя: ')).trim();
    subject = (await ask('Предмет [Русский язык и литература]: ')).trim() || subject;
  }
  const password = await askSecret('Пароль (не менее 10 символов): ');
  const confirmation = await askSecret('Повторите пароль: ');
  if (password !== confirmation) throw new Error('Пароли не совпадают');

  const account = mode === 'default'
    ? createDefaultTeacherAccount({ login, password })
    : createTenantTeacherAccount({ fullName, subject, login, password });

  console.log('Персональный вход создан.');
  console.log(`Преподаватель: ${account.fullName || 'основной кабинет'}`);
  console.log(`Логин: ${account.login}`);
  console.log(`ID кабинета: ${account.teacherId}`);
  console.log('Войдите через форму «Логин преподавателя» на странице входа.');
} catch (error) {
  console.error(error.message || error);
  process.exitCode = 1;
} finally {
  rl.close();
  try { db?.close(); } catch { /* Не скрываем исходную ошибку команды. */ }
}

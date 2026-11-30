// Установка кода доступа для входа с телефона и планшета.
// Использование: node scripts/set-code.mjs 1234
import { setCode } from '../src/auth.js';

const code = process.argv[2];
if (!code) {
  console.error('Укажите код: node scripts/set-code.mjs <код не короче 4 символов>');
  process.exit(1);
}

try {
  setCode(code);
  console.log('Код доступа установлен. Открывайте платформу с телефона и вводите этот код один раз.');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

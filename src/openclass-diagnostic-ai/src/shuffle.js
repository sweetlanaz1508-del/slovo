// Перемешивание на HMAC-SHA256 с секретом платформы (встроенный node:crypto; сети нет).
// Без секрета порядок восстановить нельзя: открытый детерминированный алгоритм был бы обратим
// (ученик пересчитал бы перестановку и получил исходный порядок, который часто совпадает с правильным).
import { createHmac } from 'node:crypto';

export function secretShuffle(list, secret, salt) {
  const r = list.slice();
  let counter = 0, buf = Buffer.alloc(0), pos = 0;
  const nextBytes = (n) => {
    while (buf.length - pos < n) { buf = Buffer.concat([buf.subarray(pos), createHmac('sha256', secret).update(`${salt}#${counter++}`).digest()]); pos = 0; }
    const out = buf.subarray(pos, pos + n); pos += n; return out;
  };
  for (let i = r.length - 1; i > 0; i--) {                     // Фишер–Йетс с отбрасыванием: без смещения
    const range = i + 1, limit = Math.floor(4294967296 / range) * range;
    let x; do { x = nextBytes(4).readUInt32BE(0); } while (x >= limit);
    const j = x % range; [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

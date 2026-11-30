import { createHash } from 'node:crypto';
export function canonicalJson(v) {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v === undefined ? null : v);
}
export const sha256 = (v) => createHash('sha256').update(typeof v === 'string' ? v : canonicalJson(v)).digest('hex');
export const toIso = (now) => (now instanceof Date ? now.toISOString() : new Date(now).toISOString());
export function* walkKeys(v, path = '$') {
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield* walkKeys(v[i], `${path}[${i}]`); }
  else if (v && typeof v === 'object') {
    for (const [k, c] of Object.entries(v)) { yield [k, `${path}.${k}`, c]; yield* walkKeys(c, `${path}.${k}`); }
  }
}

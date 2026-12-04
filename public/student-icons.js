// Значки кабинета ученика: единый линейный набор вместо эмодзи.
const P = {
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
  topics: '<path d="M9 5 4 7v12l5-2 6 2 5-2V5l-5 2z"/><path d="M9 5v12M15 7v12"/>',
  schedule: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  tasks: '<path d="m5 19 1-4L16.5 4.5a2 2 0 0 1 3 3L9 18z"/><path d="m14.5 6.5 3 3"/>',
  progress: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.1 7.2 18.8l1-5.4-4-3.7 5.4-.7z"/>',
  settings: '<path d="M5 8h9M18 8h1M5 16h1M10 16h9"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2.5"/><path d="m15.5 11 5-3v8l-5-3"/>',
  out: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H9"/>',
  star: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.1 7.2 18.8l1-5.4-4-3.7 5.4-.7z" fill="currentColor"/>',
  quote: '<path d="M7 17c-2 0-3-1.3-3-3.2C4 10.6 6 8 9 7l.6 1.2C8.4 8.9 7.800 9.800 7.700 11H9.500v6zm9 0c-2 0-3-1.300-3-3.200 0-3.200 2-5.800 5-6.800l.6 1.200c-1.200.7-1.800 1.600-1.900 2.800H18.500v6z" fill="currentColor" stroke="none"/>',
};
export const icon = (n, size = 24) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

// Обложка карточки: мягкие формы в цветах ученика; форма зависит от seed, поэтому у карточек разный вид
export function cover(seed = 1, h = 90) {
  const r = (i) => { const x = Math.sin(seed * 97.3 + i * 13.7) * 10000; return x - Math.floor(x); };
  const b = (i, fill, op) => `<circle cx="${Math.round(r(i) * 260)}" cy="${Math.round(r(i + 5) * h)}" r="${Math.round(36 + r(i + 9) * 62)}" fill="${fill}" opacity="${op}"/>`;
  return `<svg class="pin-cover" viewBox="0 0 260 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="260" height="${h}" fill="var(--ac)" opacity=".16"/>${b(1, 'var(--ac)', '.55')}${b(2, 'var(--ac2)', '.7')}${b(3, 'var(--ac)', '.25')}</svg>`;
}

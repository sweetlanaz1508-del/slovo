// Обои кабинета репетитора. Рисуются ПОД интерфейсом: шапка с брендом SLOVO, меню и карточки остаются на месте.
// Хранятся только в этом браузере (как тема оформления).
const KEY = 'slovo-teacher-wall';
const IMG = 'slovo-teacher-wall-img';
// Готовые обои убраны по просьбе репетитора: оставлен чистый фон («Без обоев») и свои обои-фото.
export const TEACHER_WALLS = { plain: 'Без обоев' };
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* приватный режим */ } };
export function currentWall() { const w = get(KEY) || 'plain'; return (w === 'custom' && get(IMG)) ? 'custom' : 'plain'; }
export function applyWall(name = currentWall()) {
  const root = document.documentElement;
  root.setAttribute('data-twall', name);
  const img = name === 'custom' ? get(IMG) : null;
  if (img) root.style.setProperty('--twall-img', `url(${img})`); else root.style.removeProperty('--twall-img');
}
export function setWall(name) { set(KEY, name); applyWall(name); }
export function setCustomWall(dataUrl) { set(IMG, dataUrl); set(KEY, 'custom'); applyWall('custom'); }
export function hasCustom() { return !!get(IMG); }
export function resizeToDataUrl(file, max = 1600) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не удалось открыть картинку')); };
    img.src = url;
  });
}
applyWall();

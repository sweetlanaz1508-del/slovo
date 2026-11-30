// Выбор визуального направления. Хранится только в браузере (не критично, если недоступно).
const KEY = 'slovo-theme';
function read() { try { return localStorage.getItem(KEY); } catch { return null; } }
function write(v) { try { localStorage.setItem(KEY, v); } catch { /* приватный режим */ } }
export function applyTheme(name) {
  const theme = name === 'minimal' ? 'minimal' : 'tech';
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('[data-theme-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeBtn === theme)));
  return theme;
}
applyTheme(read() || 'minimal');
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-theme-btn]');
  if (btn) write(applyTheme(btn.dataset.themeBtn));
});

// Описательные уровни вместо процентов (концепция: «навык сформирован на 65%» не показываем).
export const LEVELS = { sure: 'делает уверенно', hint: 'получается с подсказкой', gap: 'пока не освоено' };
export const levelOf = (score) => (Number(score) >= 75 ? 'sure' : Number(score) >= 45 ? 'hint' : 'gap');
export const levelLabel = (score) => LEVELS[levelOf(score)];
const PILL = { sure: 'ok', hint: 'warn', gap: 'danger' };
export const levelPill = (score) => PILL[levelOf(score)];
// Для ручного ввода диагностики: три понятных уровня; число хранится внутри и не показывается.
export const LEVEL_SCORES = { sure: 85, hint: 60, gap: 30 };
export const levelSelect = (current = 'hint') => `<select class="select" data-score aria-label="Уровень">${Object.entries(LEVELS).map(([k, v]) => `<option value="${LEVEL_SCORES[k]}" ${k === current ? 'selected' : ''}>${v}</option>`).join('')}</select>`;

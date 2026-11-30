import { ValidationError } from './errors.js';

// Все пороги настраиваются (п. 6 ТЗ). Значения по умолчанию — разумные стартовые, не «научно обоснованные».
export const DEFAULT_CONFIG = Object.freeze({
  minTasksForLevel: 3,          // меньше стольких проверяемых ответов по навыку — «недостаточно данных»
  minTasksForMastered: 4,       // для статуса «освоено»
  masteredThreshold: 0.85,      // взвешенный уровень для «освоено»
  partialThreshold: 0.6,        // для «освоено частично»
  recheckAfterDays: 30,         // давность последней проверки для «требуется повторная проверка»
  dropThreshold: 0.25,          // падение уровня между сессиями → повторная проверка
  difficultyWeights: Object.freeze({ 1: 1, 2: 1.5, 3: 2 }),
  misconceptionRecurringMin: 2, // число РАЗНЫХ заданий для «повторяющегося» заблуждения
  misconceptionSystematicMin: 3,
  maxStoredAnswerLength: 500,   // минимизация данных: длинные ответы усекаются при хранении
  maxRecommendationsPerSkill: 3,
  maxAnswerLength: 20000,       // строки длиннее — «неверный формат» (защита от перегруза)
  reviewPassThreshold: 0.7      // «верно» при проверке преподавателем, если correct не указан явно
});

// ВАЖНО: все пороги и веса — предварительные, не прошли независимой валидации на реальных данных.
export const THRESHOLDS_STATUS = Object.freeze({
  validated: false,
  note: 'Пороги и эвристики предварительные: не калибровались и не валидировались на реальных данных. Это инструмент поддержки решения преподавателя, а не научно подтверждённое педагогическое заключение.'
});

const NUMERIC_POSITIVE = ['minTasksForLevel', 'minTasksForMastered', 'recheckAfterDays',
  'misconceptionRecurringMin', 'misconceptionSystematicMin', 'maxStoredAnswerLength', 'maxRecommendationsPerSkill', 'maxAnswerLength'];
const UNIT = ['masteredThreshold', 'partialThreshold', 'dropThreshold', 'reviewPassThreshold'];

export function resolveConfig(overrides = {}) {
  const issues = [];
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new ValidationError('Некорректная конфигурация', [{ path: 'config', code: 'bad_type', message: 'config должен быть объектом' }]);
  }
  const cfg = { ...DEFAULT_CONFIG, difficultyWeights: { ...DEFAULT_CONFIG.difficultyWeights }, ...overrides };
  if (overrides.difficultyWeights) cfg.difficultyWeights = { ...DEFAULT_CONFIG.difficultyWeights, ...overrides.difficultyWeights };
  for (const k of Object.keys(overrides)) {
    if (!(k in DEFAULT_CONFIG)) issues.push({ path: `config.${k}`, code: 'unknown_key', message: `Неизвестный параметр: ${k}` });
  }
  for (const k of NUMERIC_POSITIVE) {
    if (!Number.isInteger(cfg[k]) || cfg[k] < 1) issues.push({ path: `config.${k}`, code: 'bad_value', message: `${k}: нужно целое число ≥ 1` });
  }
  for (const k of UNIT) {
    if (typeof cfg[k] !== 'number' || !(cfg[k] > 0 && cfg[k] <= 1)) issues.push({ path: `config.${k}`, code: 'bad_value', message: `${k}: нужно число в (0, 1]` });
  }
  if (cfg.partialThreshold >= cfg.masteredThreshold) {
    issues.push({ path: 'config', code: 'bad_value', message: 'partialThreshold должен быть меньше masteredThreshold' });
  }
  for (const k of Object.keys(overrides.difficultyWeights ?? {})) {
    if (!['1', '2', '3'].includes(k)) issues.push({ path: `config.difficultyWeights.${k}`, code: 'unknown_key', message: 'допустимы только 1, 2, 3' });
  }
  for (const d of [1, 2, 3]) {
    const w = cfg.difficultyWeights[d];
    if (typeof w !== 'number' || !Number.isFinite(w) || !(w > 0)) issues.push({ path: `config.difficultyWeights.${d}`, code: 'bad_value', message: 'вес сложности должен быть > 0' });
  }
  if (issues.length) throw new ValidationError('Некорректная конфигурация', issues);
  return Object.freeze(cfg);
}

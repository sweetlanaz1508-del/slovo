// Общие константы модуля. Менять набор значений = менять публичный контракт (см. docs/API.md).

export const SCHEMA_VERSION = 1;

export const TASK_TYPES = Object.freeze([
  'single_choice',   // один правильный вариант
  'multi_choice',    // несколько правильных вариантов
  'short_text',      // краткий текстовый ответ
  'numeric',         // числовой ответ с допуском
  'matching',        // сопоставление
  'classification',  // классификация
  'sequence',        // последовательность
  'error_correction',// исправление ошибки
  'explanation',     // объяснение решения
  'extended'         // развёрнутый ответ
]);

// Виды ошибок из п. 5.2 ТЗ + служебные. Вид задаёт преподаватель в описании заблуждения;
// система сама «педагогических диагнозов» не ставит.
export const ERROR_KINDS = Object.freeze([
  'slip',                     // случайная описка
  'inattention',              // невнимательность
  'term_unknown',             // незнание термина
  'rule_not_understood',      // непонимание правила
  'rule_misapplied',          // неправильное применение правила
  'concept_confusion',        // смешение двух похожих понятий
  'systematic_misconception', // систематическое ошибочное представление
  'omission',                 // нет ответа (служебный)
  'invalid_format',           // ответ не в том формате (служебный)
  'unclassified'              // неверно, причина неизвестна
]);

export const MASTERY_STATES = Object.freeze([
  'not_checked', 'insufficient_data', 'forming', 'partial', 'mastered', 'needs_recheck'
]);

export const MASTERY_LABELS_RU = Object.freeze({
  not_checked: 'не проверялось',
  insufficient_data: 'недостаточно данных',
  forming: 'формируется',
  partial: 'освоено частично',
  mastered: 'освоено',
  needs_recheck: 'требуется повторная проверка'
});

export const PURPOSES = Object.freeze(['basic', 'application', 'discrimination', 'explanation', 'transfer']);

// Слова, недопустимые в обратной связи ученику (п. 10 ТЗ). Проверка по основам.
export const BANNED_FEEDBACK_STEMS = Object.freeze([
  'слаб', 'неспособ', 'неуспева', 'тупой', 'туп', 'ленив', 'бездар', 'глуп', 'безнадёж', 'безнадеж'
]);

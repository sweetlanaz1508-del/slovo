export class ValidationError extends Error {
  constructor(message, issues = []) {
    super(message);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

export class OwnershipError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OwnershipError';
  }
}

// Публичные функции принимают данные извне. Любой TypeError/RangeError, вызванный структурой входа
// (null вместо объекта, циклы, неожиданные типы), превращается в понятную ValidationError.
// ОГРАНИЧЕНИЕ: так же будет выглядеть и внутренняя ошибка модуля — код 'malformed_input' и текст исходной ошибки сохраняются в issues.
export function guarded(fn, name) {
  const wrapped = function (...args) {
    try { return fn.apply(this, args); } catch (err) {
      if (err instanceof TypeError || err instanceof RangeError) {
        throw new ValidationError(`${name}: некорректные входные данные`, [{ path: name, code: 'malformed_input', message: String(err.message).slice(0, 200) }]);
      }
      throw err;
    }
  };
  Object.defineProperty(wrapped, 'name', { value: name });
  return wrapped;
}

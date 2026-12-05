import { AsyncLocalStorage } from 'node:async_hooks';

const tenantScope = new AsyncLocalStorage();

/**
 * Контекст владельца на время обработки одного HTTP-запроса.
 * Не хранит состояние между запросами и безопасен для конкурентных async-операций.
 */
export function runWithTeacherId(teacherId, callback) {
  if (!teacherId) return callback();
  return tenantScope.run(String(teacherId), callback);
}

export function currentTeacherId() {
  return tenantScope.getStore() || null;
}

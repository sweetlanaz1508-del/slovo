// Model Gateway: сменяемые провайдеры, тайм-ауты, лимиты, резервный отказ, учёт использования (без содержимого).
// По умолчанию внешние провайдеры ЗАБЛОКИРОВАНЫ. Реальный провайдер не включён, ключей нет.
export class GatewayError extends Error {
  constructor(code, message, attempts = []) { super(message); this.code = code; this.attempts = attempts; }
}

export class MockProvider {
  constructor({ name = 'mock', modelId = 'mock-1', handler = () => '{}', latencyMs = 0 } = {}) {
    this.name = name; this.kind = 'mock'; this.modelId = modelId; this.handler = handler; this.latencyMs = latencyMs;
  }
  async complete(req, { signal }) {
    if (this.latencyMs) await new Promise((res, rej) => {
      const t = setTimeout(res, this.latencyMs);
      signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('aborted')); });
    });
    return { text: await this.handler(req) };
  }
}

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
// Адаптер локального провайдера: только loopback-адрес. Формат запроса/ответа проектный: POST {model,prompt} -> {text}.
export function createLocalProvider({ baseUrl = 'http://127.0.0.1:8080', path = '/complete', model = 'local', name = 'local' } = {}) {
  const url = new URL(path, baseUrl);
  if (!LOOPBACK.has(url.hostname)) throw new GatewayError('NOT_LOOPBACK', 'Локальный провайдер допускает только loopback-адрес.');
  return {
    name, kind: 'local', modelId: model,
    async complete(req, { signal }) {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, prompt: req.prompt }), signal });
      if (!res.ok) throw new GatewayError('PROVIDER_HTTP', `Локальный провайдер вернул ${res.status}`);
      const data = await res.json();
      if (typeof data.text !== 'string') throw new GatewayError('PROVIDER_BAD_RESPONSE', 'Нет поля text');
      return { text: data.text };
    },
  };
}

export class ModelGateway {
  constructor({ providers = [], timeoutMs = 5000, maxInputChars = 8000, maxOutputChars = 8000, maxCallsPerMinute = 30, allowExternal = false, now = () => Date.now() } = {}) {
    Object.assign(this, { providers, timeoutMs, maxInputChars, maxOutputChars, maxCallsPerMinute, allowExternal, now });
    this.calls = [];
    this.usage = { calls: 0, successes: 0, failures: 0, inputChars: 0, outputChars: 0, byProvider: {} };
  }
  #bump(name, key) { (this.usage.byProvider[name] ??= { successes: 0, failures: 0 })[key]++; }
  async complete({ prompt }) {
    if (typeof prompt !== 'string' || !prompt) throw new GatewayError('BAD_REQUEST', 'Пустой prompt.');
    if (prompt.length > this.maxInputChars) throw new GatewayError('INPUT_TOO_LONG', `Запрос длиннее ${this.maxInputChars} символов.`);
    const t = this.now();
    this.calls = this.calls.filter((x) => t - x < 60000);
    if (this.calls.length >= this.maxCallsPerMinute) throw new GatewayError('RATE_LIMITED', 'Превышен лимит вызовов в минуту.');
    this.calls.push(t);
    this.usage.calls++; this.usage.inputChars += prompt.length;
    const attempts = [];
    for (const p of this.providers) {
      if (p.kind === 'external' && !this.allowExternal) { attempts.push({ provider: p.name, code: 'EXTERNAL_BLOCKED' }); continue; }
      const ac = new AbortController(); let timer;
      try {
        const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ac.abort(); rej(new GatewayError('TIMEOUT', 'Тайм-аут провайдера.')); }, this.timeoutMs); });
        const res = await Promise.race([p.complete({ prompt }, { signal: ac.signal }), timeout]);
        if (typeof res?.text !== 'string') throw new GatewayError('PROVIDER_BAD_RESPONSE', 'Провайдер не вернул text.');
        if (res.text.length > this.maxOutputChars) throw new GatewayError('OUTPUT_TOO_LONG', 'Ответ провайдера слишком длинный.');
        this.usage.successes++; this.usage.outputChars += res.text.length; this.#bump(p.name, 'successes');
        return { text: res.text, provider: p.name, modelId: p.modelId ?? null };
      } catch (e) {
        attempts.push({ provider: p.name, code: e.code ?? 'PROVIDER_ERROR' }); this.#bump(p.name, 'failures');
      } finally { clearTimeout(timer); }
    }
    this.usage.failures++;
    throw new GatewayError('ALL_PROVIDERS_FAILED', 'Ни один провайдер не дал ответ.', attempts);
  }
}

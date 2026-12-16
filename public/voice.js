// Голос учителя. Бесплатно: встроенный синтез речи браузера (качество зависит от устройства).
// Платный голос потом подключается одной функцией window.SLOVO_TTS(text, voiceSpec) → Promise<url аудио>.
const FEMALE = /svetlana|irina|milena|katya|alena|tatyana|anna|ekaterina|женск|google.*(рус|ru)/i;
const MALE = /dmitry|pavel|yuri|maxim|aleksandr|artem|мужск/i;
const GOOD = /natural|neural|online|enhanced|premium|siri/i;

const wait = () => new Promise((ok) => {
  const have = () => speechSynthesis.getVoices();
  if (have().length) return ok(have());
  const t = setTimeout(() => ok(have()), 1500);
  speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); ok(have()); }, { once: true });
});

export function pickVoice(voices, gender = 'f') {
  const ru = voices.filter((v) => /^ru\b|^ru[-_]/i.test(v.lang) || /russian|рус/i.test(v.name));
  if (!ru.length) return null;
  const score = (v) => (GOOD.test(v.name) ? 4 : 0) + ((gender === 'm' ? MALE : FEMALE).test(v.name) ? 3 : 0) + ((gender === 'm' ? FEMALE : MALE).test(v.name) ? -3 : 0) + (v.localService ? 1 : 0) + (/compact/i.test(v.name) ? -2 : 0);
  return ru.slice().sort((a, b) => score(b) - score(a))[0];
}

const chunks = (text) => String(text).replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*/g)?.map((x) => x.trim()).filter(Boolean) || [];

export function createVoice(spec = {}) {
  const ok = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  let voice = null; let ready = null; let gen = 0; let audio = null;
  const load = () => (ready ||= ok ? wait().then((v) => { voice = pickVoice(v, spec.gender); return voice; }) : Promise.resolve(null));

  function stop() { gen += 1; if (ok) { try { speechSynthesis.cancel(); } catch { /* нет */ } } if (audio) { audio.pause(); audio = null; } }

  /** Озвучить текст. onStart/onEnd нужны, чтобы рот персонажа двигался только пока звучит речь. Возвращает false, если озвучить нечем. */
  async function speak(text, { onStart, onEnd } = {}) {
    stop(); const my = gen;
    if (typeof window.SLOVO_TTS === 'function') {
      try { const url = await window.SLOVO_TTS(String(text), spec); if (my !== gen) return true; audio = new Audio(url); audio.onplay = () => onStart && onStart(); audio.onended = audio.onerror = () => { onEnd && onEnd(); }; await audio.play(); return true; } catch { /* вернёмся к встроенному */ }
    }
    if (!ok) return false;
    await load(); if (my !== gen) return true;
    const parts = chunks(text); if (!parts.length) return false;
    let started = false;
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = 'ru-RU'; if (voice) u.voice = voice;
      u.rate = spec.rate || 1; u.pitch = spec.pitch || 1;
      u.onstart = () => { if (my === gen && !started) { started = true; onStart && onStart(); } };
      if (i === parts.length - 1) { u.onend = () => { if (my === gen) onEnd && onEnd(); }; u.onerror = u.onend; }
      speechSynthesis.speak(u);
    });
    return true;
  }
  return { supported: ok, speak, stop, load };
}

/** Микрофон: ребёнок говорит, мы получаем текст. Работает не везде (Chrome, Edge, часть мобильных), поэтому это добавка к клавиатуре. */
export function listenOnce() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return null;
  return () => new Promise((ok, no) => {
    const r = new R(); r.lang = 'ru-RU'; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e) => ok(e.results[0][0].transcript);
    r.onerror = (e) => no(new Error(e.error || 'mic')); r.onend = () => no(new Error('empty'));
    try { r.start(); } catch (e) { no(e); }
  });
}

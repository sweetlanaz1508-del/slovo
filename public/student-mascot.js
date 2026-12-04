// Пустые состояния: спокойный текст на мягкой форме, без персонажей.
export const mascot = () => '';
export const empty = (title, text) => `<div class="mc-empty"><span class="mc-blob" aria-hidden="true"></span><div><b>${title}</b><p>${text}</p></div></div>`;

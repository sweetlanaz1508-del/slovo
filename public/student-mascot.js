// Талисман кабинета — «Словик»: облачко-реплика с улыбкой.
export const mascot = (mood = 'smile') => `<svg class="mc ${mood}" viewBox="0 0 120 108" role="img" aria-label="Словик">
  <defs><linearGradient id="mcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--ac,#7a5cff)"/><stop offset="1" stop-color="var(--ac2,#33c3b0)"/></linearGradient></defs>
  <path d="M60 6C30 6 8 24 8 50c0 15 8 27 20 35l-6 19 24-13c5 1 9 2 14 2 30 0 52-18 52-43S90 6 60 6z" fill="url(#mcg)"/>
  <ellipse cx="43" cy="44" rx="8" ry="10" fill="#fff"/><ellipse cx="77" cy="44" rx="8" ry="10" fill="#fff"/>
  ${mood === 'sleep' ? '<path d="M35 46q8 6 16 0M69 46q8 6 16 0" stroke="#1d1b3a" stroke-width="3.2" fill="none" stroke-linecap="round"/>' : '<circle cx="45" cy="46" r="4.6" fill="#1d1b3a"/><circle cx="79" cy="46" r="4.6" fill="#1d1b3a"/><circle cx="47" cy="44" r="1.6" fill="#fff"/><circle cx="81" cy="44" r="1.6" fill="#fff"/>'}
  <path d="M44 66q16 16 32 0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <circle cx="27" cy="62" r="5.5" fill="#fff" opacity=".3"/><circle cx="93" cy="62" r="5.5" fill="#fff" opacity=".3"/>
</svg>`;
export const empty = (title, text, mood = 'smile') => `<div class="mc-empty">${mascot(mood)}<div><b>${title}</b><p>${text}</p></div></div>`;

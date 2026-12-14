// Лис-учитель: векторный персонаж из слоёв, оживляется кодом (без внешних библиотек).
// Подключается к уроку через window.SLOVO_ACTORS.fox (см. classroom.js).
const CSS = `
.fx{width:min(260px,62vw);height:auto;overflow:visible;margin-top:6px}
.fx *{transform-box:view-box}
.fx .eyelid{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);transition:transform .07s}
.fx.blink .eyelid{transform:scaleY(1)}
.fx .pupil{transition:transform .14s ease-out}
.fx .arm{transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.fx .brow{transition:transform .25s}
.fx .head{transition:transform .35s}
@media (prefers-reduced-motion:no-preference){
.fx .body{transform-origin:150px 340px;animation:fxbreath 3.6s ease-in-out infinite}
.fx .head{animation:fxhead 5.5s ease-in-out infinite;transform-origin:150px 205px}
.fx .tail{transform-origin:200px 255px;animation:fxtail 2.8s ease-in-out infinite}
.fx .earL{transform-origin:98px 100px;animation:fxearl 7s infinite}
.fx .earR{transform-origin:202px 100px;animation:fxearr 9s infinite}
.fx.talk .head{animation:fxnod .42s ease-in-out infinite alternate}
.fx.cheer .all{animation:fxjump .55s ease-out 2;transform-origin:150px 340px}
.fx.wave .armR{animation:fxwave .3s ease-in-out 5 alternate}
}
.fx.cheer .armL{transform:rotate(125deg);transform-origin:100px 235px}
.fx.cheer .armR{transform:rotate(-125deg);transform-origin:200px 235px}
.fx.wave .armR{transform:rotate(-115deg);transform-origin:200px 235px}
.fx.cheer .brow{transform:translateY(-7px)}
.fx.oops .head{transform:rotate(6deg);transform-origin:150px 205px;animation:none}
.fx.oops .browL{transform:rotate(-14deg);transform-origin:112px 98px}
.fx.oops .browR{transform:rotate(14deg);transform-origin:188px 98px}
@keyframes fxbreath{50%{transform:scale(1.012,1.02)}}
@keyframes fxhead{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.4deg) translateY(-1px)}}
@keyframes fxtail{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}
@keyframes fxearl{0%,90%,100%{transform:rotate(0)}93%{transform:rotate(-9deg)}96%{transform:rotate(2deg)}}
@keyframes fxearr{0%,86%,100%{transform:rotate(0)}89%{transform:rotate(9deg)}92%{transform:rotate(-2deg)}}
@keyframes fxnod{from{transform:translateY(0) rotate(-1.2deg)}to{transform:translateY(-3px) rotate(1.2deg)}}
@keyframes fxjump{0%,100%{transform:translateY(0)}50%{transform:translateY(-24px)}}
@keyframes fxwave{from{transform:rotate(-100deg);transform-origin:200px 235px}to{transform:rotate(-135deg);transform-origin:200px 235px}}
`;
const O = '#e8742a', OD = '#c9591a', CR = '#fbead5', DK = '#2b1a12', TEAL = '#1f6f5c';
const SVG = `<svg class="fx" viewBox="0 0 300 360" role="img" aria-label="Лис-учитель"><g class="all">
<g class="tail"><path d="M205 275C272 276 292 205 262 158C250 205 226 228 190 240Z" fill="${O}"/><path d="M262 158C275 182 272 206 255 224C250 200 255 180 262 158Z" fill="${CR}"/></g>
<g class="body"><path d="M95 215C88 292 100 338 150 342C200 338 212 292 205 215Z" fill="${O}"/><ellipse cx="150" cy="288" rx="34" ry="48" fill="${CR}"/><ellipse cx="120" cy="344" rx="22" ry="9" fill="${DK}"/><ellipse cx="180" cy="344" rx="22" ry="9" fill="${DK}"/>
<path d="M100 200Q150 228 200 200L206 226Q150 254 94 226Z" fill="${TEAL}"/><path d="M168 238L192 234L198 296L172 290Z" fill="#17594a"/></g>
<g class="armL"><path d="M100 232C70 250 66 290 80 314C92 308 98 286 106 262Z" fill="${O}"/><ellipse cx="82" cy="314" rx="12" ry="10" fill="${CR}"/></g>
<g class="armR"><path d="M200 232C230 250 234 290 220 314C208 308 202 286 194 262Z" fill="${O}"/><ellipse cx="218" cy="314" rx="12" ry="10" fill="${CR}"/></g>
<g class="head">
<g class="earL"><path d="M82 112L70 38L130 78Z" fill="${OD}"/><path d="M90 98L82 56L116 80Z" fill="${DK}"/></g>
<g class="earR"><path d="M218 112L230 38L170 78Z" fill="${OD}"/><path d="M210 98L218 56L184 80Z" fill="${DK}"/></g>
<path d="M68 132C68 80 108 60 150 60C192 60 232 80 232 132C242 162 206 208 150 208C94 208 58 162 68 132Z" fill="${O}"/>
<path d="M70 142C90 192 120 200 150 200C180 200 210 192 230 142C206 162 180 166 150 166C120 166 94 162 70 142Z" fill="${CR}"/>
<g class="eyeL"><ellipse cx="112" cy="128" rx="17" ry="19" fill="#fff"/><g class="pupil pupilL"><circle cx="112" cy="130" r="10" fill="${DK}"/><circle cx="108" cy="125" r="3.4" fill="#fff"/></g><ellipse class="eyelid" cx="112" cy="128" rx="18" ry="20" fill="${O}"/></g>
<g class="eyeR"><ellipse cx="188" cy="128" rx="17" ry="19" fill="#fff"/><g class="pupil pupilR"><circle cx="188" cy="130" r="10" fill="${DK}"/><circle cx="184" cy="125" r="3.4" fill="#fff"/></g><ellipse class="eyelid" cx="188" cy="128" rx="18" ry="20" fill="${O}"/></g>
<g fill="none" stroke="#2a2a28" stroke-width="3"><circle cx="112" cy="128" r="24"/><circle cx="188" cy="128" r="24"/><path d="M135 126Q150 118 165 126"/></g>
<path class="brow browL" d="M92 98Q112 88 132 98" fill="none" stroke="${DK}" stroke-width="4.5" stroke-linecap="round"/>
<path class="brow browR" d="M168 98Q188 88 208 98" fill="none" stroke="${DK}" stroke-width="4.5" stroke-linecap="round"/>
<ellipse cx="150" cy="162" rx="10" ry="7.5" fill="${DK}"/>
<g class="mouth"><path class="m m0" d="M132 175Q150 192 168 175" fill="none" stroke="${DK}" stroke-width="3.5" stroke-linecap="round"/>
<path class="m m1" style="display:none" d="M137 174Q150 190 163 174Z" fill="#7a2a1a" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/>
<g class="m m2" style="display:none"><path d="M131 172Q150 210 169 172Z" fill="#7a2a1a" stroke="${DK}" stroke-width="3" stroke-linejoin="round"/><path d="M141 190Q150 183 159 190Q150 197 141 190Z" fill="#e9798a"/></g>
<ellipse class="m m3" style="display:none" cx="150" cy="182" rx="7" ry="9" fill="#7a2a1a" stroke="${DK}" stroke-width="3"/></g>
</g></g></svg>`;

export function createFox(wrap, opts = {}) {
  if (!document.getElementById('fx-css')) { const s = document.createElement('style'); s.id = 'fx-css'; s.textContent = CSS; document.head.appendChild(s); }
  wrap.innerHTML = SVG
    .replaceAll(`fill="${O}"`, 'style="fill:var(--fx-o)"').replaceAll(`fill="${OD}"`, 'style="fill:var(--fx-od)"')
    .replaceAll(`fill="${TEAL}"`, 'style="fill:var(--fx-s)"').replaceAll('fill="#17594a"', 'style="fill:var(--fx-s2)"');
  const el = wrap.firstElementChild;
  const pal = opts.palette || {};
  el.style.setProperty('--fx-o', pal.o || O); el.style.setProperty('--fx-od', pal.od || OD);
  el.style.setProperty('--fx-s', pal.scarf || TEAL); el.style.setProperty('--fx-s2', pal.scarf2 || '#17594a');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouths = [...el.querySelectorAll('.m')];
  const setMouth = (i) => mouths.forEach((m, k) => { m.style.display = k === i ? '' : 'none'; });
  const timers = {};
  const flash = (cls, ms) => { el.classList.add(cls); clearTimeout(timers[cls]); timers[cls] = setTimeout(() => el.classList.remove(cls), ms); };
  // моргание
  const blink = () => { el.classList.add('blink'); setTimeout(() => el.classList.remove('blink'), 110); timers.blink = setTimeout(blink, 2200 + Math.random() * 3200); };
  if (!reduce) timers.blink = setTimeout(blink, 1800);
  // взгляд: за курсором, иначе блуждает
  const pL = el.querySelector('.pupilL'); const pR = el.querySelector('.pupilR');
  const look = (dx, dy) => { const t = `translate(${dx}px,${dy}px)`; pL.style.transform = t; pR.style.transform = t; };
  const onMove = (e) => { const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2; const cy = r.top + r.height * 0.4; const a = Math.atan2(e.clientY - cy, e.clientX - cx); const d = Math.min(1, Math.hypot(e.clientX - cx, e.clientY - cy) / 300); look(Math.cos(a) * 6 * d, Math.sin(a) * 5 * d); };
  if (!reduce) document.addEventListener('pointermove', onMove);
  // рот в такт речи
  let mouthTimer = null;
  const api = {
    talk(on) {
      el.classList.toggle('talk', on);
      clearInterval(mouthTimer);
      if (on) mouthTimer = setInterval(() => setMouth(reduce ? 1 : [1, 2, 1, 3, 2, 0][Math.floor(Math.random() * 6)]), 120);
      else setMouth(0);
    },
    cheer() { setMouth(2); flash('cheer', 1500); setTimeout(() => setMouth(0), 1400); },
    oops() { flash('oops', 1800); },
    wave() { flash('wave', 1700); },
    destroy() { document.removeEventListener('pointermove', onMove); Object.values(timers).forEach(clearTimeout); clearInterval(mouthTimer); },
  };
  setTimeout(() => api.wave(), 400);
  return api;
}

// Учитель «Свет»: светящийся объёмный шар с живыми глазами. Не мультяшный зверь, нарисован кодом.
// Тот же интерфейс, что у лиса: talk / cheer / oops / wave / destroy.
const CSS = `
.ob{width:min(250px,64vw);height:auto;overflow:visible;display:block}
.ob .halo{transform-box:fill-box;transform-origin:center}
.ob .orbit{fill:none;stroke:var(--ob-o);stroke-width:1.6;stroke-dasharray:1.5 8;opacity:.55;transform-box:fill-box;transform-origin:center}
.ob .sat{fill:var(--ob-o);transform-box:view-box;transform-origin:100px 100px}
.ob .ring{fill:none;stroke:var(--ob-o);stroke-width:2.5;opacity:0;transform-box:fill-box;transform-origin:center}
.ob .body{transform-box:fill-box;transform-origin:center;transition:transform .35s cubic-bezier(.3,1.5,.5,1)}
.ob .eye{fill:#fff;transform-box:fill-box;transform-origin:center;transition:transform .09s,height .2s}
.ob .happy{opacity:0;fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;transition:opacity .15s}
.ob.cheer .eye{opacity:0}.ob.cheer .happy{opacity:1}
.ob.blink .eye{transform:scaleY(.12)}
.ob .pupils{transition:transform .16s ease-out}
.ob .spark{fill:var(--ob-s);opacity:0;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
 .ob .orbit{animation:obspin 40s linear infinite}.ob .sat{animation:obspin 7s linear infinite}
 @keyframes obspin{to{transform:rotate(360deg)}}
 .ob .body{animation:obfloat 5s ease-in-out infinite}
 .ob .halo{animation:obbreath 4.2s ease-in-out infinite}
 @keyframes obfloat{50%{transform:translateY(-7px)}}
 @keyframes obbreath{50%{transform:scale(1.08);opacity:.75}}
 .ob.talk .ring{animation:obring 1.5s ease-out infinite}.ob.talk .ring:nth-of-type(2){animation-delay:.5s}.ob.talk .ring:nth-of-type(3){animation-delay:1s}
 @keyframes obring{0%{opacity:.55;transform:scale(1)}100%{opacity:0;transform:scale(1.55)}}
 .ob.talk .core{animation:obtalk .42s ease-in-out infinite alternate}
 @keyframes obtalk{to{transform:scale(1.045)}}
 .ob .core{transform-box:fill-box;transform-origin:center}
 .ob.cheer .body{animation:obcheer 1.1s ease-out}
 @keyframes obcheer{30%{transform:translateY(-26px) scale(1.07)}60%{transform:translateY(0) scale(.97)}}
 .ob.cheer .spark{animation:obspark 1.3s ease-out}
 @keyframes obspark{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.3)}}
 .ob.oops .body{animation:oboops .6s}
 @keyframes oboops{20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}}
 .ob.oops .core{filter:saturate(.6) brightness(.92)}
 .ob.wave .body{animation:obwave 1.2s ease-in-out}
 @keyframes obwave{25%{transform:translateY(-10px) rotate(-5deg)}50%{transform:translateY(0) rotate(5deg)}75%{transform:translateY(-5px) rotate(-2deg)}}
}`;

const sparks = [[-70, -90], [60, -100], [95, -40], [-100, -30], [10, -115], [80, 20], [-85, 30]]
  .map(([x, y], i) => `<circle class="spark" cx="100" cy="100" r="${i % 2 ? 4 : 6}" style="--dx:${x}px;--dy:${y}px"/>`).join('');

const SVG = `<svg class="ob" viewBox="0 0 200 220" role="img" aria-label="Учитель Свет">
<defs>
 <radialGradient id="obg" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" style="stop-color:var(--ob-o)"/><stop offset="1" style="stop-color:var(--ob-od)"/></radialGradient>
 <radialGradient id="obh" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--ob-o)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--ob-o)" stop-opacity="0"/></radialGradient>
 <filter id="obsoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
</defs>
<ellipse cx="100" cy="196" rx="52" ry="9" fill="rgba(60,40,10,.18)"/>
<g class="body">
 <circle class="halo" cx="100" cy="100" r="96" fill="url(#obh)"/>
 <circle class="orbit" cx="100" cy="100" r="88"/><g class="sat"><circle cx="100" cy="12" r="3.4"/></g>
 <circle class="ring" cx="100" cy="100" r="66"/><circle class="ring" cx="100" cy="100" r="66"/><circle class="ring" cx="100" cy="100" r="66"/>
 <circle class="core" cx="100" cy="100" r="66" fill="url(#obg)"/>
 <ellipse cx="78" cy="68" rx="22" ry="12" fill="#fff" opacity=".35" transform="rotate(-28 78 68)" filter="url(#obsoft)"/>
 <g class="pupils"><rect class="eye eyeL" x="76" y="90" width="14" height="30" rx="7"/><rect class="eye eyeR" x="110" y="90" width="14" height="30" rx="7"/></g>
 <path class="happy" d="M74 110Q83 94 92 110"/><path class="happy" d="M108 110Q117 94 126 110"/>
 ${sparks}
</g></svg>`;

export function createOrb(wrap, opts = {}) {
  if (!document.getElementById('ob-css')) { const s = document.createElement('style'); s.id = 'ob-css'; s.textContent = CSS; document.head.appendChild(s); }
  wrap.innerHTML = SVG;
  const el = wrap.firstElementChild; const pal = opts.palette || {};
  el.style.setProperty('--ob-o', pal.o || '#ff9a3c'); el.style.setProperty('--ob-od', pal.od || '#d9561f'); el.style.setProperty('--ob-s', pal.scarf || '#ffd76a');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timers = {}; const flash = (c, ms) => { el.classList.add(c); clearTimeout(timers[c]); timers[c] = setTimeout(() => el.classList.remove(c), ms); };
  const blink = () => { el.classList.add('blink'); setTimeout(() => el.classList.remove('blink'), 120); timers.b = setTimeout(blink, 2400 + Math.random() * 3000); };
  if (!reduce) timers.b = setTimeout(blink, 1600);
  const pupils = el.querySelector('.pupils');
  const onMove = (e) => { const r = el.getBoundingClientRect(); const a = Math.atan2(e.clientY - (r.top + r.height * .45), e.clientX - (r.left + r.width / 2)); const d = Math.min(7, Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height * .45)) / 40); pupils.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .6}px)`; };
  if (!reduce) document.addEventListener('pointermove', onMove);
  const api = {
    talk(on) { el.classList.toggle('talk', !!on); },
    cheer() { flash('cheer', 1400); },
    oops() { flash('oops', 1500); },
    wave() { flash('wave', 1300); },
    destroy() { document.removeEventListener('pointermove', onMove); Object.values(timers).forEach(clearTimeout); },
  };
  setTimeout(() => api.wave(), 400);
  return api;
}

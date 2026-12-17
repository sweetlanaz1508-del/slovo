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
.ob .happy{opacity:0;fill:none;stroke:#fff;stroke-width:4.5;stroke-linecap:round;transition:opacity .15s}
.ob.cheer .eye{opacity:0}.ob.cheer .happy{opacity:1}
.ob.blink .eye{transform:scaleY(.12)}
.ob .pupils{transition:transform .16s ease-out}
.ob .spark{fill:var(--ob-s);opacity:0;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
 .ob .b1{animation:obb1 9s ease-in-out infinite alternate}.ob .b2{animation:obb2 11s ease-in-out infinite alternate}.ob .b3{animation:obb3 7s ease-in-out infinite alternate}
 @keyframes obb1{to{transform:translate(36px,30px)}}@keyframes obb2{to{transform:translate(-40px,-34px)}}@keyframes obb3{to{transform:translate(-30px,40px)}}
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
 <radialGradient id="obh" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--ob-o)" stop-opacity=".4"/><stop offset="1" style="stop-color:var(--ob-o)" stop-opacity="0"/></radialGradient>
 <clipPath id="obc"><circle cx="100" cy="100" r="66"/></clipPath>
 <linearGradient id="obrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
 <filter id="obblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="15"/></filter>
 <filter id="obsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="obglow" x="-80%" y="-40%" width="260%" height="180%"><feGaussianBlur stdDeviation="3.2" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<ellipse cx="100" cy="198" rx="46" ry="6" fill="rgba(20,30,60,.16)"/>
<g class="body">
 <circle class="halo" cx="100" cy="100" r="96" fill="url(#obh)"/>
 <circle class="orbit" cx="100" cy="100" r="88"/><g class="sat"><circle cx="100" cy="12" r="3.4"/></g>
 <circle class="ring" cx="100" cy="100" r="66"/><circle class="ring" cx="100" cy="100" r="66"/><circle class="ring" cx="100" cy="100" r="66"/>
 <g class="core">
  <circle cx="100" cy="100" r="66" style="fill:var(--ob-od)"/>
  <g clip-path="url(#obc)"><g filter="url(#obblur)">
   <circle class="blob b1" cx="78" cy="82" r="36" style="fill:var(--ob-o)"/>
   <circle class="blob b2" cx="128" cy="124" r="40" style="fill:var(--ob-s)" opacity=".9"/>
   <circle class="blob b3" cx="118" cy="70" r="24" style="fill:var(--ob-o)" opacity=".8"/>
  </g>
  <ellipse cx="82" cy="66" rx="26" ry="9" fill="#fff" opacity=".28" filter="url(#obsoft)" transform="rotate(-26 82 66)"/></g>
  <circle cx="100" cy="100" r="65" fill="none" stroke="url(#obrim)" stroke-width="2"/>
 </g>
 <g class="pupils" filter="url(#obglow)"><rect class="eye eyeL" x="82" y="92" width="9" height="26" rx="4.5"/><rect class="eye eyeR" x="109" y="92" width="9" height="26" rx="4.5"/></g>
 <path class="happy" d="M78 112Q86.5 98 95 112" filter="url(#obglow)"/><path class="happy" d="M105 112Q113.5 98 122 112" filter="url(#obglow)"/>
 ${sparks}
</g></svg>`;

export function createOrb(wrap, opts = {}) {
  if (!document.getElementById('ob-css')) { const s = document.createElement('style'); s.id = 'ob-css'; s.textContent = CSS; document.head.appendChild(s); }
  wrap.innerHTML = SVG;
  const el = wrap.firstElementChild; const pal = opts.palette || {};
  el.style.setProperty('--ob-o', pal.o || '#3D6BFF'); el.style.setProperty('--ob-od', pal.od || '#1B2F9E'); el.style.setProperty('--ob-s', pal.scarf || '#7FD6FF');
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

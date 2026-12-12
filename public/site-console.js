// Демо «Центр управления репетитора». Все ученики и числа условные.
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var root=$('#con'); if(!root) return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var S=[
    {n:'Ученик А',c:5,m:72,w:'пре- и при-',next:'чт 17:00',h:[38,44,49,55,58,63,68,72],sk:[88,52,74,35]},
    {n:'Ученик Б',c:7,m:58,w:'-тся и -ться',next:'пт 16:00',h:[30,36,35,44,47,52,55,58],sk:[70,48,66,40]},
    {n:'Ученик В',c:9,m:81,w:'запятые при обособлении',next:'пн 18:30',h:[55,60,66,70,72,76,79,81],sk:[92,78,80,60]},
    {n:'Ученик Г',c:4,m:46,w:'безударные гласные',next:'ср 15:00',h:[22,25,31,30,36,40,43,46],sk:[50,38,55,30]},
    {n:'Ученик Д',c:11,m:67,w:'сложное предложение',next:'вс 12:00',h:[48,50,57,56,61,63,65,67],sk:[80,64,70,50]}];
  var T=['Безударные гласные','Приставки пре- и при-','-тся и -ться','Н и НН','НЕ слитно и раздельно','Падежные окончания','Части речи','Запятые при однородных','Обособление','Сложное предложение','Прямая речь','Тире'];
  var sel=0, sortK='m', sortDir=1;
  function cl(v){return v>=75?'var(--ok)':v>=50?'var(--mid)':'var(--bad)'}
  // вкладки
  $$('.con-nav button',root).forEach(function(b){b.onclick=function(){
    $$('.con-nav button',root).forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});
    $$('.con-panel',root).forEach(function(p){p.hidden=p.id!==b.getAttribute('aria-controls')});
    if(b.getAttribute('aria-controls')==='cp-rep')renderRep();
  }});
  // таблица
  function table(){
    var rows=S.map(function(s,i){return {s:s,i:i}});
    rows.sort(function(a,b){var x=a.s[sortK],y=b.s[sortK];return (typeof x==='string'?x.localeCompare(y,'ru'):x-y)*sortDir});
    $('#c-tb').innerHTML=rows.map(function(r){var s=r.s;
      return '<tr tabindex="0" data-i="'+r.i+'" class="'+(r.i===sel?'on':'')+'"><td>'+s.n+'</td><td>'+s.c+'</td><td><div class="bar"><i style="width:'+s.m+'%;background:'+cl(s.m)+'"></i></div></td><td>'+s.w+'</td><td class="mono">'+s.next+'</td></tr>'}).join('');
    $$('#c-tb tr').forEach(function(tr){var go=function(){sel=+tr.getAttribute('data-i');table();detail()};tr.onclick=go;tr.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  }
  $$('#c-th th[data-k]').forEach(function(th){th.onclick=function(){var k=th.getAttribute('data-k');if(sortK===k)sortDir=-sortDir;else{sortK=k;sortDir=k==='m'?-1:1}table()};});
  // график и тепловая карта
  function chart(h){
    var W=420,H=130,p=10,mx=h.length-1;
    var pts=h.map(function(v,i){return [p+i*(W-2*p)/mx, H-p-(v/100)*(H-2*p)]});
    var d=pts.map(function(q,i){return (i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}).join(' ');
    var grid=[25,50,75].map(function(v){var y=H-p-(v/100)*(H-2*p);return '<line x1="'+p+'" x2="'+(W-p)+'" y1="'+y+'" y2="'+y+'" class="gl"/><text x="'+(W-p)+'" y="'+(y-3)+'" class="gt" text-anchor="end">'+v+'%</text>'}).join('');
    var dots=pts.map(function(q,i){return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3.5" class="gd"><title>неделя '+(i+1)+': '+h[i]+'%</title></circle>'}).join('');
    $('#c-chart').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Освоение по неделям">'+grid+'<path d="'+d+' L'+pts[mx][0]+' '+(H-p)+' L'+p+' '+(H-p)+' Z" class="ga"/><path d="'+d+'" class="gp" id="c-line"/>'+dots+'</svg>';
    var ln=$('#c-line'); if(ln&&!reduce){var L=ln.getTotalLength();ln.style.strokeDasharray=L;ln.style.strokeDashoffset=L;ln.getBoundingClientRect();ln.style.transition='stroke-dashoffset .9s ease';ln.style.strokeDashoffset=0}
  }
  function heat(i){
    $('#c-heat').innerHTML=T.map(function(t,k){var v=Math.max(8,Math.min(98,Math.round(S[i].m+((k*37+i*19)%41)-20+(t===S[i].w.replace(/^./,function(c){return c})?-25:0))));
      return '<button type="button" class="cell" style="--v:'+v+';background:'+cl(v)+'" data-t="'+t+'" data-v="'+v+'" aria-label="'+t+': '+v+'%"></button>'}).join('');
    $$('#c-heat .cell').forEach(function(c){var f=function(){$('#c-tip').textContent=c.getAttribute('data-t')+' · '+c.getAttribute('data-v')+'%'};c.onmouseenter=f;c.onfocus=f;c.onclick=f});
    $('#c-tip').textContent='Наведите на клетку: тема и освоение';
  }
  function detail(){var s=S[sel];$('#c-name').textContent=s.n+' · '+s.c+' класс';$('#c-weak').textContent='Слабая тема: '+s.w;chart(s.h);heat(sel)}
  // урок: порог закрытия темы
  var topics=['Приставки пре- и при-','-тся и -ться','Запятые при однородных'], ti=0, ok=0, tot=0;
  function ring(){var pc=tot?Math.round(ok/tot*100):0,R=52,C=2*Math.PI*R;
    $('#c-ring').innerHTML='<svg viewBox="0 0 130 130"><circle cx="65" cy="65" r="'+R+'" class="rb"/><circle cx="65" cy="65" r="'+R+'" class="rf" style="stroke:'+(pc>=90?'var(--ok)':pc>=60?'var(--mid)':'var(--bad)')+';stroke-dasharray:'+C+';stroke-dashoffset:'+(C*(1-pc/100))+'"/></svg><b>'+pc+'%</b>';
    $('#c-cnt').textContent=tot+' / 10 ответов';
    var done=tot>=10&&pc>=90; $('#c-state').textContent=done?'Тема закрыта ✓ переходим к следующей':tot>=10?'Верных меньше 90%: продолжаем тему':'Тема закрывается при 90% верных и не менее 10 ответах';
    $('#c-state').className=done?'good':'';
    if(done){setTimeout(function(){ti=(ti+1)%topics.length;ok=0;tot=0;$('#c-topic').textContent=topics[ti];ring()},1600)}
  }
  $('#c-yes').onclick=function(){ok++;tot++;ring()};$('#c-no').onclick=function(){tot++;ring()};
  $('#c-reset').onclick=function(){ok=0;tot=0;ring()};
  // отчёт
  function renderRep(){var s=S[sel],L=['Орфография','Падежи','Части речи','Знаки в предложении'];
    $('#c-repn').textContent=s.n+' · '+s.c+' класс';
    $('#c-rep').innerHTML=L.map(function(l,i){var v=s.sk[i];return '<div class="row"><span>'+l+'</span><div class="bar"><i style="width:'+v+'%;background:'+cl(v)+'"></i></div></div>'}).join('')+'<div class="plan">План на две недели: '+s.w+', по 15 минут в день.</div>';}
  // часы занятия
  var t0=Date.now()-12*60000-41000; function tick(){var sec=Math.floor((Date.now()-t0)/1000),m=Math.floor(sec/60),s=sec%60;$('#c-clock').textContent=('0'+m).slice(-2)+':'+('0'+s).slice(-2)} tick(); setInterval(tick,1000);
  // лента событий
  var E=['Ученик А закрыл тему «пре- и при-»','Ученик Б: 4 верных подряд в «-тся и -ться»','Собран урок для Ученика Г: 3 темы','Диагностика 4→5: ребёнок прошёл часть 1','Ученик Д сдал изложение на проверку','Ученик В: возврат к теме «обособление»','Родителю отправлен отчёт'], ei=0;
  function feed(){var li=document.createElement('li');var d=new Date();li.innerHTML='<span class="mono">'+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2)+'</span> '+E[ei++%E.length];var ul=$('#c-feed');ul.insertBefore(li,ul.firstChild);while(ul.children.length>6)ul.removeChild(ul.lastChild)}
  feed();feed();feed(); setInterval(feed,3800);
  table();detail();ring();
})();

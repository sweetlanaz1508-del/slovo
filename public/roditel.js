(function(){
  var $=function(s){return document.querySelector(s)};
  var mode='in',timer=null,codes={};
  function api(path,method,body){
    return fetch(path,{method:method||'GET',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin'})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error(d.error||'Ошибка');return d})});
  }
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  var g=$('#k-grade');for(var i=1;i<=11;i++){var o=document.createElement('option');o.value=i;o.textContent=i+' класс';g.appendChild(o)}
  function setMode(m){mode=m;$('#t-in').setAttribute('aria-pressed',m==='in');$('#t-reg').setAttribute('aria-pressed',m==='reg');
    $('#a-cons-w').hidden=m!=='reg';$('#a-go').textContent=m==='reg'?'Зарегистрироваться':'Войти';$('#a-err').textContent='';
    $('#a-pass').autocomplete=m==='reg'?'new-password':'current-password'}
  $('#t-in').onclick=function(){setMode('in')};$('#t-reg').onclick=function(){setMode('reg')};
  $('#f-auth').onsubmit=function(e){e.preventDefault();$('#a-err').textContent='';
    var body={contact:$('#a-contact').value,password:$('#a-pass').value};
    if(mode==='reg')body.consent=$('#a-cons').checked;
    api(mode==='reg'?'/api/parent/register':'/api/parent/login','POST',body).then(load).catch(function(x){$('#a-err').textContent=x.message})};
  $('#out').onclick=function(){api('/api/parent/logout','POST',{}).then(load)};
  $('#f-kid').onsubmit=function(e){e.preventDefault();$('#k-err').textContent='';
    api('/api/parent/children','POST',{alias:$('#k-alias').value,grade:+$('#k-grade').value,character:$('#k-char').value})
      .then(function(d){codes[d.child.studentId]=d.inviteCode;$('#k-alias').value='';load()}).catch(function(x){$('#k-err').textContent=x.message})};
  function ago(iso){if(!iso)return 'ещё не занимался';var m=Math.round((Date.now()-new Date(iso).getTime())/60000);
    if(m<2)return 'сейчас';if(m<60)return m+' мин назад';var h=Math.round(m/60);if(h<24)return h+' ч назад';return Math.round(h/24)+' дн. назад'}
  function card(c){
    var d=el('div','pcard');
    d.appendChild(el('h3','',c.alias+' · '+c.grade+' класс'));
    d.appendChild(el('div','small','Последняя активность: '+ago(c.lastActiveAt)));
    var s=el('div','stat3');
    [[c.today.answers,'ответов сегодня'],[c.today.answers?Math.round(c.today.correct/c.today.answers*100)+'%':'—','верно сегодня'],[c.week.activeDays+' из 7','дней за неделю']].forEach(function(x){var t=el('div');t.appendChild(el('b','',String(x[0])));t.appendChild(el('span','',x[1]));s.appendChild(t)});
    d.appendChild(s);
    if(!c.hasData){d.appendChild(el('p','small','Пока нет занятий. Дайте ребёнку код входа ниже: откроется его страница.'))}
    else{
      if(c.recent.length){var dots=el('div','dots');dots.setAttribute('aria-label','Последние ответы');c.recent.forEach(function(r){var i=el('i');i.style.background=r.correct?'var(--ok)':'var(--bad)';i.title=(r.correct?'Верно':'Ошибка')+(r.topic?': '+r.topic:'');dots.appendChild(i)});d.appendChild(el('div','small','Последние ответы'));d.appendChild(dots)}
      if(c.weak.length){d.appendChild(el('div','small','Что даётся труднее всего:'));var ul=el('ul','small');c.weak.forEach(function(w){ul.appendChild(el('li','',w.skill+' — '+w.accuracy+'% верных'))});d.appendChild(ul)}
    }
    var a=el('div','acts');
    var b1=el('button','btn ghost','Код входа для ребёнка');b1.type='button';
    var out=el('div','');
    b1.onclick=function(){api('/api/parent/children/'+c.studentId+'/invite','POST',{}).then(function(r){codes[c.studentId]=r.inviteCode;show()}).catch(function(x){out.textContent=x.message})};
    function show(){out.textContent='';if(codes[c.studentId]){out.appendChild(el('div','small','Ребёнок вводит этот код на странице /student (действует 72 часа):'));out.appendChild(el('div','code',codes[c.studentId]))}}
    show();
    var b2=el('button','btn ghost','Нужно занятие с репетитором');b2.type='button';
    var form=el('form','pf');form.hidden=true;
    var ti=el('input');ti.placeholder='Тема, на которой застряли';ti.maxLength=200;var tr=el('textarea');tr.placeholder='Что уже пробовали (по желанию)';tr.rows=2;
    var send=el('button','btn','Отправить заявку');send.type='submit';var msg=el('div','small');
    form.appendChild(ti);form.appendChild(tr);form.appendChild(send);form.appendChild(msg);
    b2.onclick=function(){form.hidden=!form.hidden};
    form.onsubmit=function(e){e.preventDefault();api('/api/parent/children/'+c.studentId+'/lesson-request','POST',{topic:ti.value,tried:tr.value}).then(function(){msg.textContent='Заявка отправлена. Репетитор свяжется с вами.';ti.value='';tr.value=''}).catch(function(x){msg.textContent=x.message})};
    var b3=el('button','btn ghost','Удалить ребёнка и все данные');b3.type='button';var armed=false;
    b3.onclick=function(){if(!armed){armed=true;b3.textContent='Нажмите ещё раз: данные удалятся навсегда';return}
      api('/api/parent/children/'+c.studentId,'DELETE').then(load).catch(function(x){msg.textContent=x.message})};
    a.appendChild(b1);a.appendChild(b2);a.appendChild(b3);d.appendChild(a);d.appendChild(out);d.appendChild(form);
    return d;
  }
  function load(){
    return api('/api/parent/me').then(function(m){
      if(!m.authorized){$('#cab').hidden=true;$('#auth').hidden=false;$('#a-closed').hidden=!!m.registrationOpen;$('#t-reg').hidden=!m.registrationOpen;if(!m.registrationOpen)setMode('in');
        clearInterval(timer);timer=null;return}
      $('#auth').hidden=true;$('#cab').hidden=false;
      var sub=m.subscription,map={trial:'пробный период',active:'подписка активна',expired:'подписка закончилась',none:'подписки нет'};
      $('#subline').textContent=m.contact+' · '+(map[sub.state]||'')+(sub.periodEnd?' до '+new Date(sub.periodEnd).toLocaleDateString('ru-RU'):'');
      var k=$('#kids');k.textContent='';
      if(!m.children.length)k.appendChild(el('p','small','Пока нет детей. Добавьте первого ниже.'));
      m.children.forEach(function(c){k.appendChild(card(c))});
      if(!timer)timer=setInterval(function(){if(!document.hidden&&!document.activeElement.closest('form'))load()},15000);
    }).catch(function(){});
  }
  load();
})();

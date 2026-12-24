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
    api('/api/parent/children','POST',{alias:$('#k-alias').value,grade:+$('#k-grade').value})
      .then(function(d){codes[d.child.studentId]=d.inviteCode;$('#k-alias').value='';load()}).catch(function(x){$('#k-err').textContent=x.message})};
  function ago(iso){if(!iso)return 'ещё не занимался';var m=Math.round((Date.now()-new Date(iso).getTime())/60000);
    if(m<2)return 'сейчас';if(m<60)return m+' мин назад';var h=Math.round(m/60);if(h<24)return h+' ч назад';return Math.round(h/24)+' дн. назад'}
  function sec(d,title){var x=el('div','sec');x.appendChild(el('h4','',title));d.appendChild(x);return x}
  function chips(box,list,fmt){var w=el('div','chips');list.forEach(function(i){w.appendChild(el('span','',fmt(i)))});box.appendChild(w)}
  var STATUS={new:'заявка отправлена',accepted:'принята',done:'проведено',cancelled:'отменена'};
  function card(c){
    var d=el('div','pcard');
    d.appendChild(el('h3','',c.alias+' · '+c.grade+' класс'));
    d.appendChild(el('div','small','Учитель: '+(c.teacher||'ещё не выбран ребёнком')+' · последняя активность: '+ago(c.lastActiveAt)));
    var fresh=(c.alerts||[]).filter(function(a){return !a.seen});
    if(fresh.length){var al=el('div','alert');al.setAttribute('role','alert');al.appendChild(el('b','','Обратите внимание'));
      fresh.forEach(function(a){al.appendChild(el('p','',a.text+' ('+ago(a.at)+').'))});
      al.appendChild(el('p','small','Что делать: спокойно поговорите с ребёнком, без упрёков. Если ему страшно или плохо, детский телефон доверия 8-800-2000-122 бесплатный и круглосуточный. Текст сообщения мы здесь не показываем.'));
      var ok=el('button','btn ghost','Понятно');ok.type='button';ok.onclick=function(){api('/api/parent/children/'+c.studentId+'/alerts/seen','POST',{}).then(load)};al.appendChild(ok);d.appendChild(al)}
    var s=el('div','stat3');
    [[c.today.answers,'ответов сегодня'],[c.today.answers?c.today.correct+' из '+c.today.answers:'—','верных сегодня'],[c.week.activeDays+' из 7','дней за неделю']].forEach(function(x){var t=el('div');t.appendChild(el('b','',String(x[0])));t.appendChild(el('span','',x[1]));s.appendChild(t)});
    d.appendChild(s);
    if(!c.hasData){d.appendChild(el('p','small','Пока нет занятий. Дайте ребёнку код входа ниже: откроется его страница.'))}
    else{
      sec(d,'Текущая цель').appendChild(el('p','',c.goal));
      var r=sec(d,'Регулярность: последние 14 дней');var cal=el('div','cal');c.calendar.forEach(function(x){var i=el('i',x.active?'on':'');i.title=x.day+(x.active?': занимался':': не занимался');cal.appendChild(i)});r.appendChild(cal);
      if(c.mastered.length){chips(sec(d,'Освоено подтверждённо'),c.mastered,function(m){return m.skill+' ('+m.correct+' из '+m.attempts+')'})}
      if(c.review.length){var rv=sec(d,'Нужно закрепить');var ul=el('ul','small');c.review.forEach(function(w){ul.appendChild(el('li','',w.skill+': верных '+w.correct+' из '+w.attempts+' ('+w.reason+')'))});rv.appendChild(ul)}
      if(c.dynamics.length){var dy=sec(d,'Динамика (первые 3 ответа и последние 3)');var u2=el('ul','small');c.dynamics.forEach(function(x){u2.appendChild(el('li','',x.skill+': было '+x.from+', стало '+x.to+(x.better?' ✓':'')))});dy.appendChild(u2)}
      if(c.errorTypes.length){chips(sec(d,'Какие бывают ошибки (по последним ответам)'),c.errorTypes,function(e){return e.label+': '+e.n})}
      if(c.advice.length){var ad=sec(d,'Рекомендации');c.advice.forEach(function(x){var q=el('div','adv '+x.kind);q.appendChild(el('b','',x.text));q.appendChild(el('span','small','Почему: '+x.why));if(x.kind==='live'){var cb=el('button','btn','Позвать репетитора');cb.type='button';cb.onclick=function(){cb.disabled=true;api('/api/parent/children/'+c.studentId+'/lesson-request','POST',{topic:x.skill,tried:'Рекомендация цифрового учителя'}).then(function(){cb.textContent='Заявка отправлена. Репетитор свяжется с вами'}).catch(function(e){cb.disabled=false;alert(e.message)})};q.appendChild(cb)}ad.appendChild(q)})}
      if(c.recent.length){var dots=el('div','dots');dots.setAttribute('aria-label','Последние ответы');c.recent.forEach(function(r){var i=el('i');i.style.background=r.correct?'var(--ok)':'var(--bad)';i.title=(r.correct?'Верно':'Ошибка')+(r.topic?': '+r.topic:'');dots.appendChild(i)});var rc=sec(d,'Последние ответы');rc.appendChild(dots)}
    }
    if(c.lessons.length){var ls=sec(d,'Занятия с репетитором');var u3=el('ul','small');c.lessons.forEach(function(l){u3.appendChild(el('li','',(l.topic||'без темы')+' — '+(STATUS[l.status]||l.status)))});ls.appendChild(u3)}
    var st=sec(d,'Как учитель общается с ребёнком');var cs=c.settings||{};
    [['tone','Тон',[['calm','спокойнее'],['normal','обычный'],['lively','живее']]],['length','Ответы',[['short','короче'],['normal','обычные'],['detailed','подробнее']]],['independence','Самостоятельность',[['normal','обычная'],['more','больше самому']]]].forEach(function(g){
      var row=el('label','small',g[1]+': ');var sel=el('select');g[2].forEach(function(o){var op=el('option','',o[1]);op.value=o[0];if(cs[g[0]]===o[0])op.selected=true;sel.appendChild(op)});
      sel.onchange=function(){var b={};b[g[0]]=sel.value;api('/api/parent/children/'+c.studentId+'/settings','PUT',b).catch(function(x){alert(x.message)})};row.appendChild(sel);st.appendChild(row)});
    st.appendChild(el('p','small','Правила не меняются: учитель по-прежнему не даёт готовых ответов.'));
    var a=el('div','acts');
    var b1=el('button','btn ghost','Код входа для ребёнка');b1.type='button';
    var out=el('div','');
    b1.onclick=function(){api('/api/parent/children/'+c.studentId+'/invite','POST',{}).then(function(r){codes[c.studentId]=r.inviteCode;show()}).catch(function(x){out.textContent=x.message})};
    function show(){out.textContent='';if(codes[c.studentId]){out.appendChild(el('div','small','Ребёнок вводит этот код на странице /student (действует 72 часа):'));out.appendChild(el('div','code',codes[c.studentId]))}}
    show();
    var b2=el('button','btn ghost','Позвать репетитора');b2.type='button';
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
      var oldp=document.getElementById('plans');if(oldp)oldp.remove();
      if(m.plans&&m.children.length){var pl=el('section','how');pl.id='plans';pl.appendChild(el('h3','','Занятия с репетитором в подписке'));
        pl.appendChild(el('p','small','Цифровой учитель с ребёнком каждый день, а живые занятия с репетитором по сниженной цене. Оплата вручную: репетитор свяжется с вами.'));
        if(sub.lessonsIncluded)pl.appendChild(el('p','small','Сейчас у вас пакет: '+sub.lessonsIncluded+' занятий в месяц, осталось: '+sub.lessonsLeft+'.'));
        m.plans.packages.forEach(function(pk){var row=el('div','adv');row.appendChild(el('b','',pk.lessons+' занятий в месяц · '+pk.priceRub+' ₽'));
          row.appendChild(el('span','small','Занятие выходит по '+pk.perLessonRub+' ₽ вместо '+m.plans.rate+' ₽. Выгода '+pk.savePct+'% к отдельной оплате, цифровой учитель включён.'));
          var b=el('button','btn ghost','Хочу этот пакет');b.type='button';b.onclick=function(){b.disabled=true;api('/api/parent/children/'+m.children[0].studentId+'/plan-request','POST',{lessons:pk.lessons}).then(function(){b.textContent='Заявка отправлена'}).catch(function(e){b.disabled=false;alert(e.message)})};row.appendChild(b);pl.appendChild(row)});
        k.parentNode.insertBefore(pl,k.nextSibling)}
      var old=document.getElementById('how');if(old)old.remove();if(m.criteria){var hw=el('details','how');hw.id='how';hw.appendChild(el('summary','','Как мы считаем'));['mastered','review','recommend'].forEach(function(key){hw.appendChild(el('p','',m.criteria[key]))});hw.appendChild(el('p','','Мы не показываем «процент знаний»: только числа верных ответов и понятные правила выше. Ошибки определяются автоматически и могут быть неточными.'));k.parentNode.insertBefore(hw,k.nextSibling)}
      if(!timer)timer=setInterval(function(){if(!document.hidden&&!document.activeElement.closest('form'))load()},15000);
    }).catch(function(){});
  }
  load();
})();

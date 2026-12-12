// Живая шапка главной: сеть частиц под курсором, строка состояния с часами и таймером, бегущий график.
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero=document.querySelector('.hero'); if(!hero) return;
  var css=getComputedStyle(document.documentElement);
  // 1. сеть частиц
  var cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
  var host=document.createElement('div'); host.style.cssText='position:absolute;left:0;right:0;top:0;height:'+Math.max(hero.offsetHeight+160,700)+'px;overflow:hidden;z-index:0;pointer-events:none;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)';
  host.appendChild(cv); document.body.insertBefore(host,document.body.firstChild);
  var cx=cv.getContext('2d'),W=0,H=0,P=[],mx=-999,my=-999,dpr=Math.min(devicePixelRatio||1,2);
  function size(){W=host.clientWidth;H=host.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.round(Math.min(90,W*H/16000));P=[];for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35})}
  size(); addEventListener('resize',size);
  addEventListener('pointermove',function(e){mx=e.clientX+scrollX;my=e.clientY+scrollY});
  var acc=(css.getPropertyValue('--accent')||'#5ee7ff').trim();
  function draw(){cx.clearRect(0,0,W,H);
    for(var i=0;i<P.length;i++){var a=P[i];
      if(!reduce){a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>W)a.vx*=-1;if(a.y<0||a.y>H)a.vy*=-1;
        var dx=mx-a.x,dy=my-a.y,d=Math.sqrt(dx*dx+dy*dy);if(d<140&&d>1){a.x-=dx/d*.7;a.y-=dy/d*.7}}
      cx.fillStyle=acc;cx.globalAlpha=.7;cx.beginPath();cx.arc(a.x,a.y,1.6,0,6.3);cx.fill();
      for(var j=i+1;j<P.length;j++){var b=P[j],ex=a.x-b.x,ey=a.y-b.y,q=ex*ex+ey*ey;
        if(q<16000){cx.globalAlpha=(1-q/16000)*.35;cx.strokeStyle=acc;cx.lineWidth=1;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}}}
    if(!reduce&&!document.hidden)requestAnimationFrame(draw)}
  draw(); if(reduce)return2();
  function return2(){}
  // 2. строка состояния
  var bar=document.createElement('div'); bar.className='stat'; bar.setAttribute('aria-label','Состояние системы');
  bar.innerHTML='<span><i class="dot"></i>онлайн</span><span>Москва <b id="x-msk">--:--:--</b></span><span>вы на сайте <b id="x-up">00:00</b></span><span>классы <b>1–11</b></span><span>предмет <b>русский язык</b></span><span class="spark" aria-hidden="true"><svg viewBox="0 0 120 26" preserveAspectRatio="none"><path id="x-sp" d=""/></svg></span>';
  hero.parentNode.insertBefore(bar,hero);
  var t0=Date.now(),pad=function(n){return ('0'+n).slice(-2)};
  function msk(){var d=new Date(Date.now()+(new Date().getTimezoneOffset()+180)*60000);return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
  var data=[];for(var k=0;k<24;k++)data.push(12+Math.random()*10);
  function spark(){data.push(8+Math.random()*14);data.shift();
    document.getElementById('x-sp').setAttribute('d',data.map(function(v,i){return (i?'L':'M')+(i*120/23).toFixed(1)+' '+(26-v).toFixed(1)}).join(' '))}
  function tick(){var s=Math.floor((Date.now()-t0)/1000);document.getElementById('x-msk').textContent=msk();document.getElementById('x-up').textContent=pad(Math.floor(s/60))+':'+pad(s%60)}
  tick();spark();setInterval(tick,1000);if(!reduce)setInterval(spark,700);
})();

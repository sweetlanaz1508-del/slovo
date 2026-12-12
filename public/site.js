// Общие настройки страниц сайта: кнопки заказа, цена, контакты берутся из site-config.js
(function(){
  var c = window.SLOVO_SITE || {};
  document.querySelectorAll('[data-order]').forEach(function(o){
    if (c.orderUrl) { o.href = c.orderUrl; o.className = o.className.replace(' off',''); o.textContent = 'Заказать диагностику'; o.removeAttribute('aria-disabled'); }
  });
  document.querySelectorAll('[data-access]').forEach(function(o){
    if (c.contactUrl) { o.href = c.contactUrl; o.className = o.className.replace(' off',''); o.textContent = 'Получить доступ'; o.removeAttribute('aria-disabled'); }
  });
  var p = document.getElementById('price');
  if (p && c.price) { p.hidden = false; document.getElementById('price-v').textContent = c.price; document.getElementById('price-t').textContent = c.term || ''; }
  var t = document.getElementById('term'); if (t && c.term) t.textContent = c.term;
  var f = document.getElementById('contact');
  if (f) { if (c.contactUrl) { var a = document.createElement('a'); a.href = c.contactUrl; a.textContent = c.contactText || 'Связаться'; f.appendChild(a); } else if (c.contactText) f.textContent = c.contactText; }
})();

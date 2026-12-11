export const FICHA_FILTER_SCRIPT = `(function(){
  function init(root){
    var search=root.querySelector('[data-ficha-search]');
    var filters=Array.prototype.slice.call(root.querySelectorAll('[data-ficha-filter]'));
    var cards=Array.prototype.slice.call(root.querySelectorAll('[data-ficha-card]'));
    var count=root.querySelector('[data-ficha-count]');
    var empty=root.querySelector('[data-ficha-empty]');
    var pager=root.querySelector('[data-ficha-pager]');
    var prev=root.querySelector('[data-ficha-prev]');
    var next=root.querySelector('[data-ficha-next]');
    var status=root.querySelector('[data-ficha-page-status]');
    var pageSize=Math.max(1,Number(root.getAttribute('data-ficha-page-size'))||12);
    var page=0;
    function matching(){
      var fold=function(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();};
      var query=fold(search&&search.value);
      var active=filters.map(function(select){return [select.getAttribute('data-ficha-filter'), fold(select.value)];}).filter(function(item){return item[1];});
      return cards.filter(function(card){return (!query||(card.getAttribute('data-ficha-search')||'').indexOf(query)!==-1)&&active.every(function(item){return (card.getAttribute('data-ficha-field-'+item[0])||'')===item[1];});});
    }
    function apply(){
      var found=matching();var pages=Math.max(1,Math.ceil(found.length/pageSize));page=Math.min(page,pages-1);
      cards.forEach(function(card){card.hidden=true;});
      found.slice(page*pageSize,(page+1)*pageSize).forEach(function(card){card.hidden=false;});
      if(count)count.textContent=String(found.length);
      if(empty)empty.hidden=found.length!==0;
      if(pager)pager.hidden=found.length<=pageSize;
      if(status)status.textContent=(page+1)+' / '+pages;
      if(prev)prev.disabled=page===0;
      if(next)next.disabled=page>=pages-1;
    }
    if(search)search.addEventListener('input',function(){page=0;apply();});
    filters.forEach(function(select){select.addEventListener('change',function(){page=0;apply();});});
    if(prev)prev.addEventListener('click',function(){page=Math.max(0,page-1);apply();});
    if(next)next.addEventListener('click',function(){page+=1;apply();});
    apply();
  }
  function start(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-ficha-collection]'),init);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();`;

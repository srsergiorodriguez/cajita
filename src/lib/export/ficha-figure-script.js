export const FICHA_FIGURE_SCRIPT = `(function(){
  function init(root){
    var dialog=root.querySelector('[data-ficha-figure-dialog]');
    var payload=root.querySelector('[data-ficha-figure-payload]');
    if(!dialog||!payload)return;
    var groups={};
    try{JSON.parse(payload.textContent||'[]').forEach(function(group,index){groups[index]=group;});}catch(error){return;}
    var body=dialog.querySelector('[data-ficha-group-body]');
    var heading=dialog.querySelector('[data-ficha-group-title]');
    var groupView=dialog.querySelector('[data-ficha-group-view]');
    var detailView=dialog.querySelector('[data-ficha-group-detail]');
    var detailBody=dialog.querySelector('[data-ficha-group-detail-body]');
    var back=dialog.querySelector('[data-ficha-group-back]');
    function showDetail(record){
      groupView.hidden=true;detailView.hidden=false;detailBody.textContent='';
      var gallery=document.createElement('div');gallery.className='ficha-group-detail-gallery';
      (record.images||[]).forEach(function(image){var img=document.createElement('img');img.src=image.src;img.alt=image.alt||'';img.loading='lazy';gallery.appendChild(img);});
      if(gallery.children.length)detailBody.appendChild(gallery);
      var code=document.createElement('p');code.className='ficha-group-detail-code';code.textContent=record.code||'';detailBody.appendChild(code);
      var title=document.createElement('h2');title.textContent=record.label||'';detailBody.appendChild(title);
      if(record.fields&&record.fields.length){var dl=document.createElement('dl');record.fields.forEach(function(field){var dt=document.createElement('dt');dt.textContent=field.label||'';var dd=document.createElement('dd');if(field.type==='url'&&/^https?:\\/\\//i.test(field.value||'')){var a=document.createElement('a');a.href=field.value;a.target='_blank';a.rel='noopener noreferrer';a.textContent=field.value;dd.appendChild(a);}else{dd.textContent=field.value||'';}dl.appendChild(dt);dl.appendChild(dd);});detailBody.appendChild(dl);}
    }
    if(back)back.addEventListener('click',function(){detailView.hidden=true;groupView.hidden=false;});
    function open(index){
      var group=groups[index];if(!group)return;
      heading.textContent=group.title||'';
      groupView.hidden=false;detailView.hidden=true;
      body.textContent='';
      (group.records||[]).forEach(function(record){
        var card=document.createElement('button');card.type='button';card.className='ficha-group-card';
        if(record.image){var image=document.createElement('img');image.src=record.image;image.alt=record.alt||'';image.loading='lazy';card.appendChild(image);}
        var copy=document.createElement('div');copy.className='ficha-group-copy';
        var code=document.createElement('small');code.textContent=record.code||'';copy.appendChild(code);
        var label=document.createElement('strong');label.textContent=record.label||'';copy.appendChild(label);
        card.appendChild(copy);card.addEventListener('click',function(){showDetail(record);});body.appendChild(card);
      });
      dialog.showModal();
    }
    Array.prototype.forEach.call(root.querySelectorAll('[data-ficha-group]'),function(target){
      target.addEventListener('click',function(){open(target.getAttribute('data-ficha-group'));});
      target.addEventListener('keydown',function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();open(target.getAttribute('data-ficha-group'));}});
    });
    var close=dialog.querySelector('[data-ficha-figure-close]');
    if(close)close.addEventListener('click',function(){dialog.close();});
    dialog.addEventListener('click',function(event){if(event.target===dialog)dialog.close();});
  }
  function start(){Array.prototype.forEach.call(document.querySelectorAll('[data-ficha-figure]'),init);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();`;

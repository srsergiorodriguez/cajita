export const FICHA_DETAIL_SCRIPT = `(function(){
  function init(root){
    var dialog=root.querySelector('[data-ficha-dialog]');
    var body=root.querySelector('[data-ficha-body]');
    var payload=root.querySelector('[data-ficha-payload]');
    if(!dialog||!body||!payload)return;
    var records={};
    try{JSON.parse(payload.textContent||'[]').forEach(function(record){records[record.id]=record;});}catch(error){return;}
    var lightbox=document.createElement('dialog');
    lightbox.className='ficha-lightbox';
    var lightboxImage=document.createElement('img');
    lightbox.appendChild(lightboxImage);
    lightbox.addEventListener('click',function(event){if(event.target===lightbox)lightbox.close();});
    document.body.appendChild(lightbox);
    function showImage(src,alt){lightboxImage.src=src;lightboxImage.alt=alt||'';lightbox.showModal();}
    window.__cajitaShowImage=showImage;
    function open(id){
      var record=records[id];if(!record)return;
      body.innerHTML=record.detailHtml||'';
      Array.prototype.forEach.call(body.querySelectorAll('[data-ficha-image]'),function(button){button.addEventListener('click',function(){showImage(button.getAttribute('data-ficha-image'),'');});});
      if(!record.detailHtml && record.images&&record.images.length){
        var gallery=document.createElement('div');gallery.className='ficha-dialog-gallery';
        record.images.forEach(function(image){var button=document.createElement('button');button.type='button';button.className='ficha-dialog-image';var img=document.createElement('img');img.src=image.src;img.alt=image.alt||'';img.loading='lazy';img.style.objectFit=image.fit||'cover';button.appendChild(img);button.addEventListener('click',function(){showImage(image.src,image.alt);});gallery.appendChild(button);});
        body.appendChild(gallery);
      }
      if(!record.detailHtml){var code=document.createElement('p');code.className='ficha-dialog-code';code.textContent=record.code||'';body.appendChild(code);
      var title=document.createElement('h2');title.textContent=record.label||'';body.appendChild(title);
      if(record.fields&&record.fields.length){
        var dl=document.createElement('dl');
        record.fields.forEach(function(field){var dt=document.createElement('dt');dt.textContent=field.label||'';var dd=document.createElement('dd');if(field.type==='url'&&/^https?:\\/\\//i.test(field.value||'')){var a=document.createElement('a');a.href=field.value;a.target='_blank';a.rel='noopener noreferrer';a.textContent=field.value;dd.appendChild(a);}else{dd.textContent=field.value||'';}dl.appendChild(dt);dl.appendChild(dd);});
        body.appendChild(dl);
      }}
      dialog.showModal();
    }
    Array.prototype.forEach.call(root.querySelectorAll('[data-ficha-open]'),function(card){
      var id=card.getAttribute('data-ficha-open');
      card.addEventListener('click',function(){open(id);});
      card.addEventListener('keydown',function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();open(id);}});
    });
    var close=dialog.querySelector('[data-ficha-close]');
    if(close)close.addEventListener('click',function(){dialog.close();});
    dialog.addEventListener('click',function(event){if(event.target===dialog)dialog.close();});
  }
  function start(){Array.prototype.forEach.call(document.querySelectorAll('[data-ficha-collection],[data-ficha-single]'),init);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();`;

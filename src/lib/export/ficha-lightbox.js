export const FICHA_LIGHTBOX_SCRIPT = `(function(){
  if(window.__cajitaShowImage)return;
  var lightbox=document.createElement('dialog');
  lightbox.className='ficha-lightbox';
  var image=document.createElement('img');
  lightbox.appendChild(image);
  lightbox.addEventListener('click',function(event){if(event.target===lightbox)lightbox.close();});
  document.body.appendChild(lightbox);
  window.__cajitaShowImage=function(src,alt){if(!src)return;image.src=src;image.alt=alt||'';lightbox.showModal();};
})();`;

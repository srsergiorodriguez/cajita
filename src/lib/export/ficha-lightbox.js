export const FICHA_LIGHTBOX_SCRIPT = `(function(){
  if(window.__cajitaShowImage)return;
  var lightbox=null;
  var image=null;
  function ensure(){
    if(lightbox)return;
    lightbox=document.createElement('dialog');
    lightbox.className='ficha-lightbox';
    image=document.createElement('img');
    lightbox.appendChild(image);
    lightbox.addEventListener('click',function(event){if(event.target===lightbox)lightbox.close();});
    document.body.appendChild(lightbox);
  }
  window.__cajitaShowImage=function(src,alt){
    if(!src)return;
    ensure();
    image.src=src;
    image.alt=alt||'';
    lightbox.showModal();
  };
})();`;

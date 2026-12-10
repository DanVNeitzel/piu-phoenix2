/* Prepare result media before its reveal, sharing the exact playback elements. */
(function(root){
  'use strict';
  const sources={theme:'PHOENIX_2_RESULT_GRADE.mp3',count:'_RESULT_GRADE.mp3',promotion:'PHOENIX_USBRESULT_LEVELUP.wav'};
  const sounds=new Map(),primed=new Set(),images=new Map();
  let preparation=null,idlePending=false;
  function audio(name){
    if(!Object.hasOwn(sources,name))throw new Error('Unknown result sound');
    if(!sounds.has(name)){
      const sound=new Audio();sound.preload='none';sound.volume=.9;sound.loop=name==='theme';
      sound.src='assets/sounds/'+sources[name];
      sound.addEventListener('error',()=>primed.delete(name));
      sounds.set(name,sound);
    }
    return sounds.get(name);
  }
  function prepare(){
    for(const name of Object.keys(sources)){
      if(primed.has(name))continue;
      primed.add(name);const sound=audio(name);sound.preload='auto';sound.load();
    }
    if(preparation)return preparation;
    const paths=[
      ...['PERFECT','GREAT','GOOD','BAD','MISS'].map(name=>'assets/img/phx2/'+name+'.webp?v=0.8.193'),
      ...['sss_plus','sss','ss_plus','ss','s_plus','s','aaa_plus','aaa','aa_plus','aa','a_plus','a','b','C','d','f'].map(name=>'assets/img/phx2/grades/'+name+'.webp'),
      ...['1_ug','2_pg','3_eg','4_sg','5_mg','6_tg','7_fg','8_rg'].map(name=>'assets/img/phx2/plates/'+name+'.webp'),
      ...['NEXT_STAGE','NEXT_STAGE_bg','PHOENIX2_NEXT_STAGE'].map(name=>'assets/img/phx2/'+name+'.webp?v=0.8.193')
    ];
    const queue=paths.filter(path=>!images.has(path));
    preparation=Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{
      while(queue.length){
        const path=queue.shift(),image=new Image();image.decoding='async';images.set(path,image);image.src=path;
        try{await image.decode();}catch(_){images.delete(path);}
      }
    })).finally(()=>{preparation=null;});
    return preparation;
  }
  function prepareOffline(){
    if(idlePending||!(navigator.onLine===false||root.PiuOffline?.onlyDownloaded()))return;
    idlePending=true;
    const run=()=>{idlePending=false;void prepare();};
    if(root.requestIdleCallback)root.requestIdleCallback(run,{timeout:1000});else setTimeout(run,0);
  }
  root.PiuResultAssets={audio,prepare};
  // A full-page return from gameplay loses the previous document's media elements.
  // Start loading before the large interface scripts and catalogue restoration.
  if(document.documentElement.classList.contains('restoring-result'))void prepare();
  else prepareOffline();
  for(const event of ['offline','piu:downloadschange'])root.addEventListener(event,prepareOffline);
})(globalThis);

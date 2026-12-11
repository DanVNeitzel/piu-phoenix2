/* Prepare result media before its reveal, sharing the exact playback elements. */
(function(root){
  'use strict';
  const sources={theme:'PHOENIX_2_RESULT_GRADE.mp3',count:'_RESULT_GRADE.mp3',promotion:'PHOENIX_USBRESULT_LEVELUP.wav'};
  const sounds=new Map(),primed=new Set();
  let idlePending=false;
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
    // Grades and plates are decoded by their actual DOM elements once the
    // result is known. Keeping every possible award decoded wastes memory.
    return Promise.resolve();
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

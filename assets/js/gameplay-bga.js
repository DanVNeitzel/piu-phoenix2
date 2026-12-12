/* A silent, browser-decoded background behind the transparent WebGL stage. */
(function(root){
  'use strict';
  function mount(engine,config){
    if(!['on','dark'].includes(config.bga))return null;
    const canvas=engine.renderer.domElement,layer=document.createElement('div'),video=document.createElement('video');
    layer.id='game-bga';layer.dataset.mode=config.bga;layer.setAttribute('aria-hidden','true');
    video.id='game-bga-video';video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;
    video.preload='auto';video.disablePictureInPicture=true;video.setAttribute('playsinline','');
    video.src='assets/videos/bga-phoenix2.mp4?v=0.8.211';
    layer.append(video);canvas.before(layer);canvas.classList.add('game-bga-canvas');
    if(engine.stage._bg)engine.stage._bg.object.visible=false;
    let disposed=false,playing=false;
    let finishReady;
    const ready=new Promise(resolve=>{
      let timeout;
      finishReady=()=>{clearTimeout(timeout);video.removeEventListener('loadeddata',finishReady);video.removeEventListener('error',finishReady);resolve();};
      video.addEventListener('loadeddata',finishReady);video.addEventListener('error',finishReady);
      timeout=setTimeout(finishReady,1500);
      if(video.readyState>=2)finishReady();
    });
    video.addEventListener('loadeddata',()=>layer.classList.add('is-ready'));
    video.addEventListener('error',()=>layer.classList.remove('is-ready'));
    function pause(){playing=false;video.pause();}
    function resume(){
      if(disposed)return;
      playing=true;
      if(!engine.paused&&!document.hidden)video.play().catch(()=>{});
    }
    function visibility(){
      if(document.hidden)video.pause();
      else if(playing)resume();
    }
    function destroy(){
      if(disposed)return;
      disposed=true;finishReady();pause();document.removeEventListener('visibilitychange',visibility);
      video.removeAttribute('src');video.load();layer.remove();canvas.classList.remove('game-bga-canvas');
    }
    document.addEventListener('visibilitychange',visibility);
    resume();
    return {pause,resume,destroy,ready};
  }
  root.PiuGameplayBga={mount};
})(globalThis);

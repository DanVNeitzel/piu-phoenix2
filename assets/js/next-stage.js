/* Interstitial between the result fade and the restored song selection. */
(function(root){
  'use strict';
  const screen=document.createElement('section');
  screen.id='next-stage';screen.hidden=true;
  screen.setAttribute('role','status');screen.setAttribute('aria-label','NEXT STAGE');
  const scene=document.createElement('div');scene.className='next-stage-scene';
  const background=document.createElement('img');
  background.className='next-stage-background';background.alt='';
  background.dataset.src='assets/img/phx2/NEXT_STAGE_bg.webp?v=0.8.193';
  scene.append(background);
  const effects=document.createElement('div');effects.className='next-stage-effects';effects.setAttribute('aria-hidden','true');
  const floor=document.createElement('div');floor.className='next-stage-floor';effects.append(floor);
  const flare=document.createElement('div');flare.className='next-stage-flare';effects.append(flare);
  for(let i=0;i<12;i++){
    const tile=document.createElement('span');tile.className='next-stage-tile';
    tile.style.cssText=`left:${7+(i*17)%88}%;--tile-size:${9+(i*7)%22}px;--tile-duration:${1.7+(i%5)*.28}s;--tile-delay:${-i*.31}s`;
    effects.append(tile);
  }
  for(let i=0;i<4;i++){
    const beam=document.createElement('span');beam.className='next-stage-beam';
    beam.style.cssText=`top:${20+i*19}%;--beam-color:${i%2?'#ff355e':'#4cdaff'};--beam-delay:${-i*.45}s`;
    effects.append(beam);
  }
  scene.append(effects);
  function art(file,size,crop,className,label){
    const frame=document.createElement('div');frame.className=className;
    const [x,y,width,height]=crop;
    frame.style.aspectRatio=String(width/height);
    const image=document.createElement('img');image.dataset.src='assets/img/phx2/'+file+'?v=0.8.193';
    image.alt=label;image.draggable=false;
    image.style.cssText=`width:${size[0]/width*100}%;height:${size[1]/height*100}%;left:${-x/width*100}%;top:${-y/height*100}%`;
    frame.append(image);scene.append(frame);
  }
  art('PHOENIX2_NEXT_STAGE.webp',[2081,755],[140,208,1808,304],'next-stage-brand','PHOENIX 2');
  art('NEXT_STAGE.webp',[2154,730],[125,211,1901,305],'next-stage-title','NEXT STAGE');
  screen.append(scene);document.body.append(screen);
  const sound=new Audio();sound.preload='none';
  let ready=null;
  function prepare(){
    if(ready)return ready;
    const images=[...screen.querySelectorAll('img')];
    for(const image of images)image.src=image.dataset.src;
    const audio=new Promise(resolve=>{
      const finish=()=>{clearTimeout(timer);sound.removeEventListener('loadedmetadata',finish);sound.removeEventListener('error',finish);resolve();};
      const timer=setTimeout(finish,4000);
      sound.addEventListener('loadedmetadata',finish,{once:true});sound.addEventListener('error',finish,{once:true});
      sound.preload='auto';sound.src='assets/sounds/PHOENIX_2_NEXT_STAGE.mp3?v=0.8.193';sound.load();
    });
    ready=Promise.all([audio,...images.map(image=>image.decode().catch(()=>{}))]);
    return ready;
  }
  let version=0,active=false;
  const wait=duration=>new Promise(resolve=>setTimeout(resolve,duration));
  function cancel(){
    version++;active=false;sound.pause();sound.currentTime=0;
    screen.hidden=true;screen.classList.remove('next-stage-out','next-stage-exit');
  }
  async function play(){
    if(active)return false;
    active=true;const current=++version;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    await prepare();
    if(current!==version)return false;
    screen.classList.remove('next-stage-out','next-stage-exit');screen.hidden=false;
    const duration=Number.isFinite(sound.duration)?Math.round(sound.duration*1000):5000;
    const exitDuration=reduced?0:650,fadeDuration=reduced?0:600;
    const began=performance.now();
    sound.currentTime=0;sound.play().catch(()=>{});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    // Entry, hold, exit and fade share the audio's total duration (about five seconds).
    await wait(Math.max(0,duration-exitDuration-fadeDuration-(performance.now()-began)));
    if(current!==version)return false;
    screen.classList.add('next-stage-exit');
    await wait(exitDuration);
    if(current!==version)return false;
    screen.classList.add('next-stage-out');
    await wait(fadeDuration);
    return current===version;
  }
  root.PiuNextStage={prepare,play,cancel,isActive:()=>active};
  root.addEventListener('pagehide',cancel);
})(globalThis);

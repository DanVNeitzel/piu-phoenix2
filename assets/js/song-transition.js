/* Directional Phoenix-style feedback, independent of chart/audio loading. */
(function () {
  'use strict';
  const wheel=document.getElementById('online-song');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const effect=document.createElement('div');
  effect.id='song-transition';effect.hidden=true;effect.setAttribute('aria-hidden','true');
  effect.innerHTML=`<div class="song-transition-energy">
    <svg viewBox="0 0 1200 400" preserveAspectRatio="none" focusable="false">
      <path class="song-transition-halo" d="M-100 255 140 225 230 242 330 181 408 210 500 155 550 190 637 130 690 161 810 122 890 145 1040 90 1300 65"/>
      <path class="song-transition-bolt" d="M-100 255 140 225 230 242 330 181 408 210 500 155 550 190 637 130 690 161 810 122 890 145 1040 90 1300 65"/>
      <path class="song-transition-core" d="M-100 255 140 225 230 242 330 181 408 210 500 155 550 190 637 130 690 161 810 122 890 145 1040 90 1300 65"/>
      <path class="song-transition-branch" d="m230 242 62 40 57-12 77 31m124-111 24 54 83-7 50 30m103-145 46-48 72 8 50-44"/>
    </svg>
  </div><span class="song-transition-label" translate="no"></span>
  <img class="song-transition-art" data-direction="next" alt="" hidden>
  <img class="song-transition-art" data-direction="previous" alt="" hidden>`;
  document.body.append(effect);
  const label=effect.querySelector('.song-transition-label');
  let previous=null,intent=0,timer=null;
  const selecting=()=>document.body.classList.contains('desktop-song-select')&&
    !document.querySelector('.modal.show,dialog[open]');
  function prepare(){
    if(!selecting())return;
    for(const art of effect.querySelectorAll('img')){
      if(art.hasAttribute('src'))continue;
      art.decoding='async';
      art.onload=()=>{if(!art.hidden)effect.classList.add('has-art');};
      art.src='assets/img/phx2/phx2_'+art.dataset.direction+'.webp';
    }
  }
  function cancel(){
    clearTimeout(timer);timer=null;effect.hidden=true;effect.classList.remove('is-running');
  }
  function play(direction){
    cancel();
    if(reduced.matches||document.hidden||!selecting())return;
    effect.dataset.direction=direction>0?'next':'previous';
    effect.style.setProperty('--song-direction',direction);
    label.textContent=direction>0?'NEXT':'PREVIOUS';
    prepare();
    for(const art of effect.querySelectorAll('img')){
      art.hidden=art.dataset.direction!==effect.dataset.direction;
      if(!art.hidden)effect.classList.toggle('has-art',art.complete&&art.naturalWidth>0);
    }
    effect.hidden=false;
    void effect.offsetWidth;
    effect.classList.add('is-running');
    timer=setTimeout(cancel,560);
  }
  document.addEventListener('click',event=>{
    if(!selecting())return;
    const arrow=event.target.closest('#arrowSongLeft,#arrowSongRight');
    if(arrow)intent=arrow.id==='arrowSongLeft'?-1:1;
  },true);
  document.addEventListener('keydown',event=>{
    if(!selecting()||event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight')intent=event.key==='ArrowLeft'?-1:1;
  },true);
  document.addEventListener('piu:songchange',()=>{
    const links=[...wheel.querySelectorAll('.listSong:not(.wheel-ghost)')];
    const selected=links.find(link=>link.classList.contains('active'));
    const before=links.indexOf(previous),after=links.indexOf(selected);
    const hint=intent;intent=0;previous=selected||null;
    if(before<0||after<0||before===after||!selecting()){cancel();return;}
    const distance=(after-before+links.length)%links.length;
    play(hint||(distance<=links.length/2?1:-1));
  });
  function reset(){cancel();previous=null;intent=0;}
  document.addEventListener('piu:stagechange',reset);
  document.addEventListener('shown.bs.modal',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  new MutationObserver(()=>{if(!selecting())cancel();else prepare();})
    .observe(document.body,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',()=>{if(reduced.matches)cancel();});
  window.addEventListener('pagehide',reset);
  window.PiuSongTransition={setDirection:direction=>{intent=Math.sign(direction);}};
})();

/* Visual title celebration; earning and persistence remain in PiuTitles. */
(function(root){
  'use strict';
  const screen=document.createElement('dialog');screen.id='title-unlock';
  screen.setAttribute('aria-label','Novo título conquistado');
  screen.innerHTML=`<div class="title-unlock-scene">
    <img class="title-unlock-background" data-src="assets/img/phx2/new_title_bg.webp" alt="">
    <div class="title-unlock-content">
      <img class="title-unlock-heading" data-src="assets/img/phx2/new_title_txt.webp" alt="NEW TITLE">
      <strong class="title-unlock-name" aria-live="polite"></strong>
      <img class="title-unlock-player" data-src="assets/img/phx2/PLAYER_1.webp" alt="PLAYER 1">
    </div>
    <picture>
      <source media="(orientation:portrait)" data-srcset="assets/img/phx2/chibi_phoenix_2_mobile.webp">
      <img class="title-unlock-character" data-src="assets/img/phx2/chibi_phoenix_2.webp" alt="">
    </picture>
    <span class="title-unlock-flash" aria-hidden="true"></span>
  </div>`;
  document.body.append(screen);
  const name=screen.querySelector('.title-unlock-name'),queue=[],pending=new Set();
  let preparing=null,timer=null,current=null,previousFocus=null,generation=0;
  function prepare(){
    for(const source of screen.querySelectorAll('source[data-srcset]'))source.srcset=source.dataset.srcset;
    if(!preparing)preparing=Promise.all([...screen.querySelectorAll('img')].map(image=>{
      image.src=image.dataset.src;
      return Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,2500))]);
    }));
    return preparing;
  }
  function finish(){
    clearTimeout(timer);timer=null;
    if(screen.open){screen.close();void screen.offsetWidth;}
    if(current)pending.delete(current.id);
    current=null;
    if(queue.length)void next();
    else if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  async function next(){
    if(current||!queue.length)return;
    current=queue.shift();const item=current,request=generation;
    const onResult=document.body.classList.contains('results-active');
    if(onResult&&!await root.PiuResults.whenPresentationFinished()){
      if(request===generation&&current===item)finish();
      return;
    }
    await prepare();
    if(request!==generation||current!==item)return;
    if(onResult&&(!document.body.classList.contains('results-active')||root.PiuResults?.isLeaving())){finish();return;}
    if(!screen.open)previousFocus=document.activeElement;
    name.textContent=item.name;
    // Long names fit the title band without changing the artwork or clipping text.
    name.style.setProperty('--title-name-size',`${Math.min(3.3,80/Math.max(1,item.name.length))}cqw`);
    name.style.setProperty('--title-name-mobile-size',`${Math.min(5.3,140/Math.max(1,item.name.length))}cqw`);
    root.PiuI18n?.apply(screen);
    screen.showModal();
    screen.focus({preventScroll:true});
    timer=setTimeout(finish,4400);
  }
  function show(titles){
    for(const title of titles||[]){
      if(!title||typeof title.id!=='string'||typeof title.name!=='string'||pending.has(title.id))continue;
      pending.add(title.id);queue.push({id:title.id,name:title.name});
    }
    void next();
  }
  function cancel(){generation++;queue.length=0;pending.clear();finish();}
  screen.addEventListener('cancel',event=>{event.preventDefault();finish();});
  // Consume result/menu shortcuts while the celebration is visible.
  root.addEventListener('keydown',event=>{
    if(!screen.open||event.ctrlKey||event.altKey||event.metaKey)return;
    if(['Escape','Enter',' ','s','S'].includes(event.key)){
      event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)finish();
    }else if(event.key!=='Tab')event.stopImmediatePropagation();
  },true);
  root.addEventListener('pagehide',cancel);
  root.PiuTitleUnlock={show,cancel,isOpen:()=>screen.open,
    preview:()=>show([{id:'preview',name:'[S] INTERMEDIATE LV.1'}])};
})(globalThis);

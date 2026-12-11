/* Centered channel wheel: browsing changes focus; confirmation loads the channel. */
(function(root){
  'use strict';
  const wheel=document.getElementById('stage');
  const heading=document.querySelector('.blockSelectChannel .card-title');
  const description=document.createElement('p');
  description.className='channel-wheel-description';
  description.setAttribute('aria-live','polite');
  wheel.after(description);
  let selected=null,opened=false,pointer=null,ignoreClickUntil=0;
  let levelMode=false,seriesMode=false,matchingMode=false,matchingStage=null,matchingFooter='',channelNodes=[],levelStage=null;
  let availabilityVersion=0;
  const cards=()=>[...wheel.querySelectorAll('.listSong')];
  const visible=()=>!blockSelectChannel.classList.contains('hide');
  function title(card){return (root.PiuI18n?.source(card,'title') ?? card.title) || card.querySelector('.song-card-caption')?.textContent || 'FAVORITES';}
  function artwork(card){
    if(card.dataset.level || card.dataset.matchingBand)return;
    const name=title(card).toUpperCase();
    if(card.dataset.idx==='favorites')return;
    const series=[[/PHOENIX\s*2/,'Phoenix2'],[/PHOENIX/,'Phoenix'],[/PRIME\s*2/,'Prime2'],[/PRIME/,'Prime'],[/XX/,'XX'],[/FIESTA/,'Fiesta_to_fiesta2'],[/NX/,'NX_to_NXA'],[/1ST|PERF|EXTRA|PREX|EXCEED|ZERO/,'1st_to_ZERO']];
    const suffix=series.find(([pattern])=>pattern.test(name))?.[1];
    const stage=songsJson?.children[Number(card.dataset.idx)];
    const file=stage?.banner?null:suffix?'Series_Zone_'+suffix+'.png':null;
    let image=card.querySelector('img');
    if(file && !image){
      image=document.createElement('img');image.className='bannerSong';
      card.querySelector('div')?.replaceChildren(image);
    }
    if(file && image && !image.dataset.channelArtwork){
      const original=image.src;image.dataset.channelArtwork='true';
      image.onerror=()=>{image.onerror=null;if(original)image.src=original;else image.hidden=true;};
      image.src=root.PiuImageAssets?.resolve('assets/img/phx2/channels/'+file)||'assets/img/phx2/channels/'+file;
    }
    if(image)image.alt=title(card);
  }
  const isMatchingOffline=()=>navigator.onLine===false||!!root.PiuNetwork?.isOffline()||!!root.PiuOffline?.onlyDownloaded();
  function matchingCard(card){return !!(card.dataset.matchingBand||songsJson?.children[Number(card.dataset.idx)]?.channelId==='online-matching');}
  function offlineLocked(card){return matchingCard(card)&&isMatchingOffline();}
  function profileLocked(card){return matchingCard(card)&&!root.PiuProfiles.hasProgression();}
  function updateLock(card) {
    const status=card.dataset.availability;
    const needsProfile=profileLocked(card);
    const locked=offlineLocked(card)||needsProfile||(card.dataset.level ? status!=='ready' : channelSongCount(card.dataset.idx)===0);
    const reason=offlineLocked(card)?'Bloqueado: indisponível no modo offline':needsProfile?'Bloqueado: crie ou selecione um perfil':card.dataset.level && status==='loading'?'Verificando músicas':card.dataset.level && status==='error'?'Falha ao verificar músicas':'Bloqueado: sem músicas';
    card.classList.toggle('channel-locked',locked);
    card.setAttribute('aria-disabled',String(locked));
    card.setAttribute('aria-busy',String(status==='loading'));
    card.setAttribute('aria-label',title(card)+(locked?' · '+reason:''));
    let lock=card.querySelector('.channel-lock');
    if(locked && !lock){
      lock=document.createElement('span');lock.className='channel-lock';lock.setAttribute('aria-hidden','true');
      lock.innerHTML='<span class="material-symbols-outlined">lock</span>';
      card.append(lock);
    }
    if(lock)lock.hidden=!locked;
  }
  async function verifyLevel(card,generation,stage,filter){
    card.dataset.availability='loading';
    if(visible())render();
    try{
      const paths=await difficultyPaths(stage,{...filter,level:card.dataset.level});
      if(generation!==availabilityVersion || !levelMode || !wheel.contains(card))return;
      card.dataset.availability=paths.size?'ready':'empty';
      card.dataset.songCount=String(paths.size);
    }catch(_){
      if(generation!==availabilityVersion || !levelMode || !wheel.contains(card))return;
      card.dataset.availability='error';
    }
    if(visible())render();
  }
  function verifyLevels(){
    const generation=++availabilityVersion,stage=songsJson.children[levelStage],filter={...channelChartFilter};
    const queue=cards().filter(card=>!['ready','empty'].includes(card.dataset.availability));
    return Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{
      while(queue.length && generation===availabilityVersion)await verifyLevel(queue.shift(),generation,stage,filter);
    }));
  }
  function render(){
    const list=cards();if(!list.length)return;
    if(!list.includes(selected))selected=list.find(card=>card.classList.contains('active')) || list[0];
    const index=list.indexOf(selected);
    list.forEach((card,i)=>{
      // Selection is controlled here; Bootstrap must not reactivate detached cards.
      card.removeAttribute('data-bs-toggle');
      let offset=i-index;
      if(offset>list.length/2)offset-=list.length;
      if(offset< -list.length/2)offset+=list.length;
      const distance=Math.abs(offset),hidden=distance>(matchingMode?3:2);
      card.style.setProperty('--channel-offset',offset);
      card.style.setProperty('--channel-scale',matchingMode?(distance===0?'1.07':distance===1?'.94':distance===2?'.90':'.86'):(distance===0?'1.2':distance===1?'.83':'.64'));
      card.style.setProperty('--channel-opacity',hidden?'0':matchingMode?'1':distance===0?'1':distance===1?'.82':'.35');
      card.style.zIndex=String(10-Math.min(distance,9));
      card.classList.toggle('channel-highlight',card===selected);
      card.classList.toggle('channel-offscreen',hidden);
      card.tabIndex=hidden?-1:0;
      const levelImage=card.querySelector('img[data-level-src]');
      if(!hidden && levelImage && !levelImage.getAttribute('src'))levelImage.src=levelImage.dataset.levelSrc;
      artwork(card);
      updateLock(card);
    });
    if(heading)heading.textContent=levelMode?'DIFFICULTY ZONE '+channelChartFilter.label:
      matchingMode?'ONLINE MATCHING '+title(selected):seriesMode?'SERIES ZONE · '+title(selected):title(selected).replace(/^\d+[- ]*/, '');
    if(levelMode){
      const status=selected.dataset.availability;
      const detail=status==='empty'?'BLOQUEADO · SEM MÚSICAS':status==='loading'?'VERIFICANDO MÚSICAS…':status==='error'?'FALHA NA CONSULTA · CONFIRME PARA TENTAR NOVAMENTE':selected.dataset.songCount+' músicas · S / ENTER PARA CONFIRMAR';
      description.textContent=channelChartFilter.label+' · NÍVEL '+selected.dataset.level+' · '+detail;
      wheel.scrollLeft=0;return;
    }
    if(matchingMode){
      const band=PiuOnlineTransport.bands.find(item=>item.id===selected.dataset.matchingBand);
      const featured=document.getElementById('matching-featured');
      if(featured&&band){
        if(featured.getAttribute('src')!==band.image)featured.src=band.image;
        featured.alt=band.label;
        document.getElementById('matching-orbs').dataset.mode=band.mode;
      }
      list.forEach((card,i)=>{const label=card.querySelector('.matching-card-caption');if(label)label.textContent=card===selected?String(i+1).padStart(3,'0')+'/'+String(list.length).padStart(3,'0'):'???';});
      description.textContent=title(selected)+' \u00b7 S / ENTER PARA CONFIRMAR';
      const footer=document.getElementById('desktop-footer');
      if(footer)footer.textContent=document.body.classList.contains('matching-level-screen')?'FREE PLAY':'EVENT';
      wheel.scrollLeft=0;return;
    }
    const count=channelSongCount(selected.dataset.idx);
    description.textContent=offlineLocked(selected)?'ONLINE MATCHING BLOQUEADO · INDISPONÍVEL NO MODO OFFLINE':profileLocked(selected)?'ONLINE MATCHING BLOQUEADO · CRIE OU SELECIONE UM PERFIL':count===0?'CANAL BLOQUEADO · SEM MÚSICAS NESTA BIBLIOTECA':
      (count===undefined?'':count+' músicas · ')+ 'S / ENTER PARA CONFIRMAR';
    wheel.scrollLeft=0;
  }
  function choose(card,sound=true){
    if(!card || !cards().includes(card))return;
    const changed=selected!==card;selected=card;render();
    card.focus({preventScroll:true});
    if(changed && sound)changeSongAudio();
  }
  function move(delta){
    if(!visible())return;
    root.PiuArrowFeedback?.flash(delta<0?'arrowChannelLeft':'arrowChannelRight');
    const list=cards();if(list.length<2)return;
    const index=Math.max(0,list.indexOf(selected));
    choose(list[(index+delta+list.length)%list.length]);
  }
  function open(){
    ensureCoopIndex();
    const list=cards();
    selected=levelMode?list.find(card=>card.dataset.level===String(channelChartFilter?.level || 1)) || list[0]:
      list.find(card=>card.classList.contains('active')) || list[0] || null;
    if(!levelMode && !matchingMode && currentChannel==='favorites')selected=list.find(card=>card.dataset.idx==='favorites') || selected;
    opened=true;wheel.classList.add('channel-wheel-opening');render();
    selected?.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('piu:channelview'));
  }
  function restoreChannels(){
    if(!levelMode && !seriesMode && !matchingMode)return;
    const previousMatching=matchingMode,previousMatchingStage=matchingStage;
    if(previousMatching&&document.getElementById('desktop-footer'))document.getElementById('desktop-footer').textContent=matchingFooter;
    availabilityVersion++;difficultySelectionVersion++;
    wheel.replaceChildren(...channelNodes);channelNodes=[];levelMode=false;seriesMode=false;matchingMode=false;matchingStage=null;levelStage=null;
    document.body.classList.remove('difficulty-level-select','series-channel-select','matching-channel-select');
    const activeStage=previousMatching?previousMatchingStage:PiuLibrary.isSeries(songsJson?.children[stageIndex])?
      songsJson.children.findIndex(stage=>stage.channelId==='series-zone'):stageIndex;
    cards().forEach(card=>card.classList.toggle('active',!previousMatching&&currentChannel==='favorites'?
      card.dataset.idx==='favorites':card.dataset.idx===String(activeStage)));
    selected=null;opened=false;ignoreClickUntil=0;pointer=null;
    document.dispatchEvent(new CustomEvent('piu:channelview'));
  }
  function openLevels(){
    if(!channelChartFilter?.type)return;
    if(seriesMode || matchingMode)restoreChannels();
    if(levelMode && levelStage!==stageIndex)restoreChannels();
    resetSongSelection();
    if(!levelMode){
      channelNodes=[...wheel.children];levelMode=true;levelStage=stageIndex;
      const levels=[...Array.from({length:26},(_,i)=>i+1),'27+'];
      const list=levels.map(level=>{
        const card=document.createElement('button');card.type='button';
        card.className='listSong channel-level-card';card.dataset.level=String(level);
        card.dataset.availability='loading';
        card.title=channelChartFilter.label+' · NÍVEL '+level;
        card.setAttribute('aria-label',card.title);
        const half=channelChartFilter.type==='pump-halfdouble';
        const art=document.createElement('div');art.className='channel-level-art '+channelChartFilter.mode+(half?' half':'');
        const label=document.createElement('span');label.textContent=channelChartFilter.label;
        const number=document.createElement('strong');number.textContent=level==='27+'?level:String(level).padStart(2,'0');
        art.append(label,number);
        const source=half?null:PiuLibrary.levelArtwork(channelChartFilter,level,songsJson?.levelArtworkExtension);
        if(source){
          const image=document.createElement('img');image.className='bannerSong channel-level-image';
          image.alt=card.title;image.width=1280;image.height=1280;image.decoding='async';
          image.dataset.levelSrc=libraryUrl(source);
          art.classList.add('has-level-artwork');
          let triedAlternative=false;
          image.onerror=()=>{
            if(!triedAlternative){
              triedAlternative=true;
              image.dataset.levelSrc=libraryUrl(source.replace(/\.(webp|png)$/,source.endsWith('.webp')?'.png':'.webp'));
              image.src=image.dataset.levelSrc;return;
            }
            image.onerror=null;image.remove();art.classList.remove('has-level-artwork');
          };
          art.append(image);
        }
        card.append(art);
        card.onclick=()=>selectChannelLevel(level);
        return card;
      });
      wheel.replaceChildren(...list);
    }
    document.body.classList.add('difficulty-level-select');
    stopMusicPreview();resetAudio();
    blockSelectSong.classList.add('hide');btnSelectMusic.classList.add('hide');
    blockSelectChannel.classList.remove('hide');
    channelMusic.src='assets/sounds/PHOENIX_2_CHANNEL_THEME.mp3';channelMusic.play().catch(()=>{});
    ignoreClickUntil=0;pointer=null;open();verifyLevels();
  }
  function openSeries(){
    if(levelMode || matchingMode)restoreChannels();
    if(!seriesMode){
      channelNodes=[...wheel.children];seriesMode=true;
      const nodes=PiuLibrary.seriesChannels(songsJson).map(({stage,index,label})=>{
        const card=createListGroupLink(index,label,PiuLibrary.songCount(stage),()=>change_stage(index),undefined,PiuLibrary.channelArtwork(stage));
        card.dataset.channelId=stage.channelId;
        card.classList.toggle('active',index===stageIndex);return card;
      });
      wheel.replaceChildren(...nodes);
    }
    document.body.classList.add('series-channel-select');
    stopMusicPreview();resetAudio();
    blockSelectSong.classList.add('hide');btnSelectMusic.classList.add('hide');blockSelectChannel.classList.remove('hide');
    channelMusic.src='assets/sounds/PHOENIX_2_CHANNEL_THEME.mp3';channelMusic.play().catch(()=>{});
    ignoreClickUntil=0;pointer=null;open();
  }
  function openMatching(index,selectedBand=null){
    if(isMatchingOffline()||!root.PiuProfiles.hasProgression()||root.PiuModes?.isBasic())return;
    if(levelMode || seriesMode)restoreChannels();
    if(!matchingMode){
      channelNodes=[...wheel.children];matchingMode=true;matchingStage=index;
      matchingFooter=document.getElementById('desktop-footer')?.textContent||'';
      imageMusic='';imageChannel='';
      const nodes=PiuOnlineTransport.bands.map((band,i)=>{
        const card=createListGroupLink(index,band.label,channelSongCount(index),()=>PiuOnline.open(band.id),undefined,band.image);
        card.dataset.matchingBand=band.id;
        const caption=document.createElement('span');caption.className='matching-card-caption';caption.textContent='???';card.append(caption);
        if(selectedBand?band.id===selectedBand:i===0)card.classList.add('active');
        return card;
      });
      wheel.replaceChildren(...nodes);
    }
    if(!document.getElementById('matching-scene')){
      const scene=document.createElement('div');scene.id='matching-scene';
      const featured=document.createElement('img');featured.id='matching-featured';featured.alt='';scene.append(featured);
      const orbs=document.createElement('div');orbs.id='matching-orbs';orbs.setAttribute('aria-label','N\u00edvel desconhecido');
      for(let i=0;i<16;i++){const orb=document.createElement('span');if(i===0){orb.className='matching-current-orb';orb.textContent='??';}else orb.setAttribute('aria-hidden','true');orbs.append(orb);}
      scene.append(orbs);document.querySelector('.blockSelectChannel').append(scene);
    }
    if(selectedBand)cards().forEach(card=>card.classList.toggle('active',card.dataset.matchingBand===selectedBand));
    document.body.classList.add('matching-channel-select');
    stopMusicPreview();resetAudio();
    blockSelectSong.classList.add('hide');btnSelectMusic.classList.add('hide');blockSelectChannel.classList.remove('hide');
    channelMusic.src='assets/sounds/PHOENIX_2_CHANNEL_THEME.mp3';channelMusic.play().catch(()=>{});
    ignoreClickUntil=0;pointer=null;opened=false;selected=null;open();
  }
  function back(){
    if(matchingMode && visible()){selectChannel(true);return true;}
    if(seriesMode && visible()){selectChannel(true);return true;}
    if(levelMode && visible()){selectChannel(true);return true;}
    if(channelChartFilter?.type && currentChannel!=='favorites' && !blockSelectSong.classList.contains('hide')){
      openLevels();return true;
    }
    if(currentChannel!=='favorites' && PiuLibrary.isSeries(songsJson?.children[stageIndex]) && !blockSelectSong.classList.contains('hide')){
      openSeries();return true;
    }
    return false;
  }
  wheel.addEventListener('animationend',event=>{
    if(event.animationName==='channel-wheel-open')wheel.classList.remove('channel-wheel-opening');
  });
  wheel.addEventListener('click',event=>{
    const card=event.target.closest('.listSong');if(!card || !visible())return;
    if(offlineLocked(card)||profileLocked(card)){event.preventDefault();event.stopImmediatePropagation();choose(card);return;}
    if(card.dataset.level && card.dataset.availability!=='ready'){
      event.preventDefault();event.stopImmediatePropagation();
      if(performance.now()>=ignoreClickUntil){
        const retry=card===selected && card.dataset.availability==='error';
        choose(card);
        if(retry)verifyLevel(card,availabilityVersion,songsJson.children[levelStage],{...channelChartFilter});
      }
      return;
    }
    if(!card.dataset.level && !channelSongCount(card.dataset.idx)){
      event.preventDefault();event.stopImmediatePropagation();
      if(performance.now()>=ignoreClickUntil)choose(card);
      return;
    }
    if(performance.now()<ignoreClickUntil || card!==selected){
      event.preventDefault();event.stopImmediatePropagation();
      if(performance.now()>=ignoreClickUntil)choose(card);
    }
  },true);
  wheel.addEventListener('focusin',event=>{
    const card=event.target.closest('.listSong');
    if(visible() && !pointer && card && card!==selected)choose(card);
  });
  wheel.addEventListener('wheel',event=>{
    if(!visible())return;
    event.preventDefault();event.stopImmediatePropagation();
    const now=performance.now();
    if(now<ignoreClickUntil)return;
    const delta=event.deltaX || event.deltaY;if(!delta)return;
    ignoreClickUntil=now+160;move(delta>0?1:-1);
  },{capture:true,passive:false});
  wheel.addEventListener('pointerdown',event=>{pointer={x:event.clientX,y:event.clientY,id:event.pointerId};});
  wheel.addEventListener('pointerup',event=>{
    if(pointer?.id===event.pointerId){
      const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
      if(Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)){
        move(dx<0?1:-1);ignoreClickUntil=performance.now()+300;
      }
    }
    pointer=null;
  });
  wheel.addEventListener('pointercancel',()=>pointer=null);
  ['Left','Right'].forEach((side,i)=>{
    const button=document.getElementById('arrowChannel'+side);
    button.innerHTML='<img src="assets/img/phx2/arrow_blue_shift_'+(i?'r':'l')+'.webp" alt="">';
    button.setAttribute('aria-label',i?'Próximo canal':'Canal anterior');
    button.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();move(i?1:-1);},true);
  });
  new MutationObserver(()=>{if(visible())render();}).observe(wheel,{childList:true});
  document.addEventListener('piu:favoritechange',()=>{if(visible())render();});
  document.addEventListener('piu:coopchange',()=>{if(visible())render();});
  function syncOfflineLock(){
    if(matchingMode&&isMatchingOffline())restoreChannels();
    if(visible())render();
  }
  for(const event of ['offline','online','piu:networkchange','piu:downloadschange'])root.addEventListener(event,syncOfflineLock);
  root.addEventListener('storage',event=>{if(event.key==='piu_offline_only')syncOfflineLock();});
  root.addEventListener('piu-profile-changed',()=>{
    if(matchingMode&&!root.PiuProfiles.hasProgression())restoreChannels();
    if(visible())render();
  });
  new MutationObserver(()=>{
    if(visible() && !opened)open();
    if(!visible()){opened=false;wheel.classList.remove('channel-wheel-opening');}
  }).observe(blockSelectChannel,{attributes:true,attributeFilter:['class']});
  root.PiuChannels={open,move,openLevels,openSeries,openMatching,restoreChannels,back,isMatchingOffline,isMatchingPicker:()=>matchingMode&&visible(),isLevelPicker:()=>levelMode&&visible(),isSeriesPicker:()=>seriesMode&&visible(),isRootPicker:()=>visible()&&!levelMode&&!seriesMode&&!matchingMode};
})(globalThis);

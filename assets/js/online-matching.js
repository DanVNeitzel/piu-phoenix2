/* Real two-player matchmaking, using each client's verified local catalogue. */
(function(root){
  'use strict';
  const {Connection,bands,delay,endpoint}=PiuOnlineTransport;
  let dialog,connection=null,generation=0,band=bands[0],searching=false,navigating=false,concealing=false,matchState=null;
  const byId=id=>document.getElementById(id);
  function status(message,error=false){byId('matching-status').textContent=message;byId('matching-status').dataset.error=String(error);}
  function renderBand(){
    byId('matching-banner').src=band.image;byId('matching-banner').alt=band.label;
    byId('matching-band').textContent=band.label;
    byId('matching-random').dataset.mode=band.mode;
    byId('matching-random').setAttribute('aria-label',band.mode.toUpperCase()+' nível desconhecido');
    byId('matching-mode').textContent=band.mode.toUpperCase();
  }
  function busy(value){searching=value;byId('matching-search').disabled=value;}
  function build(){
    if(dialog)return;
    dialog=document.createElement('dialog');dialog.id='online-matching';dialog.tabIndex=-1;dialog.setAttribute('aria-labelledby','matching-title');
    dialog.innerHTML='<header><h2 id="matching-title">ONLINE MATCHING</h2><button type="button" id="matching-close" aria-label="Fechar Online Matching">×</button></header>'+
      '<div class="matching-versus"><article class="matching-player"><img id="matching-self-avatar" alt="Seu avatar"><strong id="matching-self-name"></strong></article><div class="matching-phase"><strong id="matching-phase-label">SEARCHING</strong><span class="matching-dots" aria-hidden="true">● ● ●</span></div><article class="matching-player matching-rival"><img id="matching-rival-avatar" alt="Avatar do oponente"><strong id="matching-rival-name">???</strong></article></div>'+
      '<div class="matching-preview"><img id="matching-banner" alt=""><div id="matching-random"><span id="matching-mode"></span><strong id="matching-level">??</strong></div></div><h3 id="matching-band"></h3>'+
      '<p class="matching-explanation">A música será sorteada nesta faixa quando um oponente for encontrado.</p>'+
      '<p id="matching-status" role="status" aria-live="polite">Confirme para buscar outro jogador nesta faixa de nível.</p>'+
      '<footer><button type="button" id="matching-search">CONFIRMAR E BUSCAR</button><button type="button" id="matching-confirm" hidden>CONFIRMAR PARTIDA</button><button type="button" id="matching-cancel">CANCELAR</button></footer>';
    document.body.append(dialog);
    byId('matching-search').onclick=search;
    byId('matching-confirm').onclick=confirmMatch;
    byId('matching-close').onclick=close;byId('matching-cancel').onclick=close;
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey||event.target.closest('input,select,textarea'))return;
      const key=event.key.toLowerCase();
      if(['s','q','e'].includes(key)){event.preventDefault();event.stopPropagation();if(!event.repeat){if(key==='s'){if(matchState?.status==='matched')confirmMatch();else search();}else close();}}
    });
    dialog.addEventListener('close',()=>{if(!navigating)cancel();});
  }
  async function cancel(){++generation;const previous=connection;connection=null;concealing=false;document.body.classList.remove('matching-concealing');if(!dialog.open){document.body.classList.remove('matching-level-screen');const footer=byId('desktop-footer');if(footer)footer.textContent='EVENT';}matchState=null;busy(false);if(previous)try{await previous.request('leave',{});}catch{} }
  function close(){document.body.classList.remove('matching-level-screen');dialog.close();}
  function open(bandId){
    if(root.PiuModes?.isBasic())return;
    root.PiuCommand?.close();build();band=bands.find(item=>item.id===bandId)||band;renderBand();
    document.body.classList.add('matching-level-screen');const footer=byId('desktop-footer');if(footer)footer.textContent='FREE PLAY';
    dialog.dataset.phase='select';matchState=null;byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;
    status('Confirme para buscar outro jogador nesta faixa de nível.');if(!dialog.open)dialog.showModal();byId('matching-search').focus();
  }
  function showMatch(state){
    const first=matchState?.status!=='matched';matchState=state;
    if(state.status==='matched'){
      dialog.dataset.phase='matched';byId('matching-phase-label').textContent='COMPLETE!';
      byId('matching-rival-name').textContent=state.opponent.name;byId('matching-rival-avatar').src=state.opponent.avatar;
      byId('matching-confirm').hidden=false;byId('matching-confirm').disabled=state.confirmed;
      if(first&&!state.confirmed)byId('matching-confirm').focus();
      status(state.confirmed?'Pronto! Aguardando a confirmação do outro jogador…':'Oponente encontrado. Confirme para iniciar a partida. A música permanece surpresa.');
    }
  }
  async function confirmMatch(){
    if(!connection||matchState?.status!=='matched'||byId('matching-confirm').disabled)return;
    byId('matching-confirm').disabled=true;
    try{showMatch(await connection.request('confirm',{}));status('Aguardando os dois jogadores confirmarem…');}
    catch(error){status(error.message,true);byId('matching-confirm').disabled=false;}
  }
  async function offersFor(selected,version){
    let entries=PiuLibrary.entries(songsJson),paths=null;
    // Reuse published difficulty indexes to avoid fetching the entire SSC library.
    const levels=selected.max===99?[...Array.from({length:Math.max(0,27-selected.min)},(_,i)=>selected.min+i),'27+']:[selected.min,selected.max];
    try{const sets=await Promise.all(levels.map(level=>difficultyPaths({children:entries.map(entry=>entry.song)},{mode:selected.mode,type:selected.type,level})));paths=new Set(sets.flatMap(set=>[...set]));}catch{}
    if(paths)entries=entries.filter(({song})=>paths.has(song.path));
    const offers=[];let done=0,failures=0;
    const queue=[...entries];
    await Promise.all(Array.from({length:Math.min(4,entries.length)},async()=>{
      while(queue.length&&version===generation){
        const entry=queue.shift();
        try{
          const charts=await chartInfo(entry.song);
          charts.forEach((chart,index)=>{
            const meter=Number(chart.METER);
            if(!chart.COOP&&chart.STEPSTYPE===selected.type&&Number.isInteger(meter)&&meter>=selected.min&&meter<=selected.max){
              offers.push({key:resources+'|'+entry.key+'|'+index+'|'+selected.type+'|'+meter,songKey:entry.key,chart:index,type:selected.type,meter});
            }
          });
        }catch{failures++;}
        if(version===generation)status('Verificando charts: '+(++done)+' de '+entries.length+'…');
      }
    }));
    if(!offers.length)throw new Error(failures?'Não foi possível verificar os charts. Confira a biblioteca e tente novamente.':'Nenhum chart disponível nesta faixa de nível.');
    return offers;
  }
  async function prepare(state,version){
    concealing=true;document.body.classList.add('matching-concealing');dialog.dataset.phase='preparing';
    byId('matching-confirm').disabled=true;byId('matching-phase-label').textContent='READY';
    status('Preparando a partida surpresa…');
    const choice=state.choice,entry=PiuLibrary.entries(songsJson).find(item=>item.key===choice.songKey);
    if(!entry)throw new Error('O chart escolhido não está disponível nesta biblioteca.');
    await change_stage(entry.stageIndex,entry.songIndex,{chart:choice.chart});
    if(version!==generation)return;
    const config=createSingleConfig();
    if(!config||config.chartLevel!==choice.chart||config.record.type!==choice.type||Number(config.record.level)!==choice.meter)throw new Error('O chart carregado não corresponde à partida.');
    const scroll=PiuScroll.resolve(selsong,chart_level,1);
    Object.assign(config,{autoplay:false,playback:1,hj:false,randomNote:false,speed:scroll.speed,referenceBpm:scroll.referenceBpm});config.record.playback=1;
    const player=PiuProfiles.current();
    config.online={server:connection.url,token:connection.token,matchId:state.matchId,opponent:state.opponent.name,opponentProfile:{name:state.opponent.name,avatar:state.opponent.avatar},player:{name:player.name,avatar:player.avatar},band:band.id};
    sessionStorage.setItem('piu_single_config',JSON.stringify(config));
    navigating=true;stopMusicPreview();resetAudio();location.href='localStage.html';
  }
  async function search(){
    if(searching)return;
    const version=++generation;busy(true);dialog.dataset.phase='searching';dialog.focus();
    const player=PiuProfiles.current();byId('matching-self-name').textContent=player.name;byId('matching-self-avatar').src=player.avatar;
    byId('matching-search').hidden=true;byId('matching-phase-label').textContent='SEARCHING';
    try{
      const server=endpoint(root.PIU_ONLINE_SERVER||localStorage.getItem('piu_online_server')||location.origin);
      status('Conectando ao servidor…');const next=new Connection(server);const health=await next.request('health');
      if(health.version<2)throw new Error('Reinicie o servidor Online Matching para usar o novo fluxo de confirmação.');
      const offers=await offersFor(band,version);if(version!==generation)return;
      await next.session(player.name,player.avatar);
      if(version!==generation){await next.request('leave',{});return;}
      connection=next;
      let state=await next.request('queue',{band:band.id,offers});
      if(version!==generation){await next.request('leave',{});return;}
      while(version===generation&&dialog.open){
        if(state.status==='preparing'){await prepare(state,version);return;}
        if(state.status==='cancelled')throw new Error(state.reason);
        if(state.status==='matched')showMatch(state);
        else status('Procurando oponente · '+band.label+'.');
        await delay(750);if(version!==generation)return;state=await connection.request('state');
      }
    }catch(error){if(version===generation){status(error.message+' Verifique se o servidor Online Matching está em execução.',true);await cancel();dialog.dataset.phase='select';byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;}}
  }
  async function showResult(result){
    return root.PiuOnlineResults?.show(result);
  }
  window.addEventListener('pagehide',()=>{if(!navigating&&connection)fetch(connection.url+'/api/online/leave',{method:'POST',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:'{}',keepalive:true}).catch(()=>{});});
  root.PiuOnline={open,showResult,isConcealing:()=>concealing};
})(globalThis);

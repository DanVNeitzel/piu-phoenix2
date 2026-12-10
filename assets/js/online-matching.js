/* Automatic matchmaking and manual WebRTC invitations with verified catalogues. */
(function(root){
  'use strict';
  const {bands,delay}=PiuOnlineTransport;
  let dialog,connection=null,queue=null,generation=0,band=bands[0],searching=false,navigating=false,concealing=false,matchState=null,inviteRole=null,offers=null,gameFrame=null;
  const byId=id=>document.getElementById(id);
  let searchTimer=null,shiftStates=null;
  function stopSearchTimer(){clearTimeout(searchTimer);searchTimer=null;}
  function syncShiftButtons(){
    const locked=dialog.open&&['searching','matched','preparing'].includes(dialog.dataset.phase),arrows=['arrowSongLeft','arrowSongRight','arrowChannelLeft','arrowChannelRight'].map(byId);
    if(locked){shiftStates??=arrows.map(button=>button.disabled);arrows.forEach(button=>button.disabled=true);}
    else if(shiftStates){arrows.forEach((button,index)=>button.disabled=shiftStates[index]);shiftStates=null;}
    for(const id of ['matching-cancel','matching-shift-left'])byId(id).disabled=true;
    for(const id of ['matching-close','matching-close-right'])byId(id).disabled=false;
    document.body.classList.toggle('matching-shifts-locked',locked);
  }
  const canAccess=()=>root.PiuProfiles.hasProgression()&&!root.PiuModes?.isBasic()&&!root.PiuChannels.isMatchingOffline();
  function status(message,error=false){byId('matching-status').textContent=message;byId('matching-phase-status').textContent=message;byId('matching-status').dataset.error=String(error);if(dialog?.dataset.phase==='invite')inviteStatus(message,error);}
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
    dialog.innerHTML='<header><h2 id="matching-title">ONLINE MATCHING</h2><button type="button" id="matching-close" aria-label="Fechar Online Matching">×</button><button type="button" id="matching-close-right" aria-label="Voltar à seleção de níveis">×</button></header>'+
      '<div id="matching-invite"><h3>PARTIDA POR CONVITE</h3><p id="invite-help">Crie um convite ou cole o convite recebido do seu amigo.</p><div class="invite-actions"><button type="button" id="invite-create">CRIAR CONVITE</button><button type="button" id="invite-join">ENTRAR COM CONVITE</button></div><label id="invite-in-label" hidden><span id="invite-in-title">Código recebido</span><textarea id="invite-input" spellcheck="false" autocomplete="off"></textarea></label><button type="button" id="invite-apply" hidden>APLICAR CÓDIGO</button><label id="invite-out-label" hidden>Seu código para enviar<textarea id="invite-output" readonly spellcheck="false"></textarea></label><button type="button" id="invite-copy" hidden>COPIAR CÓDIGO</button><p id="invite-status" role="status" aria-live="polite"></p></div>'+
      '<div class="matching-versus"><article class="matching-player"><img id="matching-self-avatar" alt="Seu avatar"><strong id="matching-self-name"></strong></article><div class="matching-phase"><strong id="matching-phase-label">SEARCHING</strong><span class="matching-dots" aria-hidden="true">● ● ●</span><span id="matching-confirm-hint"></span><span id="matching-phase-status" aria-hidden="true"></span></div><article class="matching-player matching-rival"><img id="matching-rival-avatar" alt="Avatar do oponente"><strong id="matching-rival-name">???</strong></article></div>'+
      '<div class="matching-preview"><img id="matching-banner" alt=""><div id="matching-random"><span id="matching-mode"></span><strong id="matching-level">??</strong></div></div><h3 id="matching-band"></h3>'+
      '<p class="matching-explanation">A música será sorteada entre os charts em comum nesta faixa.</p>'+
      '<p id="matching-status" role="status" aria-live="polite">Confirme para buscar outro jogador nesta faixa.</p>'+
      '<footer><button type="button" id="matching-search" aria-label="Buscar jogador">BUSCAR JOGADOR</button><button type="button" id="matching-confirm" hidden>CONFIRMAR PARTIDA</button><button type="button" id="matching-invitation">JOGAR POR CONVITE</button><button type="button" id="matching-shift-left" aria-label="SHIFT esquerdo indisponível nesta tela" disabled>SHIFT</button><button type="button" id="matching-cancel" aria-label="SHIFT direito indisponível nesta tela" disabled>SHIFT</button></footer>';
    document.body.append(dialog);
    new MutationObserver(syncShiftButtons).observe(dialog,{attributes:true,attributeFilter:['open','data-phase']});
    byId('matching-search').onclick=search;
    byId('matching-invitation').onclick=manualSearch;
    byId('matching-confirm').onclick=confirmMatch;
    byId('invite-create').onclick=()=>startInvite('host');
    byId('invite-join').onclick=()=>startInvite('guest');
    byId('invite-apply').onclick=applyCode;
    byId('invite-copy').onclick=async()=>{
      const output=byId('invite-output');output.focus();output.select();
      try{await navigator.clipboard.writeText(output.value);byId('invite-status').textContent='Código copiado.';}
      catch{byId('invite-status').textContent='Código selecionado. Copie e envie ao outro jogador.';}
    };
    byId('matching-close').onclick=close;byId('matching-close-right').onclick=close;
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.addEventListener('keydown',event=>{
      if(event.ctrlKey||event.altKey||event.metaKey||event.target.closest('input,select,textarea'))return;
      const key=event.key.toLowerCase();
      if(['searching','matched','preparing'].includes(dialog.dataset.phase)&&['z','c','arrowleft','arrowright'].includes(key)){event.preventDefault();event.stopImmediatePropagation();return;}
      if(['s','q','e'].includes(key)){event.preventDefault();event.stopPropagation();if(!event.repeat){if(key==='s'){if(matchState?.status==='matched')confirmMatch();else if(dialog.dataset.phase==='select')search();}else close();}}
    });
    dialog.addEventListener('close',()=>{if(!navigating)cancel();});
  }
  async function cancel(){stopSearchTimer();++generation;const previous=connection,previousQueue=queue;connection=null;queue=null;concealing=false;document.body.classList.remove('matching-concealing');if(!dialog.open){document.body.classList.remove('matching-level-screen');const footer=byId('desktop-footer');if(footer)footer.textContent='EVENT';}matchState=null;busy(false);await previousQueue?.cancel();if(previous){try{await previous.request('leave',{});}catch{}previous.disconnect('Partida cancelada.');} }
  function close(){document.body.classList.remove('matching-level-screen');dialog.close();}
  function open(bandId){
    if(!canAccess())return;
    root.PiuCommand?.close();build();band=bands.find(item=>item.id===bandId)||band;renderBand();
    document.body.classList.add('matching-level-screen');const footer=byId('desktop-footer');if(footer)footer.textContent='FREE PLAY';
    dialog.dataset.phase='select';matchState=null;byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;
    status(root.PiuNetwork?.isOffline()?root.PiuNetwork.offlineText:'Confirme para buscar outro jogador nesta faixa de nível.',!!root.PiuNetwork?.isOffline());if(!dialog.open)dialog.showModal();byId('matching-search').focus();
  }
  function showMatch(state){
    const first=matchState?.status!=='matched';matchState=state;
    if(state.status==='matched'){
      dialog.dataset.phase='matched';byId('matching-phase-label').textContent='COMPLETE!';
      byId('matching-rival-name').textContent=state.opponent.name;byId('matching-rival-avatar').src=state.opponent.avatar;
      root.PiuFeaturePanels.paint(byId('matching-rival-avatar').parentElement,state.opponent);
      root.PiuFeaturePanels.paint(byId('matching-self-avatar').parentElement,PiuProfiles.current());
      byId('matching-confirm').hidden=false;byId('matching-confirm').disabled=state.confirmed;
      byId('matching-confirm-hint').textContent=state.confirmed?'PRONTO! AGUARDANDO O OUTRO JOGADOR…':'PRESSIONE S / ENTER OU TOQUE EM READY PARA INICIAR';
      if(first&&!state.confirmed)byId('matching-confirm').focus();
      status(state.confirmed?'Pronto! Aguardando a confirmação do outro jogador…':'Oponente encontrado. Confirme para iniciar a partida. A música permanece surpresa.');
    }
  }
  async function confirmMatch(){
    if(!canAccess()||!connection||matchState?.status!=='matched'||byId('matching-confirm').disabled)return;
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
    if(!canAccess())return;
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
    config.online={transport:'webrtc',matchId:state.matchId,round:state.round||1,opponent:state.opponent.name,opponentProfile:{name:state.opponent.name,avatar:state.opponent.avatar,title:state.opponent.title,cosmetics:state.opponent.cosmetics},player:{name:player.name,avatar:player.avatar,title:player.title,cosmetics:player.cosmetics},band:band.id};
    sessionStorage.setItem('piu_single_config',JSON.stringify(config));
    navigating=true;stopMusicPreview();resetAudio();dialog.close();
    gameFrame=document.createElement('iframe');gameFrame.id='online-game-frame';gameFrame.title='Gameplay da partida por convite';
    gameFrame.allow='autoplay; fullscreen';gameFrame.src='localStage.html?online=invite';document.body.append(gameFrame);gameFrame.focus();
  }
  function inviteStatus(message,error=false){byId('invite-status').textContent=message;byId('invite-status').dataset.error=String(error);}
  async function search(){
    if(!canAccess()||searching)return;
    if(root.PiuNetwork?.isOffline()){status(root.PiuNetwork.offlineText,true);return;}
    const version=++generation;busy(true);matchState=null;
    dialog.dataset.phase='searching';byId('matching-search').hidden=true;byId('matching-confirm').hidden=true;
    stopSearchTimer();searchTimer=setTimeout(()=>{
      if(version!==generation||dialog.dataset.phase!=='searching')return;
      void cancel();dialog.dataset.phase='select';byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;
      status('Nenhum jogador encontrado em 60 segundos. Busca cancelada. Tente novamente.',true);byId('matching-search').focus();
    },60000);
    byId('matching-phase-label').textContent='SEARCHING';
    const player=PiuProfiles.current();byId('matching-self-name').textContent=player.name;byId('matching-self-avatar').src=player.avatar;
    root.PiuFeaturePanels.paint(byId('matching-self-avatar').parentElement,player);
    let activeQueue;
    try{
      activeQueue=queue=new PiuSignaling.Queue();
      status('Verificando os charts desta faixa…');
      const available=await offersFor(band,version);if(version!==generation)return;
      const peer=await activeQueue.find(band.id,player,available,message=>{if(version===generation)status(message);});
      if(version!==generation){peer.disconnect('Busca cancelada.');return;}
      stopSearchTimer();connection=peer;queue=null;showMatch(await peer.request('state'));await watchMatch(version);
    }catch(error){
      if(version===generation)stopSearchTimer();
      root.PiuNetwork?.reportFailure(error);
      await activeQueue?.cancel();
      if(version===generation){queue=null;connection=null;matchState=null;dialog.dataset.phase='select';busy(false);byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;status(error.message,true);byId('matching-search').focus();}
    }
  }
  function manualSearch(){
    if(!canAccess()||searching)return;
    dialog.dataset.phase='invite';inviteRole=null;offers=null;connection=null;
    byId('matching-search').hidden=true;byId('matching-confirm').hidden=true;
    for(const id of ['invite-in-label','invite-out-label','invite-apply','invite-copy'])byId(id).hidden=true;
    byId('invite-input').value='';byId('invite-output').value='';
    byId('invite-create').disabled=false;byId('invite-join').disabled=false;
    byId('invite-help').textContent='O criador envia um convite. O convidado devolve um código de resposta.';
    inviteStatus('Escolham a mesma faixa nos dois navegadores.');byId('invite-create').focus();
  }
  async function startInvite(role){
    if(!canAccess()||searching)return;
    if(root.PiuNetwork?.isOffline()){status(root.PiuNetwork.offlineText,true);return;}
    const version=++generation;busy(true);inviteRole=role;
    byId('invite-create').disabled=true;byId('invite-join').disabled=true;
    try{
      inviteStatus('Verificando os charts desta faixa...');offers=await offersFor(band,version);
      if(version!==generation)return;
      connection=PiuPeer.create(band.id,PiuProfiles.current(),offers);
      byId('invite-in-label').hidden=false;
      if(role==='host'){
        byId('invite-in-label').before(byId('invite-out-label'),byId('invite-copy'));
        inviteStatus('Preparando o código de convite...');const code=await connection.createOffer();if(version!==generation)return;
        byId('invite-output').value=code;byId('invite-out-label').hidden=false;byId('invite-copy').hidden=false;
        byId('invite-in-title').textContent='Resposta recebida do convidado';byId('invite-apply').textContent='CONECTAR COM A RESPOSTA';
        byId('invite-help').textContent='Envie seu código ao amigo. Depois cole aqui o código de resposta que ele devolver.';
        inviteStatus('Convite pronto. Copie o código inteiro e envie ao convidado.');
      }else{
        byId('invite-apply').after(byId('invite-out-label'),byId('invite-copy'));
        byId('invite-in-title').textContent='Convite recebido do criador';byId('invite-apply').textContent='GERAR RESPOSTA';
        byId('invite-help').textContent='Cole o convite do seu amigo. Gere a resposta e envie o novo código de volta para ele.';
        inviteStatus('Cole o convite completo no campo abaixo.');
      }
      byId('invite-apply').hidden=false;byId('invite-apply').disabled=false;
    }catch(error){if(version===generation){inviteStatus(error.message,true);busy(false);byId('invite-create').disabled=false;byId('invite-join').disabled=false;}}
  }
  async function applyCode(){
    if(!canAccess()||!connection||byId('invite-apply').disabled)return;
    const version=generation;byId('invite-apply').disabled=true;
    try{
      const input=byId('invite-input').value;
      if(inviteRole==='host')await connection.acceptAnswer(input);
      else{
        const code=await connection.createAnswer(input);if(version!==generation)return;
        byId('invite-output').value=code;byId('invite-out-label').hidden=false;byId('invite-copy').hidden=false;
        byId('invite-help').textContent='Envie este código de resposta para o criador. Mantenha esta página aberta.';
      }
      inviteStatus(connection.connectionMessage());
      const started=Date.now();
      while(version===generation&&dialog.open){
        const state=await connection.request('state');
        if(state.status==='matched'){
          const player=PiuProfiles.current();byId('matching-self-name').textContent=player.name;byId('matching-self-avatar').src=player.avatar;
          showMatch(state);await watchMatch(version);return;
        }
        if(state.status==='cancelled')throw new Error(state.reason);
        if(Date.now()-started>90000)throw new Error(connection.failureMessage());
        await delay(500);
      }
    }catch(error){if(version===generation){inviteStatus(error.message,true);busy(false);byId('invite-create').disabled=false;byId('invite-join').disabled=false;byId('invite-apply').disabled=false;}}
  }
  async function watchMatch(version){
    try{
      while(version===generation&&dialog.open){
        const state=await connection.request('state');
        if(state.status==='preparing'){await prepare(state,version);return;}
        if(state.status==='cancelled')throw new Error(state.reason);
        if(state.status==='matched')showMatch(state);
        await delay(400);
      }
    }catch(error){if(version===generation){status(error.message,true);dialog.dataset.phase='select';await cancel();byId('matching-search').hidden=false;byId('matching-confirm').hidden=true;}}
  }
  async function showResult(result){
    return root.PiuOnlineResults?.show(result);
  }
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==gameFrame?.contentWindow)return;
    if(!['piu-invite-result','piu-invite-leave'].includes(event.data?.type))return;
    if(event.data.type==='piu-invite-result'&&event.data.result?.config?.online?.matchId!==connection?.id)return;
    gameFrame.remove();gameFrame=null;navigating=false;concealing=false;searching=false;
    document.body.classList.remove('matching-concealing','matching-level-screen');
    if(event.data.type==='piu-invite-result')receiveOfflineResult(event.data.result);
    else{resetSongSelection();PiuChannels.restoreChannels();const index=songsJson.children.findIndex(stage=>stage.channelId==='online-matching');PiuChannels.openMatching(index,band.id);}
  });
  async function startRematch(state){
    if(!canAccess()||!connection||connection.closed||state.matchId!==connection.id||state.status!=='preparing'){
      navigating=false;await cancel();
      if(canAccess()){open(band.id);status('A conexão da revanche foi encerrada. Busque novamente.',true);}else selectChannel(true);
      return;
    }
    const current=++generation;busy(true);navigating=true;matchState=state;
    document.body.classList.add('matching-level-screen');dialog.dataset.phase='preparing';if(!dialog.open)dialog.showModal();
    try{await prepare(state,current);}catch(error){navigating=false;await cancel();open(band.id);status(error.message,true);}
  }
  root.PiuOnline={open,showResult,startRematch,isConcealing:()=>concealing};
  root.addEventListener('piu-profile-changed',()=>{
    if(canAccess())return;
    if(dialog?.open)close();
    if(gameFrame)gameFrame.contentWindow.leaveGame();
  });
  function syncOfflineAccess(){
    if(root.PiuChannels.isMatchingOffline()&&dialog?.open){
      void cancel();close();
    }
  }
  for(const event of ['offline','piu:networkchange','piu:downloadschange'])root.addEventListener(event,syncOfflineAccess);
  root.addEventListener('storage',event=>{if(event.key==='piu_offline_only')syncOfflineAccess();});
  root.addEventListener('piu:networkchange',event=>{
    if(event.detail.state!=='recovered'||!dialog?.open||searching||connection)return;
    if(dialog.dataset.phase==='select')status('Confirme para buscar outro jogador nesta faixa de nível.');
    else if(dialog.dataset.phase==='invite')inviteStatus('Escolham a mesma faixa nos dois navegadores.');
  });
  root.addEventListener('pagehide',()=>queue?.cancel());
})(globalThis);

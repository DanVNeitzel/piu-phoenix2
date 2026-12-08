/* Battle results compare the two players, never a player's previous local best. */
(function(root){
  'use strict';
  const {connect,delay}=PiuOnlineTransport;
  let active=null,version=0,rivalSignature=null;
  const view=document.getElementById('performance');
  const bestLabel=view.querySelector('.result-best').getAttribute('aria-label');
  const keys=[['p','resultBestPerfect'],['gr','resultBestGreat'],['go','resultBestGood'],['b','resultBestBad'],['m','resultBestMiss'],['maxCombo','resultBestCombo']];
  const byId=id=>document.getElementById(id);
  const originals=new Map();
  function text(node,value){if(!originals.has(node))originals.set(node,[...node.childNodes].map(child=>child.cloneNode(true)));node.textContent=value;}
  function rival(profile,performance){
    const signature=JSON.stringify([profile.name,profile.avatar,profile.title,profile.cosmetics,performance]);if(signature===rivalSignature)return;rivalSignature=signature;
    byId('resultRivalName').textContent=profile.name||'RIVAL';
    byId('resultRivalTitle').textContent=profile.title||'';byId('resultRivalTitle').hidden=!profile.title;
    byId('resultRivalAvatar').src=profile.avatar||'assets/img/avatar/default.webp';
    byId('resultRivalSummary').querySelector('img').src=profile.avatar||'assets/img/avatar/default.webp';
    byId('resultRivalSummary').querySelector('strong').textContent=profile.name||'RIVAL';
    root.PiuFeaturePanels.paint(view.querySelector('.result-best-heading'),profile);
    root.PiuFeaturePanels.paint(byId('resultRivalSummary'),profile);
    byId('resultBestDate').textContent=performance?'RESULTADO DO RIVAL':'Aguardando o rival terminar...';
    byId('resultBestEmpty').hidden=true;
    byId('resultRivalAccuracy').hidden=!performance;
    byId('resultRivalAccuracy').querySelector('strong').textContent=performance?PiuResults.accuracy(performance):'—';
    if(performance){
      const result=LocalRecords.evaluate(performance);
      PiuResults.rank(byId('resultBestGrade'),result.grade,result.broken);
      PiuResults.plate(byId('resultBestPlate'),result.plate,result.broken);
      byId('resultBestOutcome').textContent=result.broken?'':'STAGE PASS';byId('resultBestOutcome').hidden=result.broken;
      PiuResults.animateRival(performance);
    }else{
      for(const [,id]of keys)byId(id).textContent='—';
      byId('resultBestScore').textContent='—';
      byId('resultBestGrade').hidden=true;byId('resultBestPlate').hidden=true;
      byId('resultBestOutcome').textContent='AGUARDANDO RESULTADO';
      byId('resultBestOutcome').hidden=false;
    }
  }
  async function show(result){
    close();if(!result.config?.online)return;
    active=result;const current=++version,online=result.config.online;
    // Keep the existing result stage, awards, modifiers, noteskin and control mode.
    view.classList.remove('has-no-best');view.classList.add('online-match-results');
    view.querySelector('.result-best').setAttribute('aria-label','Resultado do rival');
    const avatar=document.createElement('img');avatar.id='resultRivalAvatar';avatar.alt='Avatar do rival';view.querySelector('.result-best-heading').prepend(avatar);
    const identity=document.createElement('div');identity.id='resultRivalIdentity';identity.innerHTML='<strong id="resultRivalName"></strong><span id="resultRivalTitle"></span>';avatar.after(identity);
    const summary=document.createElement('div');summary.id='resultRivalSummary';summary.innerHTML='<img alt="Avatar do rival"><strong></strong>';view.querySelector('.result-best').prepend(summary);
    const precision=document.createElement('p');precision.id='resultRivalAccuracy';precision.className='result-accuracy result-rival-accuracy';precision.innerHTML='PRECISÃO <strong></strong>';byId('resultBestScore').after(precision);
    text(view.querySelector('.result-best .result-panel-title'),'RIVAL');
    text(view.querySelector('.result-best-caption'),'OPONENTE');
    text(view.querySelector('.result-judgments caption'),'Julgamentos da sua jogada e do rival');
    text(view.querySelector('.result-judgments thead tr>:last-child'),'Rival');
    text(view.querySelector('.result-actions>span'),'ONLINE MATCHING');
    text(byId('resultNext'),'CONFIRMAR · ONLINE MATCHING');
    byId('resultRetry').disabled=true;
    const panel=document.createElement('div');panel.id='online-battle-result';
    const verdict=document.createElement('p');verdict.id='online-match-result';verdict.setAttribute('role','status');verdict.setAttribute('aria-live','polite');
    byId('gradeResult').after(verdict);
    const rematch=document.createElement('button');rematch.type='button';rematch.id='online-rematch';rematch.className='result-action';rematch.textContent='REVANCHE';rematch.hidden=online.transport!=='webrtc';rematch.disabled=true;
    view.querySelector('.result-actions').insertBefore(rematch,byId('resultExport'));
    const rematchStatus=document.createElement('p');rematchStatus.id='online-rematch-status';rematchStatus.setAttribute('role','status');panel.append(rematchStatus);
    view.querySelector('.result-controls').prepend(panel);
    rival(online.opponentProfile||{name:online.opponent},result.onlineResult?.opponent?.result);
    const connection=connect(online);let rematchSupported=false;
    async function resume(state){
      rematch.disabled=true;
      if(!await PiuResults.fadeOut()||current!==version)return;
      PiuResults.close();performanceSong.classList.remove('show');await root.PiuOnline.startRematch(state);
    }
    rematch.onclick=async()=>{rematch.disabled=true;try{await connection.request('rematch');rematchStatus.textContent='Revanche solicitada. Aguardando o rival…';}catch(error){rematchStatus.textContent=error.message;}};
    for(let attempts=0;attempts<240&&current===version&&panel.isConnected;attempts++){
      try{
        const state=await connection.request('state');if(current!==version)return;
        if((state.round||1)>(online.round||1)){
          await resume(state);return;
        }
        rival(state.opponent||online.opponentProfile||{name:online.opponent},state.opponent?.result);
        verdict.textContent={win:'VIT\u00d3RIA',loss:'DERROTA',draw:'EMPATE','opponent-left':'OPONENTE DESCONECTADO',forfeit:'ABANDONO'}[state.outcome]||
          (state.status==='cancelled'?state.reason:'Aguardando o outro jogador terminar...');
        verdict.dataset.outcome=state.outcome||'pending';
        if(online.transport==='webrtc'){
          rematchSupported=state.rematch?.supported===true;
          rematch.disabled=!rematchSupported||state.status!=='finished'||connection.closed||state.rematch?.requested||state.rematch?.declined;
          rematchStatus.textContent=connection.closed?'O rival desconectou.':!rematchSupported?'Atualize o jogo nos dois navegadores para usar a revanche.':state.rematch?.declined?'O rival saiu da revanche.':state.rematch?.requested?'Revanche solicitada. Aguardando o rival…':state.rematch?.opponentRequested?'O rival quer revanche. Confirme para jogar novamente.':state.status==='finished'?'Os dois precisam confirmar a revanche.':'A revanche estará disponível quando os dois terminarem.';
        }
        if(state.status==='cancelled'||state.status==='finished'&&online.transport!=='webrtc')return;
      }catch(error){if(current===version)verdict.textContent='Resultado online indispon\u00edvel: '+error.message;return;}
      await delay(750);
    }
    if(current===version&&panel.isConnected&&online.transport==='webrtc'){
      rematch.disabled=true;rematchStatus.textContent='Prazo da revanche encerrado. Volte ao Online Matching para buscar novamente.';
      if(rematchSupported){
        try{await connection.request('decline-rematch');}
        catch{const state=await connection.request('state').catch(()=>null);if(current===version&&state&&(state.round||1)>(online.round||1))await resume(state);}
      }
    }
  }
  async function returnToSelection(){
    if(!active)return;
    if(active.config.online.transport==='webrtc'){
      try{const peer=root.PiuPeer.current(),state=await peer.request('state');await peer.request((state.round||1)>(active.config.online.round||1)||!state.rematch?.supported?'leave':'decline-rematch',{round:state.round||1});}catch{}
    }
    if(!active||!await PiuResults.fadeOut())return;
    const band=active.config.online.band;
    await selectionReady;
    PiuResults.close();performanceSong.classList.remove('show');
    PiuChannels.restoreChannels();resetSongSelection();channelChartFilter=null;currentChannel=null;
    const index=songsJson.children.findIndex(stage=>stage.channelId==='online-matching');
    PiuChannels.openMatching(index,band);
  }
  function close(){++version;active=null;rivalSignature=null;view.classList.remove('online-match-results');view.querySelector('.result-best').setAttribute('aria-label',bestLabel);for(const id of ['online-battle-result','online-match-result','online-rematch','resultRivalAvatar','resultRivalIdentity','resultRivalSummary','resultRivalAccuracy'])byId(id)?.remove();byId('resultBestOutcome').hidden=false;for(const [node,children]of originals)node.replaceChildren(...children);originals.clear();root.PiuFeaturePanels.paint(view.querySelector('.result-best-heading'),null);}
  root.PiuOnlineResults={show,close,returnToSelection,isActive:()=>!!active};
})(globalThis);

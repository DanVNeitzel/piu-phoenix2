/* Battle results compare the two players, never a player's previous local best. */
(function(root){
  'use strict';
  const {Connection,delay}=PiuOnlineTransport;
  let active=null,version=0;
  const view=document.getElementById('performance');
  const bestLabel=view.querySelector('.result-best').getAttribute('aria-label');
  const keys=[['p','resultBestPerfect'],['gr','resultBestGreat'],['go','resultBestGood'],['b','resultBestBad'],['m','resultBestMiss'],['maxCombo','resultBestCombo']];
  const byId=id=>document.getElementById(id);
  const originals=new Map();
  function text(node,value){if(!originals.has(node))originals.set(node,[...node.childNodes].map(child=>child.cloneNode(true)));node.textContent=value;}
  function rival(profile,performance){
    text(view.querySelector('.result-best-heading>strong'),profile.name||'RIVAL');
    byId('resultRivalAvatar').src=profile.avatar||'assets/img/avatar/default.png';
    byId('resultRivalSummary').querySelector('img').src=profile.avatar||'assets/img/avatar/default.png';
    byId('resultRivalSummary').querySelector('strong').textContent=profile.name||'RIVAL';
    byId('resultBestDate').textContent=performance?'RESULTADO DO RIVAL':'Aguardando o rival terminar...';
    for(const [key,id]of keys)byId(id).textContent=performance?String(performance[key]??0).padStart(3,'0'):'—';
    byId('resultBestKcal').textContent=Number.isFinite(performance?.kcal)?performance.kcal.toFixed(3):'—';
    byId('resultBestEmpty').hidden=true;
    byId('resultBestScore').textContent=performance?String(LocalRecords.score(performance)).padStart(7,'0'):'—';
    if(performance){
      const result=LocalRecords.evaluate(performance);
      PiuResults.rank(byId('resultBestGrade'),result.grade,result.broken);
      PiuResults.plate(byId('resultBestPlate'),result.plate,result.broken);
      byId('resultBestOutcome').textContent=result.broken?'VIDA ESGOTADA':'STAGE PASS';
    }else{
      byId('resultBestGrade').hidden=true;byId('resultBestPlate').hidden=true;
      byId('resultBestOutcome').textContent='AGUARDANDO RESULTADO';
    }
  }
  async function show(result){
    close();if(!result.config?.online)return;
    active=result;const current=++version,online=result.config.online;
    // Keep the existing result stage, awards, modifiers, noteskin and control mode.
    PiuResults.finishCount();view.classList.remove('has-no-best');view.classList.add('online-match-results');
    view.querySelector('.result-best').setAttribute('aria-label','Resultado do rival');
    const avatar=document.createElement('img');avatar.id='resultRivalAvatar';avatar.alt='Avatar do rival';view.querySelector('.result-best-heading').prepend(avatar);
    const summary=document.createElement('div');summary.id='resultRivalSummary';summary.innerHTML='<img alt="Avatar do rival"><strong></strong>';view.querySelector('.result-best').prepend(summary);
    text(view.querySelector('.result-best .result-panel-title'),'RIVAL');
    text(view.querySelector('.result-best-caption'),'OPONENTE');
    text(view.querySelector('.result-judgments caption'),'Julgamentos da sua jogada e do rival');
    text(view.querySelector('.result-judgments thead tr>:last-child'),'Rival');
    text(view.querySelector('.result-actions>span'),'ONLINE MATCHING');
    text(byId('resultNext'),'CONFIRMAR · ONLINE MATCHING');
    byId('resultRetry').disabled=true;
    const panel=document.createElement('div');panel.id='online-battle-result';
    const verdict=document.createElement('p');verdict.id='online-match-result';verdict.setAttribute('role','status');verdict.setAttribute('aria-live','polite');panel.append(verdict);
    view.querySelector('.result-controls').prepend(panel);
    rival(online.opponentProfile||{name:online.opponent},result.onlineResult?.opponent?.result);
    const connection=new Connection(online.server,online.token);
    for(let attempts=0;attempts<240&&current===version&&panel.isConnected;attempts++){
      try{
        const state=await connection.request('state');if(current!==version)return;
        rival(state.opponent||online.opponentProfile||{name:online.opponent},state.opponent?.result);
        verdict.textContent={win:'VIT\u00d3RIA',loss:'DERROTA',draw:'EMPATE','opponent-left':'OPONENTE DESCONECTADO',forfeit:'ABANDONO'}[state.outcome]||
          (state.status==='cancelled'?state.reason:'Aguardando o outro jogador terminar...');
        if(['finished','cancelled'].includes(state.status))return;
      }catch(error){if(current===version)verdict.textContent='Resultado online indispon\u00edvel: '+error.message;return;}
      await delay(750);
    }
  }
  async function returnToSelection(){
    if(!active||!await PiuResults.fadeOut())return;
    const band=active.config.online.band;
    await selectionReady;
    PiuResults.close();performanceSong.classList.remove('show');
    PiuChannels.restoreChannels();resetSongSelection();channelChartFilter=null;currentChannel=null;
    const index=songsJson.children.findIndex(stage=>stage.channelId==='online-matching');
    PiuChannels.openMatching(index,band);
  }
  function close(){++version;active=null;view.classList.remove('online-match-results');view.querySelector('.result-best').setAttribute('aria-label',bestLabel);byId('online-battle-result')?.remove();byId('resultRivalAvatar')?.remove();byId('resultRivalSummary')?.remove();for(const [node,children]of originals)node.replaceChildren(...children);originals.clear();}
  root.PiuOnlineResults={show,close,returnToSelection,isActive:()=>!!active};
})(globalThis);

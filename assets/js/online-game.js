/* Synchronize fully loaded clients, then exchange partial and final judgments. */
(function(root){
  'use strict';
  const {connect,delay,fingerprint}=PiuOnlineTransport;
  function mount(config,getPerformance,getComboPosition){
    if(!config.online)return null;
    const {matchId}=config.online,c=connect(config.online);
    const hud=document.createElement('div');hud.id='online-game-status';hud.setAttribute('role','status');document.body.append(hud);
    const curtain=document.createElement('section');curtain.id='online-game-curtain';
    curtain.innerHTML='<h1>ONLINE MATCHING</h1><strong id="online-loading-status">Preparando a partida surpresa…</strong><p>A música será revelada ao iniciar.</p><button type="button" id="online-loading-exit">SAIR</button>';
    document.body.append(curtain);document.body.classList.add('online-awaiting-start');
    document.getElementById('online-loading-exit').onclick=()=>root.leaveGame();
    let closed=false,submitted=false,ready=false,startsAt=null,lastState=null,failures=0,revealed=false,revealTimer=null,layoutFrame=null;
    function layout(){
      if(closed)return;
      const position=getComboPosition?.();
      if(position){hud.style.left=Math.max(20,Math.min(innerWidth-20,position.x))+'px';hud.style.top=Math.max(20,Math.min(innerHeight-35,position.y))+'px';}
      layoutFrame=requestAnimationFrame(layout);
    }
    layout();
    function show(state){
      lastState=state;
      if(state.matchId!==matchId)throw new Error('Sessão não corresponde à partida.');
      if(state.status==='cancelled'){hud.textContent='—';hud.setAttribute('aria-label',state.reason);document.getElementById('online-loading-status')?.replaceChildren(document.createTextNode(state.reason));return;}
      const other=state.opponent;
      const combo=other.progress?.currentCombo??0;
      hud.textContent=String(combo).padStart(3,'0');hud.setAttribute('aria-label','Combo do oponente: '+combo);
      const status=document.getElementById('online-loading-status');
      if(status)status.textContent=state.status==='preparing'?'Aguardando os dois jogadores prontos…':'Iniciando em '+Math.max(1,Math.ceil((state.startsAt-c.now())/1000))+'…';
    }
    async function heartbeat(){
      while(!closed){
        try{
          const performance=startsAt&&c.now()>=startsAt?getPerformance():null;
          const state=await c.request(performance&&!submitted&&lastState?.status==='playing'?'progress':'state',performance&&!submitted&&lastState?.status==='playing'?{performance}:undefined);
          show(state);failures=0;
          if(state.status==='cancelled')return;
        }catch(error){hud.textContent='—';hud.setAttribute('aria-label',error.message);if(++failures>=5)return;}
        await delay(750);
      }
    }
    heartbeat();
    return {
      showStart(button){button.style.cssText='position:static;transform:none';curtain.append(button);},
      scheduleReveal(date){
        revealTimer=setTimeout(()=>{if(closed)return;revealed=true;curtain.remove();document.body.classList.remove('online-awaiting-start');},Math.max(0,date-Date.now()));
      },
      async waitReady(){
        if(ready)throw new Error('Partida online já iniciada.');ready=true;
        let state=await c.request('ready',{fingerprint:fingerprint(config.sscContent||'')});show(state);
        while(!closed&&state.status==='preparing'){await delay(300);state=await c.request('state');show(state);}
        if(closed||state.status!=='playing')throw new Error(state.reason||'Partida online encerrada.');
        startsAt=state.startsAt;
        const localStart=startsAt-c.clockOffset;
        if(localStart<Date.now()+150)throw new Error('A conexão atrasou o início. Entre novamente na fila.');
        return new Date(localStart);
      },
      async finish(performance){
        try{const result=await c.request('finish',{performance});submitted=true;return result;}
        catch(error){return {error:error.message};}
        finally{closed=true;cancelAnimationFrame(layoutFrame);}
      },
      leave(){closed=true;clearTimeout(revealTimer);cancelAnimationFrame(layoutFrame);if(!submitted){if(config.online.transport==='webrtc')c.request('leave',{}).catch(()=>{});else fetch(c.url+'/api/online/leave',{method:'POST',headers:{Authorization:'Bearer '+c.token,'Content-Type':'application/json'},body:'{}',keepalive:true}).catch(()=>{});}},
      cancel(){closed=true;clearTimeout(revealTimer);cancelAnimationFrame(layoutFrame);if(!revealed){const status=document.getElementById('online-loading-status');if(status)status.textContent='Não foi possível iniciar. Volte ao Online Matching para tentar novamente.';}c.request('leave',{}).catch(()=>{});}
    };
  }
  root.PiuOnlineGame={mount};
})(globalThis);

/* Match compatible players and exchange SDP automatically. Never relays gameplay. */
(function(root){
  'use strict';
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function endpoint(){
    if(!root.PIU_ONLINE_SIGNALING_URL)throw new Error('A busca automática ainda não foi ativada nesta instalação. Use jogar por convite enquanto isso.');
    const url=new URL(root.PIU_ONLINE_SIGNALING_URL);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new Error('Configuração da busca automática inválida.');
    if(location.protocol==='https:'&&url.protocol!=='https:')throw new Error('A busca automática requer um serviço HTTPS.');
    return url.origin;
  }
  class Queue{
    constructor(){this.url=endpoint();this.token=null;this.closed=false;this.delivered=false;this.peer=null;}
    async request(action,data){
      if(root.navigator?.onLine===false||root.PiuOffline?.onlyDownloaded())throw new Error('Busca indisponível no modo offline.');
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
      try{
        const response=await fetch(this.url+'/api/signaling/'+action,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{'Content-Type':'application/json'}),...(this.token?{Authorization:'Bearer '+this.token}:{})},body:data===undefined?undefined:JSON.stringify(data),signal:controller.signal,cache:'no-store',credentials:'omit'});
        let value;try{value=await response.json();}catch{throw new Error('Serviço de busca indisponível. Tente novamente.');}
        if(!response.ok)throw new Error(value.error||'Serviço de busca indisponível.');return value;
      }catch(error){root.PiuNetwork?.reportFailure(error);if(error.name==='AbortError'||error instanceof TypeError)throw new Error('Não foi possível acessar a busca automática. Tente novamente em instantes.');throw error;}
      finally{clearTimeout(timeout);}
    }
    async find(band,player,offers,onStatus=()=>{}){
      try{
        let state=await this.request('session',{band,name:player.name,offers});this.token=state.token;
        if(this.closed)throw new Error('Busca cancelada.');
        let sent=false,applied=false,pairedAt=null;
        while(!this.closed){
          if(state.status==='cancelled')throw new Error(state.reason);
          if(state.status==='paired'){
            pairedAt??=Date.now();
            if(Date.now()-pairedAt>90000)throw new Error(this.peer?.failureMessage()||'Não foi possível conectar os jogadores. Tente novamente ou use outra rede.');
            onStatus(this.peer?.connectionMessage()||'Conectando os dois jogadores…');
            if(!this.peer)this.peer=root.PiuPeer.create(band,player,offers);
            if(state.role==='host'&&!sent){
              const code=await this.peer.createOffer();if(this.closed)break;
              await this.request('signal',{pairId:state.pairId,kind:'offer',code});sent=true;
            }else if(state.role==='guest'&&state.code&&!sent){
              const code=await this.peer.createAnswer(state.code);if(this.closed)break;
              await this.request('signal',{pairId:state.pairId,kind:'answer',code});sent=true;
            }else if(state.role==='host'&&state.code&&!applied){await this.peer.acceptAnswer(state.code);applied=true;}
            const peerState=await this.peer.request('state');
            if(peerState.status==='cancelled')throw new Error(peerState.reason||'Conexão interrompida.');
            if(peerState.status==='matched'){
              await this.request('connected',{pairId:state.pairId});
              if(this.closed)break;
              this.delivered=true;this.token=null;return this.peer;
            }
          }else onStatus('Procurando jogador nesta faixa…');
          await delay(750);if(this.closed)break;state=await this.request('state');
        }
        throw new Error('Busca cancelada.');
      }catch(error){await this.cancel();throw error;}
    }
    async cancel(){
      this.closed=true;
      if(!this.delivered)this.peer?.disconnect('A busca foi cancelada.');
      const token=this.token;this.token=null;
      if(token&&root.navigator?.onLine!==false&&!root.PiuOffline?.onlyDownloaded()){
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
        try{await fetch(this.url+'/api/signaling/leave',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}',credentials:'omit',keepalive:true,signal:controller.signal});}catch{}
        finally{clearTimeout(timeout);}
      }
    }
  }
  root.PiuSignaling={Queue};
})(globalThis);

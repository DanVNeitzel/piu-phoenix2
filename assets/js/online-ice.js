/* Resolve public ICE configuration on demand; never persist TURN credentials. */
(function(root){
  'use strict';
  const defaultServers=()=>[{urls:'stun:stun.l.google.com:19302'}];
  const isTurn=url=>/^turns?:/i.test(url);
  function servers(value){
    if(!Array.isArray(value)||value.length>16)throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');
    return value.map(item=>{
      const urls=typeof item?.urls==='string'?[item.urls]:item?.urls;
      if(!Array.isArray(urls)||!urls.length||urls.length>8||!urls.every(url=>typeof url==='string'&&
        /^(?:stun|stuns|turn|turns):(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?$/.test(url)))throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');
      const result={urls:[...urls]};
      if(urls.some(isTurn)){
        if(typeof item.username!=='string'||!item.username||item.username.length>512||
          typeof item.credential!=='string'||!item.credential||item.credential.length>1024)throw new Error('Configuração da rota alternativa incompleta. Avise o responsável pelo jogo.');
        result.username=item.username;result.credential=item.credential;
      }
      return result;
    });
  }
  function base(){
    const policy=root.PIU_WEBRTC_ICE_TRANSPORT_POLICY??'all';
    if(!['all','relay'].includes(policy))throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');
    const iceServers=servers(root.PIU_WEBRTC_ICE_SERVERS??defaultServers());
    return {iceServers,iceTransportPolicy:policy};
  }
  const hasTurn=config=>config.iceServers.some(server=>[].concat(server.urls).some(isTurn));
  function provider(){
    const value=root.PIU_WEBRTC_ICE_CONFIG_URL;
    if(value===''||value===null)return null;
    const url=value===undefined?(root.PIU_ONLINE_SIGNALING_URL?new URL('/api/signaling/ice',root.PIU_ONLINE_SIGNALING_URL):null):new URL(value,location.href);
    if(!url)return null;
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.hash||
      location.protocol==='https:'&&url.protocol!=='https:')throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');
    return url.href;
  }
  async function resolve(){
    let config=base(),source='local';
    // An explicit array (including []) is a complete override, also for local tests.
    if(root.PIU_WEBRTC_ICE_SERVERS===undefined){
      const url=provider();
      if(url){
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
        try{
          const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
          if(!response.ok)throw new Error();
          const value=await response.json();
          const iceServers=servers(value.iceServers);
          if(hasTurn({iceServers})&&(!Number.isFinite(value.expiresAt)||value.expiresAt<Date.now()+30000))throw new Error();
          config={...config,iceServers};source='service';
        }catch(_){source='unavailable';}
        finally{clearTimeout(timer);}
      }
    }
    if(config.iceTransportPolicy==='relay'&&!hasTurn(config))throw new Error('A rota alternativa não está disponível nesta instalação. Avise o responsável pelo jogo.');
    return {config,turnConfigured:hasTurn(config),source};
  }
  function failure(info,errors=[],types=new Set()){
    if(!info?.turnConfigured)return info?.source==='unavailable'
      ?'Não foi possível obter a rota alternativa e a conexão direta não funcionou. Tente novamente ou use outra rede.'
      :'Não foi possível conectar diretamente e esta instalação não oferece uma rota alternativa. Tente outra rede ou avise o responsável pelo jogo.';
    if(!types.has('relay')){
      if(errors.some(error=>error.server==='turn'&&[401,441].includes(error.code)))return 'Não foi possível autorizar a rota alternativa. Tente novamente; se persistir, avise o responsável pelo jogo.';
      return 'Não foi possível alcançar a rota alternativa. Tente novamente ou use outra rede.';
    }
    return 'Não foi possível conectar os jogadores, mesmo pela rota alternativa. Tente novamente ou use outra rede.';
  }
  root.PiuIce={base,resolve,failure};
})(globalThis);

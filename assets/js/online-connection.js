/* Shared metadata and clock helpers; legacy HTTP and current WebRTC adapters. */
(function(root){
  'use strict';
  const bands=['single','double'].flatMap(mode=>(mode==='single'?[10,12,14,16,18,20,22,24]:[13,15,17,19,21,23,25,27]).map((min,index)=>({
    id:mode+':'+min,mode,type:'pump-'+mode,min,max:index===7?99:min+1,
    label:mode.toUpperCase()+' '+min+(index===7?'+':'–'+(min+1)),
    image:root.PiuImageAssets?.resolve('assets/img/phx2/online_matching/'+mode+'/'+(mode==='single'?'s':'d')+'_'+min+'_'+(index===7?'over':min+1)+'.png')||'assets/img/phx2/online_matching/'+mode+'/'+(mode==='single'?'s':'d')+'_'+min+'_'+(index===7?'over':min+1)+'.png'
  })));
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function endpoint(value){const url=new URL(value,location.href);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Informe um endereço HTTP ou HTTPS válido.');return url.origin;}
  function fingerprint(text){let a=2166136261,b=5381;for(let i=0;i<text.length;i++){const n=text.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b,33)^n;}return (a>>>0).toString(16)+'-'+(b>>>0).toString(16)+'-'+text.length;}
  class Connection{
    constructor(url,token=null){this.url=endpoint(url);this.token=token;this.clockOffset=0;this.bestRtt=Infinity;}
    async request(action,data){
      if(root.navigator?.onLine===false||root.PiuOffline?.onlyDownloaded())throw new Error('Online Matching indisponível no modo offline.');
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000),start=Date.now();
      try{
        const response=await fetch(this.url+'/api/online/'+action,{method:data===undefined?'GET':'POST',
          headers:{...(data===undefined?{}:{'Content-Type':'application/json'}),...(this.token?{Authorization:'Bearer '+this.token}:{})},
          body:data===undefined?undefined:JSON.stringify(data),signal:controller.signal,cache:'no-store',credentials:'omit'});
        let result;try{result=await response.json();}catch{throw new Error('O endereço informado não respondeu como servidor Online Matching.');}
        if(!response.ok)throw new Error(result.error||'Servidor indisponível.');
        const rtt=Date.now()-start;if(Number.isFinite(result.serverNow)&&rtt<this.bestRtt){this.bestRtt=rtt;this.clockOffset=result.serverNow-(start+Date.now())/2;}
        return result;
      }catch(error){if(error.name==='AbortError')throw new Error('O servidor demorou para responder.');throw error;}
      finally{clearTimeout(timeout);}
    }
    async session(name,avatar){const result=await this.request('session',{name,avatar});this.token=result.token;return this;}
    now(){return Date.now()+this.clockOffset;}
  }
  function connect(online){
    if(online.transport!=='webrtc')return new Connection(online.server,online.token);
    let owner=root;
    try{if(root.frameElement?.id==='online-game-frame')owner=root.parent;}catch(_){}
    const peer=owner.PiuPeer?.current();
    if(!peer||peer.id!==online.matchId)throw new Error('A conexão do convite foi perdida. Volte à seleção e gere um novo convite.');
    return {get closed(){return peer.closed;},get clockOffset(){return peer.clockOffset;},now:()=>peer.now(),request:(action,data={})=>peer.request(action,{...data,round:online.round||1})};
  }
  root.PiuOnlineTransport={Connection,connect,bands,delay,endpoint,fingerprint};
})(globalThis);

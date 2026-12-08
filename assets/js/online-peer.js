/* Manual, non-trickle WebRTC signaling. No matchmaking or signaling HTTP service. */
(function(root){
  'use strict';
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const uid=()=>{
    if(root.crypto.randomUUID)return root.crypto.randomUUID();
    const bytes=root.crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
    const hex=[...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
  };
  const other=role=>role==='host'?'guest':'host';
  function profile(value){
    if(!value||typeof value.name!=='string'||!value.name.trim()||value.name.length>24)throw new Error('Perfil do convidado inválido.');
    const path=/^assets\/img\/phx2\/avatars\/(?:(?:0[1-9]|[1-3][0-9]|40)|shop\/(?:freedom-dive|haraguro|rendezvous|nyan-turne|curiosity-rabbit|curiosity-cat|euphorianic|punishment))\.(?:png|webp)$/.test(value.avatar)?value.avatar:'assets/img/avatar/default.webp';
    const avatar=root.PiuImageAssets?.resolve(path)||path;
    const cosmetics=root.PiuShop?.sanitizeAppearance(value.cosmetics)||{frame:null,card:null};
    return {name:value.name.trim(),avatar,title:typeof value.title==='string'?value.title.slice(0,80):'',cosmetics};
  }
  function offersForBand(band,values){
    const selected=root.PiuOnlineTransport.bands.find(item=>item.id===band);
    if(!selected||!Array.isArray(values)||!values.length||values.length>4000)throw new Error('Faixa ou lista de charts inválida.');
    return values.map(value=>{
      if(!value||typeof value.key!=='string'||!value.key||value.key.length>600||typeof value.songKey!=='string'||value.songKey.length>400||
        !Number.isInteger(value.chart)||value.chart<0||value.chart>1000||value.type!==selected.type||!Number.isInteger(value.meter)||value.meter<selected.min||value.meter>selected.max)throw new Error('Chart incompatível com a faixa do convite.');
      return {key:value.key,songKey:value.songKey,chart:value.chart,type:value.type,meter:value.meter};
    });
  }
  function performance(value){
    if(!value||typeof value!=='object')throw new Error('Julgamentos inválidos.');
    const p={};for(const key of ['p','gr','go','b','m','maxCombo']){
      if(!Number.isInteger(value[key])||value[key]<0||value[key]>10000000)throw new Error('Julgamentos inválidos.');p[key]=value[key];
    }
    const total=p.p+p.gr+p.go+p.b+p.m;
    if(p.maxCombo>total)throw new Error('Combo inválido.');
    p.currentCombo=value.currentCombo??0;if(!Number.isInteger(p.currentCombo)||p.currentCombo<0||p.currentCombo>p.maxCombo)throw new Error('Combo atual inválido.');
    p.broken=value.broken===true;
    if(Number.isFinite(value.kcal)&&value.kcal>=0&&value.kcal<100000)p.kcal=value.kcal;
    p.score=total?Math.max(0,Math.min(1000000,Math.floor(995000*(p.p+.6*p.gr+.2*p.go+.1*p.b)/total+5000*p.maxCombo/total))):0;
    return p;
  }
  class Match{
    constructor(id,band,host,guest,hostOffers,guestOffers,now=Date.now){
      this.id=id;this.band=band;this.now=now;this.profiles={host:profile(host),guest:profile(guest)};
      const a=offersForBand(band,hostOffers),b=new Map(offersForBand(band,guestOffers).map(value=>[value.key,JSON.stringify(value)]));
      const common=a.filter(value=>b.get(value.key)===JSON.stringify(value));
      if(!common.length)throw new Error('Vocês não têm um chart em comum nesta faixa e biblioteca.');
      this.common=common;this.choose();this.round=1;this.rematch=new Set();this.declined=new Set();this.rematchSupported=true;
      this.status='matched';this.accepted=new Set();this.ready=new Map();this.results={};this.progress={};this.startsAt=null;
    }
    choose(){const songs=this.common.filter(c=>c.songKey!==this.choice?.songKey),charts=this.common.filter(c=>c.key!==this.choice?.key);const pool=songs.length?songs:charts.length?charts:this.common;const random=new Uint32Array(1);root.crypto.getRandomValues(random);this.choice=pool[random[0]%pool.length];}
    cancel(reason,loser=null){if(this.status==='finished'||this.status==='cancelled')return;this.status='cancelled';this.reason=reason;this.loser=loser;}
    action(role,action,data={}){
      if(!['host','guest'].includes(role))throw new Error('Jogador inválido.');
      if(action==='state')return this.snapshot(role);
      if(data.round!==undefined&&data.round!==this.round||this.round>1&&data.round===undefined)throw new Error('Esta mensagem pertence a outra rodada.');
      if(action==='leave'){if(!this.results[role])this.cancel('Jogador saiu da partida.',role);else this.declined.add(role);return this.snapshot(role);}
      if(action==='decline-rematch'){
        if(!this.results[role])throw new Error('Termine a partida primeiro.');
        this.declined.add(role);return this.snapshot(role);
      }
      if(action==='rematch'){
        if(!this.rematchSupported||this.status!=='finished'||this.declined.size)throw new Error('A revanche não está disponível.');
        this.rematch.add(role);
        if(this.rematch.size===2){this.choose();this.round++;this.status='preparing';this.accepted=new Set(['host','guest']);this.ready.clear();this.results={};this.progress={};this.startsAt=null;this.rematch.clear();this.declined.clear();}
        return this.snapshot(role);
      }
      if(action==='confirm'){
        if(!['matched','preparing'].includes(this.status))throw new Error('Partida indisponível.');
        this.accepted.add(role);if(this.accepted.size===2)this.status='preparing';
      }else if(action==='ready'){
        if(!['preparing','playing'].includes(this.status))throw new Error('As duas confirmações são necessárias.');
        if(typeof data.fingerprint!=='string'||!/^[a-f0-9]+-[a-f0-9]+-\d+$/.test(data.fingerprint)||data.fingerprint.endsWith('-0'))throw new Error('Chart carregado inválido.');
        this.ready.set(role,data.fingerprint);
        if(this.ready.size===2){
          if(this.ready.get('host')!==this.ready.get('guest'))this.cancel('Os arquivos SSC dos jogadores são diferentes.');
          else if(!this.startsAt){this.startsAt=this.now()+6000;this.status='playing';}
        }
      }else if(action==='progress'||action==='finish'){
        if(!['playing','finished'].includes(this.status)||this.now()<this.startsAt)throw new Error('A partida ainda não começou.');
        if(!this.results[role]){
          const p=performance(data.performance);this.progress[role]=p;
          if(action==='finish'){this.results[role]=p;if(this.results.host&&this.results.guest)this.status='finished';}
        }
      }else throw new Error('Comando de partida inválido.');
      return this.snapshot(role);
    }
    snapshot(role){
      const rival=other(role),own=this.results[role],peer=this.results[rival];let outcome=null;
      if(this.status==='finished')outcome=own.score===peer.score?'draw':own.score>peer.score?'win':'loss';
      else if(this.status==='cancelled'&&this.loser)outcome=this.loser===role?'forfeit':'opponent-left';
      return {status:this.status,matchId:this.id,round:this.round,rematch:{supported:this.rematchSupported,requested:this.rematch.has(role),opponentRequested:this.rematch.has(rival),declined:this.declined.size>0},confirmed:this.accepted.has(role),startsAt:this.startsAt,
        ...(this.status==='matched'?{}:{choice:this.choice}),opponent:{...this.profiles[rival],confirmed:this.accepted.has(rival),progress:peer||this.progress[rival]||null,result:peer||null},result:own||null,outcome,reason:this.reason||null,serverNow:this.now()};
    }
  }
  function encode(value){const bytes=new TextEncoder().encode(JSON.stringify(value));let text='';for(const byte of bytes)text+=String.fromCharCode(byte);return 'PIU1.'+btoa(text);}
  function decode(code,kind,band){
    try{
      if(typeof code!=='string'||code.length>100000)throw new Error();
      const text=code.replace(/\s/g,'');if(!text.startsWith('PIU1.'))throw new Error();
      const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(text.slice(5)),char=>char.charCodeAt(0))));
      if(value.v!==1||value.kind!==kind||typeof value.id!=='string'||!/^[a-f0-9-]{36}$/.test(value.id)||typeof value.sdp!=='string'||!value.sdp||value.sdp.length>60000)throw new Error();
      if(value.band!==band)throw new Error('O convite é de outra faixa. Selecione a mesma faixa que seu amigo.');
      return value;
    }catch(error){if(error.message.startsWith('O convite'))throw error;throw new Error('Código inválido ou incompleto. Cole o código inteiro recebido do outro jogador.');}
  }
  class Peer{
    constructor(band,player,offers){
      if(!root.RTCPeerConnection)throw new Error('Este navegador não oferece WebRTC.');
      this.band=band;this.player=profile(player);this.offers=offersForBand(band,offers);this.id=uid();this.role='host';
      this.clockOffset=0;this.bestRtt=Infinity;this.closed=false;this.pending=new Map();this.parts=new Map();this.outgoing=Promise.resolve();this.sequence=0;this.lastSeen=Date.now();
      this.candidateTypes=new Set();this.iceErrors=[];this.route='unknown';this.everConnected=false;
      try{this.pc=new RTCPeerConnection(root.PiuIce?.base()||{iceServers:root.PIU_WEBRTC_ICE_SERVERS??[{urls:'stun:stun.l.google.com:19302'}]});}
      catch(_){throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');}
      this.pc.onicecandidate=event=>{
        const type=event.candidate?.type||event.candidate?.candidate?.match(/ typ (\w+)/)?.[1];
        if(['host','srflx','prflx','relay'].includes(type))this.candidateTypes.add(type);
      };
      this.pc.onicecandidateerror=event=>{
        // A server can fail on one interface while another route still succeeds.
        const server=/^turns?:/i.test(event.url||'')?'turn':'stun',code=Number(event.errorCode);
        if(this.iceErrors.length<16&&Number.isInteger(code)&&!this.iceErrors.some(e=>e.server===server&&e.code===code))this.iceErrors.push({server,code});
      };
      this.pc.ondatachannel=event=>this.attach(event.channel);
      this.pc.onconnectionstatechange=()=>{
        if(this.pc.connectionState==='failed')this.disconnect(this.failureMessage());
      };
      this.pc.oniceconnectionstatechange=()=>{
        clearTimeout(this.networkTimer);
        if(this.closed)return;
        if(this.pc.iceConnectionState==='failed')this.disconnect(this.failureMessage());
        else if(this.pc.iceConnectionState==='disconnected')this.networkTimer=setTimeout(()=>this.disconnect(this.failureMessage()),12000);
      };
      this.timer=setInterval(()=>{
        if(this.closed||this.channel?.readyState!=='open')return;
        if(Date.now()-this.lastSeen>25000){this.disconnect('O rival perdeu a conexão.');return;}
        this.send({type:'ping',time:Date.now()}).catch(()=>{});
      },2000);
    }
    async configure(){
      if(!this.configuration)this.configuration=(async()=>{
        this.iceInfo=await (root.PiuIce?.resolve()||Promise.resolve({config:this.pc.getConfiguration(),turnConfigured:false,source:'local'}));
        if(this.closed)throw new Error('Convite cancelado.');
        try{this.pc.setConfiguration(this.iceInfo.config);}
        catch(_){throw new Error('Configuração de conexão inválida. Avise o responsável pelo jogo.');}
      })().catch(error=>{this.disconnect(error.message);throw error;});
      return this.configuration;
    }
    failureMessage(){
      if(this.everConnected)return 'A conexão com o rival foi interrompida. Tente novamente quando a rede estiver disponível.';
      return root.PiuIce?.failure(this.iceInfo,this.iceErrors,this.candidateTypes)||'Não foi possível conectar os jogadores. Tente novamente ou use outra rede.';
    }
    connectionMessage(){return this.iceInfo?.turnConfigured?'Conectando os jogadores com rota alternativa disponível…':'Conectando os dois jogadores…';}
    diagnostics(){return {connectionState:this.pc.connectionState,iceConnectionState:this.pc.iceConnectionState,
      gatheringState:this.pc.iceGatheringState,turnConfigured:this.iceInfo?.turnConfigured===true,
      configurationSource:this.iceInfo?.source||'pending',transportPolicy:this.pc.getConfiguration().iceTransportPolicy||'all',
      relayCandidate:this.candidateTypes.has('relay'),route:this.route,errors:this.iceErrors.map(e=>({...e}))};}
    startConnectionTimeout(){
      if(this.connectionTimer||this.everConnected||this.closed)return;
      this.connectionTimer=setTimeout(()=>{if(!this.everConnected&&!this.closed)this.disconnect(this.failureMessage());},45000);
    }
    async inspectRoute(){
      try{
        const stats=await this.pc.getStats();
        const transport=[...stats.values()].find(s=>s.type==='transport'&&s.selectedCandidatePairId);
        const pair=transport?stats.get(transport.selectedCandidatePairId):[...stats.values()].find(s=>s.type==='candidate-pair'&&s.state==='succeeded'&&s.nominated);
        if(!pair)return;
        this.route=[stats.get(pair.localCandidateId),stats.get(pair.remoteCandidateId)].some(candidate=>candidate?.candidateType==='relay')?'relay':'direct';
      }catch(_){}
    }
    async gather(){
      if(this.pc.iceGatheringState!=='complete')await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>{done();if(/^a=candidate:/m.test(this.pc.localDescription?.sdp||''))resolve();else reject(new Error(this.failureMessage()));},20000);
        const changed=()=>{if(this.pc.iceGatheringState==='complete'){done();resolve();}};
        const done=()=>{clearTimeout(timeout);this.pc.removeEventListener('icegatheringstatechange',changed);this.cancelGather=null;};
        this.cancelGather=()=>{done();reject(new Error('Convite cancelado.'));};
        this.pc.addEventListener('icegatheringstatechange',changed);changed();
      }).catch(error=>{this.disconnect(error.message);throw error;});
      if(this.closed)throw new Error('Convite cancelado.');
      if(!/^a=candidate:/m.test(this.pc.localDescription?.sdp||'')){
        const message=this.failureMessage();this.disconnect(message);throw new Error(message);
      }
    }
    async createOffer(){
      await this.configure();
      this.attach(this.pc.createDataChannel('piu-battle',{ordered:true}));
      await this.pc.setLocalDescription(await this.pc.createOffer());await this.gather();
      return encode({v:1,kind:'offer',id:this.id,band:this.band,sdp:this.pc.localDescription.sdp});
    }
    async createAnswer(code){
      const value=decode(code,'offer',this.band);this.role='guest';this.id=value.id;
      await this.configure();
      await this.pc.setRemoteDescription({type:'offer',sdp:value.sdp});
      this.startConnectionTimeout();
      await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gather();
      return encode({v:1,kind:'answer',id:this.id,band:this.band,sdp:this.pc.localDescription.sdp});
    }
    async acceptAnswer(code){
      if(this.role!=='host'||this.pc.signalingState!=='have-local-offer')throw new Error('Crie um convite antes de aplicar a resposta.');
      const value=decode(code,'answer',this.band);if(value.id!==this.id)throw new Error('Essa resposta pertence a outro convite.');
      await this.pc.setRemoteDescription({type:'answer',sdp:value.sdp});
      this.startConnectionTimeout();
    }
    attach(channel){
      if(this.channel){channel.close();return;}this.channel=channel;
      channel.onopen=()=>{this.everConnected=true;clearTimeout(this.connectionTimer);clearTimeout(this.networkTimer);this.inspectRoute();this.lastSeen=Date.now();this.send({type:'hello',band:this.band,player:this.player,offers:this.offers,features:['rematch-v1']}).catch(error=>this.disconnect(error.message));};
      channel.onmessage=event=>{
        this.lastSeen=Date.now();
        try{
          if(typeof event.data!=='string'||event.data.length>20000)throw new Error('Mensagem de conexão inválida.');
          const frame=JSON.parse(event.data);
          if(!Number.isInteger(frame.i)||!Number.isInteger(frame.n)||frame.n<1||frame.n>400||frame.i<0||frame.i>=frame.n||typeof frame.id!=='string'||frame.id.length>50||typeof frame.data!=='string')throw new Error('Mensagem de conexão inválida.');
          let part=this.parts.get(frame.id);
          if(!part){if(this.parts.size>=4)throw new Error('Muitas mensagens de conexão.');part={values:[],next:0,size:0,total:frame.n};this.parts.set(frame.id,part);}
          if(part.next!==frame.i||part.total!==frame.n||(part.size+=frame.data.length)>3000000)throw new Error('Mensagem incompleta.');
          part.values.push(frame.data);part.next++;
          if(part.next===part.total){this.parts.delete(frame.id);this.receive(JSON.parse(part.values.join('')));}
        }catch(error){this.disconnect(error.message);}
      };
      channel.onclose=()=>this.disconnect(this.everConnected?'O rival desconectou.':this.failureMessage());channel.onerror=()=>this.disconnect(this.failureMessage());
    }
    send(message){
      const run=async()=>{
        const text=JSON.stringify(message);if(text.length>3000000)throw new Error('Mensagem de partida muito grande.');
        const n=Math.ceil(text.length/8000),id=String(++this.sequence);
        for(let i=0;i<n;i++){
          const started=Date.now();while(this.channel?.bufferedAmount>250000){if(this.closed||Date.now()-started>10000)throw new Error('A conexão está congestionada.');await delay(20);}
          if(this.closed||this.channel?.readyState!=='open')throw new Error('O rival não está conectado.');
          this.channel.send(JSON.stringify({id,i,n,data:text.slice(i*8000,(i+1)*8000)}));
        }
      };
      const result=this.outgoing.then(run);this.outgoing=result.catch(()=>{});return result;
    }
    receive(message){
      if(!message||typeof message!=='object')throw new Error('Mensagem inválida.');
      if(message.type==='ping'){this.send({type:'pong',time:message.time,hostNow:Date.now()}).catch(()=>{});return;}
      if(message.type==='pong')return;
      if(message.type==='hello'){
        if(message.band!==this.band)throw new Error('Os jogadores selecionaram faixas diferentes.');
        this.remote={player:profile(message.player),offers:offersForBand(this.band,message.offers)};
        if(this.role==='host'&&!this.match){
          this.match=new Match(this.id,this.band,this.player,this.remote.player,this.offers,this.remote.offers);
          this.match.rematchSupported=Array.isArray(message.features)&&message.features.includes('rematch-v1');
          this.publish();
        }
      }else if(message.type==='state'&&this.role==='guest'){
        if(message.value?.matchId!==this.id)throw new Error('Convite incompatível.');this.state=message.value;
      }else if(message.type==='rpc'&&this.role==='host'){
        if(!Number.isInteger(message.id)||!['state','confirm','ready','progress','finish','leave','rematch','decline-rematch'].includes(message.action))throw new Error('Comando inválido.');
        try{const value=this.match?this.match.action('guest',message.action,message.data):{status:'connecting',serverNow:Date.now()};this.send({type:'response',id:message.id,value}).catch(()=>{});if(message.action!=='state')this.publish();}
        catch(error){this.send({type:'response',id:message.id,error:error.message}).catch(()=>{});}
      }else if(message.type==='response'&&this.role==='guest'){
        const pending=this.pending.get(message.id);if(!pending)return;this.pending.delete(message.id);clearTimeout(pending.timer);
        if(message.error){pending.reject(new Error(message.error));return;}
        const rtt=Date.now()-pending.start;if(Number.isFinite(message.value?.serverNow)&&rtt<this.bestRtt){this.bestRtt=rtt;this.clockOffset=message.value.serverNow-(pending.start+Date.now())/2;}
        if(message.value?.matchId===this.id)this.state=message.value;pending.resolve(message.value);
      }
    }
    publish(){if(this.match)this.send({type:'state',value:this.match.snapshot('guest')}).catch(()=>{});}
    async request(action,data={}){
      data={round:this.match?.round||this.state?.round||1,...data};
      if(this.closed){if(action==='state'&&this.state)return this.state;throw new Error('O convite foi desconectado.');}
      if(this.role==='host'){
        if(!this.match)return {status:'connecting',serverNow:Date.now()};
        const result=this.match.action('host',action,data);this.state=result;if(action!=='state')this.publish();return result;
      }
      if(this.channel?.readyState!=='open')return {status:'connecting',serverNow:Date.now()};
      return new Promise((resolve,reject)=>{
        const id=++this.sequence,start=Date.now();
        const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('O rival demorou para responder.'));},10000);
        this.pending.set(id,{resolve,reject,timer,start});this.send({type:'rpc',id,action,data}).catch(error=>{clearTimeout(timer);this.pending.delete(id);reject(error);});
      });
    }
    now(){return Date.now()+this.clockOffset;}
    disconnect(reason){
      if(this.closed)return;
      if(this.match){this.match.cancel(reason,'guest');this.state=this.match.snapshot('host');}
      else if(this.state?.status!=='finished')this.state={...(this.state||{}),status:'cancelled',matchId:this.id,reason,outcome:'opponent-left'};
      this.closed=true;clearInterval(this.timer);clearTimeout(this.connectionTimer);clearTimeout(this.networkTimer);this.cancelGather?.();for(const pending of this.pending.values()){clearTimeout(pending.timer);pending.reject(new Error(reason));}this.pending.clear();this.parts.clear();
      this.channel?.close();this.pc.close();
    }
  }
  let current=null;
  function create(band,player,offers){
    const old=current?.match?.snapshot('host')||current?.state;
    if(current&&!current.closed&&old?.result&&!['finished','cancelled'].includes(old.status))throw new Error('Aguarde o rival terminar a partida anterior para criar outro convite.');
    current?.disconnect('Um novo convite foi criado.');current=new Peer(band,player,offers);return current;
  }
  const api={Match,Peer,encode,decode,performance,create,current:()=>current};root.PiuPeer=api;
  root.addEventListener?.('pagehide',()=>current?.disconnect('A página do jogador foi fechada.'));
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);

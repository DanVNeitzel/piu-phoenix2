/* Public queue and initial WebRTC signaling only. Gameplay stays peer-to-peer. */
'use strict';
const http=require('node:http');
const {randomBytes,randomUUID}=require('node:crypto');
const {serveStatic}=require('./online-matching.cjs');
const {createIceProvider}=require('./turn-config.cjs');
const bands={single:[10,12,14,16,18,20,22,24],double:[13,15,17,19,21,23,25,27]};
function createSignalingService({now=Date.now,allowedOrigins=[],serveFiles=false,maxSessions=256,turn={}}={}){
  const iceConfiguration=createIceProvider({...turn,now});
  const sessions=new Map(),pairs=new Map(),rates=new Map();
  const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
  function cancel(session,reason){
    session.queued=false;session.offers=null;
    const pair=pairs.get(session.pair);
    if(pair&&!pair.cancelled){pair.cancelled=reason;pair.ended=now();pair.offer=pair.answer=null;}
  }
  function sweep(){
    for(const session of sessions.values()){
      if(now()-session.seen>30000)cancel(session,'O outro jogador saiu da busca. Busque novamente.');
      if(now()-session.seen>120000)sessions.delete(session.token);
    }
    for(const [id,pair] of pairs){
      if(!pair.cancelled&&now()-pair.created>120000){pair.cancelled='Tempo de conexão esgotado. Busque novamente.';pair.ended=now();pair.offer=pair.answer=null;}
      if(pair.cancelled&&now()-pair.ended>120000)pairs.delete(id);
    }
    for(const [ip,rate]of rates)if(now()-rate.at>60000)rates.delete(ip);
  }
  function snapshot(session){
    const pair=pairs.get(session.pair);
    if(!pair)return {status:session.queued?'queued':'idle'};
    if(pair.cancelled)return {status:'cancelled',reason:pair.cancelled};
    const role=pair.host===session.token?'host':'guest';
    return {status:'paired',pairId:pair.id,role,code:role==='host'?pair.answer:pair.offer};
  }
  function catalogue(data){
    const [mode,minText]=String(data.band).split(':'),min=Number(minText),index=Object.hasOwn(bands,mode)?bands[mode].indexOf(min):-1;
    if(index<0||data.band!==mode+':'+min)fail('Faixa inválida.');
    if(!Array.isArray(data.offers)||!data.offers.length||data.offers.length>4000)fail('Lista de charts inválida (1 a 4000).');
    const offers=new Set();
    for(const v of data.offers){
      if(!v||typeof v.key!=='string'||!v.key||v.key.length>600||typeof v.songKey!=='string'||!v.songKey||v.songKey.length>400||!Number.isInteger(v.chart)||v.chart<0||v.chart>1000||v.type!=='pump-'+mode||!Number.isInteger(v.meter)||v.meter<min||v.meter>(index===7?99:min+1))fail('Chart incompatível com a faixa.');
      offers.add(JSON.stringify({key:v.key,songKey:v.songKey,chart:v.chart,type:v.type,meter:v.meter}));
    }
    return offers;
  }
  const timer=setInterval(sweep,5000);timer.unref();
  const server=http.createServer(async(req,res)=>{
    try{
      sweep();
      const url=new URL(req.url,'http://localhost');
      if(!url.pathname.startsWith('/api/signaling/')&&url.pathname!=='/health'){
        if(serveFiles)return serveStatic(req,res,url);
        fail('Rota não encontrada.',404);
      }
      res.setHeader('Cache-Control','no-store');
      const origin=req.headers.origin;
      if(origin){
        if(origin!==`http://${req.headers.host}`&&origin!==`https://${req.headers.host}`&&!allowedOrigins.includes(origin))fail('Origem não autorizada.',403);
        res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
      }
      if(req.method==='OPTIONS'){
        res.writeHead(204,{'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Max-Age':'600'});return res.end();
      }
      const ip=req.socket.remoteAddress,rate=rates.get(ip)||{at:now(),count:0,joins:0};rates.set(ip,rate);
      if(++rate.count>2400)fail('Muitas solicitações. Aguarde um minuto.',429);
      let data={};
      if(req.method==='POST'){
        const chunks=[];let size=0;
        for await(const chunk of req){size+=chunk.length;if(size>2000000)fail('Catálogo muito grande.',413);chunks.push(chunk);}
        try{data=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');}catch{fail('JSON inválido.');}
        if(!data||typeof data!=='object'||Array.isArray(data))fail('Requisição inválida.');
      }
      const action=url.pathname.slice('/api/signaling/'.length);let output;
      if((action==='health'||url.pathname==='/health')&&req.method==='GET')output={service:'piu-webrtc-signaling',version:1};
      else if(action==='ice'&&req.method==='GET'){
        rate.ice=(rate.ice||0)+1;
        if(rate.ice>30)fail('Muitas tentativas de conexão. Aguarde um minuto.',429);
        output=iceConfiguration();
      }
      else if(action==='session'&&req.method==='POST'){
        if(++rate.joins>30)fail('Muitas buscas. Aguarde um minuto.',429);
        if(sessions.size>=maxSessions)fail('Fila cheia. Tente novamente em instantes.',503);
        const name=typeof data.name==='string'?data.name.trim():'';
        if(!name||name.length>24)fail('Nome inválido.');
        const offers=catalogue(data),token=randomBytes(24).toString('hex');
        const session={token,name,band:data.band,offers,queued:true,seen:now(),pair:null};
        const candidate=[...sessions.values()].find(s=>s.queued&&s.band===session.band&&now()-s.seen<=30000&&[...offers].some(v=>s.offers?.has(v)));
        sessions.set(token,session);
        if(candidate){
          const pair={id:randomUUID(),host:candidate.token,guest:token,created:now(),offer:null,answer:null,connected:new Set()};
          pairs.set(pair.id,pair);candidate.pair=session.pair=pair.id;candidate.queued=session.queued=false;candidate.offers=session.offers=null;
        }
        output={...snapshot(session),token};
      }else{
        const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{48})$/)?.[1],session=sessions.get(token);
        if(!session)fail('Busca expirada. Entre novamente na fila.',401);
        session.seen=now();const pair=pairs.get(session.pair);
        if(action==='state'&&req.method==='GET')output=snapshot(session);
        else if(action==='leave'&&req.method==='POST'){cancel(session,'O outro jogador saiu da busca. Busque novamente.');sessions.delete(token);output={ok:true};}
        else if(['signal','connected'].includes(action)&&req.method==='POST'){
          if(!pair||pair.cancelled||data.pairId!==pair.id)fail('Conexão expirada. Busque novamente.',409);
          if(action==='connected'){
            pair.connected.add(token);output={ok:true};
            if(pair.connected.size===2){sessions.delete(pair.host);sessions.delete(pair.guest);pairs.delete(pair.id);}
          }else{
            const kind=token===pair.host?'offer':'answer';
            if(data.kind!==kind||typeof data.code!=='string'||!data.code.startsWith('PIU1.')||data.code.length>100000||!data.code.length)fail('Sinalização inválida.');
            if(kind==='answer'&&!pair.offer)fail('Aguardando a oferta de conexão.',409);
            if(pair[kind]&&pair[kind]!==data.code)fail('Sinalização já enviada.',409);
            pair[kind]=data.code;output={ok:true};
          }
        }else fail('Rota não encontrada.',404);
      }
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(output));
    }catch(error){if(!res.headersSent){res.writeHead(error.status||500,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify({error:error.status?error.message:'Serviço temporariamente indisponível.'}));}else res.destroy();}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;
  server.on('close',()=>clearInterval(timer));return server;
}
if(require.main===module){
  const port=Number(process.env.PORT||process.env.PIU_ONLINE_PORT||8766),host=process.env.PIU_ONLINE_HOST||'127.0.0.1';
  const allowedOrigins=(process.env.PIU_ONLINE_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  const turn={urls:(process.env.PIU_TURN_URLS||'').split(',').map(s=>s.trim()).filter(Boolean),
    secret:process.env.PIU_TURN_SECRET||'',ttl:Number(process.env.PIU_TURN_TTL||3600)};
  createSignalingService({allowedOrigins,turn,serveFiles:process.env.PIU_SIGNALING_STATIC!=='false'}).listen(port,host,()=>console.log(`PIUWeb WebRTC signaling: http://${host}:${port}/`));
}
module.exports={createSignalingService};

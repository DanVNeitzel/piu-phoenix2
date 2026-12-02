/* Standalone, in-memory matchmaking service. Run: node server/online-matching.cjs */
'use strict';
const http=require('node:http');
const {randomBytes,randomInt}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const bands={single:[10,12,14,16,18,20,22,24],double:[13,15,17,19,21,23,25,27]};
const id=()=>randomBytes(24).toString('hex');
function score(p){const total=p.p+p.gr+p.go+p.b+p.m;return total?Math.max(0,Math.min(1000000,Math.floor(995000*(p.p+.6*p.gr+.2*p.go+.1*p.b)/total+5000*p.maxCombo/total))):0;}
function createService({now=Date.now,startDelay=5000,allowedOrigins=[]}={}){
  const sessions=new Map(),matches=new Map(),rates=new Map();
  const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
  function end(match,reason,loser=null){if(match.status==='finished'||match.status==='cancelled')return;match.status='cancelled';match.reason=reason;match.loser=loser;match.endedAt=now();}
  function sweep(){
    for(const match of matches.values()){
      if(['finished','cancelled'].includes(match.status)){
        if(now()-match.endedAt>300000)matches.delete(match.id);
      }else if(match.players.some(token=>!match.results[token]&&(!sessions.has(token)||now()-sessions.get(token).seen>30000))){
        const loser=match.players.find(token=>!match.results[token]&&(!sessions.has(token)||now()-sessions.get(token).seen>30000));
        end(match,'Oponente desconectado.',loser);
      }else if(now()-match.createdAt>120000&&['matched','preparing'].includes(match.status))end(match,'Tempo de confirmação ou carregamento esgotado.');
      else if(now()-match.createdAt>1200000)end(match,'Tempo da partida esgotado.');
    }
    for(const [token,s]of sessions)if(now()-s.seen>300000)sessions.delete(token);
    for(const [key,rate]of rates)if(now()-rate.at>60000)rates.delete(key);
  }
  function snapshot(s){
    const match=matches.get(s.match);
    if(!match)return {status:s.queued?'queued':'idle'};
    const opponentToken=match.players.find(token=>token!==s.token),opponent=sessions.get(opponentToken);
    const opponentProfile=match.profiles[opponentToken];
    const own=match.results[s.token],other=match.results[opponentToken];
    let outcome=null;
    if(match.status==='finished')outcome=own.score===other.score?'draw':own.score>other.score?'win':'loss';
    if(match.status==='cancelled'&&match.loser)outcome=match.loser===s.token?'forfeit':'opponent-left';
    return {status:match.status,matchId:match.id,...(match.status==='matched'?{}:{choice:match.choice}),startsAt:match.startsAt||null,confirmed:match.accepted.has(s.token),
      opponent:{...opponentProfile,confirmed:match.accepted.has(opponentToken),progress:other||opponent?.progress||null,result:other||null},
      result:own||null,outcome,reason:match.reason||null};
  }
  function performance(data){
    if(!data||typeof data!=='object')fail('Pontuação inválida.');
    const p={};for(const key of ['p','gr','go','b','m','maxCombo']){
      if(!Number.isInteger(data[key])||data[key]<0||data[key]>10000000)fail('Julgamentos inválidos.');p[key]=data[key];
    }
    if(p.maxCombo>p.p+p.gr+p.go+p.b+p.m)fail('Combo inválido.');
    const currentCombo=data.currentCombo??0;
    if(!Number.isInteger(currentCombo)||currentCombo<0||currentCombo>p.maxCombo)fail('Combo atual inválido.');
    return {...p,currentCombo,broken:data.broken===true,score:score(p)};
  }
  const timer=setInterval(sweep,5000);timer.unref();
  const server=http.createServer(async(req,res)=>{
    try{
      sweep();
      const url=new URL(req.url,'http://localhost');
      if(!url.pathname.startsWith('/api/online/'))return serveStatic(req,res,url);
      res.setHeader('Cache-Control','no-store');
      const origin=req.headers.origin;
      if(origin){
        if(origin!==`http://${req.headers.host}`&&origin!==`https://${req.headers.host}`&&!allowedOrigins.includes(origin))fail('Origem não autorizada no servidor.',403);
        res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
      }
      if(req.method==='OPTIONS'){
        res.writeHead(204,{'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'});return res.end();
      }
      const ip=req.socket.remoteAddress,rate=rates.get(ip)||{at:now(),count:0};rates.set(ip,rate);
      if(++rate.count>1200)fail('Muitas solicitações. Aguarde um minuto.',429);
      let data={};
      if(req.method==='POST'){
        let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>2000000)fail('Catálogo muito grande.',413);}
        try{data=JSON.parse(body||'{}');}catch{fail('JSON inválido.');}
        if(!data||typeof data!=='object'||Array.isArray(data))fail('Requisição inválida.');
      }
      const action=url.pathname.slice('/api/online/'.length);
      let output;
      if(action==='health'&&req.method==='GET')output={version:2};
      else if(action==='session'&&req.method==='POST'){
        if(sessions.size>=2000)fail('Servidor cheio.',503);
        const name=String(data.name||'').trim();if(!name||name.length>24)fail('Nome inválido.');
        const avatar=/^assets\/img\/phx2\/avatars\/(?:0[1-9]|[1-3][0-9]|40)\.png$/.test(data.avatar)?data.avatar:'assets/img/avatar/default.png';
        const token=id(),s={token,name,avatar,seen:now(),queued:false,match:null};sessions.set(token,s);output={token};
      }else{
        const token=req.headers.authorization?.replace(/^Bearer /,''),s=sessions.get(token);
        if(!s)fail('Sessão expirada. Entre novamente na fila.',401);s.seen=now();
        const match=matches.get(s.match);
        if(action==='state'&&req.method==='GET')output=snapshot(s);
        else if(action==='queue'&&req.method==='POST'){
          if(match&&!['finished','cancelled'].includes(match.status))fail('Você já está em uma partida.',409);
          const [mode,minText]=String(data.band).split(':'),min=Number(minText),index=Object.hasOwn(bands,mode)?bands[mode].indexOf(min):-1;
          if(index<0||data.band!==mode+':'+min)fail('Faixa inválida.');
          if(!Array.isArray(data.offers)||!data.offers.length||data.offers.length>4000)fail('Lista de charts inválida (1 a 4000).');
          const offers=new Map();for(const offer of data.offers){
            if(!offer||typeof offer.key!=='string'||offer.key.length>600||!offer.key||!Number.isInteger(offer.chart)||offer.chart<0||offer.chart>1000||
              offer.type!=='pump-'+mode||!Number.isInteger(offer.meter)||offer.meter<min||offer.meter>(index===7?99:min+1)||
              typeof offer.songKey!=='string'||offer.songKey.length>400)fail('Chart incompatível com a faixa.');
            offers.set(offer.key,{key:offer.key,songKey:offer.songKey,chart:offer.chart,type:offer.type,meter:offer.meter});
          }
          s.match=null;s.progress=null;s.band=data.band;s.offers=offers;s.queued=true;
          const candidate=[...sessions.values()].find(other=>other!==s&&other.queued&&other.band===s.band&&now()-other.seen<=30000&&[...offers.keys()].some(key=>other.offers.has(key)));
          if(candidate){
            const common=[...offers.keys()].filter(key=>candidate.offers.has(key)),key=common[randomInt(common.length)];
            const choice=offers.get(key),peer=candidate.offers.get(key);
            // A shared key must describe exactly the same chart on both clients.
            if(JSON.stringify(choice)!==JSON.stringify(peer))fail('Catálogos incompatíveis.');
            const m={id:id(),players:[candidate.token,s.token],profiles:{[candidate.token]:{name:candidate.name,avatar:candidate.avatar},[s.token]:{name:s.name,avatar:s.avatar}},choice,status:'matched',createdAt:now(),accepted:new Set(),ready:new Set(),results:{}};
            matches.set(m.id,m);candidate.match=s.match=m.id;candidate.queued=s.queued=false;candidate.offers=s.offers=null;
          }
          output=snapshot(s);
        }else if(action==='leave'&&req.method==='POST'){
          s.queued=false;s.offers=null;if(match&&!match.results[s.token])end(match,'Jogador saiu da partida.',s.token);output=snapshot(s);
        }else if(action==='confirm'&&req.method==='POST'){
          if(!match||!['matched','preparing'].includes(match.status))fail('Partida indisponível.',409);
          match.accepted.add(s.token);if(match.accepted.size===2)match.status='preparing';output=snapshot(s);
        }else if(action==='ready'&&req.method==='POST'){
          if(!match||!['preparing','playing'].includes(match.status))fail('Partida indisponível.',409);
          if(typeof data.fingerprint!=='string'||!/^[a-f0-9]+-[a-f0-9]+-\d+$/.test(data.fingerprint)||data.fingerprint.endsWith('-0'))fail('Chart carregado inválido.');
          if(match.fingerprint&&match.fingerprint!==data.fingerprint){end(match,'Os arquivos SSC dos jogadores são diferentes.');fail('Os arquivos SSC dos jogadores são diferentes.',409);}
          match.fingerprint=data.fingerprint;
          match.ready.add(s.token);if(match.ready.size===2&&!match.startsAt){match.startsAt=now()+startDelay;match.status='playing';}output=snapshot(s);
        }else if((action==='progress'||action==='finish')&&req.method==='POST'){
          if(!match||!['playing','finished'].includes(match.status)||now()<match.startsAt)fail('Partida ainda não iniciada.',409);
          const p=performance(data.performance);
          if(!match.results[s.token]){
            s.progress=p;
            if(action==='finish'){match.results[s.token]=p;if(Object.keys(match.results).length===2){match.status='finished';match.endedAt=now();}}
          }
          output=snapshot(s);
        }else fail('Rota não encontrada.',404);
      }
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify({...output,serverNow:now()}));
    }catch(error){if(!res.headersSent){res.writeHead(error.status||500,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify({error:error.status?error.message:'Erro interno do servidor.'}));}else res.destroy();}
  });
  server.on('close',()=>clearInterval(timer));return server;
}
function serveStatic(req,res,url){
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400);return res.end();}
  if(pathname.split(/[\\/]/).some(part=>part.startsWith('.'))||/^\/(?:server|tests)\//.test(pathname)){res.writeHead(403);return res.end();}
  const library=pathname.startsWith('/piu-songs/'),base=library?path.resolve(root,'../piu-songs'):root;
  const relative=library?pathname.slice('/piu-songs/'.length):pathname.slice(1);
  const target=path.resolve(base,relative||'index.html');
  if(!target.startsWith(base+path.sep)){res.writeHead(403);return res.end();}
  let stat;try{if(!fs.realpathSync(target).startsWith(fs.realpathSync(base)+path.sep))throw new Error();stat=fs.statSync(target);if(!stat.isFile())throw new Error();}catch{res.writeHead(404);return res.end();}
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf'};
  res.setHeader('Content-Type',mime[path.extname(target).toLowerCase()]||'application/octet-stream');res.setHeader('Accept-Ranges','bytes');
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);let start=0,end=stat.size-1,status=200;
  if(range){start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),end):end;if(start>end||start>=stat.size){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end();}status=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${stat.size}`);}
  res.setHeader('Content-Length',stat.size?end-start+1:0);res.writeHead(status);
  if(req.method==='HEAD'||!stat.size)return res.end();const stream=fs.createReadStream(target,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res);
}
if(require.main===module){
  const port=Number(process.env.PIU_ONLINE_PORT||8766),host=process.env.PIU_ONLINE_HOST||'127.0.0.1';
  const allowedOrigins=(process.env.PIU_ONLINE_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
  createService({allowedOrigins}).listen(port,host,()=>console.log(`PIUWeb Online Matching: http://${host}:${port}/`));
}
module.exports={createService,serveStatic};

const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createService}=require('../server/online-matching.cjs');
async function fixture(t){
  let time=100000;const server=createService({now:()=>time});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port;
  async function call(action,body,token,extra={}){
    const response=await fetch(origin+'/api/online/'+action,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:response.status,...await response.json()};
  }
  const session=async name=>(await call('session',{name})).token;
  const offer={key:'library|test|0|pump-single|10',songKey:'test',chart:0,type:'pump-single',meter:10};
  async function pair(confirm=true){const a=await session('Ana'),b=await session('Beto');await call('queue',{band:'single:10',offers:[offer]},a);await call('queue',{band:'single:10',offers:[offer]},b);if(confirm){await call('confirm',{},a);await call('confirm',{},b);}return [a,b];}
  return {call,session,offer,pair,advance:ms=>time+=ms,origin};
}
const perfect={p:100,gr:0,go:0,b:0,m:0,maxCombo:100};
test('a found opponent needs both confirmations and the chart remains hidden until then',async t=>{
  const f=await fixture(t),[a,b]=await f.pair(false);
  const found=await f.call('state',undefined,a);
  assert.equal(found.status,'matched');assert.equal(found.choice,undefined);
  assert.equal((await f.call('ready',{fingerprint:'a-b-10'},a)).status,409);
  const accepted=await f.call('confirm',{},a);assert.equal(accepted.status,'matched');assert.equal(accepted.choice,undefined);
  assert.equal((await f.call('state',undefined,b)).opponent.confirmed,true);
  assert.equal((await f.call('confirm',{},b)).status,'preparing');
  assert.ok((await f.call('state',undefined,a)).choice);
});
test('the transmitted current combo can reset independently of maximum combo',async t=>{
  const f=await fixture(t),[a,b]=await f.pair();
  await f.call('ready',{fingerprint:'a-b-10'},a);await f.call('ready',{fingerprint:'a-b-10'},b);f.advance(5001);
  await f.call('progress',{performance:{...perfect,currentCombo:9}},a);
  assert.equal((await f.call('state',undefined,b)).opponent.progress.currentCombo,9);
  await f.call('progress',{performance:{...perfect,currentCombo:0,broken:true}},a);
  const state=await f.call('state',undefined,b);
  assert.equal(state.opponent.progress.currentCombo,0);assert.equal(state.opponent.progress.maxCombo,100);assert.equal(state.opponent.progress.broken,true);
});
test('a finished player can return to selection while the rival finishes without forfeiting',async t=>{
  const f=await fixture(t),[a,b]=await f.pair();
  await f.call('ready',{fingerprint:'a-b-10'},a);await f.call('ready',{fingerprint:'a-b-10'},b);f.advance(5001);
  await f.call('finish',{performance:perfect},a);
  assert.equal((await f.call('leave',{},a)).status,'playing');
  f.advance(20000);await f.call('state',undefined,b);f.advance(11000);
  const final=await f.call('finish',{performance:{...perfect,p:99,m:1,maxCombo:99}},b);
  assert.equal(final.status,'finished');assert.equal(final.outcome,'loss');assert.equal(final.opponent.result.score,1000000);
});
test('two real sessions share a chart, wait for both ready and compare final scores',async t=>{
  const f=await fixture(t),[a,b]=await f.pair();
  const first=await f.call('state',undefined,a),second=await f.call('state',undefined,b);
  assert.equal(first.matchId,second.matchId);assert.equal(first.status,'preparing');assert.equal(first.opponent.name,'Beto');
  assert.deepEqual(first.choice,second.choice);assert.ok(!JSON.stringify(first).includes(b));
  assert.equal((await f.call('finish',{performance:perfect},a)).status,409);
  assert.equal((await f.call('ready',{fingerprint:'a-b-10'},a)).status,'preparing');
  const ready=await f.call('ready',{fingerprint:'a-b-10'},b);assert.equal(ready.status,'playing');assert.equal(ready.startsAt,105000);
  assert.equal((await f.call('ready',{fingerprint:'a-b-10'},b)).startsAt,105000);
  f.advance(5001);
  await f.call('progress',{performance:perfect},a);
  assert.equal((await f.call('state',undefined,b)).opponent.progress.score,1000000);
  assert.equal((await f.call('finish',{performance:perfect},a)).status,'playing');
  const end=await f.call('finish',{performance:{...perfect,p:99,m:1,maxCombo:99}},b);
  assert.equal(end.status,'finished');assert.equal(end.outcome,'loss');assert.equal((await f.call('state',undefined,a)).outcome,'win');
  assert.equal((await f.call('finish',{performance:perfect},b)).outcome,'loss','final submission is immutable');
});
test('different bands or catalogues do not pair and cancelled queue cannot be matched',async t=>{
  const f=await fixture(t),a=await f.session('A'),b=await f.session('B');
  await f.call('queue',{band:'single:10',offers:[f.offer]},a);
  const other={...f.offer,key:'another-library'};
  assert.equal((await f.call('queue',{band:'single:10',offers:[other]},b)).status,'queued');
  await f.call('leave',{},a);
  assert.equal((await f.call('queue',{band:'single:10',offers:[f.offer]},b)).status,'queued');
  const d={...f.offer,key:'double',type:'pump-double',meter:13};
  assert.equal((await f.call('queue',{band:'double:13',offers:[d]},a)).status,'queued');
});
test('mismatching loaded files cancel a match before playback',async t=>{
  const f=await fixture(t),[a,b]=await f.pair();await f.call('ready',{fingerprint:'a-b-10'},a);
  assert.equal((await f.call('ready',{fingerprint:'a-c-10'},b)).status,409);
  assert.equal((await f.call('state',undefined,a)).status,'cancelled');
});
test('leaving or losing heartbeat cancels the match and identifies the opponent',async t=>{
  const f=await fixture(t),[a,b]=await f.pair();await f.call('leave',{},b);
  assert.equal((await f.call('state',undefined,a)).outcome,'opponent-left');
  const [c,d]=await f.pair();f.advance(20000);await f.call('state',undefined,c);f.advance(11000);
  assert.equal((await f.call('state',undefined,c)).outcome,'opponent-left');
  assert.equal((await f.call('state',undefined,d)).status,'cancelled');
});
test('authentication, band constraints, CORS and final judgments are validated',async t=>{
  const f=await fixture(t),a=await f.session('A');
  assert.equal((await f.call('state')).status,401);
  assert.equal((await f.call('queue',{band:'single:10',offers:[{...f.offer,meter:12}]},a)).status,400);
  assert.equal((await f.call('queue',{band:'__proto__:10',offers:[f.offer]},a)).status,400);
  assert.equal((await f.call('health',undefined,null,{Origin:'https://untrusted.example'})).status,403);
  const [b,c]=await f.pair();await f.call('ready',{fingerprint:'a-b-10'},b);await f.call('ready',{fingerprint:'a-b-10'},c);f.advance(5001);
  assert.equal((await f.call('finish',{performance:{...perfect,p:-1}},b)).status,400);
  assert.equal((await f.call('finish',{performance:{...perfect,maxCombo:101}},b)).status,400);
  assert.equal((await fetch(f.origin+'/.git/config')).status,403);
});
test('the standalone server delivers the game and supports media range requests',async t=>{
  const f=await fixture(t),page=await fetch(f.origin+'/');
  assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);
  assert.match(await page.text(),/online-matching\.js/);
  const partial=await fetch(f.origin+'/favicon.png',{headers:{Range:'bytes=0-9'}});
  assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,10);
  assert.match(partial.headers.get('content-range'),/^bytes 0-9\//);
});

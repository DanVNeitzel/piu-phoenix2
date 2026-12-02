'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createSignalingService}=require('../server/online-signaling.cjs');
const offer={key:'library|song|0|pump-single|10',songKey:'song',chart:0,type:'pump-single',meter:10};
async function fixture(t,options={}){
  let time=1000000;
  const server=createSignalingService({now:()=>time,allowedOrigins:['https://player.example'],...options});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
  const origin='http://127.0.0.1:'+server.address().port;
  async function call(action,data,token,headers={}){
    const response=await fetch(origin+'/api/signaling/'+action,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{}),...headers},body:data===undefined?undefined:JSON.stringify(data)});
    return {status:response.status,headers:response.headers,...await response.json()};
  }
  const join=(name,offers=[offer],band='single:10')=>call('session',{name,offers,band});
  return {server,origin,call,join,advance:ms=>time+=ms};
}
test('queue pairs only identical chart metadata in the same selected band',async t=>{
  const f=await fixture(t),a=await f.join('Ana');assert.equal(a.status,'queued');
  const altered=await f.join('Different',[{...offer,songKey:'another-song'}]);assert.equal(altered.status,'queued');
  const b=await f.join('Beto');assert.equal(b.status,'paired');assert.equal(b.role,'guest');
  const first=await f.call('state',undefined,a.token);assert.equal(first.role,'host');assert.equal(first.pairId,b.pairId);
  assert.equal(first.code,null);assert.equal(first.token,undefined);assert.equal(first.choice,undefined);
  assert.ok(!JSON.stringify(first).includes(b.token));
  const double=await f.join('Double',[{...offer,key:'double',type:'pump-double',meter:13}],'double:13');assert.equal(double.status,'queued');
});
test('only paired players can exchange the correctly directed SDP once',async t=>{
  const f=await fixture(t),a=await f.join('Ana'),b=await f.join('Beto'),outsider=await f.join('Other');
  const pairId=b.pairId;
  assert.equal((await f.call('signal',{pairId,kind:'offer',code:'PIU1.offer'},outsider.token)).status,409);
  assert.equal((await f.call('signal',{pairId,kind:'offer',code:'PIU1.offer'},b.token)).status,400);
  assert.equal((await f.call('signal',{pairId,kind:'answer',code:'PIU1.answer'},b.token)).status,409);
  assert.equal((await f.call('signal',{pairId,kind:'offer',code:'PIU1.offer'},a.token)).ok,true);
  assert.equal((await f.call('state',undefined,b.token)).code,'PIU1.offer');
  assert.equal((await f.call('state',undefined,a.token)).code,null);
  assert.equal((await f.call('signal',{pairId,kind:'offer',code:'PIU1.changed'},a.token)).status,409);
  assert.equal((await f.call('signal',{pairId,kind:'answer',code:'PIU1.answer'},b.token)).ok,true);
  assert.equal((await f.call('state',undefined,a.token)).code,'PIU1.answer');
  assert.equal((await f.call('connected',{pairId},a.token)).ok,true);
  assert.equal((await f.call('connected',{pairId},b.token)).ok,true);
  assert.equal((await f.call('state',undefined,a.token)).status,401);
  assert.equal((await f.call('state',undefined,b.token)).status,401);
  assert.equal((await f.join('Next')).status,'paired'); // pairs with the waiting outsider
});
test('cancellation and abandoned searches cannot leave ghost matches',async t=>{
  const f=await fixture(t),a=await f.join('Ana');
  await f.call('leave',{},a.token);assert.equal((await f.join('Beto')).status,'queued');
  f.advance(30001);const c=await f.join('Cris');assert.equal(c.status,'queued');
  const d=await f.join('Dani');assert.equal(d.status,'paired');
  await f.call('leave',{},c.token);const state=await f.call('state',undefined,d.token);assert.equal(state.status,'cancelled');
  assert.equal(state.code,undefined);assert.equal((await f.join('Emi')).status,'queued');
});
test('confirmation timeout clears signaling even while both clients keep polling',async t=>{
  const f=await fixture(t),a=await f.join('Ana'),b=await f.join('Beto');
  for(let i=0;i<5;i++){f.advance(25000);await f.call('state',undefined,a.token);await f.call('state',undefined,b.token);}
  assert.equal((await f.call('state',undefined,a.token)).status,'cancelled');
});
test('public service enforces CORS, session tokens, input bounds and has no gameplay API',async t=>{
  const f=await fixture(t,{maxSessions:1});
  const rejected=await f.call('session',{name:'Ana',band:'single:10',offers:[offer]},null,{Origin:'https://evil.example'});assert.equal(rejected.status,403);assert.equal(rejected.headers.get('Access-Control-Allow-Origin'),null);
  const preflight=await fetch(f.origin+'/api/signaling/session',{method:'OPTIONS',headers:{Origin:'https://player.example'}});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),'https://player.example');
  assert.equal((await f.call('state')).status,401);
  assert.equal((await f.join('Bad',[{...offer,meter:12}])).status,400);
  const a=await f.call('session',{name:'Ana',band:'single:10',offers:[offer]},null,{Origin:'https://player.example'});assert.equal(a.headers.get('Access-Control-Allow-Origin'),'https://player.example');
  assert.equal((await f.join('Beto')).status,503);
  assert.equal((await f.call('progress',{performance:{}},a.token)).status,404);
  assert.equal((await fetch(f.origin+'/server/online-signaling.cjs')).status,404);
});
test('local launcher serves the static game while production can keep it on Pages',async t=>{
  const f=await fixture(t,{serveFiles:true});
  assert.equal((await fetch(f.origin+'/health')).status,200);
  const page=await fetch(f.origin+'/index.html');assert.equal(page.status,200);assert.ok((await page.text()).includes('assets/js/online-signaling.js'));
  assert.equal((await fetch(f.origin+'/assets/js/online-config.js')).status,200);
  assert.equal((await fetch(f.origin+'/server/online-signaling.cjs')).status,403);
});
test('configuration enables the local launcher and preserves configured public endpoints',()=>{
  const script=fs.readFileSync(require.resolve('../assets/js/online-config.js'),'utf8');
  for(const [location,configured,wanted]of [
    [{hostname:'127.0.0.1',port:'8766',origin:'http://127.0.0.1:8766'},undefined,'http://127.0.0.1:8766'],
    [{hostname:'player.github.io',port:'',origin:'https://player.github.io'},undefined,'https://piu-phoenix2.onrender.com'],
    [{hostname:'player.github.io',port:'',origin:'https://player.github.io'},'https://matching.example','https://matching.example']
  ]){
    const context={location,PIU_ONLINE_SIGNALING_URL:configured};vm.runInNewContext(script,context);assert.equal(context.PIU_ONLINE_SIGNALING_URL,wanted);
  }
});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createHmac}=require('node:crypto');
const {createIceProvider}=require('../server/turn-config.cjs');
const {createSignalingService}=require('../server/online-signaling.cjs');
const secret='test-only-secret-with-at-least-32-characters';
function client(extra={}){
  const root={URL,AbortController,setTimeout,clearTimeout,location:{href:'https://game.example/index.html',protocol:'https:'},...extra};
  vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/online-ice.js'),'utf8'),root);
  return root;
}
test('temporary coturn credentials have a bounded lifetime and never expose the shared secret',()=>{
  let time=1000000;const provider=createIceProvider({urls:['turn:relay.example:3478?transport=udp','turns:relay.example:443?transport=tcp'],secret,ttl:3600,now:()=>time});
  const a=provider(),b=provider(),turn=a.iceServers[1];
  assert.equal(a.expiresAt,4600000);assert.equal(turn.username.split(':')[0],'4600');
  assert.equal(turn.credential,createHmac('sha1',secret).update(turn.username).digest('base64'));
  assert.notEqual(turn.username,b.iceServers[1].username);assert.ok(!JSON.stringify(a).includes(secret));
  time+=1000;assert.equal(provider().expiresAt,4601000);
  assert.equal(createIceProvider()().turnConfigured,false);
  for(const options of [{urls:['https://wrong.example'],secret},{urls:['turn:relay.example']},{secret},{urls:['turn:relay.example'],secret,ttl:1}])assert.throws(()=>createIceProvider(options));
});
test('credential endpoint honors CORS, no-store and an independent issuance limit',async t=>{
  const server=createSignalingService({allowedOrigins:['https://game.example'],turn:{urls:['turn:relay.example:3478'],secret}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
  const url='http://127.0.0.1:'+server.address().port+'/api/signaling/ice';
  const forbidden=await fetch(url,{headers:{Origin:'https://wrong.example'}});assert.equal(forbidden.status,403);
  const response=await fetch(url,{headers:{Origin:'https://game.example'}}),data=await response.json();
  assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://game.example');
  assert.equal(data.turnConfigured,true);assert.ok(!JSON.stringify(data).includes(secret));
  for(let i=1;i<30;i++)assert.equal((await fetch(url)).status,200);
  assert.equal((await fetch(url)).status,429);
});
test('explicit ICE override bypasses credential service, supports TLS/TCP and validates relay policy',async()=>{
  const r=client({PIU_WEBRTC_ICE_SERVERS:[{urls:'turns:relay.example:443?transport=tcp',username:'temp',credential:'password'}],PIU_WEBRTC_ICE_TRANSPORT_POLICY:'relay',fetch(){throw new Error('Unexpected download');}});
  const value=await r.PiuIce.resolve();assert.equal(value.turnConfigured,true);assert.equal(value.config.iceTransportPolicy,'relay');
  r.PIU_WEBRTC_ICE_SERVERS=[];await assert.rejects(()=>r.PiuIce.resolve(),/rota alternativa/);
  r.PIU_WEBRTC_ICE_TRANSPORT_POLICY='all';assert.equal((await r.PiuIce.resolve()).config.iceServers.length,0);
  r.PIU_WEBRTC_ICE_SERVERS=[{urls:'turn:relay.example'}];assert.throws(()=>r.PiuIce.base(),/incompleta/);
});
test('credentials are fetched only on demand, without cookies, caching or permanent browser storage',async()=>{
  const calls=[],r=client({PIU_ONLINE_SIGNALING_URL:'https://signal.example',fetch:async(url,options)=>{
    calls.push({url,options});return {ok:true,json:async()=>createIceProvider({urls:['turn:relay.example'],secret})()};
  }});
  assert.equal(calls.length,0);const value=await r.PiuIce.resolve();assert.equal(value.turnConfigured,true);
  assert.equal(calls[0].url,'https://signal.example/api/signaling/ice');assert.equal(calls[0].options.credentials,'omit');assert.equal(calls[0].options.cache,'no-store');
  await r.PiuIce.resolve();assert.equal(calls.length,2);
});
test('unavailable, malformed or expired credentials preserve direct connections without claiming TURN exists',async()=>{
  for(const response of [{ok:false},{ok:true,json:async()=>({iceServers:[{urls:'turn:relay.example',username:'old',credential:'expired'}],expiresAt:1})},
    {ok:true,json:async()=>({iceServers:[{urls:'https://wrong.example'}]})}]){
    const r=client({PIU_ONLINE_SIGNALING_URL:'https://signal.example',fetch:async()=>response});
    const result=await r.PiuIce.resolve();assert.equal(result.source,'unavailable');assert.equal(result.turnConfigured,false);
    assert.match(r.PiuIce.failure(result),/obter a rota alternativa/);
  }
  const r=client({PIU_WEBRTC_ICE_CONFIG_URL:'http://insecure.example/ice'});await assert.rejects(()=>r.PiuIce.resolve(),/inválida/);
});
test('failure messages distinguish authorization, missing relay and an available relay that could not connect',()=>{
  const {PiuIce:i}=client(),info={turnConfigured:true};
  assert.match(i.failure(info,[{server:'turn',code:401}]),/autorizar/);
  assert.match(i.failure(info,[{server:'turn',code:701}]),/alcançar/);
  assert.match(i.failure(info,[{server:'turn',code:401}],new Set(['relay'])),/mesmo pela rota alternativa/);
  assert.match(i.failure({turnConfigured:false}),/não oferece/);
});

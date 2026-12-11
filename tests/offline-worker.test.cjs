const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const version=require('../changelog.json').version;
const base='https://game.test/';
const prefix='piu-offline:%2F:';
function worker({online=false,songs=0}={}){
  const events={},stats={scans:0,active:0,peak:0,network:0};
  const shell=new Map([[base+'index.html','home'],[base+'assets/effect.png','effect']]);
  const names=Array.from({length:songs},(_,i)=>prefix+'song:'+i);
  const caches={
    async keys(){stats.scans++;return [prefix+'shell:'+version,...names];},
    async has(name){return name===prefix+'shell:'+version;},
    async open(name){return {async match(request){
      const url=typeof request==='string'?request:request.url;
      if(name.includes(':shell:'))return shell.has(url)?new Response(shell.get(url)):undefined;
      if(url===base+'__offline__/record'){
        stats.active++;stats.peak=Math.max(stats.peak,stats.active);
        await new Promise(resolve=>setTimeout(resolve,2));stats.active--;
        return Response.json({files:[{url:base+'song'+name.split(':').at(-1)+'.wav'}]});
      }
      if(url.startsWith(base+'song'))return new Response('audio');
    }};}
  };
  const context=vm.createContext({self:{registration:{scope:base},navigator:{onLine:online},
    addEventListener:(name,handler)=>events[name]=handler},caches,URL,Request,Response,Headers,
    AbortController,setTimeout,clearTimeout,fetch:async()=>{stats.network++;throw Error('No network');}});
  vm.runInContext(readFileSync(require.resolve('../sw.js'),'utf8'),context);
  async function request(path,options={}){
    let response;
    events.fetch({request:options.navigation?{url:base+path,method:'GET',mode:'navigate',cache:'default',headers:new Headers()}:new Request(base+path,options),respondWith:value=>response=value});
    return response;
  }
  return {request,stats};
}
test('offline shell, effects and range audio avoid song indexing and network even on reload',async()=>{
  const {request,stats}=worker({songs:1000});
  assert.equal(await (await request('index.html',{navigation:true})).text(),'home');
  assert.equal(await (await request('assets/effect.png',{cache:'reload'})).text(),'effect');
  const range=await request('assets/effect.png',{headers:{Range:'bytes=1-3'}});
  assert.equal(range.status,206);assert.equal(await range.text(),'ffe');
  assert.equal(stats.scans,0);assert.equal(stats.network,0);
});
test('cold media index reads in bounded parallel and is reused for later songs',async()=>{
  const {request,stats}=worker({songs:50});
  const responses=await Promise.all([request('song0.wav'),request('song49.wav')]);
  for(const response of responses)assert.equal(await response.text(),'audio');
  assert.equal(stats.scans,1);assert.ok(stats.peak>1);assert.ok(stats.peak<=12);
  assert.equal(await (await request('song20.wav')).text(),'audio');
  assert.equal(stats.scans,1);assert.equal(stats.network,0);
});
test('online navigation keeps network-first behavior and cached fallback',async()=>{
  const {request,stats}=worker({online:true,songs:50});
  assert.equal(await (await request('index.html',{navigation:true})).text(),'home');
  assert.equal(stats.network,1);assert.equal(stats.scans,0);
});
test('offline cache misses, probes and API calls return immediately without network',async()=>{
  const {request,stats}=worker();
  for(const [path,options] of [
    ['assets/missing.webp',{}],['missing/songs.json',{}],
    ['changelog.json?version-check=1',{}],['changelog.json?network-check=1',{}],
    ['api/signaling/state',{}],['api/signaling/leave',{method:'POST',body:'{}'}]
  ])assert.equal((await request(path,options)).status,503,path);
  assert.equal(stats.network,0);
});

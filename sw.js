/* Explicit offline downloads. Never cache signaling, credentials or player data. */
'use strict';
const VERSION='0.8.252';
const BASE=new URL(self.registration.scope),PREFIX='piu-offline:'+encodeURIComponent(BASE.pathname)+':';
const SHELL=PREFIX+'shell:'+VERSION,RECORD=new URL('__offline__/record',BASE).href;
let shellController=null;
const url=value=>new URL(value,BASE).href;
if(typeof importScripts==='function')importScripts(url('assets/js/offline-index.js?v='+VERSION));
function assetKey(value){const address=new URL(value,BASE);address.searchParams.delete('v');return address.href;}
async function reusableShellFiles(){
  const files=new Map();
  for(const name of (await caches.keys()).filter(name=>name.startsWith(PREFIX+'shell:')&&name!==SHELL).reverse()){
    try{
      const cache=await caches.open(name),response=await cache.match(url('offline-manifest.json'));
      if(!response)continue;
      for(const file of (await response.json()).shell||[]){
        if(/^[a-f0-9]{64}$/.test(file.hash||'')){
          const key=assetKey(file.url)+'\n'+file.hash;
          if(!files.has(key))files.set(key,{cache,address:url(file.url)});
        }
      }
    }catch(_){}
  }
  return files;
}
async function notify(value){for(const client of await self.clients.matchAll({includeUncontrolled:true}))client.postMessage(value);}
self.addEventListener('install',event=>event.waitUntil(prepareShell()));
async function prepareShell(){
  const cancellation=new AbortController();shellController=cancellation;
  // A failed release must not replace a working offline interface.
  try{
    const response=await fetch(url('offline-manifest.json?v='+VERSION),{cache:'no-store',signal:cancellation.signal});
    if(!response.ok)throw new Error('Manifesto indisponível');
    const manifest=await response.json();if(manifest.version!==VERSION)throw new Error('Versões incompatíveis');
    const cache=await caches.open(SHELL),queue=[...manifest.shell],reusable=await reusableShellFiles();let done=0,reused=0;
    const results=await Promise.allSettled(Array.from({length:6},async()=>{
      while(queue.length){
        cancellation.signal.throwIfAborted();
        const item=queue.shift(),address=url(item.url),controller=new AbortController();
        const abort=()=>controller.abort();cancellation.signal.addEventListener('abort',abort,{once:true});
        const timeout=setTimeout(()=>controller.abort(),45000);
        try{
          const old=reusable.get(assetKey(item.url)+'\n'+item.hash);
          let file=old?await old.cache.match(old.address):null;
          if(file)reused++;else file=await fetch(address,{cache:'reload',signal:controller.signal});
          if(!file.ok||file.status!==200)throw new Error('Arquivo indisponível: '+item.url);
          await cache.put(address,file);
        }finally{clearTimeout(timeout);cancellation.signal.removeEventListener('abort',abort);}
        await notify({type:'piu:offline-progress',version:VERSION,done:++done,total:manifest.shell.length,reused});
      }
    }));
    const failed=results.find(result=>result.status==='rejected');if(failed)throw failed.reason;
    cancellation.signal.throwIfAborted();
    await cache.put(url('offline-manifest.json'),new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/json'}}));
  }catch(error){await caches.delete(SHELL);await notify({type:'piu:offline-error',message:error.message});throw error;}
  finally{if(shellController===cancellation)shellController=null;}
}
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(name=>name.startsWith(PREFIX+'shell:')&&name!==SHELL).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  // Keep the previous interface for tabs open during an explicit update.
  await Promise.all(old.slice(0,-1).map(name=>caches.delete(name)));
  await self.clients.claim();
})()));
// Activation is requested only by the existing explicit update/restart action.
let mediaIndex=null;
self.addEventListener('message',event=>{
  if(event.data?.type==='piu:cancel-shell')shellController?.abort();
  if(event.data?.type==='piu:prepare-shell')event.waitUntil(prepareShell().then(()=>event.ports[0]?.postMessage({ok:true}),error=>event.ports[0]?.postMessage({error:error.message})));
  if(event.data?.type==='piu:activate-offline-update')self.skipWaiting();
  if(event.data?.type==='piu:downloads-changed'){
    const added=event.data.added;
    let updated=Promise.resolve();
    if(added?.cacheName?.startsWith(PREFIX+'song:')&&Array.isArray(added.files)){
      if(mediaIndex)updated=mediaIndex.then(index=>{for(const file of added.files)index.set(file.url,added.cacheName);});
    }else if(!event.data.refreshOnly)mediaIndex=null;
    event.waitUntil((async()=>{
      await updated;
      if(event.data.silent)return;
      for(const client of await self.clients.matchAll()){
        if(client.id!==event.source?.id)client.postMessage({type:'piu:refresh-downloads'});
      }
    })());
  }
});
async function downloaded(request){
  if(!mediaIndex)mediaIndex=(async()=>{
    const index=new Map();
    const names=(await caches.keys()).filter(name=>name.startsWith(PREFIX+'song:')||name.startsWith(PREFIX+'skin:'));
    const existing=new Set(names),known=new Set();
    for(const row of await self.PiuOfflineIndex?.list(PREFIX)||[]){
      if(!existing.has(row.cacheName)||!Array.isArray(row.files))continue;
      for(const file of row.files)index.set(file.url,row.cacheName);
      known.add(row.cacheName);
    }
    const queue=names.filter(name=>!known.has(name));
    await Promise.all(Array.from({length:Math.min(12,queue.length)},async()=>{
      while(queue.length){
        const name=queue.shift(),record=await (await caches.open(name)).match(RECORD);
        if(!record)continue;
        try{
          const data=await record.json();
          for(const file of data.files||[])index.set(file.url,name);
          await self.PiuOfflineIndex?.put({...data,cacheName:name,kind:name.startsWith(PREFIX+'skin:')?'skin':'song'});
        }catch(_){}
      }
    }));
    return index;
  })();
  const address=new URL(request.url);address.search='';
  const index=await mediaIndex,name=index.get(request.url)||index.get(address.href);
  if(name){
    const cache=await caches.open(name),response=await cache.match(request,{ignoreSearch:true,ignoreVary:true});
    if(response)return response;
    // Partial eviction must never remain indexed as a complete download.
    await cache.delete(RECORD);await self.PiuOfflineIndex?.remove(name);
    for(const [file,owner]of index)if(owner===name)index.delete(file);
    for(const client of await self.clients.matchAll())client.postMessage({type:'piu:refresh-downloads'});
  }
}
async function rangeResponse(request,response){
  const range=request.headers.get('range');if(!range)return response;
  const body=await response.arrayBuffer(),length=body.byteLength,match=range.match(/^bytes=(\d*)-(\d*)$/);
  let start,end;
  if(match&&(match[1]||match[2])){
    if(!match[1]){start=Math.max(0,length-Number(match[2]));end=length-1;}
    else{start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),length-1):length-1;}
  }
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=length){return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});}
  const headers=new Headers(response.headers);headers.delete('Content-Encoding');headers.set('Accept-Ranges','bytes');
  headers.set('Content-Range',`bytes ${start}-${end}/${length}`);headers.set('Content-Length',String(end-start+1));
  return new Response(body.slice(start,end+1),{status:206,statusText:'Partial Content',headers});
}
async function libraryFallback(request){
  for(const name of await caches.keys()){
    if(!name.startsWith(PREFIX+'library:'))continue;
    const response=await (await caches.open(name)).match(request,{ignoreSearch:true,ignoreVary:true});
    if(response){const headers=new Headers(response.headers);headers.set('X-Piu-Offline','true');return new Response(await response.arrayBuffer(),{headers});}
  }
}
async function networkResponse(request,bounded){
  if(!bounded)return fetch(request);
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
  try{return await fetch(request,{signal:controller.signal});}finally{clearTimeout(timeout);}
}
self.addEventListener('fetch',event=>{
  const request=event.request,address=new URL(request.url);
  if(!/^https?:$/.test(address.protocol))return;
  const offline=self.navigator.onLine===false;
  const networkOnly=request.method!=='GET'||address.searchParams.has('network-check')||address.searchParams.has('version-check')||address.pathname.includes('/api/');
  if(networkOnly){
    if(offline)event.respondWith(Promise.resolve(new Response('Offline',{status:503})));
    return;
  }
  const local=address.origin===BASE.origin&&address.pathname.startsWith(BASE.pathname);
  const catalogue=/\/songs\.json$/.test(address.pathname);
  event.respondWith((async()=>{
    let shellName=SHELL;
    const requestedVersion=/\.(js|css)$/.test(address.pathname)?address.searchParams.get('v'):null;
    if(requestedVersion&&/^\d+\.\d+\.\d+$/.test(requestedVersion)&&await caches.has(PREFIX+'shell:'+requestedVersion))shellName=PREFIX+'shell:'+requestedVersion;
    const cache=await caches.open(shellName);
    const navigation=request.mode==='navigate';
    const page=navigation&&local?(address.pathname===BASE.pathname?url('index.html'):
      ['index.html','localStage.html','performance-test.html'].find(name=>address.pathname===new URL(name,BASE).pathname)):null;
    const pageURL=page?url(page):null;
    const cached=local?await cache.match(pageURL||request,{ignoreSearch:!navigation,ignoreVary:true}):null;
    const differentBuild=requestedVersion&&shellName!==PREFIX+'shell:'+requestedVersion;
    // Interface assets must never wait for indexing hundreds of song caches.
    if(cached&&!differentBuild&&offline)return rangeResponse(request,cached);
    // Network-first navigation keeps update checks and fresh releases visible.
    if(cached&&!navigation&&!differentBuild&&!['reload','no-cache','no-store'].includes(request.cache))return rangeResponse(request,cached);
    if(catalogue&&offline){const fallback=await libraryFallback(request);if(fallback)return fallback;}
    // Downloaded music is immutable until the user removes and downloads it again.
    // Shell misses alone need the media index; shared UI effects load independently.
    if(!cached&&!catalogue){
      const media=await downloaded(new Request(request.url));
      if(media)return rangeResponse(request,media);
    }
    // A cache miss is final while disconnected: let image/audio callers use
    // their fallback immediately, without waking network/retry machinery.
    if(offline)return new Response('Arquivo não disponível offline',{status:503});
    try{
      const response=await networkResponse(request,navigation||catalogue);
      if(response.ok||(!navigation&&!catalogue))return response;
      if(catalogue){const fallback=await libraryFallback(request);if(fallback)return fallback;}
      return cached||response;
    }catch(error){
      if(catalogue){const fallback=await libraryFallback(request);if(fallback)return fallback;}
      if(cached&&!differentBuild)return rangeResponse(request,cached);
      throw error;
    }
  })());
});

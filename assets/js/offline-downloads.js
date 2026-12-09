/* Explicit, complete downloads in caches owned by this installation only. */
(function(root){
  'use strict';
  const base=new URL('../../',document.currentScript.src),prefix='piu-offline:'+encodeURIComponent(base.pathname)+':';
  const marker=new URL('__offline__/record',base).href;
  const supported=isSecureContext&&'serviceWorker' in navigator&&'caches' in root;
  let records=[],manifest=null,preparing=null,operation=null,ready=false,filtered=false,catalogue=null;
  const fallbackLibraries=new Set();
  const availableSkins=new Set(['PHOENIX2','FIESTA']);
  const absolute=value=>new URL(value,base).href;
  async function fetchComplete(address,options={}){
    const controller=new AbortController(),parent=options.signal;
    const abort=()=>controller.abort();parent?.addEventListener('abort',abort,{once:true});
    if(parent?.aborted)abort();
    const timeout=setTimeout(abort,45000);
    try{
      const response=await fetch(address,{...options,signal:controller.signal});
      if(!response.ok)return response;
      const blob=await response.blob(),headers=new Headers(response.headers);
      headers.delete('Content-Encoding');headers.set('Content-Length',String(blob.size));
      return new Response(blob,{status:response.status,headers});
    }catch(error){
      if(controller.signal.aborted&&!parent?.aborted)throw new Error('O download demorou demais. Verifique a conexão e tente novamente.');
      throw error;
    }finally{clearTimeout(timeout);parent?.removeEventListener('abort',abort);}
  }
  const emit=()=>root.dispatchEvent(new CustomEvent('piu:downloadschange'));
  const chartURL=(entry,library)=>{
    const file=entry?.children?.find(item=>/\.ssc$/i.test(item.name));
    return file?new URL(file.path.split('/').map(encodeURIComponent).join('/'),library).href:null;
  };
  function offline(){return navigator.onLine===false||fallbackLibraries.size>0;}
  function onlyDownloaded(){try{return offline()||localStorage.getItem('piu_offline_only')==='true';}catch(_){return offline();}}
  async function refresh(){
    if(!supported)return [];
    availableSkins.clear();availableSkins.add('PHOENIX2');availableSkins.add('FIESTA');
    for(const name of (await caches.keys()).filter(name=>name.startsWith(prefix+'skin:'))){
      const cache=await caches.open(name),response=await cache.match(marker);if(!response)continue;
      try{
        const record=await response.json(),keys=new Set((await cache.keys()).map(request=>request.url));
        if(record.files?.every(file=>keys.has(file.url)))availableSkins.add(record.skin);
      }catch(_){}
    }
    const entries=await Promise.all((await caches.keys()).filter(name=>name.startsWith(prefix+'song:')).map(async name=>{
      const cache=await caches.open(name),response=await cache.match(marker);
      if(!response)return null;
      try{
        const record=await response.json();
        if(!Array.isArray(record.files)||!record.chart||!record.library)return null;
        // Storage eviction or partial manual clearing must not leave a false badge.
        const addresses=new Set((await cache.keys()).map(request=>request.url));
        if(!record.files.every(file=>addresses.has(file.url)))return null;
        return {...record,cacheName:name};
      }catch(_){return null;}
    }));
    records=entries.filter(Boolean);emit();return records;
  }
  async function init(){
    await refresh();
    const names=supported?await caches.keys():[];
    ready=(await Promise.all(names.filter(name=>name.startsWith(prefix+'shell:')).map(async name=>!!await (await caches.open(name)).match(absolute('offline-manifest.json'))))).some(Boolean);emit();
  }
  const initialized=init().catch(()=>{});
  async function getManifest(force=false){
    if(manifest&&!force)return manifest;
    const response=await fetchComplete(absolute('offline-manifest.json'),{cache:'no-cache',signal:operation?.signal});
    if(!response.ok)throw new Error('Não foi possível consultar os arquivos offline. Tente novamente.');
    manifest=await response.json();return manifest;
  }
  function progress(text,done,total){
    root.dispatchEvent(new CustomEvent('piu:downloadprogress',{detail:{text,done,total}}));
  }
  navigator.serviceWorker?.addEventListener('message',event=>{
    if(event.data?.type==='piu:offline-progress')progress('Preparando o jogo para uso offline…',event.data.done,event.data.total);
  });
  async function prepare(){
    if(!supported)throw new Error('Downloads offline exigem HTTPS ou localhost e um navegador com suporte a armazenamento offline.');
    if(preparing)return preparing;
    preparing=(async()=>{
      const data=await getManifest(true);
      const existing=await (await caches.open(prefix+'shell:'+data.version)).match(absolute('offline-manifest.json'));
      const registration=await navigator.serviceWorker.register(absolute('sw.js?v='+data.version),{scope:base.pathname,updateViaCache:'none'});
      if(!existing){
        progress('Preparando o jogo para uso offline…',0,data.shell.length);
        const worker=registration.installing||registration.waiting;
        if(worker)await new Promise((resolve,reject)=>{
          const state=()=>{
            if(['installed','activated'].includes(worker.state)){worker.removeEventListener('statechange',state);resolve();}
            else if(worker.state==='redundant'){worker.removeEventListener('statechange',state);reject(new Error('Não foi possível preparar o jogo offline. Verifique a conexão e o espaço disponível.'));}
          };
          worker.addEventListener('statechange',state);state();
        });
        else if(registration.active)await new Promise((resolve,reject)=>{
          const channel=new MessageChannel(),timeout=setTimeout(()=>{channel.port1.close();reject(new Error('A preparação offline demorou demais. Tente novamente.'));},120000);
          channel.port1.onmessage=event=>{clearTimeout(timeout);channel.port1.close();event.data.ok?resolve():reject(new Error(event.data.error));};
          registration.active.postMessage({type:'piu:prepare-shell'},[channel.port2]);
        });
      }
      if(!await (await caches.open(prefix+'shell:'+data.version)).match(absolute('offline-manifest.json')))throw new Error('A preparação offline não foi concluída. Tente novamente.');
      // First installation takes control without reloading or interrupting playback.
      await navigator.serviceWorker.ready;
      ready=true;emit();
      return data;
    })().finally(()=>{preparing=null;});
    return preparing;
  }
  async function fetchCatalogue(address,options){
    const response=await fetch(address,options);
    const library=new URL('.',address).href;
    if(response.headers.get('X-Piu-Offline')==='true')fallbackLibraries.add(library);else fallbackLibraries.delete(library);
    return response;
  }
  async function filterCatalogue(json,library){
    await initialized;catalogue=json.children?.[0];filtered=onlyDownloaded();
    if(!filtered)return json;
    const available=new Set(records.filter(record=>record.library===library).map(record=>record.chart));
    const copy=JSON.parse(JSON.stringify(json));
    for(const stage of copy.children?.[0]?.children||[])stage.children=(stage.children||[]).filter(entry=>available.has(chartURL(entry,library)));
    return copy;
  }
  function has(entry,library){return records.some(record=>record.library===library&&record.chart===chartURL(entry,library));}
  async function notifyWorker(rescan=true){
    if(!supported)return;
    const registration=await navigator.serviceWorker.getRegistration(base.href);
    for(const worker of [registration?.active,registration?.waiting])worker?.postMessage({type:'piu:downloads-changed'});
    if(rescan)await refresh();else emit();
  }
  async function saveCatalogue(library,signal){
    const response=await fetchComplete(new URL('songs.json',library),{cache:'reload',signal});
    if(!response.ok)throw new Error('Não foi possível salvar o catálogo da biblioteca.');
    // Cache only a validated JSON catalogue, never an error page.
    const copy=response.clone(),data=await copy.json();
    if(!Array.isArray(data.children?.[0]?.children))throw new Error('Catálogo da biblioteca inválido.');
    const name=prefix+'library:'+encodeURIComponent(library);
    await (await caches.open(name)).put(new URL('songs.json',library),response);
  }
  async function ensureSkin(data,skin,signal){
    if(['PHOENIX2','FIESTA'].includes(skin))return null;
    const name=prefix+'skin:'+data.version+':'+skin,cache=await caches.open(name);
    if(await cache.match(marker))return name;
    try{
      const files=[];
      if(!data.skins[skin]?.length)throw new Error('Skin indisponível para download.');
      for(const item of data.skins[skin]){
        const address=absolute(item.url),response=await fetchComplete(address,{cache:'reload',signal});
        if(!response.ok)throw new Error('Não foi possível baixar a skin selecionada.');
        await cache.put(address,response);files.push({url:address,bytes:item.bytes});
      }
      signal.throwIfAborted();
      await cache.put(marker,new Response(JSON.stringify({skin,files}),{headers:{'Content-Type':'application/json'}}));
      availableSkins.add(skin);return name;
    }catch(error){await caches.delete(name);throw error;}
  }
  async function storeSong(entry,library,skin,skinCache,signal){
    const chart=chartURL(entry,library);if(!chart||has(entry,library))return;
    const name=prefix+'song:'+crypto.randomUUID(),cache=await caches.open(name),files=[];
    const urls=new Map(),omittedImages=[];
    function add(value,required=false){const target=new URL(value,library);if(!['https:','http:'].includes(target.protocol))throw new Error('Endereço de arquivo inválido.');urls.set(target.href,required||urls.get(target.href)||false);}
    const encoded=path=>path.split('/').map(encodeURIComponent).join('/');
    // Match the picker: it uses the first chart/audio and the published artwork.
    const audio=entry.children.find(file=>/\.(mp3|ogg|wav)$/i.test(file.name));
    if(audio)add(encoded(audio.path),true);
    const images=entry.children.filter(file=>/\.(png|jpe?g|webp|gif)$/i.test(file.name));
    images.forEach(file=>add(encoded(file.path)));
    function failure(address,response,cause,detail){
      const filename=decodeURIComponent(new URL(address).pathname.split('/').pop());
      const reason=detail||(response?(response.status===200?'resposta inválida':'HTTP '+response.status):'falha de conexão');
      const error=new Error('Não foi possível baixar "'+entry.name+'": '+filename+' ('+reason+'). Tente novamente.');
      error.cause=cause;return error;
    }
    async function fileResponse(address){
      for(let attempt=0;attempt<3;attempt++){
        if(attempt)await new Promise((resolve,reject)=>{
          const abort=()=>{clearTimeout(timer);reject(signal.reason);};
          const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},attempt*500);
          signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
        });
        signal.throwIfAborted();
        let response;
        try{
          response=await fetchComplete(address,{cache:'reload',signal,mode:'cors',credentials:'omit'});
        }catch(error){
          if(signal.aborted||error.name==='QuotaExceededError')throw error;
          if(attempt===2)throw failure(address,null,error);
          continue;
        }
        if(response.status===200&&!/text\/html/i.test(response.headers.get('Content-Type')||''))return response;
        const transient=response.status>=500||[408,429].includes(response.status);
        if(!transient||attempt===2)throw failure(address,response);
      }
    }
    try{
      // Read metadata first: MUSIC and BANNER can exist without catalogue entries.
      const response=await fileResponse(chart);
      const text=await response.text();if(!/#NOTES\s*:/i.test(text))throw new Error('O arquivo da música não contém um chart válido.');
      for(const key of ['MUSIC','BANNER','BACKGROUND']){
        const value=text.match(new RegExp('#'+key+'\\s*:\\s*([^;]+);','i'))?.[1]?.trim();
        if(!value)continue;
        if(key==='MUSIC'){
          if(!audio)add(new URL(encoded(value),new URL('.',chart)).href,true);
        }else if(/\.(png|jpe?g|webp|gif)$/i.test(value)){
          // Old SSC headers can still name PNGs replaced by WebP in the catalogue.
          const stem=name=>name.replace(/\.[^.]+$/,'').toLowerCase();
          const published=images.find(file=>stem(file.name)===stem(value.split(/[\\/]/).pop()));
          add(published?encoded(published.path):new URL(encoded(value),new URL('.',chart)).href);
        }
      }
      urls.delete(chart);
      if(![...urls.values()].some(Boolean))throw new Error('A música não possui áudio para download.');
      const chartResponse=new Response(text,{headers:{'Content-Type':'text/plain;charset=utf-8'}});
      await cache.put(chart,chartResponse);files.push({url:chart,bytes:new TextEncoder().encode(text).length});
      for(const [address,required] of urls){
        signal.throwIfAborted();
        let file,blob;
        try{
          file=await fileResponse(address);blob=await file.blob();
          if(!blob.size)throw failure(address,null,null,'arquivo vazio');
        }catch(error){
          if(required||signal.aborted||error.name==='QuotaExceededError')throw error;
          omittedImages.push(address);console.warn('Imagem opcional indisponível no download offline:',address,error);continue;
        }
        const headers=new Headers(file.headers);headers.delete('Content-Encoding');headers.set('Content-Length',String(blob.size));
        await cache.put(address,new Response(blob,{headers}));files.push({url:address,bytes:blob.size});
      }
      signal.throwIfAborted();
      const record={schema:1,title:entry.name,entry,library,chart,skin,skinCache,files,omittedImages,bytes:files.reduce((total,file)=>total+file.bytes,0),date:new Date().toISOString()};
      // The completion marker is written last. Failed downloads never get a badge.
      await cache.put(marker,new Response(JSON.stringify(record),{headers:{'Content-Type':'application/json'}}));
      records.push({...record,cacheName:name});
    }catch(error){await caches.delete(name);throw error;}
  }
  async function download(entries,library){
    if(operation)throw new Error('Já existe um download em andamento.');
    if(navigator.onLine===false)throw new Error('Conecte-se à internet para baixar músicas.');
    const controller=operation=new AbortController();emit();
    try{
      const data=await prepare();controller.signal.throwIfAborted();
      await refresh();
      const unique=new Map(entries.map(entry=>[chartURL(entry,library),entry]));unique.delete(null);
      const songs=[...unique.values()].filter(entry=>!has(entry,library));
      const space=await navigator.storage?.estimate?.();
      if(space?.quota&&space.quota-space.usage<5*1048576)throw Object.assign(new Error('Espaço insuficiente.'),{name:'QuotaExceededError'});
      await saveCatalogue(library,controller.signal);
      const skin=root.PiuGameSettings?.read().skin||'PHOENIX2';
      const skinCache=songs.length?await ensureSkin(data,skin,controller.signal):null;
      for(let index=0;index<songs.length;index++){
        progress('Baixando: '+songs[index].name,index,songs.length);
        await storeSong(songs[index],library,skin,skinCache,controller.signal);
        await notifyWorker(false);
        progress('Baixando músicas…',index+1,songs.length);
      }
      // Ask for persistence after the user explicitly requested downloads.
      try{await navigator.storage?.persist?.();}catch(_){}
      return songs.length;
    }catch(error){
      if(error.name==='QuotaExceededError')throw new Error('Espaço insuficiente. Remova downloads e tente novamente. As músicas concluídas foram mantidas.');
      if(controller.signal.aborted||error.name==='AbortError')throw new Error('Download cancelado. As músicas concluídas foram mantidas.');
      root.PiuNetwork?.reportFailure(error);throw error;
    }finally{operation=null;await notifyWorker();emit();}
  }
  async function remove(record){
    if(operation)throw new Error('Aguarde ou cancele o download antes de remover músicas.');
    if(!record.cacheName?.startsWith(prefix+'song:'))return;
    await caches.delete(record.cacheName);await notifyWorker();
    for(const name of (await caches.keys()).filter(name=>name.startsWith(prefix+'skin:'))){
      if(!records.some(item=>item.skinCache===name))await caches.delete(name);
    }
    await notifyWorker();
  }
  async function storage(){
    const estimate=await navigator.storage?.estimate?.();
    return {downloads:records.reduce((sum,item)=>sum+item.bytes,0),...estimate};
  }
  function resolveSkin(skin){return offline()&&!availableSkins.has(skin)?'PHOENIX2':skin;}
  async function activateUpdate(){
    const registration=await navigator.serviceWorker?.getRegistration(base.href);
    if(!registration?.waiting)return;
    await new Promise(resolve=>{
      const timeout=setTimeout(done,10000);
      function done(){clearTimeout(timeout);navigator.serviceWorker.removeEventListener('controllerchange',done);resolve();}
      navigator.serviceWorker.addEventListener('controllerchange',done);
      registration.waiting.postMessage({type:'piu:activate-offline-update'});
    });
  }
  root.PiuOffline={supported,initialized,prepare,download,remove,storage,has,chartURL,fetchCatalogue,filterCatalogue,resolveSkin,activateUpdate,getManifest,
    catalogue:()=>catalogue,
    list:()=>records.slice(),isReady:()=>ready,isBusy:()=>!!operation,isFiltered:()=>filtered,isOffline:offline,onlyDownloaded,
    cancel(){
      operation?.abort();
      if(preparing&&supported)void navigator.serviceWorker.getRegistration(base.href).then(registration=>{
        for(const worker of [registration?.installing,registration?.active])worker?.postMessage({type:'piu:cancel-shell'});
      });
    },setOnlyDownloaded(value){try{localStorage.setItem('piu_offline_only',String(value));}catch(_){}}};
  if(supported){
    root.addEventListener('online',()=>{fallbackLibraries.clear();emit();});
    navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='piu:refresh-downloads')void refresh();});
  }
})(globalThis);

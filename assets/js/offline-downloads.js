/* Explicit, complete downloads in caches owned by this installation only. */
(function(root){
  'use strict';
  const base=new URL('../../',document.currentScript.src),prefix='piu-offline:'+encodeURIComponent(base.pathname)+':';
  const loadedVersion=new URL(document.currentScript.src).searchParams.get('v');
  const marker=new URL('__offline__/record',base).href;
  const supported=isSecureContext&&'serviceWorker' in navigator&&'caches' in root;
  let records=[],manifest=null,preparing=null,preparationController=null,operation=null,removing=false,ready=false,readyVersion=loadedVersion,filtered=false,catalogue=null;
  let lastReport=null;
  const fallbackLibraries=new Set();
  const availableSkins=new Set(['PHOENIX2','FIESTA']);
  const availableSongs=new Set();
  let changeTimer=null,workerNotifyTimer=null,refreshTimer=null;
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
  function emit(immediate=false){
    if(operation&&!immediate){
      if(changeTimer===null)changeTimer=setTimeout(()=>{changeTimer=null;root.dispatchEvent(new CustomEvent('piu:downloadschange'));},500);
      return;
    }
    clearTimeout(changeTimer);changeTimer=null;
    root.dispatchEvent(new CustomEvent('piu:downloadschange'));
  }
  function announceDownloads(){
    emit();
    if(workerNotifyTimer===null)workerNotifyTimer=setTimeout(()=>{
      workerNotifyTimer=null;void notifyWorker(false).catch(error=>console.warn('Não foi possível atualizar a lista de downloads:',error));
    },500);
  }
  const chartURL=(entry,library)=>{
    const file=entry?.children?.find(item=>/\.ssc$/i.test(item.name));
    return file?root.PiuLibraryMedia.url(file.path,library):null;
  };
  function offline(){return navigator.onLine===false||fallbackLibraries.size>0;}
  function onlyDownloaded(){try{return offline()||localStorage.getItem('piu_offline_only')==='true';}catch(_){return offline();}}
  let verificationTimer=null;
  async function refresh({verify=false}={}){
    if(!supported)return [];
    const names=(await caches.keys()).filter(name=>name.startsWith(prefix+'song:')||name.startsWith(prefix+'skin:'));
    const existing=new Set(names),index=root.PiuOfflineIndex;
    const saved=await index?.list(prefix),known=new Map();
    for(const row of saved||[]){
      if(!existing.has(row.cacheName)){void index.remove(row.cacheName);continue;}
      if(Array.isArray(row.files)&&(row.kind==='skin'||row.chart&&row.library))known.set(row.cacheName,row);
    }
    const previous=records.map(row=>row.cacheName).sort().join('\n');
    const queue=names.filter(name=>verify||!known.has(name));
    await Promise.all(Array.from({length:Math.min(12,queue.length)},async()=>{
      while(queue.length){
        const name=queue.shift(),cache=await caches.open(name),response=await cache.match(marker);
        let record=null;
        try{
          if(response){
            const data=await response.json(),keys=new Set((await cache.keys()).map(request=>request.url));
            if(Array.isArray(data.files)&&data.files.every(file=>keys.has(file.url))&&
                (data.skin&&name.startsWith(prefix+'skin:')||data.chart&&data.library)){
              record={...data,cacheName:name,kind:name.startsWith(prefix+'skin:')?'skin':'song'};
            }
          }
        }catch(_){}
        if(record){known.set(name,record);await index?.put(record);}
        else{known.delete(name);await index?.remove(name);}
      }
    }));
    availableSkins.clear();availableSkins.add('PHOENIX2');availableSkins.add('FIESTA');
    for(const record of known.values())if(record.kind==='skin')availableSkins.add(record.skin);
    records=[...known.values()].filter(row=>row.kind!=='skin').sort((a,b)=>a.cacheName.localeCompare(b.cacheName));
    availableSongs.clear();records.forEach(record=>availableSongs.add(record.library+'\n'+record.chart));
    if(verify&&previous!==records.map(row=>row.cacheName).sort().join('\n')){
      navigator.serviceWorker.controller?.postMessage({type:'piu:downloads-changed'});
    }
    if(!verify&&known.size&&!verificationTimer){
      verificationTimer=setTimeout(()=>{
        verificationTimer=null;
        const run=()=>{if(!operation&&!removing)void refresh({verify:true}).catch(()=>{});};
        if(root.requestIdleCallback)root.requestIdleCallback(run,{timeout:10000});else run();
      },3000);
    }
    emit();return records;
  }
  async function init(){
    await refresh();
    ready=!!await preparedManifest();emit();
  }
  async function preparedManifest(){
    if(!supported||!readyVersion||!await caches.has(prefix+'shell:'+readyVersion))return null;
    const response=await (await caches.open(prefix+'shell:'+readyVersion)).match(absolute('offline-manifest.json'));
    if(!response)return null;
    const data=await response.json();return data.version===readyVersion?data:null;
  }
  const initialized=init().catch(()=>{});
  async function getManifest(force=false,signal=operation?.signal){
    if(manifest&&!force)return manifest;
    const response=await fetchComplete(absolute('offline-manifest.json'),{cache:'no-cache',signal});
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
    if(operation||removing)throw new Error('Já existe um download em andamento.');
    const controller=preparationController=new AbortController();
    preparing=(async()=>{
      await initialized;
      const data=await getManifest(true,controller.signal);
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
      controller.signal.throwIfAborted();
      readyVersion=data.version;ready=true;emit();
      return data;
    })().catch(error=>{
      if(controller.signal.aborted)throw new Error('Download da interface cancelado. Tente novamente.');
      throw error;
    }).finally(()=>{preparing=null;preparationController=null;emit();});
    emit();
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
  function has(entry,library){return availableSongs.has(library+'\n'+chartURL(entry,library));}
  async function notifyWorker(rescan=true){
    if(!supported)return;
    const registration=await navigator.serviceWorker.getRegistration(base.href);
    for(const worker of [registration?.active,registration?.waiting])worker?.postMessage({type:'piu:downloads-changed',refreshOnly:!rescan});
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
    return data;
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
      await root.PiuOfflineIndex?.put({kind:'skin',skin,files,cacheName:name});
      availableSkins.add(skin);return name;
    }catch(error){await caches.delete(name);throw error;}
  }
  async function storeSong(entry,library,skin,skinCache,signal,forceReload=false){
    const chart=chartURL(entry,library);if(!chart||has(entry,library))return;
    const name=prefix+'song:'+crypto.randomUUID(),cache=await caches.open(name),files=[];
    const urls=new Map(),omittedImages=[];
    function add(value,required=false){const target=new URL(value,library);if(!['https:','http:'].includes(target.protocol))throw new Error('Endereço de arquivo inválido.');const address=root.PiuLibraryMedia.url(target.href,library);urls.set(address,required||urls.get(address)||false);}
    const encoded=path=>/^https?:\/\//i.test(path)?path:path.split('/').map(encodeURIComponent).join('/');
    // Match the picker: it uses the first chart/audio and the published artwork.
    const audio=entry.children.find(file=>/\.(mp3|ogg|wav)$/i.test(file.name));
    if(audio)add(encoded(audio.path),true);
    const images=entry.children.filter(file=>/\.(png|jpe?g|webp|gif)$/i.test(file.name));
    images.forEach(file=>add(encoded(file.path)));
    function failure(address,response,cause,detail){
      const filename=decodeURIComponent(new URL(address).pathname.split('/').pop());
      const reason=detail||(response?(response.status===200?'resposta inválida':'HTTP '+response.status):'falha de conexão');
      const error=new Error('Não foi possível baixar "'+entry.name+'": '+filename+' ('+reason+'). Tente novamente.');
      error.cause=cause;error.networkFailure=!!cause;error.downloadFile=true;error.status=response?.status||null;error.url=address;error.file=filename;return error;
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
          response=await fetchComplete(address,{cache:attempt||forceReload?'reload':'default',signal,mode:'cors',credentials:'omit'});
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
      const text=await response.text();if(!/#NOTES\s*:/i.test(text))throw failure(chart,null,null,'chart inválido');
      for(const key of ['MUSIC','BANNER','BACKGROUND']){
        const value=text.match(new RegExp('#'+key+'\\s*:\\s*([^;]+);','i'))?.[1]?.trim();
        if(!value)continue;
        if(key==='MUSIC'){
          if(!audio)add(new URL(encoded(value),new URL('.',chart)).href,true);
        }else if(/\.(png|jpe?g|webp|gif)$/i.test(value)){
          // Old SSC headers can still name PNGs replaced by WebP in the catalogue.
          const stem=name=>name.replace(/\.[^.]+$/,'').toLowerCase();
          const published=images.find(file=>stem(file.name)===stem(value.split(/[\\/]/).pop()));
          const address=new URL(encoded(value),new URL('.',chart)).href;
          if(published)add(encoded(published.path));
          else if(!images.length)add(address);
          else omittedImages.push(address); // Published artwork already supplies the picker and background.
        }
      }
      urls.delete(chart);
      if(![...urls.values()].some(Boolean))throw failure(chart,null,null,'áudio não informado');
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
      const completed={...record,cacheName:name,kind:'song'};
      await root.PiuOfflineIndex?.put(completed);records.push(completed);
      availableSongs.add(library+'\n'+chart);
      return completed;
    }catch(error){await caches.delete(name);throw error;}
  }
  async function download(entries,library,{forceReload=false}={}){
    if(operation||preparing||removing)throw new Error('Já existe um download em andamento.');
    await initialized;
    const data=await preparedManifest();
    if(!data){ready=false;emit();throw new Error('Baixe a interface antes de baixar músicas ou canais.');}
    if(navigator.onLine===false)throw new Error('Conecte-se à internet para baixar músicas.');
    const controller=operation=new AbortController();let firstFailure=null;
    const report=lastReport={library,downloaded:0,processed:0,total:0,failed:[],finished:false};emit(true);
    try{
      await refresh();
      const unique=new Map(entries.map(entry=>[chartURL(entry,library),entry]));unique.delete(null);
      let songs=[...unique.values()].filter(entry=>!has(entry,library));
      report.total=songs.length;
      if(!songs.length){report.finished=true;return 0;}
      const space=await navigator.storage?.estimate?.();
      if(space?.quota&&space.quota-space.usage<5*1048576)throw Object.assign(new Error('Espaço insuficiente.'),{name:'QuotaExceededError'});
      const freshCatalogue=await saveCatalogue(library,controller.signal),freshEntries=new Map();
      for(const stage of freshCatalogue.children[0].children)for(const entry of stage.children||[]){
        const chart=chartURL(entry,library);if(chart)freshEntries.set(chart,entry);
      }
      songs=songs.map(entry=>freshEntries.get(chartURL(entry,library))||entry);
      const skin=root.PiuGameSettings?.read().skin||'PHOENIX2';
      const skinCache=songs.length?await ensureSkin(data,skin,controller.signal):null;
      const registration=await navigator.serviceWorker.getRegistration(base.href);
      const workers=[registration?.active,registration?.waiting].filter(Boolean);
      workers.forEach(worker=>worker.postMessage({type:'piu:downloads-changed',silent:true}));
      let next=0;
      progress('Baixando músicas…',0,songs.length);
      // Three complete songs at a time bound memory and connection use.
      // Drain all workers before returning so cancellation cannot leave late writes.
      await Promise.allSettled(Array.from({length:Math.min(3,songs.length)},async()=>{
        while(next<songs.length&&!controller.signal.aborted){
          const entry=songs[next++];
          try{
            const stored=await storeSong(entry,library,skin,skinCache,controller.signal,forceReload);
            if(stored)workers.forEach(worker=>worker.postMessage({type:'piu:downloads-changed',silent:true,added:{cacheName:stored.cacheName,files:stored.files}}));
            report.downloaded++;report.processed++;
          }catch(error){
            if(controller.signal.aborted)break;
            if(error.downloadFile){
              report.failed.push({entry,chart:chartURL(entry,library),title:entry.name,message:error.message,file:error.file,url:error.url,status:error.status});
              report.processed++;
            }
            // Missing/corrupt song files are isolated. Cancellation, storage
            // failures and a lost network still stop the batch safely.
            const unavailable=navigator.onLine===false||(error.networkFailure&&await root.PiuNetwork?.check()===false);
            if(!error.downloadFile||unavailable||error.status===429){
              firstFailure=error;controller.abort(error);break;
            }
          }
          progress('Baixando músicas…',report.processed,songs.length);announceDownloads();
        }
      }));
      if(firstFailure)throw firstFailure;
      controller.signal.throwIfAborted();
      report.finished=true;
      // Ask for persistence after the user explicitly requested downloads.
      try{await navigator.storage?.persist?.();}catch(_){}
      return report.downloaded;
    }catch(error){
      if(error.name==='QuotaExceededError')throw new Error('Espaço insuficiente. Remova downloads e tente novamente. As músicas concluídas foram mantidas.');
      if(!firstFailure&&(controller.signal.aborted||error.name==='AbortError'))throw new Error('Download cancelado. As músicas concluídas foram mantidas.');
      root.PiuNetwork?.reportFailure(error);throw error;
    }finally{
      clearTimeout(workerNotifyTimer);workerNotifyTimer=null;
      try{await notifyWorker();}finally{operation=null;emit(true);}
    }
  }
  async function removeMany(selected){
    if(operation||preparing||removing)throw new Error('Aguarde ou cancele o download antes de remover músicas.');
    const current=new Set(records.map(record=>record.cacheName));
    const names=new Set(selected.map(record=>record.cacheName).filter(name=>name?.startsWith(prefix+'song:')&&current.has(name)));
    removing=true;emit();let removed=0;
    try{
      for(const name of names)if(await caches.delete(name)){await root.PiuOfflineIndex?.remove(name);removed++;}
      await refresh();
      for(const name of (await caches.keys()).filter(name=>name.startsWith(prefix+'skin:'))){
        if(!records.some(item=>item.skinCache===name)){await caches.delete(name);await root.PiuOfflineIndex?.remove(name);}
      }
      return removed;
    }finally{
      try{await notifyWorker();}finally{removing=false;emit();}
    }
  }
  async function remove(record){return removeMany([record]);}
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
  root.PiuOffline={supported,initialized,prepare,download,remove,removeMany,storage,has,chartURL,fetchCatalogue,filterCatalogue,resolveSkin,activateUpdate,getManifest,
    lastDownloadReport:()=>lastReport?{...lastReport,failed:lastReport.failed.map(item=>({...item}))}:null,
    catalogue:()=>catalogue,
    list:()=>records.slice(),isReady:()=>ready,isBusy:()=>!!operation||!!preparing||removing,canCancel:()=>!!operation||!!preparing,isFiltered:()=>filtered,isOffline:offline,onlyDownloaded,
    cancel(){
      operation?.abort();
      preparationController?.abort();
      if(preparing&&supported)void navigator.serviceWorker.getRegistration(base.href).then(registration=>{
        for(const worker of [registration?.installing,registration?.active])worker?.postMessage({type:'piu:cancel-shell'});
      });
    },setOnlyDownloaded(value){try{localStorage.setItem('piu_offline_only',String(value));}catch(_){}emit();}};
  if(supported){
    root.addEventListener('online',()=>{fallbackLibraries.clear();emit();});
    navigator.serviceWorker.addEventListener('message',event=>{
      // This tab maintains its in-flight records and validates once at the end.
      if(event.data?.type!=='piu:refresh-downloads'||operation)return;
      if(refreshTimer===null)refreshTimer=setTimeout(()=>{refreshTimer=null;if(!operation)void refresh();},500);
    });
  }
})(globalThis);

/* Downloads are managed in Settings, alongside the device's local data. */
(function(root){
  'use strict';
  const api=root.PiuOffline,panel=document.getElementById('settingsMenu');if(!api||!panel)return;
  const card=document.createElement('section');card.id='offline-downloads';card.className='settings-card';
  card.innerHTML=`<h3>Downloads offline</h3>
    <p>Baixe os canais que deseja jogar sem internet. Músicas repetidas entre canais são baixadas uma só vez.</p>
    <p id="offline-support" role="status"></p>
    <p id="offline-storage"></p>
    <p id="offline-interface-size"></p>
    <div class="offline-interface-step"><h4>1. Baixe a interface</h4>
      <p id="offline-interface-required">Baixe a interface para liberar os downloads de músicas e canais.</p>
      <button type="button" id="offline-prepare" class="settings-secondary">Baixar interface</button></div>
    <div id="offline-song-downloads" hidden>
    <fieldset id="offline-channel-picker"><legend>Escolha os canais</legend><div id="offline-channels"></div></fieldset>
    <div class="offline-actions"><button type="button" id="offline-download-channels" class="settings-secondary">Baixar canais selecionados</button>
    <button type="button" id="offline-download-song" class="settings-secondary">Baixar música selecionada</button>
    </div>
    <p id="offline-current-song"></p>
    </div>
    <button type="button" id="offline-cancel" class="settings-danger" hidden>Cancelar download</button>
    <label class="offline-filter"><input type="checkbox" id="offline-only"> Mostrar só músicas baixadas</label>
    <p id="offline-progress-text" role="status" aria-live="polite"></p><progress id="offline-progress" max="1" value="0" hidden aria-label="Progresso do download"></progress>
    <details id="offline-failures" hidden><summary>Músicas com falha <span id="offline-failure-count">0</span></summary>
      <ul id="offline-failure-list"></ul><button type="button" id="offline-retry-failed" class="settings-secondary">Tentar novamente as músicas com falha</button></details>
    <details id="offline-saved"><summary>Músicas baixadas <span id="offline-count">0</span></summary>
      <div class="offline-removal-actions"><label class="offline-filter"><input type="checkbox" id="offline-select-all"> Selecionar todas</label>
      <span id="offline-selection-count" role="status"></span><button type="button" id="offline-remove-selected" class="settings-danger" disabled>Remover selecionadas</button></div>
      <div id="offline-list"></div></details>
    <p class="offline-help">Os downloads ficam neste navegador e podem ser removidos para liberar espaço. O navegador pode apagar arquivos se o dispositivo ficar sem espaço. Skins não baixadas usam PHOENIX 2 sem internet.</p>`;
  panel.querySelector('.settings-data').before(card);
  const byId=id=>document.getElementById(id),chosen=new Set(),selectedSaved=new Set();let working=false,channelSource=null;
  const size=bytes=>(bytes/1048576).toLocaleString(root.PiuI18n?.language||'pt-BR',{maximumFractionDigits:1})+' MB';
  const current=()=>typeof song!=='undefined'?song:null;
  const library=()=>typeof resources!=='undefined'?resources:null;
  function status(text){byId('offline-progress-text').textContent=text;}
  function channels(){return (api.catalogue()?.children||[]).map((stage,index)=>({stage,index})).filter(({stage})=>stage.channelId!=='online-matching'&&(stage.children||[]).some(entry=>api.chartURL(entry,library())));}
  function entries(){
    return channels().filter(({index})=>chosen.has(index)).flatMap(({stage})=>stage.children.filter(entry=>api.chartURL(entry,library())));
  }
  function buttons(){
    const blocked=working||api.isBusy()||!api.supported||navigator.onLine===false;
    byId('offline-song-downloads').hidden=!api.isReady();
    byId('offline-download-channels').disabled=blocked||!api.isReady()||entries().length===0;
    byId('offline-download-song').disabled=blocked||!api.isReady()||!current()||api.has(current(),library());
    byId('offline-prepare').disabled=blocked||api.isReady();
    byId('offline-prepare').textContent=api.isReady()?'Interface baixada':'Baixar interface';
    byId('offline-interface-required').hidden=api.isReady();
    byId('offline-cancel').hidden=!api.canCancel();
    byId('offline-only').disabled=working||api.isBusy()||api.isOffline();
    byId('offline-channel-picker').disabled=working||api.isBusy()||!api.isReady()||!api.supported;
  }
  function selectionControls(saved=api.list()){
    const available=new Set(saved.map(record=>record.cacheName));
    for(const name of selectedSaved)if(!available.has(name))selectedSaved.delete(name);
    const all=byId('offline-select-all');all.checked=saved.length>0&&selectedSaved.size===saved.length;
    all.indeterminate=selectedSaved.size>0&&selectedSaved.size<saved.length;
    all.disabled=working||api.isBusy()||saved.length===0;
    byId('offline-remove-selected').disabled=working||api.isBusy()||selectedSaved.size===0;
    byId('offline-selection-count').textContent=selectedSaved.size+' selecionadas';
  }
  function renderFailures(){
    const failures=api.lastDownloadReport()?.failed||[];
    byId('offline-failures').hidden=failures.length===0;
    byId('offline-failure-count').textContent=String(failures.length);
    byId('offline-retry-failed').disabled=working||api.isBusy()||!api.isReady()||navigator.onLine===false||!failures.length;
    const fragment=document.createDocumentFragment();
    if(byId('offline-failures').open)for(const failure of failures){
      const item=document.createElement('li');item.textContent=failure.message;fragment.append(item);
    }
    byId('offline-failure-list').replaceChildren(fragment);
  }
  function renderChannels(){
    const source=api.catalogue();
    if(source!==channelSource){chosen.clear();channelSource=source;}
    const fragment=document.createDocumentFragment();
    for(const {stage,index} of channels()){
      const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
      input.type='checkbox';input.value=String(index);input.checked=chosen.has(index);input.dataset.offlineChannel=stage.channelId||stage.name;
      input.onchange=()=>{if(input.checked)chosen.add(index);else chosen.delete(index);buttons();};
      const total=stage.children.filter(entry=>api.chartURL(entry,library())).length;
      const saved=stage.children.filter(entry=>api.has(entry,library())).length;
      text.textContent=stage.name+' · '+saved+'/'+total+' baixadas';label.append(input,text);fragment.append(label);
    }
    byId('offline-channels').replaceChildren(fragment);
  }
  function badges(){
    if(typeof songsJson==='undefined'||!songsJson)return;
    for(const node of document.querySelectorAll('#online-song .listSong')){
      const stage=songsJson.children[Number(node.dataset.stageIndex??stageIndex)];
      const entry=stage?.children[Number(node.dataset.songIndex??node.dataset.idx)];
      const downloaded=entry&&api.has(entry,library());
      node.classList.toggle('is-downloaded',!!downloaded);
      let badge=node.querySelector('.offline-song-badge');
      if(downloaded&&!badge){badge=document.createElement('span');badge.className='offline-song-badge';badge.textContent='OFFLINE';node.append(badge);}
      if(!downloaded)badge?.remove();
    }
  }
  async function render(){
    const saved=api.list();byId('offline-count').textContent=String(saved.length);
    byId('offline-only').checked=api.onlyDownloaded();
    byId('offline-support').textContent=!api.supported?'Downloads offline exigem HTTPS ou localhost e um navegador compatível.':
      navigator.onLine===false?'Sem internet. Use as músicas já baixadas.':api.isReady()?'Interface disponível offline.':'Baixe a interface para liberar os downloads de músicas e canais.';
    byId('offline-current-song').textContent=current()?'Música selecionada: '+current().name+(api.has(current(),library())?' · Disponível offline':''):'';
    renderChannels();buttons();badges();renderFailures();
    const fragment=document.createDocumentFragment();
    for(const record of byId('offline-saved').open?saved:[]){
      const row=document.createElement('div'),label=document.createElement('label'),text=document.createElement('span'),select=document.createElement('input'),remove=document.createElement('button');
      row.className='offline-saved-song';text.textContent=record.title+' · '+size(record.bytes);
      select.type='checkbox';select.dataset.offlineSong=record.cacheName;select.checked=selectedSaved.has(record.cacheName);select.disabled=working||api.isBusy();
      select.onchange=()=>{if(select.checked)selectedSaved.add(record.cacheName);else selectedSaved.delete(record.cacheName);selectionControls();};
      label.append(select,text);
      remove.type='button';remove.className='settings-danger';remove.textContent='Remover';remove.setAttribute('aria-label','Remover download: '+record.title);remove.disabled=working||api.isBusy();
      remove.onclick=()=>run(async()=>{
        await api.remove(record);
        if(api.isFiltered())await readSongList();
        return 'Download removido. Seus recordes foram mantidos.';
      },{message:'Removendo downloads…',progress:false});row.append(label,remove);fragment.append(row);
    }
    byId('offline-list').replaceChildren(fragment);
    selectionControls(saved);
    try{const value=await api.storage();byId('offline-storage').textContent='Músicas: '+size(value.downloads)+(value.quota?' · Espaço livre estimado: '+size(Math.max(0,value.quota-value.usage)):'');}catch(_){byId('offline-storage').textContent='Não foi possível consultar o espaço disponível.';}
  }
  async function run(task,{message='Preparando download…',progress=true}={}){
    if(working)return;working=true;byId('offline-progress').hidden=!progress;status(message);void render();
    try{status(await task()||'Download concluído.');}catch(error){status(error.message);}
    finally{working=false;byId('offline-progress').hidden=true;await render();}
  }
  byId('offline-download-channels').onclick=()=>{
    const selected=entries();void run(()=>downloadEntries(selected,library()));
  };
  async function downloadEntries(selected,source,forceReload=false){
    const count=await api.download(selected,source,{forceReload}),failed=api.lastDownloadReport()?.failed.length||0;
    if(failed){
      byId('offline-failures').open=true;
      return 'Download finalizado: '+count+' músicas baixadas e '+failed+' com falha. Consulte a lista e tente novamente as músicas com falha.';
    }
    return count===1?'Download concluído: 1 música baixada.':'Download concluído: '+count+' músicas baixadas.';
  }
  byId('offline-download-song').onclick=()=>{const entry=current();if(entry)void run(()=>downloadEntries([entry],library()));};
  byId('offline-retry-failed').onclick=()=>{
    const report=api.lastDownloadReport();
    if(report?.failed.length)void run(()=>downloadEntries(report.failed.map(item=>item.entry),report.library,true));
  };
  byId('offline-failures').addEventListener('toggle',renderFailures);
  byId('offline-prepare').onclick=()=>run(async()=>{await api.prepare();return 'Interface disponível offline. Escolha os canais que deseja baixar.';},{message:'Baixando interface…'});
  byId('offline-select-all').onchange=()=>{
    selectedSaved.clear();if(byId('offline-select-all').checked)api.list().forEach(record=>selectedSaved.add(record.cacheName));
    for(const input of byId('offline-list').querySelectorAll('input[type=checkbox]'))input.checked=selectedSaved.has(input.dataset.offlineSong);
    selectionControls();
  };
  byId('offline-remove-selected').onclick=()=>{
    const selected=api.list().filter(record=>selectedSaved.has(record.cacheName));
    void run(async()=>{
      const count=await api.removeMany(selected);selectedSaved.clear();
      if(api.isFiltered())await readSongList();
      return count+' downloads removidos. Seus recordes foram mantidos.';
    },{message:'Removendo downloads…',progress:false});
  };
  byId('offline-saved').addEventListener('toggle',()=>void render());
  byId('offline-cancel').onclick=()=>{api.cancel();status('Cancelando download…');};
  byId('offline-only').onchange=()=>{
    api.setOnlyDownloaded(byId('offline-only').checked);
    void run(async()=>{await readSongList();return api.onlyDownloaded()?'Mostrando apenas músicas baixadas.':'Mostrando a biblioteca completa.';});
  };
  root.addEventListener('piu:downloadprogress',event=>{
    const {text,done,total}=event.detail;status(text+' '+done+'/'+total);
    byId('offline-progress').max=Math.max(1,total);byId('offline-progress').value=done;
    byId('offline-cancel').hidden=!api.canCancel();
  });
  root.addEventListener('piu:downloadschange',()=>{if(!panel.classList.contains('show'))badges();else void render();});
  for(const name of ['online','offline'])root.addEventListener(name,()=>{if(panel.classList.contains('show'))void render();else buttons();});
  for(const name of ['piu:songchange','piu:songready','piu:stagechange'])document.addEventListener(name,()=>{queueMicrotask(badges);if(panel.classList.contains('show'))void render();});
  panel.addEventListener('show.bs.modal',()=>{
    void render();
    if(api.supported)void api.getManifest().then(data=>{byId('offline-interface-size').textContent='Primeiro download: '+size(data.bytes)+' para preparar a interface, além das músicas escolhidas.';}).catch(()=>{});
  });
  // Menu shortcuts must not turn download controls into a song confirmation.
  root.addEventListener('keydown',event=>{
    if(!card.contains(event.target)||['Tab','Escape'].includes(event.key))return;
    event.stopImmediatePropagation();
    if(['Enter',' '].includes(event.key)&&event.target.matches('button,input[type=checkbox]')){
      event.preventDefault();if(!event.repeat)event.target.click();
    }
  },true);
  void api.initialized.then(render);
})(globalThis);

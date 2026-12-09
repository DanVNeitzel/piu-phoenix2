/* Each browser-local player owns a namespace. Guest keys remain backward compatible. */
(function(root){
  'use strict';
  const prefix='piu_profile_v1:', selected='piu_profile_selected';
  const avatarPath=value=>root.PiuImageAssets?.resolve(value)||value;
  const guest={id:'guest',name:'PIUWeb',avatar:'assets/img/avatar/default.webp'};
  const allAvatars=Array.from({length:40},(_,i)=>avatarPath('assets/img/phx2/avatars/'+String(i+1).padStart(2,'0')+'.png'));
  const avatars=allAvatars.slice(0,30);
  const data=root.PiuLocalData;
  const validProfile=(p,key)=>p && typeof p.id==='string' && /^[a-zA-Z0-9-]+$/.test(p.id) && key===prefix+p.id &&
    typeof p.name==='string' && p.name.trim().length>0 && p.name.length<=24 && allAvatars.includes(avatarPath(p.avatar));
  data.register(key=>key.startsWith(prefix),validProfile);
  const validHistoryRow=row=>row && typeof row==='object' && !Array.isArray(row);
  data.register(key=>/^piu_history(?::player:[a-zA-Z0-9-]+)?$/.test(key),
    rows=>Array.isArray(rows)&&rows.every(validHistoryRow),rows=>Array.isArray(rows)?rows.filter(validHistoryRow):[]);
  function normalize(profile){return profile?{...profile,avatar:avatarPath(profile.avatar)}:profile;}
  function decorate(profile){profile=normalize(profile);try{return root.PiuShop?.decorate(profile)||profile;}catch{return profile;}}
  function list(){
    const rows=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(prefix)){
        const profile=data.readJSON(key,null,p=>validProfile(p,key));
        if(profile)rows.push(decorate(profile));
      }
    }
    return rows.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  function get(id){
    if(id==='guest')return guest;
    return normalize(data.readJSON(prefix+id,undefined,p=>validProfile(p,prefix+id)));
  }
  function activeId(){try{return sessionStorage.getItem(selected)||localStorage.getItem(selected)||'guest';}catch(_){return 'guest';}}
  function current(){return decorate(get(activeId())||guest);}
  function hasProgression(id=current().id){return id!=='guest'&&!!get(id);}
  function storageKey(key,id=current().id){return id==='guest'?key:key+':player:'+id;}
  function historyRows(id){
    const key=storageKey('piu_history',id),rows=data.readJSON(key,[],Array.isArray);
    if(!rows.every(validHistoryRow))data.report(key);
    return rows.filter(validHistoryRow);
  }
  function readHistory(id=current().id){
    return historyRows(id).filter(row=>{
      if(!row||typeof row!=='object')return false;
      const owner=row.profileId??row.config?.profileId;
      // Untagged records from earlier builds belong only to their existing namespace.
      return owner===undefined||owner===id;
    }).map(row=>root.LocalRecords?.withCurrentPlate(row)??row);
  }
  function appendHistory(entry,id=entry.profileId??entry.config?.profileId??current().id){
    if(!get(id))throw new Error('Perfil da partida não encontrado.');
    if(entry.profileId!==undefined&&entry.profileId!==id)throw new Error('Perfil da partida divergente.');
    const rows=historyRows(id);
    rows.unshift({...entry,profileId:id});
    data.writeJSON(storageKey('piu_history',id),rows.slice(0,200));
  }
  function select(id){
    if(!get(id))throw new Error('Perfil local não encontrado.');
    sessionStorage.setItem(selected,id);localStorage.setItem(selected,id);
    root.dispatchEvent(new Event('piu-profile-changed'));return current();
  }
  function create(name,avatar,copyGuest=false){
    avatar=avatarPath(avatar);
    name=String(name).trim();
    if(!name || name.length>24)throw new Error('Informe um nome de 1 a 24 caracteres.');
    if(!avatars.includes(avatar))throw new Error('Escolha um avatar da lista.');
    if(list().some(p=>p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Já existe um perfil com esse nome.');
    // Local HTTP/LAN installations may not expose randomUUID (secure contexts only).
    let id;
    do{id=root.crypto?.randomUUID?.()||'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}while(localStorage.getItem(prefix+id)!==null);
    const profile={id,name,avatar,createdAt:new Date().toISOString()};
    if(copyGuest){
      for(const key of ['piu_single_records_v1','piu_history','last_playCount']){
        const raw=localStorage.getItem(key);
        if(raw!==null)localStorage.setItem(storageKey(key,profile.id),key==='piu_history'
          ?JSON.stringify(readHistory('guest').map(row=>({...row,profileId:profile.id,importedFromProfileId:'guest'})))
          :raw);
      }
    }
    localStorage.setItem(prefix+profile.id,JSON.stringify(profile));select(profile.id);return profile;
  }
  root.PiuProfiles={list,get,current,hasProgression,storageKey,select,create,avatars,allAvatars,readHistory,appendHistory};
})(globalThis);

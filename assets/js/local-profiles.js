/* Each browser-local player owns a namespace. Guest keys remain backward compatible. */
(function(root){
  'use strict';
  const prefix='piu_profile_v1:', selected='piu_profile_selected';
  const guest={id:'guest',name:'PIUWeb',avatar:'assets/img/avatar/default.png'};
  const allAvatars=Array.from({length:40},(_,i)=>'assets/img/phx2/avatars/'+String(i+1).padStart(2,'0')+'.png');
  const avatars=allAvatars.slice(0,30);
  function decorate(profile){try{return root.PiuShop?.decorate(profile)||profile;}catch{return profile;}}
  function list(){
    const rows=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(prefix)){
        const profile=JSON.parse(localStorage.getItem(key));
        if(profile?.id && typeof profile.name==='string' && allAvatars.includes(profile.avatar))rows.push(decorate(profile));
      }
    }
    return rows.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  function get(id){
    if(id==='guest')return guest;
    const raw=localStorage.getItem(prefix+id);
    if(!raw)return undefined;
    const profile=JSON.parse(raw);
    return profile?.id===id && typeof profile.name==='string' && allAvatars.includes(profile.avatar)?profile:undefined;
  }
  function activeId(){return sessionStorage.getItem(selected)||localStorage.getItem(selected)||'guest';}
  function current(){return decorate(get(activeId())||guest);}
  function hasProgression(id=current().id){return id!=='guest'&&!!get(id);}
  function storageKey(key,id=current().id){return id==='guest'?key:key+':player:'+id;}
  function historyRows(id){
    const rows=JSON.parse(localStorage.getItem(storageKey('piu_history',id))||'[]');
    if(!Array.isArray(rows))throw new Error('Histórico local inválido.');
    return rows;
  }
  function readHistory(id=current().id){
    return historyRows(id).filter(row=>{
      if(!row||typeof row!=='object')return false;
      const owner=row.profileId??row.config?.profileId;
      // Untagged records from earlier builds belong only to their existing namespace.
      return owner===undefined||owner===id;
    });
  }
  function appendHistory(entry,id=entry.profileId??entry.config?.profileId??current().id){
    if(!get(id))throw new Error('Perfil da partida não encontrado.');
    if(entry.profileId!==undefined&&entry.profileId!==id)throw new Error('Perfil da partida divergente.');
    const rows=historyRows(id);
    rows.unshift({...entry,profileId:id});
    localStorage.setItem(storageKey('piu_history',id),JSON.stringify(rows.slice(0,200)));
  }
  function select(id){
    if(!get(id))throw new Error('Perfil local não encontrado.');
    sessionStorage.setItem(selected,id);localStorage.setItem(selected,id);
    root.dispatchEvent(new Event('piu-profile-changed'));return current();
  }
  function create(name,avatar,copyGuest=false){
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

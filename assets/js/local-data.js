/* Recoverable reads and scoped backups. Never collect other applications' keys. */
(function(root){
  'use strict';
  const recoveryPrefix='piu_recovery_v1:', issues=new Set(), validators=[];
  const legacy=new Set(['background','dontShowChangelog','fullscreen','inputTouch','touchpadSize',
    'last_bga','last_level','last_lpad','last_noteskin','last_offset','last_playCount','last_playback',
    'last_rpad','last_song','last_speed','last_stage','last_style']);
  const preferences=new Set(['piu_auto_velocity','piu_autoplay','piu_basic_last_song_key','piu_challenge_plays',
    'piu_coop_keys','piu_favorites','piu_fd','piu_hj','piu_language','piu_last_channel_id','piu_last_song_key',
    'piu_note_timing','piu_orientation','piu_profile_selected','piu_random_note','piu_scroll_mode','piu_show_fps',
    'piu_touch_layout_v1','piu_touch_layout_single_v1','piu_touch_layout_double_v1','piu_touch_layout_halfdouble_v1','piu_vanish']);
  const owned=key=>typeof key==='string'&&key.length<=500&&(legacy.has(key)||preferences.has(key)||
    /^piu_profile_v1:[a-zA-Z0-9-]+$/.test(key)||key.startsWith(recoveryPrefix)||
    /^(?:piu_(?:history|single_records_v1|game_shop_v1|pumbility_goal_v1|title_equipped|title_grant:[a-z0-9-]+)|last_playCount)(?::player:[a-zA-Z0-9-]+)?$/.test(key));
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  function keys(){return Array.from({length:root.localStorage.length},(_,i)=>root.localStorage.key(i)).filter(owned);}
  function register(match,valid,recover){validators.push({match,valid,recover});}
  register(key=>['piu_favorites','piu_challenge_plays','piu_coop_keys'].includes(key),Array.isArray);
  register(key=>['last_lpad','last_rpad'].includes(key)||key.startsWith('piu_touch_layout_'),object);
  function validate(key,raw){
    if(!owned(key)||typeof raw!=='string'||raw.length>5000000)throw new Error('Entrada de backup inválida.');
    if(key.startsWith(recoveryPrefix)){
      const item=JSON.parse(raw);
      if(!object(item)||!owned(item.key)||typeof item.raw!=='string'||typeof item.date!=='string')throw new Error('Cópia de recuperação inválida.');
    }else{
      const rule=validators.find(rule=>rule.match(key));
      if(rule){
        try{if(!rule.valid(JSON.parse(raw),key))throw new Error();}
        catch(_){throw new Error('O backup contém dados inválidos.');}
      }
    }
  }
  function readJSON(key,fallback,valid=()=>true){
    try{
      const raw=root.localStorage.getItem(key);
      if(raw===null){issues.delete(key);return fallback;}
      const value=JSON.parse(raw);
      if(!valid(value))throw new Error('Dados inválidos');
      issues.delete(key);
      return value;
    }catch(_){issues.add(key);return fallback;}
  }
  // Archive before replacing damaged data. A full storage must fail without erasing it.
  function preserve(key){
    if(!issues.has(key))return;
    const raw=root.localStorage.getItem(key);
    if(raw!==null){
      const date=new Date().toISOString();let suffix=0,target;
      do{target=recoveryPrefix+Date.now()+'-'+suffix++;}while(root.localStorage.getItem(target)!==null);
      root.localStorage.setItem(target,JSON.stringify({key,raw,date}));
    }
    issues.delete(key);
  }
  function writeJSON(key,value){preserve(key);root.localStorage.setItem(key,JSON.stringify(value));}
  function snapshot(){return Object.fromEntries(keys().map(key=>[key,root.localStorage.getItem(key)]));}
  const maxBackupSize=20000000;
  // Portable across browsers. This client-side key blocks direct file edits, not a modified client.
  // Keep it stable across releases so previously exported backups remain readable.
  const backupKey='VTqAozs4sQRWKWhlmSnvsu9BLXHuEJV0TPGth/bEcOk=';
  const header={format:'piuweb-backup',version:2,algorithm:'AES-GCM',keyId:'portable-v1'};
  const encode=bytes=>{
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return root.btoa(binary);
  };
  function decode(text){
    if(typeof text!=='string'||!text.length||text.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(text))throw new Error();
    const bytes=Uint8Array.from(root.atob(text),c=>c.charCodeAt(0));
    if(encode(bytes)!==text)throw new Error();
    return bytes;
  }
  async function key(){
    if(!root.crypto?.subtle)throw new Error('Criptografia indisponível. Abra o jogo por HTTPS ou localhost em um navegador atualizado.');
    return root.crypto.subtle.importKey('raw',decode(backupKey),'AES-GCM',false,['encrypt','decrypt']);
  }
  const aad=()=>new TextEncoder().encode(JSON.stringify(header));
  async function createBackup(){
    const entries=snapshot();let recovered=0;
    for(const [key,raw]of Object.entries(entries)){
      try{validate(key,raw);}catch(_){
        delete entries[key];
        let target;do{target=recoveryPrefix+'backup-'+recovered++;}while(Object.hasOwn(entries,target));
        entries[target]=JSON.stringify({key,raw,date:new Date().toISOString()});
        const rule=validators.find(rule=>rule.match(key));
        if(rule?.recover){
          try{const value=rule.recover(JSON.parse(raw));if(rule.valid(value,key))entries[key]=JSON.stringify(value);}catch(_){}
        }
      }
    }
    const backup={format:'piuweb-backup',version:1,createdAt:new Date().toISOString(),entries};
    validateBackup(backup);
    const secret=await key(),iv=root.crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await root.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(),tagLength:128},secret,
      new TextEncoder().encode(JSON.stringify(backup)));
    const result={...header,iv:encode(iv),ciphertext:encode(new Uint8Array(encrypted))};
    if(JSON.stringify(result).length>maxBackupSize)throw new Error('Arquivo de backup muito grande ou inválido.');
    return result;
  }
  function validateBackup(data){
    if(!object(data)||data.format!=='piuweb-backup'||data.version!==1||!object(data.entries)||
      !Number.isFinite(Date.parse(data.createdAt)))throw new Error('Formato de backup inválido ou incompatível.');
    const rows=Object.entries(data.entries);
    if(rows.length>10000)throw new Error('Backup excede o limite de entradas.');
    for(const [key,raw]of rows)validate(key,raw);
    return {data,profiles:rows.filter(([key])=>key.startsWith('piu_profile_v1:')).length,
      entries:rows.length,recovery:rows.filter(([key])=>key.startsWith(recoveryPrefix)).length};
  }
  async function inspect(text){
    if(typeof text!=='string'||text.length>maxBackupSize)throw new Error('Arquivo de backup muito grande ou inválido.');
    let envelope;try{envelope=JSON.parse(text);}catch(_){throw new Error('Arquivo JSON inválido.');}
    if(object(envelope)&&envelope.format===header.format&&envelope.version===1)
      throw new Error('Backup antigo sem criptografia não é aceito. Exporte um novo backup pelo jogo atualizado.');
    if(!object(envelope)||Object.keys(envelope).sort().join(',')!=='algorithm,ciphertext,format,iv,keyId,version'||
      Object.keys(header).some(field=>envelope[field]!==header[field]))throw new Error('Formato de backup inválido ou incompatível.');
    const secret=await key();let data;
    try{
      const iv=decode(envelope.iv),ciphertext=decode(envelope.ciphertext);
      if(iv.length!==12||ciphertext.length<16)throw new Error();
      const clear=await root.crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(),tagLength:128},secret,ciphertext);
      data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
    }catch(_){throw new Error('Backup alterado ou corrompido. A restauração foi bloqueada.');}
    return validateBackup(data);
  }
  async function restore(text){
    const {data}=await inspect(text),before=snapshot(),incoming=data.entries;
    try{
      // Write replacements first, so quota errors cannot delete existing profiles.
      for(const [key,raw]of Object.entries(incoming))root.localStorage.setItem(key,raw);
      for(const key of Object.keys(before))if(!Object.hasOwn(incoming,key))root.localStorage.removeItem(key);
    }catch(error){
      try{
        for(const key of keys())if(!Object.hasOwn(before,key))root.localStorage.removeItem(key);
        for(const [key,raw]of Object.entries(before))root.localStorage.setItem(key,raw);
      }catch(_){throw new Error('Falha ao restaurar e recuperar os dados anteriores. Preserve o arquivo de backup e libere espaço no navegador.');}
      throw new Error('Não foi possível restaurar. Os dados anteriores foram mantidos.');
    }
    issues.clear();
    return data;
  }
  root.PiuLocalData={readJSON,writeJSON,preserve,register,validate,createBackup,inspect,restore,owned,
    report:key=>issues.add(key),issues:()=>[...issues]};
})(globalThis);

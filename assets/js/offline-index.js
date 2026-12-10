/* Shared metadata only. Media and completion markers remain in CacheStorage. */
(function(root){
  'use strict';
  let opened;
  function database(){
    if(!root.indexedDB)return Promise.resolve(null);
    if(!opened)opened=new Promise(resolve=>{
      const request=indexedDB.open('piu-offline-index-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('downloads',{keyPath:'cacheName'});
      request.onerror=()=>resolve(null);request.onblocked=()=>resolve(null);
      request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opened=null;};resolve(db);};
    });
    return opened;
  }
  async function operation(mode,run){
    try{
      const db=await database();if(!db)return null;
      return await new Promise(resolve=>{
        const tx=db.transaction('downloads',mode),request=run(tx.objectStore('downloads'));
        let value=null;request.onsuccess=()=>{value=request.result;};
        tx.oncomplete=()=>resolve(value??true);tx.onerror=tx.onabort=()=>resolve(null);
      });
    }catch(_){return null;}
  }
  root.PiuOfflineIndex={
    async list(prefix){const rows=await operation('readonly',store=>store.getAll());return Array.isArray(rows)?rows.filter(row=>row.cacheName?.startsWith(prefix)):null;},
    put:record=>operation('readwrite',store=>store.put(record)),
    remove:name=>operation('readwrite',store=>store.delete(name))
  };
})(globalThis);

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
  const entries=new Map();
  const storage={get length(){return entries.size;},key:i=>[...entries.keys()][i],getItem:k=>entries.get(k)??null,
    setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)};
  const root={crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,btoa,atob,localStorage:storage,sessionStorage:storage,Event:class{},dispatchEvent(){}};
  for(const file of ['image-assets','local-data','local-profiles','local-records','player-titles','game-shop','ability-goals']){
    vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/'+file+'.js'),'utf8'),root);
  }
  return {root,entries,storage};
}
// Independent wire-format encoder to exercise authenticated but invalid payloads and quota rollback.
async function seal(data){
  const crypto=require('node:crypto').webcrypto;
  const header={format:'piuweb-backup',version:2,algorithm:'AES-GCM',keyId:'portable-v1'};
  const key=await crypto.subtle.importKey('raw',Buffer.from('VTqAozs4sQRWKWhlmSnvsu9BLXHuEJV0TPGth/bEcOk=','base64'),'AES-GCM',false,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:Buffer.from(JSON.stringify(header)),tagLength:128},key,Buffer.from(JSON.stringify(data)));
  return JSON.stringify({...header,iv:Buffer.from(iv).toString('base64'),ciphertext:Buffer.from(ciphertext).toString('base64')});
}
const record=()=>({ssc:'song.ssc',chart:0,title:'Song',type:'pump-single',level:'10',score:950000,combo:10,grade:'AAA',date:'2026-12-07T12:00:00Z'});
test('a corrupt profile never hides healthy players; invalid active profile falls back to guest',()=>{
  const {root:r,storage:s}=fixture();const a=r.PiuProfiles.create('Ana',r.PiuProfiles.avatars[0]);
  s.setItem('piu_profile_v1:broken','{bad');s.setItem('piu_profile_selected','broken');
  assert.equal(r.PiuProfiles.list().length,1);assert.equal(r.PiuProfiles.list()[0].id,a.id);
  assert.equal(r.PiuProfiles.current().id,'guest');assert.equal(s.getItem('piu_profile_v1:broken'),'{bad');
});
test('partially damaged records preserve valid bests and archive exact original before merge',()=>{
  const {root:r,storage:s,entries}=fixture(),raw=JSON.stringify([record(),null,{score:9}]);
  s.setItem('piu_single_records_v1',raw);assert.equal(r.LocalRecords.read().length,1);
  assert.equal(s.getItem('piu_single_records_v1'),raw);
  r.LocalRecords.merge([{...record(),score:990000}]);assert.equal(r.LocalRecords.read()[0].score,990000);
  const recovery=[...entries].find(([key])=>key.startsWith('piu_recovery_v1:'));
  assert.equal(JSON.parse(recovery[1]).raw,raw);
});
test('invalid JSON history recovers for new games without erasing its original',()=>{
  const {root:r,storage:s,entries}=fixture();s.setItem('piu_history','broken');
  assert.equal(r.PiuProfiles.readHistory().length,0);r.PiuProfiles.appendHistory({title:'New play'});
  assert.equal(r.PiuProfiles.readHistory()[0].title,'New play');
  assert.ok([...entries.values()].some(raw=>{try{return JSON.parse(raw)?.raw==='broken';}catch{return false;}}));
});
test('quota failure during archiving cannot overwrite damaged records',()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_single_records_v1','broken');
  const set=s.setItem;s.setItem=(k,v)=>{if(k.startsWith('piu_recovery_v1:'))throw new Error('quota');set(k,v);};
  assert.throws(()=>r.LocalRecords.merge([record()]),/quota/);assert.equal(s.getItem('piu_single_records_v1'),'broken');
});
test('complete round trip isolates two players, shop, titles, goals, preferences and unrelated data',async()=>{
  const {root:r,storage:s}=fixture(),p=r.PiuProfiles;
  const a=p.create('Ana',p.avatars[0]);r.LocalRecords.merge([record()]);p.appendHistory({title:'Ana play'});
  await r.PiuShop.award({playId:'run-a',config:{profileId:a.id},passed:true,performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}});
  r.PiuGoals.choose(r.PiuGoals.suggestions()[0].key);s.setItem(p.storageKey('piu_title_grant:gold-member'),'{}');
  const b=p.create('Bia',p.avatars[1]);r.LocalRecords.merge([{...record(),ssc:'bia.ssc'}]);
  s.setItem('piu_language','es');s.setItem('piu_favorites','["song"]');s.setItem('last_lpad','{"dl":"Z"}');
  s.setItem('piu_coop_keys','[["KeyZ","KeyQ"],["KeyW"]]');
  s.setItem('piu_touch_layout_halfdouble_v1','{"version":1,"portrait":{"size":2}}');
  s.setItem('other-app-token','secret');s.setItem('piu_single_result','transient');
  const backup=JSON.stringify(await r.PiuLocalData.createBackup()),before=(await r.PiuLocalData.inspect(backup)).data.entries;
  assert.ok(!backup.includes('secret'));assert.ok(!backup.includes('transient'));
  s.setItem('piu_language','en');s.setItem('piu_show_fps','true');s.setItem('other-app-token','keep');
  await r.PiuLocalData.restore(backup);
  assert.equal(s.getItem('other-app-token'),'keep');assert.equal(s.getItem('piu_show_fps'),null);
  for(const [key,raw]of Object.entries(before))assert.equal(s.getItem(key),raw);
  assert.equal(p.current().id,b.id);p.select(a.id);assert.equal(r.PiuShop.read().balance,25);
  assert.ok(r.PiuGoals.active());assert.equal(p.readHistory()[0].title,'Ana play');
  p.select(b.id);assert.equal(r.LocalRecords.read()[0].ssc,'bia.ssc');
});
test('invalid backup schemas, unowned keys, corrupt records and invalid wallets never mutate storage',async()=>{
  const {root:r,entries}=fixture();const a=r.PiuProfiles.create('Ana',r.PiuProfiles.avatars[0]);
  const base=(await r.PiuLocalData.inspect(JSON.stringify(await r.PiuLocalData.createBackup()))).data,before=JSON.stringify([...entries]);
  const bad=[{...base,version:99},{...base,entries:{'other-app-token':'replace'}},
    {...base,entries:{piu_single_records_v1:'not JSON'}},
    {...base,entries:{['piu_game_shop_v1:player:'+a.id]:JSON.stringify({balance:-1,owned:[],equipped:{},receipts:{}})}}];
  for(const backup of bad){await assert.rejects(r.PiuLocalData.restore(await seal(backup)));assert.equal(JSON.stringify([...entries]),before);}
  await assert.rejects(r.PiuLocalData.inspect('x'.repeat(20000001)));
});
test('export retains corrupted data as recovery copies; restore does not activate it',async()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_profile_v1:broken','broken');
  s.setItem('piu_single_records_v1',JSON.stringify([record(),null]));
  const backup=JSON.stringify(await r.PiuLocalData.createBackup());assert.equal((await r.PiuLocalData.inspect(backup)).recovery,2);
  await r.PiuLocalData.restore(backup);assert.equal(s.getItem('piu_profile_v1:broken'),null);
  assert.equal(r.PiuProfiles.list().length,0);
  assert.equal(r.LocalRecords.read().length,1);
});
test('repeated exports never replace an existing recovery copy',async()=>{
  const {root:r,storage:s}=fixture();
  const original=JSON.stringify({key:'piu_history',raw:'old damage',date:new Date().toISOString()});
  s.setItem('piu_recovery_v1:backup-0',original);s.setItem('piu_profile_v1:broken','new damage');
  const backup=(await r.PiuLocalData.inspect(JSON.stringify(await r.PiuLocalData.createBackup()))).data;
  assert.equal(backup.entries['piu_recovery_v1:backup-0'],original);
  assert.equal((await r.PiuLocalData.inspect(await seal(backup))).recovery,2);
});
test('failed restore rolls back written entries and keeps unrelated data',async()=>{
  const {root:r,storage:s,entries}=fixture();s.setItem('piu_language','pt-BR');s.setItem('other','keep');
  const backup=(await r.PiuLocalData.inspect(JSON.stringify(await r.PiuLocalData.createBackup()))).data;backup.entries.piu_language='en';backup.entries.piu_show_fps='true';
  const before=JSON.stringify([...entries]),set=s.setItem;
  s.setItem=(key,value)=>{if(key==='piu_show_fps')throw new Error('quota');set(key,value);};
  await assert.rejects(r.PiuLocalData.restore(await seal(backup)),/anteriores foram mantidos/);
  assert.equal(JSON.stringify([...entries]),before);
});
test('a failed rollback reports that recovery was incomplete',async()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_language','pt-BR');const backup=(await r.PiuLocalData.inspect(JSON.stringify(await r.PiuLocalData.createBackup()))).data;
  backup.entries.piu_language='en';backup.entries.piu_show_fps='true';let failed=false;const set=s.setItem;
  s.setItem=(k,v)=>{if(k==='piu_show_fps')failed=true;if(failed)throw new Error('storage');set(k,v);};
  await assert.rejects(r.PiuLocalData.restore(await seal(backup)),/Falha ao restaurar e recuperar/);
});
test('encrypted exports hide data, use fresh IVs and work in a different browser',async()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_language','pt-BR');
  r.PiuProfiles.create('Jogador secreto',r.PiuProfiles.avatars[0]);
  const a=await r.PiuLocalData.createBackup(),b=await r.PiuLocalData.createBackup();
  assert.equal(a.version,2);assert.equal(a.algorithm,'AES-GCM');assert.notEqual(a.iv,b.iv);
  assert.notEqual(a.ciphertext,b.ciphertext);
  for(const value of ['Jogador secreto','piu_language','createdAt','entries'])assert.ok(!JSON.stringify(a).includes(value));
  const other=fixture();await other.root.PiuLocalData.restore(JSON.stringify(a));
  assert.equal(other.storage.getItem('piu_language'),'pt-BR');
  assert.equal(other.root.PiuProfiles.list()[0].name,'Jogador secreto');
});

test('tampered ciphertext, authentication tags, IVs, headers and legacy files never write storage',async()=>{
  const {root:r,storage:s,entries}=fixture();s.setItem('piu_language','pt-BR');
  const base=await r.PiuLocalData.createBackup(),before=JSON.stringify([...entries]);
  const flip=(value,index)=>{const bytes=Buffer.from(value,'base64');bytes[index<0?bytes.length-1:index]^=1;return bytes.toString('base64');};
  const bad=[{...base,ciphertext:flip(base.ciphertext,0)},{...base,ciphertext:flip(base.ciphertext,-1)},
    {...base,iv:flip(base.iv,0)},{...base,iv:'AA=='},{...base,ciphertext:base.ciphertext.slice(4)},
    {...base,ciphertext:'!bad'},{...base,version:1},{...base,version:3},{...base,algorithm:'AES-CBC'},
    {...base,keyId:'other'},{...base,format:'other'},{...base,entries:{piu_language:'en'}},
    {format:'piuweb-backup',version:1,createdAt:new Date().toISOString(),entries:{piu_language:'en'}}];
  for(const data of bad){
    await assert.rejects(r.PiuLocalData.restore(JSON.stringify(data)));
    assert.equal(JSON.stringify([...entries]),before);
  }
});

test('missing Web Crypto blocks export and import without plaintext fallback',async()=>{
  const source=fixture();const backup=JSON.stringify(await source.root.PiuLocalData.createBackup());
  const {root:r,entries}=fixture();r.crypto={};const before=JSON.stringify([...entries]);
  await assert.rejects(r.PiuLocalData.createBackup(),/Criptografia indisponível/);
  await assert.rejects(r.PiuLocalData.restore(backup),/Criptografia indisponível/);
  assert.equal(JSON.stringify([...entries]),before);
});

test('release cache references and version fallbacks match changelog',()=>{
  require('node:child_process').execFileSync(process.execPath,[require.resolve('../scripts/sync-cache-versions.cjs'),'--check']);
});

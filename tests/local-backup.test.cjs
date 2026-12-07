'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
  const entries=new Map();
  const storage={get length(){return entries.size;},key:i=>[...entries.keys()][i],getItem:k=>entries.get(k)??null,
    setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)};
  const root={localStorage:storage,sessionStorage:storage,Event:class{},dispatchEvent(){}};
  for(const file of ['local-data','local-profiles','local-records','player-titles','game-shop','ability-goals']){
    vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/'+file+'.js'),'utf8'),root);
  }
  return {root,entries,storage};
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
  const backup=JSON.stringify(r.PiuLocalData.createBackup()),before=JSON.parse(backup).entries;
  assert.ok(!backup.includes('secret'));assert.ok(!backup.includes('transient'));
  s.setItem('piu_language','en');s.setItem('piu_show_fps','true');s.setItem('other-app-token','keep');
  r.PiuLocalData.restore(backup);
  assert.equal(s.getItem('other-app-token'),'keep');assert.equal(s.getItem('piu_show_fps'),null);
  for(const [key,raw]of Object.entries(before))assert.equal(s.getItem(key),raw);
  assert.equal(p.current().id,b.id);p.select(a.id);assert.equal(r.PiuShop.read().balance,25);
  assert.ok(r.PiuGoals.active());assert.equal(p.readHistory()[0].title,'Ana play');
  p.select(b.id);assert.equal(r.LocalRecords.read()[0].ssc,'bia.ssc');
});
test('invalid backup schemas, unowned keys, corrupt records and invalid wallets never mutate storage',()=>{
  const {root:r,entries}=fixture();const a=r.PiuProfiles.create('Ana',r.PiuProfiles.avatars[0]);
  const base=r.PiuLocalData.createBackup(),before=JSON.stringify([...entries]);
  const bad=[{...base,version:99},{...base,entries:{'other-app-token':'replace'}},
    {...base,entries:{piu_single_records_v1:'not JSON'}},
    {...base,entries:{['piu_game_shop_v1:player:'+a.id]:JSON.stringify({balance:-1,owned:[],equipped:{},receipts:{}})}}];
  for(const backup of bad){assert.throws(()=>r.PiuLocalData.restore(JSON.stringify(backup)));assert.equal(JSON.stringify([...entries]),before);}
  assert.throws(()=>r.PiuLocalData.inspect('x'.repeat(20000001)));
});
test('export retains corrupted data as recovery copies; restore does not activate it',()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_profile_v1:broken','broken');
  s.setItem('piu_single_records_v1',JSON.stringify([record(),null]));
  const backup=JSON.stringify(r.PiuLocalData.createBackup());assert.equal(r.PiuLocalData.inspect(backup).recovery,2);
  r.PiuLocalData.restore(backup);assert.equal(s.getItem('piu_profile_v1:broken'),null);
  assert.equal(r.PiuProfiles.list().length,0);
  assert.equal(r.LocalRecords.read().length,1);
});
test('repeated exports never replace an existing recovery copy',()=>{
  const {root:r,storage:s}=fixture();
  const original=JSON.stringify({key:'piu_history',raw:'old damage',date:new Date().toISOString()});
  s.setItem('piu_recovery_v1:backup-0',original);s.setItem('piu_profile_v1:broken','new damage');
  const backup=r.PiuLocalData.createBackup();
  assert.equal(backup.entries['piu_recovery_v1:backup-0'],original);
  assert.equal(r.PiuLocalData.inspect(JSON.stringify(backup)).recovery,2);
});
test('failed restore rolls back written entries and keeps unrelated data',()=>{
  const {root:r,storage:s,entries}=fixture();s.setItem('piu_language','pt-BR');s.setItem('other','keep');
  const backup=r.PiuLocalData.createBackup();backup.entries.piu_language='en';backup.entries.piu_show_fps='true';
  const before=JSON.stringify([...entries]),set=s.setItem;
  s.setItem=(key,value)=>{if(key==='piu_show_fps')throw new Error('quota');set(key,value);};
  assert.throws(()=>r.PiuLocalData.restore(JSON.stringify(backup)),/anteriores foram mantidos/);
  assert.equal(JSON.stringify([...entries]),before);
});
test('a failed rollback reports that recovery was incomplete',()=>{
  const {root:r,storage:s}=fixture();s.setItem('piu_language','pt-BR');const backup=r.PiuLocalData.createBackup();
  backup.entries.piu_language='en';backup.entries.piu_show_fps='true';let failed=false;const set=s.setItem;
  s.setItem=(k,v)=>{if(k==='piu_show_fps')failed=true;if(failed)throw new Error('storage');set(k,v);};
  assert.throws(()=>r.PiuLocalData.restore(JSON.stringify(backup)),/Falha ao restaurar e recuperar/);
});
test('release cache references and version fallbacks match changelog',()=>{
  require('node:child_process').execFileSync(process.execPath,[require.resolve('../scripts/sync-cache-versions.cjs'),'--check']);
});

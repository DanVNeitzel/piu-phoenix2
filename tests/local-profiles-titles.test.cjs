const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {randomUUID}=require('node:crypto');
function storage(){const data=new Map();return {get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};}
function app(){
  const ctx=vm.createContext({localStorage:storage(),sessionStorage:storage(),crypto:{randomUUID},Event:class{},dispatchEvent(){}});
  for(const file of ['image-assets','local-data','local-profiles','local-records','player-titles'])vm.runInContext(readFileSync(require.resolve('../assets/js/'+file+'.js'),'utf8'),ctx);
  return ctx;
}
const record=(chart,level=10,other={})=>({ssc:'song.ssc',chart,title:'Song',type:'pump-single',level:String(level),score:1000000,combo:100,grade:'SSS+',date:'2026-12-01T10:00:00Z',...other});
test('PIUWeb has no Pumbility or titles, including legacy grants, while created players progress',()=>{
  const {PiuProfiles:p,LocalRecords:r,PiuTitles:t,localStorage:s}=app();
  r.merge(Array.from({length:50},(_,i)=>record(i,28)));s.setItem('last_playCount','100');
  s.setItem('piu_title_grant:gold-member','{}');s.setItem('piu_title_equipped','gold-member');
  const before=s.length;
  assert.equal(p.hasProgression(),false);assert.equal(r.ability().total,0);assert.equal(t.snapshot().ratings.total.total,0);
  assert.equal(t.recalculate().length,0);assert.equal(s.length,before);
  assert.equal(t.earned('gold-member'),false);assert.equal(t.earned('beginner'),false);assert.equal(t.equipped(),null);
  assert.throws(()=>t.equip('beginner'),/bloqueado/);assert.equal(r.read().length,50);
  const created=p.create('Created player',p.avatars[0],true);
  assert.equal(p.hasProgression(created.id),true);assert.equal(r.ability().total,14000);
  assert.equal(t.equipped().name,'BEGINNER');assert.ok(t.recalculate().includes('single-intermediate-10'));
  assert.equal(t.equipped('guest'),null);
});
test('profiles isolate records, history, counters and equipped titles; old keys survive copy',()=>{
  const {PiuProfiles:p,LocalRecords:r,PiuTitles:t,localStorage:s}=app();
  r.merge([record(0)]);s.setItem('last_playCount','100');s.setItem('piu_history','[]');
  const a=p.create('Ana',p.avatars[0],true);t.recalculate();t.equip('gold-member');
  assert.equal(r.read().length,1);assert.equal(t.equipped().name,'GOLD MEMBER');
  const b=p.create('Bia',p.avatars[1]);assert.equal(r.read().length,0);assert.equal(t.equipped().name,'BEGINNER');
  assert.throws(()=>t.equip('single-master'),/bloqueado/);
  r.merge([record(1)]);p.select(a.id);assert.equal(r.read()[0].chart,0);assert.equal(t.equipped().id,'gold-member');
  p.select('guest');assert.equal(r.read()[0].chart,0);assert.equal(s.getItem('last_playCount'),'100');
  p.select(b.id);assert.equal(r.read()[0].chart,1);
  assert.throws(()=>p.create('Ana',p.avatars[2]),/Já existe/);
  assert.throws(()=>p.create('X','../../bad.png'),/avatar/);
});
test('profile creation works on local HTTP without the secure-context randomUUID API',()=>{
  const ctx=app();ctx.crypto=undefined;
  const profile=ctx.PiuProfiles.create('LAN player',ctx.PiuProfiles.avatars[0]);
  assert.ok(profile.id.startsWith('local-'));assert.equal(ctx.PiuProfiles.current().name,'LAN player');
});
test('history is scoped to the selected player and filters explicitly foreign rows without deleting them',()=>{
  const {PiuProfiles:p,localStorage:s}=app();
  s.setItem('piu_history',JSON.stringify([{title:'Original'}]));
  const a=p.create('Ana history',p.avatars[0]),b=p.create('Bia history',p.avatars[1]);
  p.appendHistory({title:'Ana game',profileId:a.id});
  p.appendHistory({title:'Bia game',profileId:b.id});
  assert.equal(p.readHistory()[0].title,'Bia game');
  const aKey=p.storageKey('piu_history',a.id);
  const mixed=JSON.stringify([{title:'Ana old'},...p.readHistory(a.id),{title:'Foreign',profileId:b.id},{title:'Foreign config',config:{profileId:b.id}}]);
  s.setItem(aKey,mixed);p.select(a.id);
  assert.equal(p.readHistory().length,2);
  assert.ok(p.readHistory().every(r=>r.title.startsWith('Ana')));
  assert.equal(s.getItem(aKey),mixed);
  p.select(b.id);assert.equal(p.readHistory().length,1);
  // A completed game belongs to its config even if the UI selects another profile.
  p.appendHistory({title:'Ana pending',config:{profileId:a.id}});
  assert.equal(p.readHistory().length,1);assert.equal(p.readHistory(a.id)[0].profileId,a.id);
  const c=p.create('Empty history',p.avatars[2]);assert.equal(p.readHistory().length,0);
  const copied=p.create('Copied history',p.avatars[3],true);
  assert.equal(p.readHistory().length,1);assert.equal(p.readHistory()[0].profileId,copied.id);
  assert.equal(p.readHistory()[0].importedFromProfileId,'guest');
  p.select('guest');assert.equal(p.readHistory()[0].title,'Original');assert.equal(p.readHistory().length,1);
});
test('active profile and title calculation do not scan unrelated local storage keys',()=>{
  const {PiuProfiles:p,PiuTitles:t,localStorage:s}=app();
  const profile=p.create('Direct lookup',p.avatars[0]);
  for(let i=0;i<1000;i++)s.setItem('unrelated:'+i,'data');
  s.key=()=>{throw new Error('Unexpected full storage scan');};
  assert.equal(p.current().id,profile.id);
  assert.equal(p.storageKey('piu_history'),'piu_history:player:'+profile.id);
  assert.equal(t.recalculate().length,0);
  assert.equal(t.equipped().id,'beginner');
});
test('4,999 to 5,000 unlocks only the qualifying mode, and reprocessing grants once',()=>{
  const {LocalRecords:r,PiuTitles:t,localStorage:s,PiuProfiles:p}=app();p.create('Rating test',p.avatars[0]);
  const records=Array.from({length:49},(_,i)=>record(i));records.push(record(49,10,{score:994987}));
  r.merge(records);assert.equal(r.ability().total,4999);assert.equal(t.recalculate().length,0);
  r.merge([record(49)]);assert.equal(r.ability().total,5000);
  assert.ok(t.recalculate().includes('single-intermediate-1'));
  assert.equal(t.earned('double-intermediate-1'),false);assert.equal(t.equipped().id,'beginner');
  const grant=s.getItem(p.storageKey('piu_title_grant:single-intermediate-1'));
  assert.equal(t.recalculate().length,0);assert.equal(s.getItem(p.storageKey('piu_title_grant:single-intermediate-1')),grant);
});
test('historical recalculation, separate equipped title, general badge and persistent achievements',()=>{
  const {LocalRecords:r,PiuTitles:t,localStorage:s,PiuProfiles:p}=app();p.create('Rating test',p.avatars[0]);
  const singles=Array.from({length:50},(_,i)=>record(i,i<10?30:28,i<10?{}:{score:991031}));
  const doubles=Array.from({length:40},(_,i)=>record(i+100,31,{type:'pump-double'}));
  r.merge([...singles,...doubles]);assert.equal(r.ratings().single.total,14000);assert.equal(r.ability().total,15400);
  t.recalculate();t.equip('single-intermediate-10');assert.equal(t.equipped().name,'[S] INTERMEDIATE LV.10');assert.equal(t.badge(r.ability().total).label,'GOLD 3');
  s.setItem(p.storageKey('piu_single_records_v1'),'[]');assert.equal(t.badge(r.ability().total),null);assert.equal(t.equipped().id,'single-intermediate-10');assert.equal(t.earned('single-intermediate-10'),true);
});
test('skill needs the exact chart, a real clear, normal speed and SSS',()=>{
  const {LocalRecords:r,PiuTitles:t,PiuProfiles:p}=app();p.create('Skill test',p.avatars[0]);const title=t.catalog.find(t=>t.id==='twist-s-1');
  for(const overrides of [{chart:4},{score:989999},{autoplay:true},{playback:1.2},{broken:true},{passed:false},{coop:{count:2}}]){
    const candidate={...record(3,15),...title.chart,...overrides};
    assert.equal(t.progress(title,{records:[candidate]}).complete,false);
  }
  r.merge([{...record(3,15),...title.chart,score:990000}]);assert.ok(t.recalculate().includes(title.id));
  for(const id of ['exceed2-single-boss','coop-1000','legacy']){const item=t.catalog.find(t=>t.id===id);assert.ok(item.unavailable);assert.equal(t.earned(id),false);}
});

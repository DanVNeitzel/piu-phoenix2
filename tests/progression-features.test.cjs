'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
  let current='a';
  const root={localStorage:storage,Event:class{},dispatchEvent(){},PiuProfiles:{current:()=>({id:current}),hasProgression:(id=current)=>['a','b'].includes(id),storageKey:(key,id=current)=>key+':'+id}};
  for(const name of ['local-data.js','local-records.js','ability-goals.js','game-shop.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/'+name),'utf8'),root);
  return {root,data,select:id=>current=id};
}
const record=(i,level=20,score=900000)=>({ssc:'test'+i+'.ssc',chart:0,type:'pump-single',level:String(level),title:'Song '+i,score,combo:100,grade:'A+',date:'2026-12-02T12:00:00.000Z',playback:1,passed:true});
test('goals predict the exact rounded Top 50 gain and exclude charts that cannot improve it',()=>{
  const {root:r}=fixture(),records=Array.from({length:51},(_,i)=>record(i,20,950000+i));records.push(record('small',1,999000),record('outside',30,100000));
  const baseline=r.LocalRecords.ability(records).total,goals=r.PiuGoals.suggestions(records);assert.ok(goals.length>0);assert.ok(!goals.some(g=>g.record.ssc==='testsmall.ssc'));
  for(const g of goals){
    const others=records.filter(v=>r.LocalRecords.key(v)!==g.key);
    assert.equal(r.LocalRecords.ability([...others,{...g.record,score:g.targetScore}]).total-baseline,g.gain);
    assert.ok(g.gain>0&&g.targetScore>g.record.score&&g.targetScore<=1000000);
    assert.ok(r.LocalRecords.ability([...others,{...g.record,score:g.minimumScore}]).total>baseline);
    assert.ok(r.LocalRecords.ability([...others,{...g.record,score:g.minimumScore-1}]).total<=baseline);
  }
  assert.equal(r.PiuGoals.suggestions([record(1,20,1000000)]).length,0);
  assert.equal(r.PiuGoals.suggestions([{...record(2),autoplay:true},{...record(3),broken:true},{...record(4),playback:.8}]).length,0);
});
test('selected goals persist and complete only for the owning profile',()=>{
  const {root:r,select}=fixture(),rec=record(1);r.LocalRecords.merge([rec]);const goal=r.PiuGoals.suggestions()[0];r.PiuGoals.choose(goal.key);assert.equal(r.PiuGoals.active().completed,false);
  select('b');assert.equal(r.PiuGoals.active(),null);select('a');r.LocalRecords.merge([{...rec,score:goal.targetScore}]);assert.equal(r.PiuGoals.active().completed,true);
  r.PiuGoals.clear();assert.equal(r.PiuGoals.active(),null);select('guest');assert.throws(()=>r.PiuGoals.choose(goal.key));
});
test('wallet awards completed plays once, isolates profiles and rejects assisted or failed plays',async()=>{
  const {root:r,select}=fixture();
  const result={playId:'run-1',config:{profileId:'a',playback:1},passed:true,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}};
  assert.equal(await r.PiuShop.award(result),25);assert.equal(await r.PiuShop.award(result),0);assert.equal(r.PiuShop.read().balance,25);
  await assert.rejects(r.PiuShop.award({...result,playId:'__proto__'}));
  for(const override of [{autoplay:true},{broken:true},{passed:false},{config:{profileId:'a',autoplay:true}},{config:{profileId:'a',hj:true}},{config:{profileId:'a',playback:.8}},{config:{profileId:'guest',playback:1}}])assert.equal(await r.PiuShop.award({...result,playId:'invalid',...override}),0);
  select('b');assert.equal(r.PiuShop.read().balance,0);select('a');assert.equal(r.PiuShop.read().balance,25);
  await r.PiuShop.award({...result,playId:'run-2'});await r.PiuShop.buy('frame-neon');assert.equal(r.PiuShop.read().balance,10);
  await assert.rejects(r.PiuShop.buy('frame-neon'));await assert.rejects(r.PiuShop.buy('theme-sunset'));await assert.rejects(r.PiuShop.equip('theme','theme-sunset'));
  await r.PiuShop.equip('frame','frame-neon');assert.equal(r.PiuShop.read().equipped.frame,'frame-neon');await r.PiuShop.equip('frame',null);assert.equal(r.PiuShop.read().equipped.frame,null);
  select('guest');assert.throws(()=>r.PiuShop.read());
});
test('storage failures and corrupt wallets never overwrite a prior balance',async()=>{
  const {root:r,data}=fixture();data.set('piu_game_shop_v1:a','invalid');await assert.rejects(r.PiuShop.buy('frame-neon'));assert.equal(data.get('piu_game_shop_v1:a'),'invalid');
  data.delete('piu_game_shop_v1:a');const saved=r.localStorage.setItem;r.localStorage.setItem=()=>{throw new Error('quota');};
  await assert.rejects(r.PiuShop.award({playId:'run',config:{profileId:'a'},passed:true,performance:{p:1,gr:0,go:0,b:0,m:0,maxCombo:1}}));r.localStorage.setItem=saved;assert.equal(r.PiuShop.read().balance,0);
});

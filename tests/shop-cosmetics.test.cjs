'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
  const data=new Map();const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
  const root={localStorage:storage,sessionStorage:storage,Event:class{},dispatchEvent(){}};
  for(const file of ['image-assets.js','local-data.js','local-profiles.js','local-records.js','game-shop.js','noteskin-cosmetics.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/'+file),'utf8'),root);
  return {root,data};
}
test('classic avatar migration retains old profiles while paid avatars cannot be chosen at creation',async()=>{
  const {root:r,data}=fixture();
  assert.equal(r.PiuProfiles.avatars.length,30);
  const avatar='assets/img/phx2/avatars/39.webp';
  assert.throws(()=>r.PiuProfiles.create('New player',avatar));
  data.set('piu_profile_v1:legacy',JSON.stringify({id:'legacy',name:'Legacy',avatar}));r.PiuProfiles.select('legacy');
  assert.equal(r.PiuProfiles.current().avatar,avatar);assert.ok(r.PiuShop.read().owned.includes('avatar-classic-39'));
  data.set('piu_game_shop_v1:player:legacy',JSON.stringify({balance:500,owned:[],equipped:{frame:null,theme:null},receipts:{old:25}}));
  await r.PiuShop.buy('avatar-freedom-dive');await r.PiuShop.equip('avatar','avatar-freedom-dive');
  assert.equal(r.PiuProfiles.current().avatar,'assets/img/phx2/avatars/shop/freedom-dive.webp');assert.equal(r.PiuProfiles.list()[0].avatar,r.PiuProfiles.current().avatar);
  assert.equal(r.PiuShop.read().balance,340);assert.equal(r.PiuShop.read().receipts.old,25);
  await r.PiuShop.equip('avatar',null);assert.equal(r.PiuProfiles.current().avatar,avatar);assert.ok(r.PiuShop.read().owned.includes('avatar-classic-39'));
  await assert.rejects(r.PiuShop.equip('avatar','avatar-haraguro'));
  r.PiuProfiles.create('Other',r.PiuProfiles.avatars[0]);assert.equal(r.PiuShop.read().owned.length,0);
});
test('appearance accepts catalog identifiers only and every character avatar asset exists',()=>{
  const {root:r}=fixture();const sanitized=r.PiuShop.sanitizeAppearance({frame:'url(https://example.com/x)',card:'card-sakura',extra:'x'});
  assert.equal(sanitized.frame,null);assert.equal(sanitized.card,'card-sakura');assert.equal(Object.keys(sanitized).length,2);
  const characters=r.PiuShop.catalog.filter(item=>item.collection);assert.equal(characters.length,8);
  assert.equal(characters.filter(item=>item.collection==='PHOENIX').length,4);
  for(const item of r.PiuShop.catalog.filter(item=>item.kind==='avatar'))assert.ok(fs.existsSync(require.resolve('../'+item.avatar)));
  for(const item of characters)assert.ok(!r.PiuProfiles.avatars.includes(item.avatar));
});
test('noteskin finish requires ownership and preserves the original shader and mesh',async()=>{
  const {root:r,data}=fixture();const player=r.PiuProfiles.create('Skin',r.PiuProfiles.avatars[0]);
  data.set('piu_game_shop_v1:player:'+player.id,JSON.stringify({balance:200,owned:[],equipped:{frame:null,theme:null},receipts:{}}));
  const config={noteskin:'PHOENIX2',profileId:player.id,noteskinVariant:'skin-glacial'};
  const material=()=>({userData:{phoenixArrowClock:{value:1}},color:{setRGB(...rgb){this.rgb=rgb;}},onBeforeCompile(shader){shader.original=true;},customProgramCacheKey(){return 'phoenix';}});
  const shared=material(),geometry={uv:'original'},rm={_materialsDict:{NOTESKINS:{PHOENIX2:{SDL:{material:shared}}}}};
  for(const name of ['constructStepNote','constructStepNoteCloned','constructHoldExtensible','constructHoldCap','constructStepBounce'])rm[name]=()=>({geometry,material:material()});
  assert.equal(r.PiuNoteskinCosmetics.apply(rm,config),false);
  await r.PiuShop.buy('skin-glacial');assert.equal(r.PiuNoteskinCosmetics.apply(rm,config),true);
  const cap=rm.constructHoldCap('dl','PHOENIX2'),shader={fragmentShader:'#include <color_fragment>'};cap.material.onBeforeCompile(shader);
  assert.equal(cap.geometry,geometry);assert.equal(shader.original,true);assert.ok(shader.fragmentShader.includes('gl_FragCoord'));
  assert.equal(shared.userData.phoenixArrowClock.value,1);assert.equal(cap.material.userData.shopVariant,'skin-glacial');
  assert.equal(r.PiuNoteskinCosmetics.apply(rm,{...config,noteskin:'PHOENIX'}),false);
  assert.equal(r.PiuNoteskinCosmetics.apply(rm,{...config,coop:2}),false);
});

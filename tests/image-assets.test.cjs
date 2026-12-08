'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const rows=require('../scripts/image-optimization-manifest.json');
function context(){
  const entries=new Map(),storage={get length(){return entries.size;},key:i=>[...entries.keys()][i],getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,String(v)),removeItem:k=>entries.delete(k)};
  const root={localStorage:storage,sessionStorage:storage,Event:class{},dispatchEvent(){},location:{origin:'https://game.test',href:'https://game.test/index.html'},URL};
  vm.createContext(root);
  for(const file of ['image-assets','local-data','local-profiles','local-records','player-titles','game-shop'])vm.runInContext(fs.readFileSync(require.resolve('../assets/js/'+file+'.js'),'utf8'),root);
  return {root,storage};
}
test('all removed local aliases resolve to existing WebP files, preserving queries and URL encoding',()=>{
  const {root:r}=context();
  for(const row of rows){
    assert.equal(r.PiuImageAssets.resolve(row.source+'?v=42#art'),row.target+'?v=42#art');
    assert.equal(r.PiuImageAssets.resolve(encodeURI(row.source)),encodeURI(row.target));
    assert.ok(fs.existsSync(path.resolve(__dirname,'..',row.target)),row.target);
    assert.ok(!fs.existsSync(path.resolve(__dirname,'..',row.source)),row.source);
  }
  assert.equal(r.PiuImageAssets.resolve('https://other.test/assets/img/avatar/default.webp'),'https://other.test/assets/img/avatar/default.webp');
  assert.equal(r.PiuImageAssets.resolve('favicon.png'),'favicon.png');
  assert.equal(r.PiuImageAssets.resolve('assets/img/noteskin/FIESTA/thumbnail.gif'),'assets/img/noteskin/FIESTA/thumbnail.gif');
});
test('legacy PNG avatars remain valid in profiles and backups without rewriting stored data',()=>{
  const {root:r,storage:s}=context();
  const raw=JSON.stringify({id:'legacy',name:'Legacy',avatar:'assets/img/phx2/avatars/39.webp'});
  s.setItem('piu_profile_v1:legacy',raw);r.PiuProfiles.select('legacy');
  assert.equal(r.PiuProfiles.current().avatar,'assets/img/phx2/avatars/39.webp');
  assert.equal(r.PiuProfiles.list()[0].avatar,'assets/img/phx2/avatars/39.webp');
  assert.ok(r.PiuShop.read().owned.includes('avatar-classic-39'));
  r.PiuLocalData.validate('piu_profile_v1:legacy',raw);
  assert.equal(s.getItem('piu_profile_v1:legacy'),raw);
});
test('every noteskin atlas requested by ResourceManager exists after resolution',()=>{
  const {root:r}=context();const requests=[];
  r.PNGTexture=class{constructor(source){requests.push(r.PiuImageAssets.resolve(source));}};
  vm.runInContext(fs.readFileSync(require.resolve('../piured-engine/js/Resources/ResourceManager.js'),'utf8')+'\nglobalThis.Manager=ResourceManager;',r);
  for(const skin of fs.readdirSync(path.resolve(__dirname,'../piured-engine/noteskins'))){
    const manager=Object.create(r.Manager.prototype);manager._textureDict={NOTESKINS:{}};
    manager.loadNoteskinTextures('piured-engine/noteskins/'+skin+'/UHD',skin);
  }
  for(const source of requests)assert.ok(fs.existsSync(path.resolve(__dirname,'..',source.split('?')[0])),source);
  assert.ok(requests.length>400);
});

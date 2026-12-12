const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../piured-engine/js');
function environment(){
  const ctx=vm.createContext({window:{},matchMedia:()=>({matches:false})});
  for(const file of ['Engine.js','GameObjects/GameObject.js','GameObjects/StepNotes/StepNote.js','GameObjects/StepNotes/Hold.js'])
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
  return ctx;
}
test('static notes initialize without per-frame work; animated objects retain registration order',()=>{
  const ctx=environment();
  const result=vm.runInContext(`
    const engine=Object.create(Engine.prototype);engine._readyList=[];engine._updateList=[];
    const calls=[],resources={constructStepNote:()=>({}),constructHoldExtensible:()=>({})};
    class Animated extends GameObject {ready(){calls.push('ready');}update(){calls.push('update');}}
    const first=new Animated(resources),notes=Array.from({length:1000},(_,i)=>new StepNote(resources,1,0,i,'PHOENIX2'));
    const hold=new Hold(resources,1,'PHOENIX2'),last=new Animated(resources);
    engine.performReady();for(const object of engine._updateList)object.update();
    ({notesReady:notes.every(note=>note.pressed===false),ready:engine._readyList.length,
      updates:engine._updateList.length,order:engine._updateList[0]===first&&engine._updateList[1]===last,calls});
  `,ctx);
  assert.equal(result.notesReady,true);assert.equal(result.ready,1003);
  assert.equal(result.updates,2);assert.equal(result.order,true);
  assert.deepEqual(Array.from(result.calls),['ready','ready','update','update']);
});
test('drawing buffer stays within desktop/mobile budgets without changing native low-density rendering',()=>{
  const ctx=environment();
  for(const [width,height,dpr,mobile,expected] of [
    [1280,800,1,false,1],[1920,1080,3,false,2],[3840,2160,2,false,1],
    [390,844,3,true,2],[1280,800,2,true,Math.sqrt(1920*1080/(1280*800))],
    [3840,2160,1,true,.5]
  ]){
    Object.assign(ctx.window,{innerWidth:width,innerHeight:height,devicePixelRatio:dpr});
    ctx.matchMedia=()=>({matches:mobile});
    const ratio=vm.runInContext('Engine.prototype.renderPixelRatio()',ctx);
    assert.equal(ratio,expected);
    assert.ok(width*height*ratio*ratio<=(mobile?1920*1080:3840*2160)+.01);
  }
});
test('visual preparation waits for textures and compiles before gameplay, with a bounded fallback',async()=>{
  const ctx=environment();let release,deadline,compiled=0,cleared=0;
  ctx.PNGTexture=class{constructor(){this.ready=new Promise(resolve=>release=resolve);}};
  ctx.setTimeout=fn=>{deadline=fn;return 1;};ctx.clearTimeout=()=>cleared++;
  ctx.compile=()=>compiled++;
  vm.runInContext(`const visualEngine=Object.create(Engine.prototype);
    visualEngine.renderer={compile};visualEngine.scene={};visualEngine.camera={};
    visualEngine.stage={_resourceManager:{_textureDict:{skin:{tap:new PNGTexture()}}}};`,ctx);
  const ready=vm.runInContext('visualEngine.prepareVisuals()',ctx);
  assert.equal(compiled,0);release(true);await ready;
  assert.equal(compiled,1);assert.equal(cleared,1);
  vm.runInContext('visualEngine.stage._resourceManager._textureDict={missing:new PNGTexture()}',ctx);
  const missing=vm.runInContext('visualEngine.prepareVisuals()',ctx);
  deadline();await missing;
  assert.equal(compiled,2);assert.equal(cleared,2);
  vm.runInContext('visualEngine.paused=true',ctx);
  const paused=vm.runInContext('visualEngine.prepareVisuals()',ctx);deadline();await paused;
  assert.equal(compiled,2);
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
function app({restoring=false,offline=false}={}){
  const sounds=[],images=[],events={},idle=[];
  let active=0,peak=0;
  class Audio{
    constructor(){this.listeners={};this.loads=0;sounds.push(this);}
    addEventListener(name,fn){this.listeners[name]=fn;}
    load(){this.loads++;}
  }
  class Image{
    constructor(){images.push(this);}
    async decode(){active++;peak=Math.max(peak,active);await new Promise(resolve=>setTimeout(resolve,1));active--;}
  }
  const ctx=vm.createContext({Audio,Image,navigator:{onLine:!offline},
    document:{documentElement:{classList:{contains:()=>restoring}}},
    addEventListener:(name,fn)=>events[name]=fn,requestIdleCallback:fn=>idle.push(fn)});
  vm.runInContext(readFileSync(require.resolve('../assets/js/result-assets.js'),'utf8'),ctx);
  return {ctx,sounds,images,events,idle,peak:()=>peak};
}
test('normal opening defers result assets and shares each audio element',()=>{
  const {ctx,sounds,images}=app(),api=ctx.PiuResultAssets;
  assert.equal(sounds.length,0);assert.equal(images.length,0);
  assert.equal(api.audio('theme'),api.audio('theme'));
  assert.equal(sounds[0].preload,'none');assert.equal(sounds[0].loop,true);
  assert.equal(sounds[0].loads,0);
});
test('returning result primes audio before interface scripts and bounds image decoding',async()=>{
  const {ctx,sounds,images,peak}=app({restoring:true});
  assert.equal(sounds.length,3);assert.ok(sounds.every(sound=>sound.preload==='auto'&&sound.loads===1));
  await ctx.PiuResultAssets.prepare();
  assert.equal(images.length,32);assert.equal(peak(),4);
  await ctx.PiuResultAssets.prepare();
  assert.equal(images.length,32);assert.ok(sounds.every(sound=>sound.loads===1));
});
test('offline warming waits for idle, coalesces events and does not start playback',async()=>{
  const {ctx,events,idle,sounds}=app({offline:true});
  events.offline();events['piu:downloadschange']();
  assert.equal(idle.length,1);assert.equal(sounds.length,0);
  idle.shift()();await ctx.PiuResultAssets.prepare();
  assert.equal(sounds.length,3);assert.ok(sounds.every(sound=>sound.loads===1));
});
test('failed audio may retry while already prepared sounds are left intact',async()=>{
  const {ctx,sounds}=app();await ctx.PiuResultAssets.prepare();
  const theme=ctx.PiuResultAssets.audio('theme');theme.listeners.error();
  await ctx.PiuResultAssets.prepare();assert.equal(theme.loads,2);
  assert.ok(sounds.filter(sound=>sound!==theme).every(sound=>sound.loads===1));
});

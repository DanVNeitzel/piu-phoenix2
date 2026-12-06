const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'../piured-engine/js');
const context = vm.createContext({performance:{now:()=>0},TWEEN:{update(){} }});
vm.runInContext('class GameObject {}',context);
for(const file of ['Engine.js',...['Point','Interval','Curve','Second2Beat','Second2Displacement',
  'SongTime2Second','Beat2Speed','BeatManager'].map(name=>'GameObjects/BeatManager/'+name+'.js')])
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
const {Engine,VisualClock,BeatManager} = vm.runInContext('({Engine,VisualClock,BeatManager})',context);

function fakeEngine(){
  const counts={draw:0,input:0,update:0,frame:0,reset:0};
  const engine=Object.create(Engine.prototype);
  Object.assign(engine,{clock:{getDelta:()=>1/75},_inputFrameLogList:[],
    _inputList:[{input(){counts.input++;}}],
    _updateList:[{update(){counts.update++;},resetVisualClock(){counts.reset++;}}],
    renderer:{render(){counts.draw++;}},onFrame(){counts.frame++;},
    song:{setNewPlayBackSpeed(){}},stage:{setNewPlayBackSpeed(){}}});
  return {engine,counts};
}

test('draws and processes input on every display callback at 60 through 240 Hz',()=>{
  for(const hz of [60,75,120,144,165,240]){
    const {engine,counts}=fakeEngine();
    for(let i=0;i<hz*2;i++)engine.render(i*1000/hz);
    for(const kind of ['draw','input','update','frame'])assert.equal(counts[kind],hz*2,`${hz} Hz ${kind}`);
  }
});

test('pausing freezes the engine and reanchors the visual clock once on resume',()=>{
  const {engine,counts}=fakeEngine();
  engine.render(0);engine.paused=true;
  engine.render(20);engine.render(2000);
  assert.equal(counts.draw,1);assert.equal(counts.input,1);
  engine.paused=false;engine.render(2013);engine.render(2026);
  assert.equal(counts.reset,1);assert.equal(counts.draw,3);
});

test('quantized audio produces smooth, bounded motion at every refresh rate',()=>{
  for(const hz of [60,75,120,144,165,240])for(const rate of [.8,1,1.2,2]){
    const clock=new VisualClock();clock.reset();
    let previous,rawVariance=0,smoothVariance=0;
    for(let i=0;i<hz*10;i++){
      const seconds=i/hz,raw=Math.floor(seconds/.0106666667)*.0106666667*rate;
      const visual=clock.sample(raw,seconds*1000,rate);
      assert.ok(Math.abs(visual-raw)<.015*rate,`${hz} Hz sync error`);
      if(previous){
        assert.ok(visual>=previous.visual);
        if(seconds>2){
          const expected=rate/hz;
          rawVariance+=(raw-previous.raw-expected)**2;
          smoothVariance+=(visual-previous.visual-expected)**2;
        }
      }
      previous={visual,raw};
    }
    assert.ok(smoothVariance<rawVariance*.01,`${hz} Hz ${rate}x motion variance`);
  }
});

test('suspension, long gaps, offset jumps and rate changes reanchor without accumulated drift',()=>{
  const clock=new VisualClock();clock.reset();
  assert.equal(clock.sample(1,0,1),1);
  clock.sample(1.01,13.3,1);
  assert.equal(clock.sample(1.01,26.6,1,false),1.01);
  clock.reset();assert.equal(clock.sample(1.01,2000,1),1.01);
  assert.equal(clock.sample(4,5000,1),4);
  assert.equal(clock.sample(4.01,5013,1.2),4.01);
  assert.equal(clock.sample(2,5026,1.2),2);
});

test('chart stops, delays, warps, BPM and speed changes retain their timing semantics',()=>{
  let audio=0;
  const song={getCurrentAudioTime:()=>audio,getTickCountAtBeat:()=>4,
    getBMPs:()=>[[0,120],[16,180]],getScrolls:()=>[[0,1],[18,.5]],
    getStops:()=>[[4,.5]],getDelays:()=>[[8,.25]],getWARPS:()=>[[12,2]],
    getSpeeds:()=>[[0,1,0,0],[16,2,4,0]],context:{state:'running'}};
  const manager=new BeatManager(null,song,0,4,.02,1);
  manager.ready();
  const frames=[];
  for(let i=0;i<75*10;i++){
    audio=Math.floor(i/75/.0106666667)*.0106666667;
    manager.update(1/75,i*1000/75);
    // Judgments use the unfiltered audio timeline, including input compensation.
    const expected=manager.songTime2Second.scry(audio-.02).y;
    assert.ok(Math.abs(manager.currentAudioTime-expected)<1e-9);
    frames.push({time:i/75,beat:manager.visualBeat,y:manager.visualYDisplacement,
      speed:manager.getCurrentSpeed(manager.visualBeat)});
  }
  for(const [from,to,beat] of [[2.1,2.4,4],[4.57,4.7,8]]){
    const stopped=frames.filter(frame=>frame.time>=from&&frame.time<=to);
    assert.ok(stopped.every(frame=>Math.abs(frame.beat-beat)<.00001),'stop/delay stays still');
  }
  assert.ok(frames.some((frame,i)=>i&&frame.beat-frames[i-1].beat>1.9),'warp jumps immediately');
  assert.ok(frames.some(frame=>frame.speed>1&&frame.speed<2),'SPEEDS transition still animates');
  const before=frames.filter(frame=>frame.beat>16.2&&frame.beat<17.8);
  const after=frames.filter(frame=>frame.beat>18.2&&frame.beat<19.8);
  const velocity=list=>(list.at(-1).y-list[0].y)/(list.at(-1).time-list[0].time);
  assert.ok(Math.abs(velocity(after)/velocity(before)-.5)<.03,'SCROLLS change remains effective');
  manager.updateOffset(.25);
  manager.update(.001,10001);
  assert.equal(manager.visualClock.time,manager._currentAudioTime,'explicit offset reanchors immediately');
});

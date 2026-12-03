const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'../piured-engine/js');

function setup({bpms=[[0,120]],ticks=[[0,4]],autoplay=false,held=()=>false,warps=[]}={}){
    const context=vm.createContext({console});
    vm.runInContext(`class GameObject{};class StepHold{constructor(start,end,kind='dl'){this.beginTimeStamp=start;this.endTimeStamp=end;this.kind=kind;this.padId='0';this.pressed=false;}}`,context);
    for(const file of ['Structs/Holds.js','Structs/HoldsState.js','GameObjects/Sequence/StepInfo.js',
        'GameObjects/Sequence/SeqLog/Id.js','GameObjects/BeatManager/Point.js','GameObjects/BeatManager/Interval.js',
        'GameObjects/BeatManager/Curve.js','GameObjects/BeatManager/Second2Beat.js',
        'GameObjects/BeatManager/BeatManager.js','GameObjects/Sequence/StepQueue.js']){
        vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
    }
    const classes=vm.runInContext('({StepQueue,StepInfo,StepHold,Second2Beat,BeatManager})',context);
    const stats={p:0,m:0};
    const clock={currentAudioTime:0,level:0,second2beat:new classes.Second2Beat(bpms),
        song:{getTickCounts:()=>ticks,getTickCountAtBeat:(_,beat)=>ticks.filter(([from])=>from<=beat).at(-1)?.[1]??4},
        isNoteInWarp:beat=>warps.some(([start,length])=>beat>=start&&beat<start+length)};
    const queue=new classes.StepQueue(null,{playerConfig:{autoplay},animateReceptorFX(){},removeStep(){},
        judgment:{miss:(n=1)=>stats.m+=n,perfect:(n=1)=>stats.p+=n}},
        {getPadIds:()=>['0'],isHeld:()=>held(clock.currentAudioTime)},clock,.18,{logRemoveStep(){},logAnimateReceptorFX(){}});
    function load(rows){queue.stepQueue=rows.map(([time,notes])=>new classes.StepInfo(notes,time));queue.cleanUpStepQueue();}
    function hold(start,end,kind='dl'){return new classes.StepHold(start,end,kind);}
    function tap(){return {kind:'c',padId:'0',pressed:false};}
    function run(fps,end=4,delta=1/fps){
        for(let frame=0;frame<=Math.floor(end*fps);frame++){clock.currentAudioTime=frame/fps;queue.update(delta);}
        queue.finishAtSongEnd(end);return {...stats,total:stats.p+stats.m};
    }
    return {context,classes,queue,clock,stats,load,hold,tap,run};
}

test('same chart has the same judgment total at different FPS and input outcomes',()=>{
    for(const fps of [5,20,30,60,75,120,144,240]){
        for(const options of [{},{held:()=>true},{autoplay:true},{held:t=>t<1.8}]){
            const s=setup(options);
            s.load([[.25,[s.tap(),s.tap()]],[1,[s.hold(1,3)]],[3.5,[s.tap()]]]);
            const result=s.run(fps);
            assert.equal(result.total,18,JSON.stringify({fps,options,result}));
            if(options.autoplay)assert.equal(result.p,18);
            if(!options.held&&!options.autoplay)assert.equal(result.m,18);
        }
    }
});

test('overlapping and adjacent holds share a continuous tick run; gaps restart it',()=>{
    const s=setup();
    s.load([[1,[s.hold(1,2)]],[1.5,[s.hold(1.5,2.5,'ur')]],[2.5,[s.hold(2.5,3)]],[3.5,[s.hold(3.5,3.75)]]]);
    assert.equal(s.run(60).m,18);
});

test('BPM and TICKCOUNTS changes produce deterministic ticks in chart beats',()=>{
    for(const fps of [10,30,60,144]){
        // 0..2 beats at 4 ticks/beat + 2..4 beats at 8 ticks/beat.
        const s=setup({bpms:[[0,120],[2,240]],ticks:[[0,4],[2,8]]});
        s.load([[0,[s.hold(0,1.5)]]]);
        assert.equal(s.run(fps,2).m,24);
    }
});

test('warped ticks are skipped and zero-tick segments do not add judgments',()=>{
    const s=setup({ticks:[[0,4],[2,0],[3,4]],warps:[[1,1]]});
    s.load([[0,[s.hold(0,2)]]]);
    assert.equal(s.run(60,2.5).m,8);
});

test('slow frames drain all crossed rows and the natural ending flushes final judgments once',()=>{
    const s=setup();
    s.load([[.1,[s.tap()]],[.2,[s.tap()]],[.3,[s.hold(.3,1)]],[.4,[s.tap()]],[1,[s.tap()]]]);
    s.clock.currentAudioTime=.95;s.queue.update(.95);
    assert.equal(s.stats.m,8); // Three tap rows + five hold ticks.
    s.queue.finishAtSongEnd(1.05);
    assert.equal(s.stats.m,9);
    s.queue.finishAtSongEnd(1.05);
    assert.equal(s.stats.m,9);
});

test('missed hold heads do not add a tap and short holds do not fabricate ticks',()=>{
    const s=setup();s.load([[1,[s.hold(1,1.01)]]]);
    assert.equal(s.run(30,2).total,0);
});

test('head grace defers ticks without losing or duplicating them',()=>{
    const s=setup({ticks:[[0,16]],held:t=>t>=1.1});
    s.load([[1,[s.hold(1,2)]]]);
    assert.equal(s.run(60,2.5).p,32);
    assert.equal(s.stats.m,0);
});

test('audio clock advances judgments independently of render delta, including playback changes',()=>{
    const s=setup();let now=-.1;
    const clock=Object.create(s.classes.BeatManager.prototype);
    Object.assign(clock,{song:{getCurrentAudioTime:()=>now,getTickCountAtBeat:()=>4},level:0,customOffset:0,
        keyBoardLag:.02,playBackSpeed:1,second2beat:s.clock.second2beat,
        songTime2Second:{scry:t=>({y:t})},second2displacement:{scry:()=>({y:0})},bpmList:[[0,120]]});
    clock.ready();clock.update(0);
    now=.5;clock.update(.001);assert.ok(Math.abs(clock.currentAudioTime-.48)<1e-9);
    clock.playBackSpeed=2;now=.75;clock.update(9);assert.ok(Math.abs(clock.currentAudioTime-.98)<1e-9);
    now=.75;clock.update(1);assert.ok(Math.abs(clock.currentAudioTime-.98)<1e-9);
});

test('natural audio ending flushes judgments before disposal and reporting; manual stop does not',()=>{
    const context=vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(root,'Engine.js'),'utf8'),context);
    vm.runInContext(fs.readFileSync(path.join(root,'Song/Song.js'),'utf8'),context);
    const {Engine,Song}=vm.runInContext('({Engine,Song})',context),events=[];
    const engine=Object.create(Engine.prototype);
    Object.assign(engine,{stage:{finishJudgments:()=>events.push('flush'),retrievePerformancePlayerStages:()=>{events.push('read');return [42];}},
        removeFromDOM:()=>events.push('remove'),freeEngineResources:()=>events.push('dispose'),_onStageCleared:value=>events.push(value[0])});
    context.engine=engine;
    Song.prototype.playBackEnded.call({context:{close:()=>events.push('close-audio')}});
    assert.deepEqual(events,['flush','remove','dispose','read',42,'close-audio']);
    events.length=0;engine.stop();assert.deepEqual(events,['remove','dispose','read',42]);
});

test('optional real SSC replay stays identical across FPS',{
    skip:!process.env.PIU_REGRESSION_CHART
},()=>{
    const results=[];
    for(const fps of [20,30,50,60,75,90,120,144,240])for(const autoplay of [false,true]){
        const s=setup({autoplay});
        vm.runInContext(fs.readFileSync(path.join(root,'pegjs-ssc-parser/parser/SSCParserClient.js'),'utf8'),s.context);
        const chart=s.context.sscParser.parse(fs.readFileSync(process.env.PIU_REGRESSION_CHART,'utf8')).levels
            .find(l=>l.STEPSTYPE==='pump-single'&&+l.METER===11);
        s.clock.second2beat=new s.classes.Second2Beat(chart.BPMS);
        s.clock.song.getTickCounts=()=>chart.TICKCOUNTS;
        s.clock.song.getTickCountAtBeat=(_,beat)=>chart.TICKCOUNTS.filter(([from])=>from<=beat).at(-1)?.[1]??4;
        const rows=[],holds={},keys=['dl','ul','c','ur','dr'];let last=0;
        chart.NOTES.forEach((bar,i)=>bar.forEach((notes,j)=>{
            const time=s.clock.second2beat.reverseScry(4*i+4*j/bar.length).x,list=[];
            notes.forEach((note,k)=>{
                if(note==='1')list.push({...s.tap(),kind:keys[k]});
                if(note==='2'){const hold=s.hold(time,time,keys[k]);holds[k]=hold;list.push(hold);}
                if(note==='3'&&holds[k]){holds[k].endTimeStamp=time;delete holds[k];}
            });
            if(list.length)rows.push([time,list]);if(notes.some(n=>n!=='0'))last=time;
        }));
        s.load(rows);results.push({fps,autoplay,...s.run(fps,last+2)});
    }
    assert.ok(results.every(result=>result.total===results[0].total&&
        (result.autoplay?result.m===0:result.p===0)),JSON.stringify(results));
    console.log('Lifestreaming S11 replay:',results);
});

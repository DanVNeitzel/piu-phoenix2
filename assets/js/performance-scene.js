/* Real engine, local synthetic chart and a silent visual clock; no saved game. */
'use strict';
let engine=null;
(async function(){
  const token=new URLSearchParams(location.search).get('token');
  if(parent===window||!token)return;
  const send=detail=>parent.postMessage({type:'piu-performance',token,...detail},location.origin);
  let disposed=false,frame=null,timer=null;
  function dispose(){
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);clearTimeout(timer);
    if(engine){engine.freeEngineResources();engine.renderer.forceContextLoss();engine=null;}
  }
  addEventListener('pagehide',dispose);
  addEventListener('visibilitychange',()=>{if(document.hidden){send({cancelled:true});dispose();}});
  addEventListener('resize',()=>{send({cancelled:true});dispose();});
  try{
    const metrics=globalThis.PiuPerformanceMetrics;
    if(typeof metrics?.summarize!=='function')throw new Error('O módulo de medição não foi carregado. Atualize a interface e tente novamente.');
    await preloadEngineShaders('piured-engine/');if(disposed)return;
    // 180 BPM, eighth notes with chords and holds; long enough for all samples.
    const rows=['1100000000','0000001100','0020000000','0000000011','0001100000','1000000001','0030000000','0000011000'];
    const path='__performance__.ssc';
    window.PIU_SSC={path,text:'#TITLE:Performance;\n#MUSIC:none.wav;\n#BPMS:0=180;\n#OFFSET:0;\n#NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:20;\n#NOTES:\n'+Array.from({length:48},()=>rows.join('\n')).join(',\n')+'\n;'};
    let resolveReady,rejectReady;
    const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
    THREE.DefaultLoadingManager.onLoad=resolveReady;
    THREE.DefaultLoadingManager.onError=address=>rejectReady(new Error('Recurso indisponível: '+address));
    engine=new Engine({persistPreferences:false});engine.setCameraPosition(0,-7,20);
    engine.renderer.domElement.addEventListener('webglcontextlost',()=>{if(!disposed){send({error:'O contexto gráfico foi perdido. Tente novamente.'});dispose();}});
    engine.configureStage(new StageConfig(path,'',1,0,'piured-engine/',['PHOENIX2']));
    const keys={dl:'z',ul:'q',c:'s',ur:'e',dr:'c'};
    const player=new PlayerConfig(new KeyInputConfig(keys,{dl:'v',ul:'r',c:'g',ur:'y',dr:'n'}),'PHOENIX2',0,3);
    player.autoplay=true;engine.addPlayer(player);engine.addToDOM('benchmark-stage');
    if(!engine.stage._bg){
      const background=new Background(engine.stage._resourceManager,engine.stage._playerStages[0].beatManager);
      engine.stage._bg=background;
      background.object.position.set(0,-3,-1);engine.stage.object.add(background.object);
    }
    timer=setTimeout(()=>rejectReady(new Error('Os recursos demoraram demais para carregar.')),30000);
    await ready;clearTimeout(timer);if(disposed)return;
    engine.performReady();
    // Audio decoding and permissions are deliberately outside this graphics test.
    const began=performance.now();
    engine.song.getCurrentAudioTime=()=>Math.max(0,(performance.now()-began)/1000);
    engine.song.setNewPlayBackSpeed=()=>{};
    const samples=[];let previous=null,lastReport=began;
    function draw(now){
      if(disposed)return;
      try{
        const warm=now-began<2000;
        engine.render(now);
        const completed=performance.now();
        if(!warm&&previous!==null)samples.push(completed-previous);
        previous=warm?null:completed;
        if(completed-lastReport>=500){
          const recent=metrics.summarize(samples.slice(-60));
          send({progress:true,warm,fps:recent?.fps||0,remaining:Math.max(0,Math.ceil((12000-(completed-began))/1000))});lastReport=completed;
        }
        if(completed-began>=12000){
          const result=metrics.summarize(samples);
          if(!result)throw new Error('Não foi possível medir os frames.');
          send({result:{...result,width:engine.renderer.domElement.width,height:engine.renderer.domElement.height}});dispose();return;
        }
        frame=requestAnimationFrame(draw);
      }catch(error){send({error:error.message});dispose();}
    }
    frame=requestAnimationFrame(draw);
  }catch(error){if(!disposed)send({error:error.message});dispose();}
})();

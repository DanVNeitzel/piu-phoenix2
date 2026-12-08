/* Local review fixture only: real result renderer, simulated rival and rematch. */
(function(root){
  let state;
  const success={p:264,gr:37,go:5,b:0,m:1,maxCombo:256,kcal:12.345};
  const failure={p:0,gr:0,go:0,b:0,m:307,maxCombo:0,broken:true};
  root.initializeResultPreview=async function(){
    await new Promise((resolve,reject)=>{
      const started=Date.now();
      function ready(){
        if(typeof chart_level!=='undefined'&&chart_level!==null&&root.PiuResults){resolve();return;}
        if(Date.now()-started>20000){reject(new Error('A biblioteca da prévia não carregou.'));return;}
        setTimeout(ready,100);
      }
      ready();
    });
    document.getElementById('arcade-insert').click();loginContinue(false);await selectionReady;
  };
  root.showResultPreview=function(outcome='win',timing=false){
    const player=PiuProfiles.list().find(p=>p.name==='SirDaniel')||PiuProfiles.create('SirDaniel',PiuProfiles.avatars[0]);PiuProfiles.select(player.id);
    const config={...createSingleConfig(),playMode:'full',basicDifficulty:'',scrollMode:'auto',autoVelocity:600,noteskin:'PHOENIX2',bga:'dark',playback:1};
    const normal=outcome==='normal',won=outcome!=='loss';
    const opponent={name:'Jogador Teste',title:'BEGINNER',avatar:'assets/img/phx2/avatars/shop/freedom-dive.webp',result:won?failure:success};
    state={status:'finished',round:1,outcome:won?'win':'loss',opponent,rematch:{supported:true,requested:false}};
    PiuPeer.current=()=>({id:'result-preview',closed:false,now:()=>Date.now(),clockOffset:0,request:async action=>{
      if(action==='rematch')state.rematch.requested=true;
      if(action==='decline-rematch')state.rematch.declined=true;
      return structuredClone(state);
    }});
    if(!normal)config.online={transport:'webrtc',matchId:'result-preview',round:1,band:'single:10',opponentProfile:opponent};
    const result={...config.record,title:'Naissance',artist:'BanYa',level:10,background_path:null,banner_path:null,config,
      performance:won?success:failure,score:won?934996:0,broken:!won,coins:won?25:0,newRecord:won,previousBest:null,
      ability:won?{total:3677,gain:87}:null,noteTiming:timing?{fast:80,onTime:200,late:27,averageMs:-3}:null,
      onlineResult:normal?undefined:{opponent:{result:opponent.result}}};
    PiuResults.show(result);PiuResults.finishCount();if(!normal)void PiuOnline.showResult(result);
    return result;
  };
})(globalThis);

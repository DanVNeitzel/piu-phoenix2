/* Central title requirements. No title depends on an equipped title or ranking position. */
(function(root){
  'use strict';
  const cuts={
    intermediate:Array.from({length:10},(_,i)=>5000+i*1000),
    advancedSingle:Array.from({length:10},(_,i)=>15000+i*250),
    advancedDouble:Array.from({length:10},(_,i)=>15000+i*300),
    expertSingle:[17500,17700,17900,18100,18300,18500,18600,18700,18800,18900],
    expertDouble:[18000,18200,18400,18600,18800,19000,19100,19200,19300,19400]
  };
  const tiers=[['BRONZE',10000,500],['SILVER',12500,500],['GOLD',15000,200],['PLATINUM',16000,200],['DIAMOND',17000,200],['RED BERYL',18000,200],['ALEXANDRITE',19000,200],['ABYSS ABSOLUTE',20000,0]];
  const catalog=[{id:'beginner',name:'BEGINNER',kind:'default',requirement:'Título inicial.'}];
  for(const [mode,tag,master] of [['single','S',19000],['double','D',19500]]){
    for(const [series,values] of [['INTERMEDIATE',cuts.intermediate],['ADVANCED',cuts[mode==='single'?'advancedSingle':'advancedDouble']],['EXPERT',cuts[mode==='single'?'expertSingle':'expertDouble']]]){
      values.forEach((points,i)=>catalog.push({id:mode+'-'+series.toLowerCase()+'-'+(i+1),name:'['+tag+'] '+series+' LV.'+(i+1),kind:'rating',mode,points,requirement:points.toLocaleString('pt-BR')+' pontos no Top 50 '+mode+'.'}));
    }
    catalog.push({id:mode+'-master',name:mode.toUpperCase()+' MASTER',kind:'rating',mode,points:master,requirement:master.toLocaleString('pt-BR')+' pontos no Top 50 '+mode+'.'});
  }
  tiers.forEach(([name,points])=>catalog.push({id:'total-'+name.toLowerCase().replaceAll(' ','-'),name:name==='ABYSS ABSOLUTE'?name:'[P.B] '+name,kind:'rating',mode:'total',points,requirement:points.toLocaleString('pt-BR')+' pontos no Top 50 geral.'}));
  const challenges=[
    {id:'twist-s-1',name:'[TWIST S] LV.1',kind:'skill',series:'twist-s',chart:{ssc:'./Songs/17-PRIME/(1) 1430 - Scorpion King/1430 - Scorpion King.ssc',chart:3,type:'pump-single',level:'15'},minimumScore:990000,requirement:'Stage Pass com SSS ou melhor em Scorpion King S15 (PRIME).'},
    {id:'exceed2-single-boss',name:'[EXCEED2] SINGLE BOSS BREAKER',kind:'boss',chart:null,minimumPlate:'RG',unavailable:'Canon D S20 não consta da biblioteca local: o SSC disponível contém somente S3, S7 e S10.',requirement:'Stage Pass com Rough Game ou melhor em Canon D S20.'},
    {id:'gold-member',name:'GOLD MEMBER',kind:'plays',points:100,requirement:'100 partidas no contador de partidas do jogador.'},
    ...[[1000,'LV.1'],[12000,'ADVANCED'],[14000,'EXPERT'],[16000,'MASTER']].map(([points,label])=>({id:'coop-'+points,name:'[CO-OP] '+label,kind:'coop',points,requirement:points.toLocaleString('pt-BR')+' pontos no rating próprio de CO-OP.',unavailable:'O projeto ainda não calcula rating próprio de CO-OP.'})),
    {id:'legacy',name:'LEGACY',kind:'legacy',requirement:'Conquista anterior importada e vinculada a este jogador.',unavailable:'Não há importador de conquistas anteriores com vínculo de jogador.'}
  ];
  catalog.push(...challenges);
  const key=(name,profileId)=>root.PiuProfiles?.storageKey(name,profileId)||name;
  const eligible=r=>r && !LocalRecords.isBroken(r) && r.passed!==false && r.autoplay!==true && r.config?.autoplay!==true && !r.coop && !r.config?.coop && (r.playback??1)===1;
  function badge(total){
    if(!Number.isSafeInteger(total)||total<10000)return null;
    let index=tiers.findLastIndex(t=>total>=t[1]);
    const [name,start,step]=tiers[index],level=step?Math.min(5,1+Math.floor((total-start)/step)):null;
    const number=index===7?36:index*5+level;
    const extension=number<5||number===33?'svg':'png';
    const path='assets/img/phx2/pumpbility_rank/pumbility_'+String(number).padStart(2,'0')+'.'+extension;
    return {id:name+'-'+(level||''),label:name+(level?' '+level:''),icon:root.PiuImageAssets?.resolve(path)||path,
      nextAt:index===7?null:level<5?start+level*step:tiers[index+1][1]};
  }
  function snapshot(){
    if(!root.PiuProfiles.hasProgression())return {records:[],ratings:LocalRecords.ratings([]),plays:0};
    const records=LocalRecords.read(),ratings=LocalRecords.ratings(records);
    const plays=Math.max(0,Number(localStorage.getItem(key('last_playCount')))||0);
    // Bests and historical clears both count; a later higher score must not erase a challenge clear.
    const history=root.PiuProfiles.readHistory();
    return {records:records.concat(history),ratings,plays};
  }
  function progress(title,state){
    if(title.unavailable)return {value:0,target:title.points||1,complete:false};
    if(title.kind==='default')return {value:1,target:1,complete:true};
    if(title.kind==='rating'||title.kind==='plays'){
      const value=title.kind==='plays'?state.plays:state.ratings[title.mode].total;
      return {value,target:title.points,complete:value>=title.points};
    }
    const plates=['PG','UG','EG','SG','MG','TG','FG','RG'];
    const complete=state.records.some(r=>eligible(r) && r.ssc===title.chart.ssc && r.chart===title.chart.chart && r.type===title.chart.type && String(r.level)===title.chart.level &&
      (!title.minimumScore||r.score>=title.minimumScore) && (!title.minimumPlate||plates.indexOf(r.plate)>=0 && plates.indexOf(r.plate)<=plates.indexOf(title.minimumPlate)));
    return {value:complete?1:0,target:1,complete};
  }
  function earned(id,profileId){return root.PiuProfiles.hasProgression(profileId)&&(id==='beginner'||localStorage.getItem(key('piu_title_grant:'+id,profileId))!==null);}
  function recalculate(){
    if(!root.PiuProfiles.hasProgression())return [];
    const state=snapshot(),unlocked=[];
    for(const title of catalog){
      if(!earned(title.id)&&progress(title,state).complete){
        // One key per player/title: concurrent recalc cannot append duplicate grants.
        localStorage.setItem(key('piu_title_grant:'+title.id),JSON.stringify({id:title.id,at:new Date().toISOString(),playerId:root.PiuProfiles?.current().id||'guest'}));
        unlocked.push(title.id);
      }
    }
    return unlocked;
  }
  function equipped(profileId){if(!root.PiuProfiles.hasProgression(profileId))return null;const id=localStorage.getItem(key('piu_title_equipped',profileId))||'beginner';return catalog.find(t=>t.id===id&&earned(id,profileId))||catalog[0];}
  function equip(id){if(!catalog.some(t=>t.id===id)||!earned(id))throw new Error('Este título ainda está bloqueado.');localStorage.setItem(key('piu_title_equipped'),id);return equipped();}
  function notify(ids){
    if(!root.PiuProfiles.hasProgression())return;
    const titles=[...new Set(ids||[])].map(id=>catalog.find(t=>t.id===id)).filter(title=>title&&earned(title.id));
    if(root.PiuTitleUnlock){root.PiuTitleUnlock.show(titles);return;}
    const names=titles.map(title=>title.name);
    if(names.length && typeof root.showNotification==='function')root.showNotification('Títulos conquistados: '+names.join(' · '),'success');
  }
  root.PiuTitles={cuts,tiers,catalog,badge,progress,snapshot,recalculate,earned,equipped,equip,notify};
})(globalThis);

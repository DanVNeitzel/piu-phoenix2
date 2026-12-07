/* Personal goals use the same rounded Top 50 calculation as the result screen. */
(function(root){
  'use strict';
  const thresholds=[500000,600000,700000,800000,900000,920000,940000,950000,960000,970000,975000,980000,985000,990000,995000,1000000];
  function suggestions(records=root.LocalRecords.read()){
    const R=root.LocalRecords,unique=new Map();
    for(const record of records){if(R.abilityPoints(record)<=0)continue;const key=R.key(record);if(!unique.has(key)||record.score>unique.get(key).score)unique.set(key,record);}
    const entries=[...unique.values()].map(record=>({record,key:R.key(record),points:R.abilityPoints(record)})).sort((a,b)=>b.points-a.points||b.record.score-a.record.score);
    const total=entries.slice(0,50).reduce((sum,e)=>sum+e.points,0),goals=[];
    for(const {record}of entries){
      if(record.score>=1000000)continue;
      const key=R.key(record),others=entries.slice(0,51).filter(e=>e.key!==key).slice(0,50);
      const otherTotal=others.reduce((sum,e)=>sum+e.points,0),cutoff=others.length===50?others[49].points:0;
      const required=total-otherTotal+cutoff+1;
      if(R.abilityPoints({...record,score:1000000})<required)continue;
      let low=record.score+1,high=1000000;
      while(low<high){const mid=Math.floor((low+high)/2);if(R.abilityPoints({...record,score:mid})>=required)high=mid;else low=mid+1;}
      const targetScore=Math.max(low,thresholds.find(score=>score>record.score)||1000000);
      const gain=otherTotal+Math.max(0,R.abilityPoints({...record,score:targetScore})-cutoff)-total;
      goals.push({key,record,targetScore,gain,grade:R.grade(targetScore),minimumScore:low});
    }
    return goals.sort((a,b)=>(a.targetScore-a.record.score)-(b.targetScore-b.record.score)||b.gain-a.gain||a.record.title.localeCompare(b.record.title));
  }
  function choose(key){
    if(!root.PiuProfiles.hasProgression())throw new Error('Crie ou selecione um perfil para definir metas.');
    const goal=suggestions().find(g=>g.key===key);if(!goal)throw new Error('Esta meta não está mais disponível. Atualize o perfil.');
    const saved={key,title:goal.record.title,type:goal.record.type,level:goal.record.level,targetScore:goal.targetScore,initialScore:goal.record.score,gain:goal.gain};
    root.localStorage.setItem(root.PiuProfiles.storageKey('piu_pumbility_goal_v1'),JSON.stringify(saved));return saved;
  }
  root.PiuLocalData.register(key=>/^piu_pumbility_goal_v1(?::player:[a-zA-Z0-9-]+)?$/.test(key),saved=>
    saved && typeof saved.key==='string' && Number.isInteger(saved.initialScore) && saved.initialScore>=0 &&
    Number.isInteger(saved.targetScore) && saved.targetScore<=1000000 && saved.targetScore>saved.initialScore);
  function active(records=root.LocalRecords.read()){
    if(!root.PiuProfiles.hasProgression())return null;
    const raw=root.localStorage.getItem(root.PiuProfiles.storageKey('piu_pumbility_goal_v1'));if(!raw)return null;
    const saved=JSON.parse(raw);
    if(!saved||typeof saved.key!=='string'||!Number.isInteger(saved.initialScore)||saved.initialScore<0||!Number.isInteger(saved.targetScore)||saved.targetScore>1000000||saved.targetScore<=saved.initialScore)throw new Error('Meta local inválida.');
    const currentScore=Math.max(saved.initialScore,...records.filter(r=>root.LocalRecords.key(r)===saved.key&&root.LocalRecords.abilityPoints(r)>0).map(r=>r.score));
    return {...saved,currentScore,completed:currentScore>=saved.targetScore,progress:Math.min(1,Math.max(0,(currentScore-saved.initialScore)/(saved.targetScore-saved.initialScore)))};
  }
  function clear(){if(root.PiuProfiles.hasProgression())root.localStorage.removeItem(root.PiuProfiles.storageKey('piu_pumbility_goal_v1'));}
  root.PiuGoals={suggestions,choose,active,clear};
  if(typeof module!=='undefined')module.exports=root.PiuGoals;
})(globalThis);

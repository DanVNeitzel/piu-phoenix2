/* Personal best grades in song selection and difficulty confirmation. */
(function(root){
  'use strict';
  function refresh(){
    const records=new Map();
    try{
      for(const record of LocalRecords.read()){
        if(LocalRecords.isBroken(record) || record.passed===false || record.autoplay || record.config?.autoplay)continue;
        const key=LocalRecords.key(record);
        if(!records.has(key) || record.score>records.get(key).score)records.set(key,record);
      }
    }catch(_){/* Unavailable records must not prevent browsing songs. */}
    const playback=Number(document.querySelector('.rush-option.focus')?.value || 1);
    document.querySelectorAll('#level .listStep, #ps-levels .ps-orb').forEach(button=>{
      const record=records.get(LocalRecords.key({ssc:sscpath,chart:Number(button.dataset.idx ?? button.dataset.chart),playback}));
      let image=button.querySelector('.selection-grade');
      button.classList.toggle('has-selection-grade',!!record);
      if(!record){image?.remove();return;}
      if(!image){image=document.createElement('img');image.className='selection-grade';button.append(image);}
      const grade=LocalRecords.grade(record.score);
      PiuResults.rank(image,grade);
      image.alt='Melhor grade: '+grade;
      image.title=image.alt;
      image.draggable=false;
    });
  }
  for(const event of ['piu:songready','piu:levelchange','piu:settingschange','piu:recordschanged','piu:confirmationchartsready'])document.addEventListener(event,refresh);
  root.addEventListener('piu-profile-changed',refresh);
  root.addEventListener('storage',refresh);
  refresh();
})(globalThis);

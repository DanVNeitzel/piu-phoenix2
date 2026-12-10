/* Full-screen Phoenix confirmation; all charts, commands and scores are real. */
(function(root) {
  'use strict';
  const modal=document.getElementById('confirmPlayModal');
  const byId=id=>document.getElementById(id);
  const playerBar=byId('playerLog'),playerSlot=byId('ps-player-slot'),playerMode=byId('levelUserGame');
  const commandRail=byId('desktop-options'),commandRailHome=commandRail.parentElement;
  const playerActions=playerBar.querySelectorAll('button[data-bs-toggle="modal"]');
  const playerHome=document.createComment('player bar home');
  playerBar.after(playerHome);
  const state={ssc:null,starting:false,returnFocus:null,charts:[],imageVersion:0};
  let basePlayerMode='',playerPanel=null,returningFromPanel=null;
  let confirmationVersion=0,finishConfirmationSound=null;
  const launch=document.createElement('section');
  launch.id='ps-launch';launch.hidden=true;launch.setAttribute('role','status');
  launch.innerHTML='<div class="ps-launch-art"><img id="ps-launch-image" alt=""><p id="ps-launch-title" hidden></p><div id="ps-launch-badge"></div></div>';
  modal.querySelector('.modal-content').append(launch);
  const confirmationAudio=new Audio('assets/sounds/PHOENIX_2_DONE_SELECT_MUSIC.mp3');
  confirmationAudio.preload='none';confirmationAudio.volume=1;
  const orientation=matchMedia('(orientation:portrait)');
  const isOpen=()=>modal.classList.contains('show');
  let commandSequence='',commandTime=0;
  function openCommand(group='speed',trigger){
    if(!isOpen() || state.starting)return;
    commandSequence='';
    const api=matchMedia('(min-width:1024px) and (orientation:landscape)').matches?root.PiuCommand:root.PiuMobileCommand;
    api?.open(group,trigger);
  }
  const typeName=type=>type==='pump-single'?'SINGLE':type==='pump-halfdouble'?'HALF DOUBLE':'DOUBLE';
  function scoreValue(record) {
    if(typeof record.score==='number') return record.score;
    const value=String(record.score ?? '').trim();
    return /\d/.test(value) && /^[\d.,\s]+$/.test(value)?Number(value.replace(/[.,\s]/g,'')):NaN;
  }
  function error(message) { byId('ps-error').textContent=message;byId('ps-error').hidden=!message; }
  function setStarting(value) {
    state.starting=value;
    byId('ps-screen').inert=value;
    commandRail.inert=value;
    if(!value){modal.classList.remove('ps-leaving');launch.hidden=true;}
    ['ps-confirm','ps-next','ps-enter','ps-back','ps-cancel'].forEach(id=>byId(id).disabled=value);
    modal.setAttribute('aria-busy',String(value));
  }
  function recordPanel(name,record) {
    const valid=record && Number.isFinite(scoreValue(record));
    byId('ps-'+name+'-data').hidden=!valid;byId('ps-'+name+'-empty').hidden=!!valid;
    if(!valid) return;
    const score=Math.max(0,Math.min(1000000,Math.floor(scoreValue(record))));
    const broken=LocalRecords.isBroken(record),grade=LocalRecords.grade(score);
    byId('ps-'+name+'-score').textContent=String(score).padStart(7,'0');
    PiuResults.rank(byId('ps-'+name+'-grade'),grade,broken);
    PiuResults.plate(byId('ps-'+name+'-plate'),String(record.plate || '').toUpperCase(),broken || record.passed===false);
    byId('ps-'+name+'-status').textContent=broken?'STAGE BREAK OFF':name==='best'?'RECORDE PESSOAL':record.passed===false?'SEM CLEAR':'STAGE PASS';
    byId('ps-'+name+'-data').title=record.date && Number.isFinite(Date.parse(record.date))?new Date(record.date).toLocaleString((window.PiuI18n?.language || 'pt-BR')):'';
  }
  function refreshRecords() {
    if(!selsong?.levels[chart_level] || !sscpath) return;
    const playback=Number(document.querySelector('.rush-option.focus')?.value || 1);
    const chart={ssc:sscpath,chart:chart_level,playback};
    let best=null,last=null;const problems=[];
    try { best=LocalRecords.best(chart); } catch(_) { problems.push('Não foi possível ler o recorde local.'); }
    try {
      const history=getHistory();
      if(!Array.isArray(history)) throw new Error('Invalid history');
      last=history.find(row=>row && Number.isFinite(scoreValue(row)) && scoreValue(row)>=0 && scoreValue(row)<=1000000 &&
        LocalRecords.key({ssc:row.ssc || row.ssc_path,chart:row.chart===undefined?undefined:Number(row.chart),playback:Number(row.playback || 1)})===LocalRecords.key(chart)) || null;
    } catch(_) { problems.push('Não foi possível ler a última partida.'); }
    recordPanel('last',last);recordPanel('best',best);error(problems.join(' '));
    return {last,best};
  }
  function centerChart(smooth=false) {
    const selected=byId('ps-levels').querySelector('[aria-pressed="true"]');if(!selected) return;
    const holder=byId('ps-levels');
    holder.scrollTo({left:selected.offsetLeft-(holder.clientWidth-selected.offsetWidth)/2,behavior:smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});
  }
  function updateChart() {
    const level=selsong?.levels[chart_level];if(!level) return;
    const difficulty=window.PiuModes?.difficulty(chart_level);
    const label=difficulty || (level.COOP?'CO-OP':typeName(level.STEPSTYPE));
    PiuLevelArt.badge(byId('ps-large-level'),byId('ps-type'),byId('ps-level'),label,
      level.COOP?'×'+level.COOP.count:String(level.METER).padStart(2,'0'));
    byId('ps-large-level').classList.toggle('ps-coop',!!level.COOP);
    PiuCoop.applyBadge(byId('ps-large-level'),level.COOP);
    if(playerBar.parentElement===playerSlot)
      playerMode.textContent=level.COOP?level.COOP.count+' JOGADORES · EQUIPE':basePlayerMode;
    let panel=byId('ps-coop-panel');
    if(!panel){
      panel=document.createElement('div');panel.id='ps-coop-panel';panel.className='coop-panel';
      const legend=document.createElement('div');legend.className='coop-legend';
      const button=document.createElement('button');button.type='button';button.textContent='CONTROLES CO-OP';
      button.onclick=()=>{const coop=selsong?.levels[chart_level]?.COOP;if(coop)PiuCoop.controls(coop);};
      panel.append(legend,button);modal.querySelector('.ps-scene').append(panel);
    }
    panel.hidden=!level.COOP;PiuCoop.legend(panel.querySelector('.coop-legend'),level.COOP);
    byId('ps-large-level').classList.toggle('ps-double',level.STEPSTYPE!=='pump-single');
    byId('ps-large-level').classList.toggle('ps-half',level.STEPSTYPE==='pump-halfdouble');
    byId('ps-large-level').setAttribute('aria-label',level.COOP?label+' · '+level.COOP.count+' jogadores · nível '+level.METER:label+' '+level.METER);
    byId('ps-levels').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.chart)===chart_level)));
    const display=String(level.DISPLAYBPM || selsong.meta.DISPLAYBPM || '').split(':').map(Number).filter(n=>Number.isFinite(n)&&n>0);
    byId('ps-bpm').textContent='/ BPM '+(display.length?display.join('–'):PiuScroll.referenceBpm(selsong,chart_level));
    window.currentSongData={title:selsong.meta.TITLE,artist:selsong.meta.ARTIST || '',stepType:level.STEPSTYPE,level:level.METER,stepTypeDisplay:label};
    refreshRecords();
  }
  function chooseChart(index) {
    if(state.starting || !state.charts.includes(index)) return;
    change_level(index);updateChart();centerChart(true);
  }
  function renderCharts() {
    state.charts=[...document.querySelectorAll('#level .listStep')].map(el=>Number(el.dataset.idx)).filter(index=>Number.isInteger(index)&&selsong.levels[index]);
    byId('ps-levels').replaceChildren();
    state.charts.forEach(index=>{
      const chart=selsong.levels[index],button=document.createElement('button');button.type='button';
      button.className='ps-orb'+(chart.STEPSTYPE==='pump-single'?'':chart.STEPSTYPE==='pump-halfdouble'?' ps-double ps-half':' ps-double');button.dataset.chart=String(index);
      const meter=String(chart.METER).padStart(2,'0');
      const difficulty=window.PiuModes?.difficulty(index);
      if(difficulty){
        const label=document.createElement('span');
        label.className='basic-orb-label';
        label.textContent=button.dataset.basicDifficulty=difficulty;
        const value=document.createElement('strong');
        value.className='basic-orb-value';
        value.textContent=meter;
        PiuLevelArt.number(value,meter);
        button.append(label,value);
      }else PiuLevelArt.number(button,meter);
      if(chart.COOP){button.classList.add('ps-coop');button.textContent='×'+chart.COOP.count;PiuCoop.applyBadge(button,chart.COOP);}
      button.setAttribute('aria-label',(difficulty || typeName(chart.STEPSTYPE))+' '+chart.METER+(chart.DESCRIPTION?', '+chart.DESCRIPTION:''));
      button.title=[typeName(chart.STEPSTYPE),chart.METER,chart.DESCRIPTION,chart.CREDIT].filter(Boolean).join(' · ');
      if(chart.COOP){button.title='CO-OP · '+chart.COOP.count+' jogadores · nível '+chart.METER;button.setAttribute('aria-label',button.title);}
      button.addEventListener('click',()=>chooseChart(index));byId('ps-levels').append(button);
    });
    document.dispatchEvent(new Event('piu:confirmationchartsready'));
  }
  function renderImage() {
    const folder=sscpath.slice(0,sscpath.lastIndexOf('/')+1);
    const paths=[imgpath,songBanner(song),selsong.meta.BACKGROUND?folder+selsong.meta.BACKGROUND:'',selsong.meta.BANNER?folder+selsong.meta.BANNER:''];
    const candidates=[...new Set(paths.filter(Boolean).map(libraryUrl))],image=byId('ps-background'),version=++state.imageVersion;
    function next() {
      if(version!==state.imageVersion) return;
      const source=candidates.shift();image.hidden=!source;
      if(source) image.src=source;
    }
    image.onerror=next;next();
  }
  function populate() {
    if(!selsong?.levels[chart_level] || !mp3path || !sscpath) return false;
    state.ssc=sscpath;
    byId('ps-title').textContent=selsong.meta.TITLE || song.name;
    byId('ps-artist').textContent=selsong.meta.ARTIST || '';
    renderCharts();updateChart();renderImage();return true;
  }
  function close() {
    if(state.starting)return;
    bootstrap.Modal.getInstance(modal)?.hide();
  }
  function restorePlayerBar() {
    playerHome.before(playerBar);
    playerMode.textContent=basePlayerMode;
    playerActions.forEach(button=>button.setAttribute('data-bs-toggle','modal'));
  }
  // Bootstrap permits one modal at a time. Keep the chart selected while a player panel is open.
  playerBar.addEventListener('click',event=>{
    if(!isOpen())return;
    const trigger=event.target.closest('button[data-bs-target]');
    if(!trigger)return;
    event.preventDefault();event.stopPropagation();
    if(state.starting || playerPanel)return;
    const target=document.querySelector(trigger.dataset.bsTarget);
    if(!target)return;
    playerPanel={trigger,returnFocus:state.returnFocus,ssc:state.ssc,scroll:byId('ps-screen').scrollTop};
    close();
    if(target.id==='playerDetailsWindow')getInfoPlayer();
    bootstrap.Modal.getOrCreateInstance(target).show(trigger);
  },true);
  document.addEventListener('hidden.bs.modal',event=>{
    if(!playerPanel || event.target===modal)return;
    // Let links between profile, history and settings finish opening the next panel.
    setTimeout(()=>{
      if(!playerPanel || document.querySelector('.modal.show'))return;
      const previous=playerPanel;
      playerPanel=null;
      if(previous.ssc!==sscpath)return;
      returningFromPanel=previous;
      bootstrap.Modal.getOrCreateInstance(modal).show(previous.returnFocus);
      returningFromPanel=null;
    },0);
  },true);
  function returnToPlayerCommand() {
    if(!playerPanel)return false;
    playerPanel.command=true;
    return true;
  }
  function playConfirmationSound() {
    return new Promise(resolve=>{
      let timer;
      function finish(){
        clearTimeout(timer);confirmationAudio.pause();
        confirmationAudio.removeEventListener('ended',finish);
        confirmationAudio.removeEventListener('error',finish);
        finishConfirmationSound=null;resolve();
      }
      finishConfirmationSound=finish;
      confirmationAudio.addEventListener('ended',finish,{once:true});
      confirmationAudio.addEventListener('error',finish,{once:true});
      confirmationAudio.currentTime=0;
      timer=setTimeout(finish,8000);
      confirmationAudio.play().catch(finish);
    });
  }
  async function start() {
    if(!isOpen() || state.starting || state.ssc!==sscpath || !state.charts.includes(chart_level)) return;
    setStarting(true);
    const version=++confirmationVersion;
    try {
      stopMusicPreview();resetAudio();
      const source=byId('ps-background'),image=byId('ps-launch-image'),title=byId('ps-launch-title');
      title.textContent=byId('ps-title').textContent;
      image.alt=title.textContent;
      image.hidden=!source.currentSrc;
      title.hidden=!!source.currentSrc;
      image.onerror=()=>{image.hidden=true;title.hidden=false;};
      if(source.currentSrc)image.src=source.currentSrc;else image.removeAttribute('src');
      const badge=byId('ps-large-level').cloneNode(true);
      badge.removeAttribute('id');
      badge.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      byId('ps-launch-badge').replaceChildren(badge);
      launch.setAttribute('aria-label',title.textContent+' · '+byId('ps-large-level').getAttribute('aria-label'));
      launch.hidden=false;
      // Use the banner interval to warm result artwork without delaying the launch.
      void root.PiuResultAssets?.prepare();
      root.PiuJudgmentArt?.prepare();root.PiuNextStage?.prepare();
      playConfirmationSound().catch(()=>{});
      // Count the three seconds after the transition has had a chance to paint.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      await new Promise(resolve=>setTimeout(resolve,3000));
      if(version!==confirmationVersion || !isOpen() || !state.starting) return;
      finishConfirmationSound?.();
      if(!play()) { setStarting(false);error('Não foi possível iniciar. Verifique a mensagem e tente novamente.');return; }
      // Keep the banner visible until navigation replaces this page.
    } catch(e) {setStarting(false);error('Não foi possível iniciar a partida. Tente novamente.');console.error(e);}
  }
  function moveChart(delta) {
    if(!isOpen() || state.starting || !state.charts.length) return;
    root.PiuArrowFeedback?.flash(delta<0?'ps-cancel':'ps-next');
    const current=state.charts.indexOf(chart_level);
    chooseChart(state.charts[Math.max(0,Math.min(state.charts.length-1,current+delta))]);
  }
  ['ps-back','ps-enter'].forEach(id=>byId(id).addEventListener('click',close));
  byId('ps-cancel').addEventListener('click',()=>moveChart(-1));
  byId('ps-next').addEventListener('click',()=>moveChart(1));
  byId('ps-confirm').addEventListener('click',start);
  modal.addEventListener('show.bs.modal',event=>{
    state.returnFocus=event.relatedTarget || document.activeElement;
    root.PiuCommand?.close();root.PiuMobileCommand?.close();
    basePlayerMode=playerMode.textContent;
    playerSlot.append(playerBar);
    playerActions.forEach(button=>button.removeAttribute('data-bs-toggle'));
    if(!populate()) {restorePlayerBar();event.preventDefault();return;}
    modal.append(commandRail);
    setStarting(false);document.body.classList.add('prestart-open');
    commandSequence='';
    if(!returningFromPanel){
      obj.pause();obj.src='assets/sounds/PHOENIX_2_PRE_SELECT_MUSIC.mp3';obj.volume=1;
      obj.play().catch(()=>{});
    }
  });
  modal.addEventListener('shown.bs.modal',()=>{
    const previous=returningFromPanel;
    byId('ps-screen').scrollTop=previous?.scroll || 0;
    centerChart();
    (previous?.trigger || modal).focus({preventScroll:true});
    if(previous?.command)openCommand('speed',previous.trigger);
  });
  modal.addEventListener('hidden.bs.modal',()=>{
    root.PiuCommand?.close();root.PiuMobileCommand?.close();commandSequence='';
    confirmationVersion++;finishConfirmationSound?.();
    document.body.classList.remove('prestart-open');
    restorePlayerBar();
    commandRailHome.append(commandRail);
    if(!playerPanel && !state.starting && state.returnFocus?.isConnected) state.returnFocus.focus({preventScroll:true});
    setStarting(false);
  });
  document.addEventListener('piu:levelchange',()=>{if(isOpen()) updateChart();});
  document.addEventListener('piu:settingschange',()=>{if(isOpen() && !state.starting){populate();centerChart();}});
  document.addEventListener('piu:songchange',()=>{if(isOpen()) close();});
  orientation.addEventListener('change',()=>{if(isOpen()){byId('ps-screen').scrollTop=0;requestAnimationFrame(()=>centerChart());}});
  window.addEventListener('pageshow',event=>{
    if(event.persisted && state.starting){confirmationVersion++;finishConfirmationSound?.();setStarting(false);}
  });
  document.addEventListener('keydown',event=>{
    if(!isOpen() || event.ctrlKey || event.altKey || event.metaKey || event.target.closest('input,select,textarea')) return;
    if(root.PiuCommand?.isOpen() || root.PiuMobileCommand?.isOpen() || document.querySelector('dialog[open]'))return;
    const key=event.key.toLowerCase();
    const command=event.target.closest('#desktop-options [data-command-category]');
    if(command && ['enter',' ','s'].includes(key)){
      event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)openCommand(command.dataset.commandCategory,command);return;
    }
    if(['arrowleft','arrowright','arrowup','arrowdown','z','c'].includes(key)) {
      event.preventDefault();event.stopImmediatePropagation();
      moveChart(['arrowleft','arrowup','z'].includes(key)?-1:1);
      if(['z','c'].includes(key) && !event.repeat){
        const now=performance.now();if(now-commandTime>600)commandSequence='';commandTime=now;
        commandSequence=(commandSequence+key).slice(-6);
        if(commandSequence==='zczczc')openCommand();
      }else if(!event.repeat)commandSequence='';
    } else if(['escape','q','e'].includes(key)) {event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)close();}
    else if(key==='s') {event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)start();}
    else if(key==='enter') {
      // Keyboard activation belongs to the focused button, not the whole preview.
      if(key==='enter' && event.target.closest('button')) return;
      event.preventDefault();event.stopImmediatePropagation();
    }
  },true);
  root.PiuPrestart={populate,refreshRecords,start,close,isOpen,openCommand,returnToPlayerCommand};
})(globalThis);
